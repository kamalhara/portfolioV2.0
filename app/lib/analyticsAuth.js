import crypto from "node:crypto";

export const ANALYTICS_COOKIE_NAME = "portfolio_analytics_session";
export const ANALYTICS_GATE_COOKIE_NAME = "portfolio_analytics_gate";
export const ANALYTICS_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
export const ANALYTICS_GATE_TTL_MS = 15 * 60 * 1000;

const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_FAILURES = 5;
const MAX_TRACKED_IPS = 500;
const failedAttempts = new Map();

function sha256(value) {
  return crypto
    .createHash("sha256")
    .update(String(value ?? ""))
    .digest();
}

function uaDigest(userAgent) {
  return sha256(typeof userAgent === "string" ? userAgent.trim() : "")
    .subarray(0, 16)
    .toString("base64url");
}

function getSigningSecret({ passcode, apiKey, accessKey }) {
  const parts = [
    passcode?.trim() || "",
    apiKey?.trim() || "",
    accessKey?.trim() || "",
  ].filter(Boolean);
  if (!parts.length) return "";
  return crypto.createHash("sha256").update(parts.join(":")).digest("hex");
}

/** Extracts the client IP address from standard proxy headers. */
export function extractClientIp(headers) {
  if (!headers) return "unknown";
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp =
    headers.get("cf-connecting-ip") || headers.get("x-real-ip") || "";
  return realIp.trim() || "unknown";
}

/** Checks optional comma-separated ANALYTICS_ALLOWED_IPS allowlist. */
export function isIpAllowed(ip, allowedIpsEnv) {
  if (typeof allowedIpsEnv !== "string" || !allowedIpsEnv.trim()) return true;
  const allowlist = allowedIpsEnv
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (!allowlist.length) return true;
  return allowlist.includes(ip);
}

/** Compares two secret strings in constant time using SHA-256 digests. */
export function verifySecretToken(candidate, expected) {
  if (typeof candidate !== "string" || typeof expected !== "string") {
    return false;
  }
  const cleanExpected = expected.trim();
  if (!cleanExpected) return false;
  return crypto.timingSafeEqual(sha256(candidate), sha256(cleanExpected));
}

/** True whenever an analytics passcode is required (always true for access). */
export function isAnalyticsPasscodeRequired() {
  return true;
}

/** Compares user-entered passcode against configured passcode in constant time. */
export function verifyAnalyticsPasscode(candidate, expected) {
  return verifySecretToken(candidate, expected);
}

function createSignedToken({
  purpose,
  ttlMs,
  passcode,
  apiKey,
  accessKey,
  userAgent,
  now = Date.now(),
}) {
  const secret = getSigningSecret({ passcode, apiKey, accessKey });
  if (!secret) return "";
  const payload = Buffer.from(
    JSON.stringify({
      p: purpose,
      exp: now + ttlMs,
      ua: uaDigest(userAgent),
    }),
    "utf8",
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifySignedToken(
  token,
  { purpose, passcode, apiKey, accessKey, userAgent, now = Date.now() },
) {
  if (typeof token !== "string") return false;
  const secret = getSigningSecret({ passcode, apiKey, accessKey });
  if (!secret) return false;

  const separator = token.indexOf(".");
  if (separator <= 0) return false;
  const payload = token.slice(0, separator);
  const receivedSig = token.slice(separator + 1);
  if (!payload || !receivedSig) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const receivedBuf = Buffer.from(receivedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    receivedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(receivedBuf, expectedBuf)
  ) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (parsed?.p !== purpose) return false;
    if (typeof parsed?.exp !== "number" || parsed.exp <= now) return false;
    if (userAgent !== undefined && parsed?.ua !== uaDigest(userAgent)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** Creates an HMAC-signed, User-Agent-bound session token for /analytics. */
export function createAnalyticsSessionToken({
  passcode,
  apiKey,
  accessKey,
  userAgent,
  now = Date.now(),
}) {
  return createSignedToken({
    purpose: "session",
    ttlMs: ANALYTICS_SESSION_TTL_MS,
    passcode,
    apiKey,
    accessKey,
    userAgent,
    now,
  });
}

/** Validates an HMAC-signed analytics session token and its expiry. */
export function verifyAnalyticsSessionToken(
  token,
  { passcode, apiKey, accessKey, userAgent, now = Date.now() },
) {
  return verifySignedToken(token, {
    purpose: "session",
    passcode,
    apiKey,
    accessKey,
    userAgent,
    now,
  });
}

/** Creates a short-lived stealth gate token after presenting ANALYTICS_ACCESS_KEY. */
export function createAnalyticsGateToken({
  accessKey,
  passcode,
  apiKey,
  userAgent,
  now = Date.now(),
}) {
  return createSignedToken({
    purpose: "gate",
    ttlMs: ANALYTICS_GATE_TTL_MS,
    passcode,
    apiKey,
    accessKey,
    userAgent,
    now,
  });
}

/** Validates the stealth gate token when ANALYTICS_ACCESS_KEY is configured. */
export function verifyAnalyticsGateToken(
  token,
  { accessKey, passcode, apiKey, userAgent, now = Date.now() },
) {
  return verifySignedToken(token, {
    purpose: "gate",
    passcode,
    apiKey,
    accessKey,
    userAgent,
    now,
  });
}

/** Fail-closed authorization check: requires configured passcode and valid session cookie. */
export function isAuthorizedAnalyticsRequest({
  cookieValue,
  passcode,
  apiKey,
  accessKey,
  userAgent,
  now = Date.now(),
}) {
  const cleanPasscode = typeof passcode === "string" ? passcode.trim() : "";
  if (!cleanPasscode) return false;
  return verifyAnalyticsSessionToken(cookieValue, {
    passcode: cleanPasscode,
    apiKey,
    accessKey,
    userAgent,
    now,
  });
}

/** Checks whether stealth gate requirements are satisfied when ANALYTICS_ACCESS_KEY is set. */
export function hasAnalyticsGateAccess({
  gateCookieValue,
  sessionCookieValue,
  accessKey,
  passcode,
  apiKey,
  userAgent,
  now = Date.now(),
}) {
  const cleanKey = typeof accessKey === "string" ? accessKey.trim() : "";
  if (!cleanKey) return true;
  if (
    isAuthorizedAnalyticsRequest({
      cookieValue: sessionCookieValue,
      passcode,
      apiKey,
      accessKey: cleanKey,
      userAgent,
      now,
    })
  ) {
    return true;
  }
  return verifyAnalyticsGateToken(gateCookieValue, {
    accessKey: cleanKey,
    passcode,
    apiKey,
    userAgent,
    now,
  });
}

function pruneRateLimiter(now) {
  for (const [key, entry] of failedAttempts.entries()) {
    if (now - entry.windowStart >= RATE_WINDOW_MS) {
      failedAttempts.delete(key);
    }
  }
  while (failedAttempts.size >= MAX_TRACKED_IPS) {
    const oldestKey = failedAttempts.keys().next().value;
    if (oldestKey === undefined) break;
    failedAttempts.delete(oldestKey);
  }
}

/** Returns remaining lockout status for failed analytics login attempts per IP. */
export function checkAuthRateLimit(ip, now = Date.now()) {
  const entry = failedAttempts.get(ip);
  if (!entry) return { limited: false, retryAfterSeconds: 0 };
  const elapsed = now - entry.windowStart;
  if (elapsed >= RATE_WINDOW_MS) {
    failedAttempts.delete(ip);
    return { limited: false, retryAfterSeconds: 0 };
  }
  if (entry.count >= RATE_MAX_FAILURES) {
    return {
      limited: true,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((RATE_WINDOW_MS - elapsed) / 1000),
      ),
    };
  }
  return { limited: false, retryAfterSeconds: 0 };
}

/** Records a failed passcode attempt for rate limiting. */
export function recordAuthFailure(ip, now = Date.now()) {
  pruneRateLimiter(now);
  const existing = failedAttempts.get(ip);
  if (!existing || now - existing.windowStart >= RATE_WINDOW_MS) {
    failedAttempts.set(ip, { count: 1, windowStart: now });
    return;
  }
  existing.count += 1;
}

/** Clears failed attempt tracking after successful authentication. */
export function clearAuthRateLimit(ip) {
  failedAttempts.delete(ip);
}

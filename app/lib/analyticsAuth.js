import crypto from "node:crypto";

export const ANALYTICS_COOKIE_NAME = "portfolio_analytics_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest();
}

function getSigningSecret({ passcode, apiKey }) {
  const base = [passcode?.trim() || "", apiKey?.trim() || ""]
    .filter(Boolean)
    .join(":");
  return base || "portfolio-local-analytics-secret";
}

/** True when /analytics requires a passcode before showing telemetry. */
export function isAnalyticsPasscodeRequired({ passcode, nodeEnv }) {
  if (typeof passcode === "string" && passcode.trim().length > 0) return true;
  return nodeEnv === "production";
}

/** Compares user-entered passcode against configured passcode in constant time. */
export function verifyAnalyticsPasscode(candidate, expected) {
  if (typeof candidate !== "string" || typeof expected !== "string") {
    return false;
  }
  const cleanExpected = expected.trim();
  if (!cleanExpected) return false;
  return crypto.timingSafeEqual(sha256(candidate), sha256(cleanExpected));
}

/** Creates an HMAC-signed session cookie token for /analytics. */
export function createAnalyticsSessionToken({
  passcode,
  apiKey,
  now = Date.now(),
}) {
  const payload = Buffer.from(
    JSON.stringify({ exp: now + SESSION_TTL_MS }),
    "utf8",
  ).toString("base64url");
  const secret = getSigningSecret({ passcode, apiKey });
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

/** Validates an HMAC-signed analytics session token and its expiry. */
export function verifyAnalyticsSessionToken(
  token,
  { passcode, apiKey, now = Date.now() },
) {
  if (typeof token !== "string") return false;
  const separator = token.indexOf(".");
  if (separator <= 0) return false;
  const payload = token.slice(0, separator);
  const receivedSig = token.slice(separator + 1);
  if (!payload || !receivedSig) return false;

  const secret = getSigningSecret({ passcode, apiKey });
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
    return typeof parsed?.exp === "number" && parsed.exp > now;
  } catch {
    return false;
  }
}

/** Checks whether the current request is allowed to read private analytics data. */
export function isAuthorizedAnalyticsRequest({
  cookieValue,
  passcode,
  apiKey,
  nodeEnv,
  now = Date.now(),
}) {
  const hasPasscode =
    typeof passcode === "string" && passcode.trim().length > 0;
  if (!hasPasscode) {
    return nodeEnv !== "production";
  }
  return verifyAnalyticsSessionToken(cookieValue, {
    passcode,
    apiKey,
    now,
  });
}

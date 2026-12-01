import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  ANALYTICS_COOKIE_NAME,
  ANALYTICS_GATE_COOKIE_NAME,
  ANALYTICS_SESSION_TTL_MS,
  checkAuthRateLimit,
  clearAuthRateLimit,
  createAnalyticsSessionToken,
  extractClientIp,
  hasAnalyticsGateAccess,
  isIpAllowed,
  recordAuthFailure,
  verifyAnalyticsPasscode,
} from "@/app/lib/analyticsAuth";

const COOKIE_MAX_AGE = Math.floor(ANALYTICS_SESSION_TTL_MS / 1000);

export async function POST(request) {
  const headerList = await headers();
  const cookieStore = await cookies();
  const clientIp = extractClientIp(headerList);
  const userAgent = headerList.get("user-agent") || "";
  const expected = process.env.ANALYTICS_PASSCODE?.trim();
  const accessKey = process.env.ANALYTICS_ACCESS_KEY?.trim();
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY?.trim();

  if (!isIpAllowed(clientIp, process.env.ANALYTICS_ALLOWED_IPS)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (
    !hasAnalyticsGateAccess({
      gateCookieValue: cookieStore.get(ANALYTICS_GATE_COOKIE_NAME)?.value,
      sessionCookieValue: cookieStore.get(ANALYTICS_COOKIE_NAME)?.value,
      accessKey,
      passcode: expected,
      apiKey,
      userAgent,
    })
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!expected) {
    return NextResponse.json(
      { error: "Analytics authentication is not configured." },
      { status: 503 },
    );
  }

  const rateLimit = checkAuthRateLimit(clientIp);
  if (rateLimit.limited) {
    return NextResponse.json(
      { error: "Too many failed attempts. Try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!verifyAnalyticsPasscode(body?.passcode, expected)) {
    recordAuthFailure(clientIp);
    return NextResponse.json(
      { error: "Incorrect passcode." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  clearAuthRateLimit(clientIp);

  const token = createAnalyticsSessionToken({
    passcode: expected,
    apiKey,
    accessKey,
    userAgent,
  });

  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(ANALYTICS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  for (const name of [ANALYTICS_COOKIE_NAME, ANALYTICS_GATE_COOKIE_NAME]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  }
  return response;
}

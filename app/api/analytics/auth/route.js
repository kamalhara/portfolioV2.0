import { NextResponse } from "next/server";
import {
  ANALYTICS_COOKIE_NAME,
  createAnalyticsSessionToken,
  verifyAnalyticsPasscode,
} from "@/app/lib/analyticsAuth";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export async function POST(request) {
  const expected = process.env.ANALYTICS_PASSCODE?.trim();
  if (!expected) {
    return NextResponse.json(
      { error: "ANALYTICS_PASSCODE is not configured on this server." },
      { status: 503 },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!verifyAnalyticsPasscode(body?.passcode, expected)) {
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }

  const token = createAnalyticsSessionToken({
    passcode: expected,
    apiKey: process.env.POSTHOG_PERSONAL_API_KEY,
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ANALYTICS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ANALYTICS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

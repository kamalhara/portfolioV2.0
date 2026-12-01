import { NextResponse } from "next/server";
import {
  ANALYTICS_COOKIE_NAME,
  ANALYTICS_GATE_COOKIE_NAME,
  ANALYTICS_GATE_TTL_MS,
  createAnalyticsGateToken,
  extractClientIp,
  hasAnalyticsGateAccess,
  isIpAllowed,
  verifySecretToken,
} from "./app/lib/analyticsAuth";

function applySecurityHeaders(response) {
  response.headers.set(
    "X-Robots-Tag",
    "noindex, nofollow, noarchive, nosnippet",
  );
  response.headers.set(
    "Cache-Control",
    "private, no-store, no-cache, must-revalidate",
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}

function stealthNotFound(request) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return applySecurityHeaders(
      NextResponse.json({ error: "Not found" }, { status: 404 }),
    );
  }
  return applySecurityHeaders(
    NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 }),
  );
}

export function proxy(request) {
  const passcode = process.env.ANALYTICS_PASSCODE?.trim();
  const accessKey = process.env.ANALYTICS_ACCESS_KEY?.trim();
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY?.trim();
  const userAgent = request.headers.get("user-agent") || "";
  const clientIp = extractClientIp(request.headers);

  if (!isIpAllowed(clientIp, process.env.ANALYTICS_ALLOWED_IPS)) {
    return stealthNotFound(request);
  }

  if (process.env.NODE_ENV === "production" && !passcode) {
    return stealthNotFound(request);
  }

  const providedKey = request.nextUrl.searchParams.get("key");
  if (
    accessKey &&
    providedKey &&
    request.nextUrl.pathname === "/analytics" &&
    verifySecretToken(providedKey, accessKey)
  ) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete("key");
    const gateToken = createAnalyticsGateToken({
      accessKey,
      passcode,
      apiKey,
      userAgent,
    });
    const redirectResponse = NextResponse.redirect(cleanUrl, { status: 303 });
    redirectResponse.cookies.set(ANALYTICS_GATE_COOKIE_NAME, gateToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(ANALYTICS_GATE_TTL_MS / 1000),
    });
    return applySecurityHeaders(redirectResponse);
  }

  const sessionCookie = request.cookies.get(ANALYTICS_COOKIE_NAME)?.value;
  const gateCookie = request.cookies.get(ANALYTICS_GATE_COOKIE_NAME)?.value;

  if (
    !hasAnalyticsGateAccess({
      gateCookieValue: gateCookie,
      sessionCookieValue: sessionCookie,
      accessKey,
      passcode,
      apiKey,
      userAgent,
    })
  ) {
    return stealthNotFound(request);
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/analytics/:path*", "/api/analytics/:path*"],
};

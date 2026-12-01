import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  ANALYTICS_COOKIE_NAME,
  ANALYTICS_GATE_COOKIE_NAME,
  extractClientIp,
  hasAnalyticsGateAccess,
  isAuthorizedAnalyticsRequest,
  isIpAllowed,
} from "@/app/lib/analyticsAuth";
import { getAnalyticsDashboardData } from "@/app/lib/posthogApi";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const headerList = await headers();
  const cookieStore = await cookies();
  const clientIp = extractClientIp(headerList);
  const userAgent = headerList.get("user-agent") || "";
  const passcode = process.env.ANALYTICS_PASSCODE;
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  const accessKey = process.env.ANALYTICS_ACCESS_KEY;

  if (!isIpAllowed(clientIp, process.env.ANALYTICS_ALLOWED_IPS)) {
    return NextResponse.json(
      { error: "Not found" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const sessionCookie = cookieStore.get(ANALYTICS_COOKIE_NAME)?.value;
  const gateCookie = cookieStore.get(ANALYTICS_GATE_COOKIE_NAME)?.value;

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
    return NextResponse.json(
      { error: "Not found" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const authorized = isAuthorizedAnalyticsRequest({
    cookieValue: sessionCookie,
    passcode,
    apiKey,
    accessKey,
    userAgent,
  });

  if (!authorized) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { searchParams } = new URL(request.url);
  const data = await getAnalyticsDashboardData(searchParams.get("range"));

  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}

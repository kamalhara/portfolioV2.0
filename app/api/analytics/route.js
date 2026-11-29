import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ANALYTICS_COOKIE_NAME,
  isAuthorizedAnalyticsRequest,
} from "@/app/lib/analyticsAuth";
import { getAnalyticsDashboardData } from "@/app/lib/posthogApi";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(ANALYTICS_COOKIE_NAME)?.value;

  const authorized = isAuthorizedAnalyticsRequest({
    cookieValue,
    passcode: process.env.ANALYTICS_PASSCODE,
    apiKey: process.env.POSTHOG_PERSONAL_API_KEY,
    nodeEnv: process.env.NODE_ENV,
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

import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft } from "lucide-react";
import PortfolioDock from "@/app/components/Dock";
import AnalyticsDashboard from "@/app/components/analytics/AnalyticsDashboard";
import AnalyticsGate from "@/app/components/analytics/AnalyticsGate";
import {
  ANALYTICS_COOKIE_NAME,
  isAnalyticsPasscodeRequired,
  isAuthorizedAnalyticsRequest,
} from "@/app/lib/analyticsAuth";
import {
  getAnalyticsDashboardData,
  parseAnalyticsEnv,
} from "@/app/lib/posthogApi";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Analytics",
  description: "Private portfolio analytics powered by PostHog.",
  robots: { index: false, follow: false },
};

export default async function AnalyticsPage() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(ANALYTICS_COOKIE_NAME)?.value;
  const passcode = process.env.ANALYTICS_PASSCODE;
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  const passcodeRequired = isAnalyticsPasscodeRequired({
    passcode,
    nodeEnv: process.env.NODE_ENV,
  });

  const authorized = isAuthorizedAnalyticsRequest({
    cookieValue,
    passcode,
    apiKey,
    nodeEnv: process.env.NODE_ENV,
  });

  if (!authorized) {
    return (
      <div className="min-h-screen bg-background text-[15.7px] leading-[1.64] tracking-[-0.025em] text-foreground [font-family:var(--font-geist)] max-[480px]:text-[15.5px]">
        <AnalyticsGate
          passcodeConfigured={Boolean(passcode && passcode.trim())}
        />
        <PortfolioDock />
      </div>
    );
  }

  const envStatus = parseAnalyticsEnv(process.env);
  if (!envStatus.configured) {
    return (
      <div className="min-h-screen bg-background text-[15.7px] leading-[1.64] tracking-[-0.025em] text-foreground [font-family:var(--font-geist)] max-[480px]:text-[15.5px]">
        <main
          id="main"
          className="mx-auto w-[min(800px,calc(100%-50px))] pt-24.75 pb-40 max-[700px]:pt-13.5"
        >
          <Link
            href="/"
            className="ui-nudge mb-7 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={12} /> back home
          </Link>

          <section className="rounded-[15px] border border-border bg-card p-6">
            <p className="mb-2 text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
              Analytics / Setup required
            </p>
            <h1 className="text-[24px] leading-[1.25] font-medium tracking-[-.04em]">
              Connect PostHog API
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Add these server-only environment variables in{" "}
              <code className="rounded border border-border bg-background px-1.5 py-0.5 text-xs text-foreground [font-family:var(--font-geist-mono)]">
                .env.local
              </code>{" "}
              and your hosting provider to power your custom dashboard:
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-foreground [font-family:var(--font-geist-mono)]">
              {envStatus.missing.map((key) => (
                <li
                  key={key}
                  className="rounded-lg border border-border bg-background px-3 py-2"
                >
                  {key}=...
                </li>
              ))}
              {!passcode?.trim() && (
                <li className="rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-muted-foreground">
                  ANALYTICS_PASSCODE=... (required in production)
                </li>
              )}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">
              In PostHog: create a <strong>Personal API Key</strong> with{" "}
              <code className="rounded border border-border bg-background px-1 py-0.5 [font-family:var(--font-geist-mono)]">
                query:read
              </code>{" "}
              and{" "}
              <code className="rounded border border-border bg-background px-1 py-0.5 [font-family:var(--font-geist-mono)]">
                session_recording:read
              </code>{" "}
              scopes, and copy your numeric <strong>Project ID</strong> from
              Project Settings.
            </p>
          </section>
        </main>
        <PortfolioDock />
      </div>
    );
  }

  const initialData = await getAnalyticsDashboardData("30d");

  return (
    <div className="min-h-screen bg-background text-[15.7px] leading-[1.64] tracking-[-0.025em] text-foreground [font-family:var(--font-geist)] max-[480px]:text-[15.5px]">
      <AnalyticsDashboard
        initialData={initialData}
        passcodeRequired={passcodeRequired}
      />
      <PortfolioDock />
    </div>
  );
}

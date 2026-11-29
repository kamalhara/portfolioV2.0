"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";

export default function AnalyticsGate({ passcodeConfigured }) {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    if (!passcode.trim() || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/analytics/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error || "Unable to unlock analytics.");
        return;
      }
      setPasscode("");
      router.refresh();
    } catch {
      setError("Network error while verifying passcode.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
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

      <section className="max-w-120 rounded-[15px] border border-border bg-card p-6">
        <div className="mb-3 inline-flex items-center gap-2 text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
          <Lock size={12} />
          Private telemetry
        </div>
        <h1 className="text-[24px] leading-[1.25] font-medium tracking-[-.04em]">
          Portfolio Analytics
        </h1>

        {passcodeConfigured ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              Enter your analytics passcode to view PostHog traffic, time on
              page, clicks, and session replays.
            </p>
            <form onSubmit={onSubmit} className="mt-5 space-y-3">
              <label className="block">
                <span className="sr-only">Analytics passcode</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(event) => setPasscode(event.target.value)}
                  placeholder="ANALYTICS_PASSCODE"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-border-strong focus:outline-none [font-family:var(--font-geist-mono)]"
                />
              </label>
              {error && (
                <p
                  role="alert"
                  className="text-xs text-[var(--color-destructive)]"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting || !passcode.trim()}
                className="project-action project-action-primary cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Unlocking..." : "Unlock dashboard"}
              </button>
            </form>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Set{" "}
            <code className="rounded border border-border bg-background px-1.5 py-0.5 text-xs text-foreground [font-family:var(--font-geist-mono)]">
              ANALYTICS_PASSCODE
            </code>{" "}
            in your production environment variables to unlock this dashboard.
          </p>
        )}
      </section>
    </main>
  );
}

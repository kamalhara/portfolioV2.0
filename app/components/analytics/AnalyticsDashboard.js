"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowUpRight, Lock, Play, RefreshCw } from "lucide-react";

const RANGE_OPTIONS = [
  { id: "24h", label: "24h" },
  { id: "7d", label: "7d" },
  { id: "30d", label: "30d" },
  { id: "90d", label: "90d" },
  { id: "365d", label: "1y" },
];

const VIEW_TABS = [
  { id: "overview", label: "Overview" },
  { id: "clicks", label: "Clicks & Feed" },
  { id: "audience", label: "Audience & Tech" },
  { id: "replays", label: "Session Replays" },
];

const CHART_METRICS = [
  { id: "pageviews", label: "Pageviews" },
  { id: "visitors", label: "Visitors" },
  { id: "clicks", label: "Clicks" },
];

function formatNumber(value) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return Number(value).toLocaleString();
}

function formatDuration(seconds) {
  if (seconds == null || Number.isNaN(Number(seconds))) return "—";
  const rounded = Math.max(0, Math.round(Number(seconds)));
  if (rounded < 60) return `${rounded}s`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (mins < 60) return secs ? `${mins}m ${secs}s` : `${mins}m`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ${mins % 60}m`;
}

function formatRelativeTime(iso) {
  if (!iso) return "—";
  const parsed = new Date(
    iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`,
  );
  if (Number.isNaN(parsed.getTime())) return iso;
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - parsed.getTime()) / 1000),
  );
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  return `${Math.floor(diffHour / 24)}d ago`;
}

function formatBucketLabel(bucket) {
  if (!bucket) return "";
  if (bucket.includes(" ")) return bucket.slice(5);
  return bucket.slice(5);
}

function formatEventName(eventName) {
  if (eventName === "$pageview") return "Pageview";
  if (eventName === "$pageleave") return "Pageleave";
  if (eventName === "$autocapture") return "Click";
  return eventName;
}

function vitalTone(name, value) {
  if (value == null) return "bg-muted-foreground/40";
  if (name === "LCP") {
    if (value <= 2500) return "bg-[var(--color-success)]";
    if (value <= 4000) return "bg-foreground/60";
    return "bg-[var(--color-destructive)]";
  }
  if (name === "FCP") {
    if (value <= 1800) return "bg-[var(--color-success)]";
    if (value <= 3000) return "bg-foreground/60";
    return "bg-[var(--color-destructive)]";
  }
  if (name === "INP") {
    if (value <= 200) return "bg-[var(--color-success)]";
    if (value <= 500) return "bg-foreground/60";
    return "bg-[var(--color-destructive)]";
  }
  if (name === "CLS") {
    if (value <= 0.1) return "bg-[var(--color-success)]";
    if (value <= 0.25) return "bg-foreground/60";
    return "bg-[var(--color-destructive)]";
  }
  return "bg-muted-foreground/40";
}

function SectionCard({ title, kicker, right, children }) {
  return (
    <section className="rounded-[15px] border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          {kicker && (
            <p className="text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
              {kicker}
            </p>
          )}
          <h2 className="text-[15.5px] leading-[1.4] font-medium tracking-[-0.025em]">
            {title}
          </h2>
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

function RankedList({ items, emptyText, valueKey = "visitors", secondaryKey }) {
  if (!items?.length) {
    return <p className="text-xs text-muted-foreground">{emptyText}</p>;
  }
  const maxVal = Math.max(
    1,
    ...items.map((item) => Number(item[valueKey]) || 0),
  );

  return (
    <ul className="space-y-2">
      {items.map((item, idx) => {
        const value = Number(item[valueKey]) || 0;
        const pct = Math.max(4, Math.round((value / maxVal) * 100));
        return (
          <li
            key={`${item._key ?? item.label ?? idx}`}
            className="relative overflow-hidden rounded-lg border border-border/60 bg-background/55 px-3 py-2 text-xs"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 bg-foreground/[0.05] dark:bg-foreground/[0.07]"
              style={{ width: `${pct}%` }}
            />
            <div className="relative flex items-center justify-between gap-3">
              <span className="truncate font-medium text-foreground">
                {item.label}
                {item.sub && (
                  <span className="ml-1.5 font-normal text-muted-foreground">
                    {item.sub}
                  </span>
                )}
              </span>
              <span className="shrink-0 text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                {formatNumber(value)}
                {secondaryKey && item[secondaryKey] != null
                  ? ` · ${item[secondaryKey]}`
                  : ""}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function padTrendSeries(trend, range) {
  if (!Array.isArray(trend) || !trend.length) return [];
  const byBucket = new Map(trend.map((item) => [item.bucket, item]));
  const now = new Date();

  if (range === "24h") {
    const end = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        now.getUTCHours(),
      ),
    );
    const points = [];
    for (let offset = 23; offset >= 0; offset -= 1) {
      const d = new Date(end.getTime() - offset * 60 * 60 * 1000);
      const bucket = `${d.toISOString().slice(0, 13).replace("T", " ")}:00`;
      points.push(
        byBucket.get(bucket) ?? {
          bucket,
          visitors: 0,
          pageviews: 0,
          clicks: 0,
        },
      );
    }
    return points;
  }

  const daysMap = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 };
  const totalDays = daysMap[range] ?? 30;
  const endDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const points = [];
  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const d = new Date(endDay.getTime() - offset * 24 * 60 * 60 * 1000);
    const bucket = d.toISOString().slice(0, 10);
    points.push(
      byBucket.get(bucket) ?? {
        bucket,
        visitors: 0,
        pageviews: 0,
        clicks: 0,
      },
    );
  }
  return points;
}

function TrendChart({ trend, range, metric, onMetricChange }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const series = padTrendSeries(trend, range);
  const values = series.map((point) => Number(point[metric]) || 0);
  const max = Math.max(1, ...values);
  const defaultIndex = (() => {
    for (let i = series.length - 1; i >= 0; i -= 1) {
      if ((Number(series[i]?.[metric]) || 0) > 0) return i;
    }
    return series.length ? series.length - 1 : null;
  })();
  const activeIndex =
    hoveredIdx != null && series[hoveredIdx] ? hoveredIdx : defaultIndex;
  const activePoint = activeIndex != null ? series[activeIndex] : null;

  return (
    <SectionCard
      kicker="Traffic & activity"
      title="Daily & hourly trend"
      right={
        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label="Chart metric"
        >
          {CHART_METRICS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onMetricChange(item.id)}
              className={`project-filter cursor-pointer ${
                metric === item.id ? "project-filter-active" : ""
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
    >
      {!series.length ? (
        <p className="py-8 text-center text-xs text-muted-foreground">
          No events recorded in this time window yet.
        </p>
      ) : (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground [font-family:var(--font-geist-mono)]">
            <span>{activePoint ? activePoint.bucket : ""}</span>
            {activePoint && (
              <span className="flex flex-wrap gap-3 tabular-nums">
                <span>
                  <strong className="font-medium text-foreground">
                    {formatNumber(activePoint.visitors)}
                  </strong>{" "}
                  visitors
                </span>
                <span>
                  <strong className="font-medium text-foreground">
                    {formatNumber(activePoint.pageviews)}
                  </strong>{" "}
                  views
                </span>
                <span>
                  <strong className="font-medium text-foreground">
                    {formatNumber(activePoint.clicks)}
                  </strong>{" "}
                  clicks
                </span>
              </span>
            )}
          </div>

          <div
            className="relative flex h-36 items-end gap-1 rounded-xl border border-border/70 bg-background/60 px-2.5 pt-4 pb-2"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2.5 top-1/2 border-t border-dashed border-border/50"
            />
            {series.map((point, index) => {
              const val = Number(point[metric]) || 0;
              const heightPct =
                val === 0 ? 3 : Math.max(10, Math.round((val / max) * 100));
              const isSelected = activeIndex === index;
              return (
                <button
                  key={point.bucket}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(index)}
                  onFocus={() => setHoveredIdx(index)}
                  aria-label={`${point.bucket}: ${val} ${metric}`}
                  className="group relative flex h-full min-w-0 flex-1 cursor-pointer items-end focus:outline-none"
                >
                  <span
                    className={`mx-auto block w-full max-w-6 rounded-t-sm transition-all duration-150 ${
                      val === 0
                        ? isSelected
                          ? "bg-foreground/35"
                          : "bg-foreground/10 group-hover:bg-foreground/25"
                        : isSelected
                          ? "bg-foreground"
                          : "bg-foreground/35 group-hover:bg-foreground/70"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex justify-between text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
            <span>{formatBucketLabel(series[0]?.bucket)}</span>
            {series.length > 2 && (
              <span>
                {formatBucketLabel(
                  series[Math.floor(series.length / 2)]?.bucket,
                )}
              </span>
            )}
            <span>{formatBucketLabel(series[series.length - 1]?.bucket)}</span>
          </div>
        </div>
      )}
    </SectionCard>
  );
}

export default function AnalyticsDashboard({ initialData, passcodeRequired }) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [data, setData] = useState(initialData);
  const [range, setRange] = useState(initialData.range || "30d");
  const [activeTab, setActiveTab] = useState("overview");
  const [chartMetric, setChartMetric] = useState("pageviews");
  const [eventFilter, setEventFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadRange(nextRange) {
    if (loading) return;
    setRange(nextRange);
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/analytics?range=${encodeURIComponent(nextRange)}`,
        { cache: "no-store" },
      );
      if (response.status === 401) {
        router.refresh();
        return;
      }
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error || "Failed to refresh analytics.");
        return;
      }
      setData(payload);
    } catch {
      setError("Network error while fetching analytics.");
    } finally {
      setLoading(false);
    }
  }

  async function lockDashboard() {
    await fetch("/api/analytics/auth", { method: "DELETE" });
    router.refresh();
  }

  const summary = data.summary ?? {};
  const vitals = data.webVitals ?? {};

  const kpis = [
    { label: "Visitors", value: formatNumber(summary.visitors) },
    { label: "Sessions", value: formatNumber(summary.sessions) },
    { label: "Pageviews", value: formatNumber(summary.pageviews) },
    { label: "Clicks", value: formatNumber(summary.clicks) },
    { label: "Avg session", value: formatDuration(summary.avgSessionSeconds) },
    { label: "Avg time / page", value: formatDuration(summary.avgPageSeconds) },
    {
      label: "Pages / session",
      value:
        summary.avgPagesPerSession != null
          ? String(summary.avgPagesPerSession)
          : "—",
    },
    {
      label: "Bounce rate",
      value: summary.bounceRate != null ? `${summary.bounceRate}%` : "—",
    },
  ];

  const filteredEvents = (data.recentEvents ?? []).filter((item) => {
    if (eventFilter === "all") return true;
    return item.event === eventFilter;
  });

  return (
    <main
      id="main"
      className="mx-auto w-[min(920px,calc(100%-50px))] pt-20 pb-40 max-[700px]:pt-12"
    >
      <header className="mb-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="ui-nudge inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={12} /> back home
          </Link>

          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/75 px-2.5 py-1 text-[11.5px] text-muted-foreground [font-family:var(--font-geist-mono)]">
            <span
              aria-hidden="true"
              className="relative flex size-2 items-center justify-center"
            >
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success/50" />
              <span className="relative inline-flex size-1.5 rounded-full bg-success" />
            </span>
            <span className="font-semibold text-foreground tabular-nums">
              {formatNumber(summary.activeNow)}
            </span>
            <span>active (5m)</span>
          </div>
        </div>

        <p className="mb-2 text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
          Analytics / {data.projectName}
        </p>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[clamp(28px,5vw,42px)] leading-[1.15] font-medium tracking-[-.05em]">
              Site Telemetry
            </h1>
            <p className="mt-1.5 text-xs text-muted-foreground [font-family:var(--font-geist-mono)]">
              Updated {formatRelativeTime(data.generatedAt)} · localhost
              disabled
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1"
              role="group"
              aria-label="Date range"
            >
              {RANGE_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={loading}
                  onClick={() => loadRange(item.id)}
                  className={`project-filter cursor-pointer ${
                    range === item.id ? "project-filter-active" : ""
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => loadRange(range)}
              disabled={loading}
              className="project-action cursor-pointer"
              title="Refresh data"
            >
              <RefreshCw
                size={13}
                className={loading ? "animate-spin" : undefined}
              />
              Refresh
            </button>

            <a
              href={data.posthogDashboardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="project-action"
            >
              PostHog
              <ArrowUpRight size={13} />
            </a>

            {passcodeRequired && (
              <button
                type="button"
                onClick={lockDashboard}
                className="project-action cursor-pointer"
                title="Lock analytics session"
              >
                <Lock size={12} />
                Lock
              </button>
            )}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 text-xs text-[var(--color-destructive)]"
          >
            {error}
          </p>
        )}

        {!!data.warnings?.length && (
          <details className="mt-4 rounded-xl border border-border bg-card/75 px-3.5 py-2.5 text-xs text-muted-foreground">
            <summary className="cursor-pointer font-medium text-foreground">
              {data.warnings.length} optional PostHog query notice
              {data.warnings.length > 1 ? "s" : ""}
            </summary>
            <ul className="mt-2 space-y-1 [font-family:var(--font-geist-mono)]">
              {data.warnings.map((warning) => (
                <li key={warning} className="break-words">
                  {warning}
                </li>
              ))}
            </ul>
          </details>
        )}
      </header>

      <section
        aria-label="Key metrics"
        className="mb-6 grid grid-cols-4 gap-2.5 max-[760px]:grid-cols-2"
      >
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-border bg-card px-3.5 py-3 transition-colors hover:border-border-strong"
          >
            <p className="text-[10.5px] tracking-[.08em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
              {item.label}
            </p>
            <p className="mt-1.5 text-xl font-medium tracking-[-0.03em] text-foreground tabular-nums">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <div className="mb-6">
        <TrendChart
          trend={data.trend ?? []}
          range={range}
          metric={chartMetric}
          onMetricChange={setChartMetric}
        />
      </div>

      <nav
        aria-label="Analytics sections"
        className="mb-6 flex flex-wrap gap-2"
        role="tablist"
      >
        {VIEW_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`ui-press inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                isSelected
                  ? "border-foreground/30 bg-[#F9F8F8] text-foreground dark:bg-[#171717]"
                  : "border-border bg-card/65 text-muted-foreground hover:border-border-strong hover:text-foreground"
              }`}
            >
              <span
                aria-hidden="true"
                className="relative flex size-2 shrink-0 items-center justify-center"
              >
                <span className="size-1.5 rounded-full border border-border-strong" />
                {isSelected && (
                  <motion.span
                    layoutId="analytics-active-tab"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 32 }
                    }
                    className="absolute size-1.5 rounded-full bg-foreground"
                  />
                )}
              </span>
              {tab.label}
              {tab.id === "replays" && data.recordings?.length ? (
                <span className="text-[10.5px] text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                  {data.recordings.length}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {activeTab === "overview" && (
        <div className="space-y-5">
          <SectionCard kicker="Content" title="Pages & active time">
            {!data.pages?.length ? (
              <p className="text-xs text-muted-foreground">
                No pageviews recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[10.5px] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
                      <th className="py-2 pr-3 font-normal">Path</th>
                      <th className="px-3 py-2 text-right font-normal">
                        Views
                      </th>
                      <th className="px-3 py-2 text-right font-normal">
                        Visitors
                      </th>
                      <th className="py-2 pl-3 text-right font-normal">
                        Avg time
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {data.pages.map((page) => (
                      <tr key={page.path}>
                        <td className="py-2.5 pr-3 font-medium text-foreground [font-family:var(--font-geist-mono)]">
                          {page.path}
                        </td>
                        <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                          {formatNumber(page.views)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                          {formatNumber(page.visitors)}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                          {formatDuration(page.avgSeconds)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          <div className="grid grid-cols-2 gap-5 max-[720px]:grid-cols-1">
            <SectionCard kicker="Interactions" title="Tagged portfolio clicks">
              <RankedList
                items={(data.taggedClicks ?? []).map((item, i) => ({
                  _key: `${item.action}-${item.project}-${item.platform}-${i}`,
                  label: item.project
                    ? `${item.action} · ${item.project}`
                    : item.platform
                      ? `${item.action} · ${item.platform}`
                      : item.action,
                  sub: item.location ? `(${item.location})` : "",
                  clicks: item.clicks,
                }))}
                valueKey="clicks"
                emptyText="Tagged clicks (resume, projects, email copy, socials) will appear once clicked on production."
              />
            </SectionCard>

            <SectionCard
              kicker="Performance"
              title="Core Web Vitals (p75)"
              right={
                <span className="text-[11px] text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                  {formatNumber(vitals.samples)} samples
                </span>
              }
            >
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    name: "LCP",
                    value: vitals.lcpMs != null ? `${vitals.lcpMs} ms` : "—",
                    raw: vitals.lcpMs,
                  },
                  {
                    name: "FCP",
                    value: vitals.fcpMs != null ? `${vitals.fcpMs} ms` : "—",
                    raw: vitals.fcpMs,
                  },
                  {
                    name: "INP",
                    value: vitals.inpMs != null ? `${vitals.inpMs} ms` : "—",
                    raw: vitals.inpMs,
                  },
                  {
                    name: "CLS",
                    value: vitals.cls != null ? String(vitals.cls) : "—",
                    raw: vitals.cls,
                  },
                ].map((metric) => (
                  <div
                    key={metric.name}
                    className="rounded-xl border border-border/70 bg-background/55 px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between text-[10.5px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                      <span>{metric.name}</span>
                      <span
                        className={`size-1.5 rounded-full ${vitalTone(metric.name, metric.raw)}`}
                      />
                    </div>
                    <p className="mt-1 text-base font-medium text-foreground tabular-nums">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>

          <div className="grid grid-cols-2 gap-5 max-[720px]:grid-cols-1">
            <SectionCard kicker="Geography" title="Top countries">
              <RankedList
                items={(data.countries ?? []).slice(0, 8).map((c) => ({
                  _key: `${c.country}-${c.code}`,
                  label: c.country,
                  sub: c.code || "",
                  visitors: c.visitors,
                }))}
                emptyText="No country data yet."
              />
            </SectionCard>

            <SectionCard kicker="Acquisition" title="Top referrers">
              <RankedList
                items={(data.referrers ?? []).slice(0, 8).map((r) => ({
                  _key: r.referrer,
                  label:
                    r.referrer === "$direct" ? "Direct / None" : r.referrer,
                  visitors: r.visitors,
                }))}
                emptyText="No referrer data yet."
              />
            </SectionCard>
          </div>
        </div>
      )}

      {activeTab === "clicks" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-5 max-[720px]:grid-cols-1">
            <SectionCard
              kicker="Custom attributes"
              title="Tagged portfolio CTAs"
            >
              <RankedList
                items={(data.taggedClicks ?? []).map((item, i) => ({
                  _key: `${item.action}-${item.project}-${item.platform}-${i}`,
                  label: item.project
                    ? `${item.action} · ${item.project}`
                    : item.platform
                      ? `${item.action} · ${item.platform}`
                      : item.action,
                  sub: item.location ? `(${item.location})` : "",
                  clicks: item.clicks,
                }))}
                valueKey="clicks"
                emptyText="No tagged CTA clicks yet."
              />
            </SectionCard>

            <SectionCard kicker="Autocapture" title="Top clicked elements">
              <RankedList
                items={(data.autocaptureClicks ?? []).map((item, i) => ({
                  _key: `${item.label}-${item.path}-${i}`,
                  label: item.label.slice(0, 48),
                  sub: item.path,
                  clicks: item.clicks,
                }))}
                valueKey="clicks"
                emptyText="No autocapture clicks recorded yet."
              />
            </SectionCard>
          </div>

          <SectionCard
            kicker="Live stream"
            title="Recent events"
            right={
              <div className="flex flex-wrap gap-1">
                {[
                  { id: "all", label: "All" },
                  { id: "$pageview", label: "Pageviews" },
                  { id: "$autocapture", label: "Clicks" },
                  { id: "$pageleave", label: "Pageleaves" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEventFilter(opt.id)}
                    className={`project-filter cursor-pointer ${
                      eventFilter === opt.id ? "project-filter-active" : ""
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            }
          >
            {!filteredEvents.length ? (
              <p className="text-xs text-muted-foreground">
                No matching events in this time range yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[10.5px] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
                      <th className="py-2 pr-3 font-normal">When</th>
                      <th className="px-3 py-2 font-normal">Event</th>
                      <th className="px-3 py-2 font-normal">Path / Target</th>
                      <th className="px-3 py-2 font-normal">Visitor</th>
                      <th className="py-2 pl-3 text-right font-normal">
                        Replay
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {filteredEvents.map((ev, index) => (
                      <tr key={`${ev.timestamp}-${ev.session_id}-${index}`}>
                        <td className="py-2.5 pr-3 whitespace-nowrap text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                          {formatRelativeTime(ev.timestamp)}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] text-foreground [font-family:var(--font-geist-mono)]">
                            {formatEventName(ev.event)}
                          </span>
                        </td>
                        <td className="max-w-72 px-3 py-2.5">
                          <div className="truncate font-medium text-foreground [font-family:var(--font-geist-mono)]">
                            {ev.path}
                          </div>
                          {(ev.target ||
                            ev.project ||
                            ev.prevSeconds != null) && (
                            <div className="truncate text-[11px] text-muted-foreground">
                              {ev.target ? ev.target : ""}
                              {ev.project ? ` (${ev.project})` : ""}
                              {ev.prevSeconds != null
                                ? ` · stayed ${formatDuration(ev.prevSeconds)}`
                                : ""}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">
                          {[ev.city, ev.country, ev.browser]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                          {ev.replayUrl ? (
                            <a
                              href={ev.replayUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-muted-foreground underline underline-offset-4 hover:text-foreground"
                            >
                              Watch <ArrowUpRight size={12} />
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {activeTab === "audience" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-5 max-[720px]:grid-cols-1">
            <SectionCard kicker="Geo" title="Countries">
              <RankedList
                items={(data.countries ?? []).map((c) => ({
                  _key: `${c.country}-${c.code}`,
                  label: c.country,
                  sub: c.code || "",
                  visitors: c.visitors,
                }))}
                emptyText="No country data yet."
              />
            </SectionCard>

            <SectionCard kicker="Geo" title="Cities">
              <RankedList
                items={(data.cities ?? []).map((c) => ({
                  _key: `${c.city}-${c.country}`,
                  label: c.city,
                  sub: c.country,
                  visitors: c.visitors,
                }))}
                emptyText="No city data yet."
              />
            </SectionCard>
          </div>

          <div className="grid grid-cols-3 gap-5 max-[780px]:grid-cols-1">
            <SectionCard kicker="Acquisition" title="Channels">
              <RankedList
                items={(data.channels ?? []).map((c) => ({
                  _key: c.channel,
                  label: c.channel,
                  sub:
                    c.avgSeconds != null
                      ? `avg ${formatDuration(c.avgSeconds)}`
                      : "",
                  sessions: c.sessions,
                }))}
                valueKey="sessions"
                emptyText="No channel data yet."
              />
            </SectionCard>

            <SectionCard kicker="Sources" title="Referrers">
              <RankedList
                items={(data.referrers ?? []).map((r) => ({
                  _key: r.referrer,
                  label:
                    r.referrer === "$direct" ? "Direct / None" : r.referrer,
                  visitors: r.visitors,
                }))}
                emptyText="No referrer data yet."
              />
            </SectionCard>

            <SectionCard kicker="Tagged links" title="?ref= & UTM campaigns">
              <RankedList
                items={(data.campaigns ?? []).map((c, i) => ({
                  _key: `${c.source}-${c.medium}-${c.campaign}-${i}`,
                  label: c.source,
                  sub: [c.medium, c.campaign].filter(Boolean).join(" / "),
                  visitors: c.visitors,
                }))}
                emptyText="Share links like ?ref=linkedin or ?ref=company to track individual outreach."
              />
            </SectionCard>
          </div>

          <div className="grid grid-cols-3 gap-5 max-[780px]:grid-cols-1">
            <SectionCard kicker="Stack" title="Browsers">
              <RankedList
                items={(data.browsers ?? []).map((b) => ({
                  _key: b.name,
                  label: b.name,
                  visitors: b.visitors,
                }))}
                emptyText="No browser data yet."
              />
            </SectionCard>

            <SectionCard kicker="Platform" title="Operating systems">
              <RankedList
                items={(data.operatingSystems ?? []).map((o) => ({
                  _key: o.name,
                  label: o.name,
                  visitors: o.visitors,
                }))}
                emptyText="No OS data yet."
              />
            </SectionCard>

            <SectionCard kicker="Hardware" title="Device types">
              <RankedList
                items={(data.devices ?? []).map((d) => ({
                  _key: d.name,
                  label: d.name,
                  visitors: d.visitors,
                }))}
                emptyText="No device data yet."
              />
            </SectionCard>
          </div>
        </div>
      )}

      {activeTab === "replays" && (
        <SectionCard
          kicker="Session replay"
          title="Recorded visitor sessions"
          right={
            <a
              href={`${data.posthogDashboardUrl}/replay/recent`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Open all in PostHog
            </a>
          }
        >
          {!data.recordings?.length ? (
            <div className="space-y-2 py-4 text-xs text-muted-foreground">
              <p>No session recordings returned yet.</p>
              <p>
                Recordings only capture on your deployed production domain (not{" "}
                <code className="rounded border border-border bg-background px-1 py-0.5 [font-family:var(--font-geist-mono)]">
                  localhost
                </code>
                ), and require the{" "}
                <code className="rounded border border-border bg-background px-1 py-0.5 [font-family:var(--font-geist-mono)]">
                  session_recording:read
                </code>{" "}
                scope on your Personal API Key.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {data.recordings.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/55 px-3.5 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {!rec.viewed && (
                        <span
                          title="Unviewed recording"
                          className="size-1.5 rounded-full bg-success"
                        />
                      )}
                      <span className="truncate font-medium text-foreground [font-family:var(--font-geist-mono)]">
                        {rec.startUrl}
                      </span>
                      <span className="text-muted-foreground">
                        · {formatRelativeTime(rec.startTime)}
                      </span>
                    </div>
                    <p className="mt-1 text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                      Duration {formatDuration(rec.duration)} · Active{" "}
                      {formatDuration(rec.activeSeconds)} · {rec.clicks} clicks
                      · {rec.keypresses} keys
                    </p>
                  </div>

                  <a
                    href={rec.replayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-action shrink-0"
                  >
                    <Play size={12} />
                    Watch replay
                    <ArrowUpRight size={12} />
                  </a>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}
    </main>
  );
}

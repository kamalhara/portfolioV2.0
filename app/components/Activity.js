"use client";

import { cloneElement, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { FaGithub } from "react-icons/fa";
import {
  ArrowUpRight,
  CalendarCheck2,
  Flame,
  GitCommitHorizontal,
  Moon,
  Palette,
  Sparkles,
  Sprout,
  Trophy,
  Zap,
} from "lucide-react";
import { portfolio } from "@/app/data/portfolio";
import {
  ACTIVITY_TIERS,
  GITHUB_PALETTES,
  formatContributionDate,
  getTierInfo,
  summarizeContributions,
} from "@/app/lib/githubActivity";
import { useTheme } from "@/app/lib/useTheme";

const GitHubCalendar = dynamic(
  () => import("react-github-calendar").then((module) => module.GitHubCalendar),
  { ssr: false },
);

const PALETTE_ORDER = ["spectrum", "emerald", "mono"];

const TIER_ICONS = {
  0: Moon,
  1: Sprout,
  2: GitCommitHorizontal,
  3: Zap,
  4: Flame,
};

export default function PortfolioActivity() {
  const theme = useTheme();
  const currentYear = new Date().getFullYear();
  const yearOptions = [
    { id: "last", label: "12m" },
    { id: currentYear, label: String(currentYear) },
    { id: currentYear - 1, label: String(currentYear - 1) },
  ];

  const [selectedYear, setSelectedYear] = useState("last");
  const [paletteId, setPaletteId] = useState("spectrum");
  const [hoveredDay, setHoveredDay] = useState(null);
  const [stats, setStats] = useState(null);

  const palette = GITHUB_PALETTES[paletteId] ?? GITHUB_PALETTES.spectrum;
  const activeColors = theme === "light" ? palette.light : palette.dark;

  useEffect(() => {
    const controller = new AbortController();
    fetch(
      `https://github-contributions-api.jogruber.de/v4/kamalhara?y=${encodeURIComponent(String(selectedYear))}`,
      { signal: controller.signal },
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!payload?.contributions) return;
        setStats(summarizeContributions(payload.contributions));
        setHoveredDay(null);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [selectedYear]);

  function cyclePalette() {
    setPaletteId((prev) => {
      const idx = PALETTE_ORDER.indexOf(prev);
      return PALETTE_ORDER[(idx + 1) % PALETTE_ORDER.length];
    });
  }

  const statPills = [
    {
      label: "commits",
      value: stats ? stats.total.toLocaleString() : "—",
      icon: GitCommitHorizontal,
      accent: activeColors[3],
    },
    {
      label: "streak",
      value: stats ? `${stats.currentStreak}d` : "—",
      icon: Flame,
      accent: activeColors[4],
    },
    {
      label: "best run",
      value: stats ? `${stats.longestStreak}d` : "—",
      icon: Trophy,
      accent: activeColors[2],
    },
    {
      label: "active days",
      value: stats ? String(stats.activeDays) : "—",
      icon: CalendarCheck2,
      accent: activeColors[1],
    },
  ];

  return (
    <div className="overflow-hidden rounded-[15px] border border-border bg-card p-4 max-[520px]:p-3.5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={portfolio.github}
            target="_blank"
            rel="noopener noreferrer"
            data-ph-capture-attribute-action="social-click"
            data-ph-capture-attribute-platform="github"
            data-ph-capture-attribute-location="activity"
            className="ui-nudge inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-border-strong"
          >
            <FaGithub size={13} aria-hidden="true" />
            <span className="[font-family:var(--font-geist-mono)]">
              @kamalhara
            </span>
            <ArrowUpRight
              size={11}
              className="text-muted-foreground"
              aria-hidden="true"
            />
          </a>

          <button
            type="button"
            onClick={cyclePalette}
            title={`Color partition: ${palette.label} (click to switch)`}
            className="ui-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border/80 bg-background/55 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground [font-family:var(--font-geist-mono)]"
          >
            <Palette size={11} aria-hidden="true" />
            <span>{palette.label}</span>
            <span
              className="inline-flex items-center gap-0.5"
              aria-hidden="true"
            >
              {activeColors.slice(1).map((color, index) => (
                <span
                  key={`${paletteId}-${index}`}
                  className="size-1.5 rounded-[2px]"
                  style={{ backgroundColor: color }}
                />
              ))}
            </span>
          </button>
        </div>

        <div
          className="flex items-center gap-1 rounded-lg border border-border/80 bg-background/60 p-0.5"
          role="group"
          aria-label="Contribution timeframe"
        >
          {yearOptions.map((option) => {
            const active = selectedYear === option.id;
            return (
              <button
                key={String(option.id)}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedYear(option.id)}
                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] transition-colors [font-family:var(--font-geist-mono)] ${
                  active
                    ? "border-border bg-card text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-4 gap-2 max-[620px]:grid-cols-2">
        {statPills.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center gap-2 rounded-xl border border-border/75 bg-background/55 px-2.5 py-2"
            >
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-card"
              >
                <Icon size={12} style={{ color: item.accent }} />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[13px] font-medium text-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                  {item.value}
                </p>
                <p className="truncate text-[10.5px] text-muted-foreground">
                  {item.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="activity-calendar overflow-x-auto rounded-xl border border-border/60 bg-background/45 px-3 py-3 text-muted-foreground [scrollbar-width:thin] [&>div]:min-w-177.5 [&_svg]:max-w-none"
        onMouseLeave={() => setHoveredDay(null)}
      >
        <GitHubCalendar
          username="kamalhara"
          colorScheme={theme}
          theme={{
            light: palette.light,
            dark: palette.dark,
          }}
          year={selectedYear}
          blockSize={11}
          blockMargin={3.5}
          blockRadius={3.5}
          fontSize={11}
          showWeekdayLabels={["mon", "wed", "fri"]}
          showColorLegend={false}
          showTotalCount={false}
          renderBlock={(block, activity) =>
            cloneElement(block, {
              onMouseEnter: () => setHoveredDay(activity),
              onFocus: () => setHoveredDay(activity),
              className:
                "gh-cube cursor-pointer transition-opacity duration-150 hover:opacity-85",
            })
          }
          tooltips={{
            activity: {
              text: (activity) => {
                const tier = getTierInfo(activity.level);
                return `${activity.count} ${
                  activity.count === 1 ? "contribution" : "contributions"
                } on ${formatContributionDate(activity.date)} · ${tier.label}`;
              },
            },
          }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
        <div className="flex min-w-0 items-center gap-1.5 truncate">
          {hoveredDay ? (
            (() => {
              const tier = getTierInfo(hoveredDay.level);
              const TierIcon = TIER_ICONS[hoveredDay.level] ?? Sparkles;
              return (
                <>
                  <TierIcon
                    size={12}
                    style={{ color: activeColors[hoveredDay.level] }}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate text-foreground">
                    {formatContributionDate(hoveredDay.date)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {hoveredDay.count}{" "}
                    {hoveredDay.count === 1 ? "commit" : "commits"}
                  </span>
                  <span className="rounded border border-border/70 bg-background/70 px-1.5 py-0.2 text-[10px]">
                    {tier.label}
                  </span>
                </>
              );
            })()
          ) : stats?.bestDay ? (
            <>
              <Sparkles
                size={12}
                style={{ color: activeColors[4] }}
                className="shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">
                Peak day:{" "}
                <strong className="font-medium text-foreground tabular-nums">
                  {stats.bestDay.count}
                </strong>{" "}
                on {formatContributionDate(stats.bestDay.date)}
              </span>
            </>
          ) : (
            <>
              <Sparkles size={12} className="shrink-0" aria-hidden="true" />
              <span>Hover any rounded cube for day details</span>
            </>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          aria-label="Contribution color partitions"
        >
          {ACTIVITY_TIERS.map((tier) => {
            const TierIcon = TIER_ICONS[tier.level];
            return (
              <span
                key={tier.level}
                title={`${tier.label} (${tier.range} commits)`}
                className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-background/55 px-1.5 py-0.5 text-[10px]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block size-2.5 rounded-[3px] border border-black/10 dark:border-white/10"
                  style={{ backgroundColor: activeColors[tier.level] }}
                />
                {tier.level > 0 && (
                  <TierIcon
                    size={9.5}
                    className="opacity-75"
                    aria-hidden="true"
                  />
                )}
                <span>{tier.range}</span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

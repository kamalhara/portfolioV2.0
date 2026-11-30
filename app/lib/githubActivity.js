export const GITHUB_PALETTES = {
  spectrum: {
    id: "spectrum",
    label: "Spectrum",
    light: ["#eae6df", "#bae0f5", "#6fd4a4", "#24a864", "#e58e12"],
    dark: ["#232321", "#1b3a54", "#1b6b52", "#2ea96a", "#eab308"],
  },
  emerald: {
    id: "emerald",
    label: "Emerald",
    light: ["#eae6df", "#bce9c9", "#6cd38e", "#2da45a", "#176938"],
    dark: ["#232321", "#14432a", "#1d6e42", "#2ea864", "#5cd48b"],
  },
  mono: {
    id: "mono",
    label: "Mono",
    light: ["#eae6df", "#c8c5be", "#949088", "#5a564f", "#221f1c"],
    dark: ["#232321", "#3e3d3a", "#66645f", "#a3a099", "#eceae4"],
  },
};

export const ACTIVITY_TIERS = [
  { level: 0, label: "Rest", range: "0" },
  { level: 1, label: "Light", range: "1–2" },
  { level: 2, label: "Steady", range: "3–5" },
  { level: 3, label: "High", range: "6–9" },
  { level: 4, label: "Peak", range: "10+" },
];

/** Formats an ISO yyyy-MM-dd date string into a readable short UTC label. */
export function formatContributionDate(dateStr) {
  if (typeof dateStr !== "string") return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Returns tier metadata for a 0-4 contribution intensity level. */
export function getTierInfo(level) {
  return ACTIVITY_TIERS[level] ?? ACTIVITY_TIERS[0];
}

/** Computes totals, active days, streaks, and peak day from contributions. */
export function summarizeContributions(contributions) {
  if (!Array.isArray(contributions) || contributions.length === 0) {
    return {
      total: 0,
      activeDays: 0,
      currentStreak: 0,
      longestStreak: 0,
      bestDay: null,
    };
  }

  const sorted = [...contributions].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  );

  let total = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let runningStreak = 0;
  let bestDay = null;

  for (const day of sorted) {
    const count = Number(day?.count) || 0;
    total += count;
    if (count > 0) {
      activeDays += 1;
      runningStreak += 1;
      if (runningStreak > longestStreak) longestStreak = runningStreak;
      if (!bestDay || count > bestDay.count) {
        bestDay = { date: day.date, count, level: day.level ?? 0 };
      }
    } else {
      runningStreak = 0;
    }
  }

  // Trailing streak allows today to still be in progress (count === 0 on the final day).
  let currentStreak = 0;
  let index = sorted.length - 1;
  if (index >= 0 && (Number(sorted[index]?.count) || 0) === 0) {
    index -= 1;
  }
  while (index >= 0 && (Number(sorted[index]?.count) || 0) > 0) {
    currentStreak += 1;
    index -= 1;
  }

  return {
    total,
    activeDays,
    currentStreak,
    longestStreak,
    bestDay,
  };
}

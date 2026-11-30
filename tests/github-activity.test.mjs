import assert from "node:assert/strict";
import test from "node:test";
import {
  formatContributionDate,
  getTierInfo,
  summarizeContributions,
} from "../app/lib/githubActivity.js";

test("summarizes GitHub contributions, streaks, and peak day accurately", () => {
  const sample = [
    { date: "2026-11-25", count: 2, level: 1 },
    { date: "2026-11-26", count: 7, level: 3 },
    { date: "2026-11-27", count: 0, level: 0 },
    { date: "2026-11-28", count: 4, level: 2 },
    { date: "2026-11-29", count: 11, level: 4 },
    { date: "2026-11-30", count: 0, level: 0 },
  ];

  assert.deepEqual(summarizeContributions(sample), {
    total: 24,
    activeDays: 4,
    currentStreak: 2,
    longestStreak: 2,
    bestDay: { date: "2026-11-29", count: 11, level: 4 },
  });

  assert.deepEqual(summarizeContributions([]), {
    total: 0,
    activeDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    bestDay: null,
  });
});

test("formats contribution dates and intensity tiers cleanly", () => {
  assert.equal(formatContributionDate("2026-11-29"), "Nov 29, 2026");
  assert.equal(getTierInfo(0).label, "Rest");
  assert.equal(getTierInfo(4).label, "Peak");
});

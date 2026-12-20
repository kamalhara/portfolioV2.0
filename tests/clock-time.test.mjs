import assert from "node:assert/strict";
import test from "node:test";
import {
  PUNJAB_TIMEZONE,
  formatClockTime,
  getDayDifferenceLabel,
  getPunjabStatus,
  getRelativeTimezoneSummary,
  getSolarCurveState,
  getTimeInZone,
  getZoneOffsetMinutes,
} from "../app/lib/clockTime.js";

test("time zone conversion and offset calculation handle half-hour IST offsets", () => {
  const utcMidnight = new Date("2026-12-20T00:00:00Z");
  const ist = getTimeInZone(utcMidnight, PUNJAB_TIMEZONE);
  assert.deepEqual(ist, {
    year: 2026,
    month: 12,
    day: 20,
    hour: 5,
    minute: 30,
    second: 0,
  });

  assert.equal(getZoneOffsetMinutes(utcMidnight, PUNJAB_TIMEZONE), 330);
  assert.equal(getZoneOffsetMinutes(utcMidnight, "UTC"), 0);

  const utcVsPunjab = getRelativeTimezoneSummary(
    utcMidnight,
    PUNJAB_TIMEZONE,
    "UTC",
  );
  assert.equal(utcVsPunjab.diffMinutes, -330);
  assert.equal(utcVsPunjab.label, "-5h 30m");

  const sameZone = getRelativeTimezoneSummary(
    utcMidnight,
    PUNJAB_TIMEZONE,
    PUNJAB_TIMEZONE,
  );
  assert.equal(sameZone.diffMinutes, 0);
  assert.equal(sameZone.label, "Same time");
});

test("day difference label detects cross-midnight local vs Punjab dates", () => {
  const dec20EveningUtc = new Date("2026-12-20T20:00:00Z");
  const punjab = getTimeInZone(dec20EveningUtc, PUNJAB_TIMEZONE);
  const utc = getTimeInZone(dec20EveningUtc, "UTC");
  assert.equal(punjab.day, 21);
  assert.equal(utc.day, 20);
  assert.equal(getDayDifferenceLabel(punjab, utc), "-1d");
  assert.equal(getDayDifferenceLabel(utc, punjab), "+1d");
  assert.equal(getDayDifferenceLabel(punjab, punjab), "");
});

test("solar curve reflects daytime vs nighttime and wraps across months", () => {
  for (let month = 1; month <= 12; month += 1) {
    const noon = getSolarCurveState(12, 30, month);
    const midnight = getSolarCurveState(0, 15, month);
    assert.equal(noon.isDaylight, true);
    assert.equal(midnight.isDaylight, false);
    assert.ok(noon.y < noon.horizonY);
    assert.ok(midnight.y > midnight.horizonY);
    assert.ok(noon.fullPath.startsWith("M"));
    assert.ok(noon.dayPath.startsWith("M"));
  }
});

test("clock formatting and status labels stay valid", () => {
  assert.equal(formatClockTime(7, 5), "07:05");
  assert.ok(getPunjabStatus(15).length > 0);
});

export const PUNJAB_TIMEZONE = "Asia/Kolkata";

const formatterCache = new Map();

function getFormatter(timeZone) {
  let formatter = formatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    });
    formatterCache.set(timeZone, formatter);
  }
  return formatter;
}

export function getTimeInZone(
  inputDate = new Date(),
  timeZone = PUNJAB_TIMEZONE,
) {
  const date = inputDate instanceof Date ? inputDate : new Date(inputDate);
  const parts = getFormatter(timeZone).formatToParts(date);
  const part = (type) =>
    Number(parts.find((item) => item.type === type)?.value ?? 0);

  return {
    year: part("year"),
    month: part("month"),
    day: part("day"),
    hour: part("hour") % 24,
    minute: part("minute"),
    second: part("second"),
  };
}

export function getVisitorTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function getZoneOffsetMinutes(inputDate, timeZone) {
  const date = inputDate instanceof Date ? inputDate : new Date(inputDate);
  const parts = getTimeInZone(date, timeZone);
  const wallUtcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const epochSecondsMs = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((wallUtcMs - epochSecondsMs) / 60_000);
}

export function formatSignedHoursMinutes(diffMinutes) {
  const rounded = Math.round(diffMinutes);
  if (rounded === 0) return "Same time";
  const sign = rounded > 0 ? "+" : "-";
  const abs = Math.abs(rounded);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  if (hours > 0 && minutes > 0) return `${sign}${hours}h ${minutes}m`;
  if (hours > 0) return `${sign}${hours}h`;
  return `${sign}${minutes}m`;
}

export function getRelativeTimezoneSummary(
  inputDate = new Date(),
  targetZone = PUNJAB_TIMEZONE,
  localZone = getVisitorTimeZone(),
) {
  const targetOffset = getZoneOffsetMinutes(inputDate, targetZone);
  const localOffset = getZoneOffsetMinutes(inputDate, localZone);
  return {
    diffMinutes: localOffset - targetOffset,
    label: formatSignedHoursMinutes(localOffset - targetOffset),
    localZone,
    shortLocalZone:
      localZone.split("/").pop()?.replaceAll("_", " ") || localZone,
  };
}

export function getDayDifferenceLabel(punjabTime, localTime) {
  const punjabDay = Date.UTC(
    punjabTime.year,
    punjabTime.month - 1,
    punjabTime.day,
  );
  const localDay = Date.UTC(localTime.year, localTime.month - 1, localTime.day);
  const diffDays = Math.round((localDay - punjabDay) / 86_400_000);
  if (diffDays === 0) return "";
  return diffDays > 0 ? `+${diffDays}d` : `${diffDays}d`;
}

export function formatClockTime(hour, minute) {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function getPunjabStatus(hour) {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h < 6) return "Late night · Quiet";
  if (h < 9) return "Morning · Chai";
  if (h < 13) return "Morning · Building";
  if (h < 18) return "Afternoon · Shipping";
  if (h < 22) return "Evening · Deep work";
  return "Night · Winding down";
}

function formatDecimalHour(decimalHour) {
  const clamped = ((decimalHour % 24) + 24) % 24;
  const hour = Math.floor(clamped);
  const minute = Math.round((clamped - hour) * 60) % 60;
  return formatClockTime(hour, minute);
}

export function getSolarCurveState(hour, minute, month = 6) {
  const width = 140;
  const horizonY = 22;
  const padX = 8;
  const spanX = width - padX * 2;
  const solarNoon = 12.45;
  const halfDayHours = 6 + 1.05 * Math.cos(((month - 6) / 12) * Math.PI * 2);
  const sunrise = solarNoon - halfDayHours;
  const sunset = solarNoon + halfDayHours;
  const threshold = Math.cos((halfDayHours / 24) * Math.PI * 2);

  const xForHour = (h) => Number((padX + (h / 24) * spanX).toFixed(2));
  const yForHour = (h) => {
    const phase = ((h - solarNoon) / 24) * Math.PI * 2;
    const rawCos = Math.cos(phase);
    const norm =
      rawCos >= threshold
        ? (rawCos - threshold) / (1 - threshold)
        : (rawCos - threshold) / (1 + threshold);
    const y = horizonY - norm * (rawCos >= threshold ? 14 : 9);
    return Number(y.toFixed(2));
  };

  const fullPoints = [];
  for (let i = 0; i <= 48; i += 1) {
    const h = i * 0.5;
    fullPoints.push(`${i === 0 ? "M" : "L"}${xForHour(h)} ${yForHour(h)}`);
  }

  const dayPoints = [];
  const daySteps = 24;
  for (let i = 0; i <= daySteps; i += 1) {
    const h = sunrise + (i / daySteps) * (sunset - sunrise);
    dayPoints.push(`${i === 0 ? "M" : "L"}${xForHour(h)} ${yForHour(h)}`);
  }

  const decimalHour = (((hour + minute / 60) % 24) + 24) % 24;
  const isDaylight = decimalHour >= sunrise && decimalHour <= sunset;

  return {
    width,
    horizonY,
    sunriseX: xForHour(sunrise),
    sunsetX: xForHour(sunset),
    sunriseLabel: formatDecimalHour(sunrise),
    sunsetLabel: formatDecimalHour(sunset),
    x: xForHour(decimalHour),
    y: yForHour(decimalHour),
    isDaylight,
    fullPath: fullPoints.join(" "),
    dayPath: dayPoints.join(" "),
  };
}

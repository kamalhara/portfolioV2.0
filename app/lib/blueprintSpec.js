const SEMANTIC_CLASS_LABELS = {
  "home-intro": "header.intro",
  "widget-grid": "grid.widgets",
  "project-card": "card.project",
  "project-hover-item": "item.project",
  "footer-monogram": "svg.monogram",
  "activity-calendar": "chart.github",
  "command-menu": "dialog.command",
};

export function formatPxValue(value) {
  if (!Number.isFinite(value)) return "0";
  const rounded = Math.round(value);
  return Math.abs(value - rounded) < 0.08
    ? String(rounded)
    : String(Number(value.toFixed(1)));
}

export function formatDimensions(width, height) {
  return `${formatPxValue(width)} × ${formatPxValue(height)}`;
}

export function describeBlueprintElement({
  tagName = "div",
  id = "",
  dataBlueprint = "",
  classes = [],
} = {}) {
  if (dataBlueprint) return dataBlueprint;

  const tag = String(tagName || "div").toLowerCase();
  if (id) return `${tag}#${id}`;

  for (const cls of classes) {
    if (cls in SEMANTIC_CLASS_LABELS) {
      return SEMANTIC_CLASS_LABELS[cls];
    }
  }

  return tag;
}

function cleanFontName(fontFamily) {
  if (!fontFamily) return "";
  const first = fontFamily.split(",")[0]?.replace(/["']/g, "").trim() ?? "";
  if (!first || first.startsWith("__") || first.startsWith("var(")) {
    if (fontFamily.toLowerCase().includes("mono")) return "mono";
    return "geist";
  }
  return first.toLowerCase().includes("mono") ? "mono" : first.toLowerCase();
}

export function formatElementSpecs({
  fontSize = "",
  fontFamily = "",
  borderRadius = "",
  gap = "",
} = {}) {
  const tokens = [];

  const radiusNum = Number.parseFloat(borderRadius);
  if (Number.isFinite(radiusNum) && radiusNum > 0) {
    tokens.push(radiusNum >= 999 ? "r∞" : `r${formatPxValue(radiusNum)}`);
  }

  const gapNum = Number.parseFloat(gap);
  if (Number.isFinite(gapNum) && gapNum > 0) {
    tokens.push(`gap ${formatPxValue(gapNum)}`);
  }

  if (tokens.length < 2 && fontSize) {
    const sizeNum = Number.parseFloat(fontSize);
    if (Number.isFinite(sizeNum) && sizeNum > 0) {
      const family = cleanFontName(fontFamily);
      tokens.push(
        family
          ? `${formatPxValue(sizeNum)}px ${family}`
          : `${formatPxValue(sizeNum)}px`,
      );
    }
  }

  return tokens.slice(0, 2).join(" · ");
}

export function clampSpecPillPosition({
  rect,
  viewportWidth,
  viewportHeight,
  pillWidth = 190,
  pillHeight = 24,
} = {}) {
  const margin = 8;
  const maxLeft = Math.max(margin, viewportWidth - pillWidth - margin);
  const left = Math.min(Math.max(margin, rect.left), maxLeft);

  let top = rect.top - pillHeight - 6;
  if (top < margin) {
    const below = rect.bottom + 6;
    top =
      below + pillHeight + margin <= viewportHeight
        ? below
        : Math.max(
            margin,
            Math.min(rect.top + 6, viewportHeight - pillHeight - margin),
          );
  }

  return {
    left: Math.round(left),
    top: Math.round(top),
  };
}

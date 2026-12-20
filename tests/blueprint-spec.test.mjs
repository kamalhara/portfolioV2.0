import assert from "node:assert/strict";
import test from "node:test";
import {
  clampSpecPillPosition,
  describeBlueprintElement,
  formatDimensions,
  formatElementSpecs,
} from "../app/lib/blueprintSpec.js";

test("describeBlueprintElement prefers explicit annotations, IDs, and semantic classes", () => {
  assert.equal(
    describeBlueprintElement({
      tagName: "DIV",
      id: "clock",
      dataBlueprint: "widget.clock",
      classes: ["rounded-2xl"],
    }),
    "widget.clock",
  );
  assert.equal(
    describeBlueprintElement({
      tagName: "SECTION",
      id: "projects",
      classes: ["mt-15.5"],
    }),
    "section#projects",
  );
  assert.equal(
    describeBlueprintElement({
      tagName: "HEADER",
      classes: ["home-intro"],
    }),
    "header.intro",
  );
  assert.equal(
    describeBlueprintElement({
      tagName: "BUTTON",
      classes: ["ui-press"],
    }),
    "button",
  );
});

test("dimension and token spec formatters stay concise", () => {
  assert.equal(formatDimensions(188.02, 187.97), "188 × 188");
  assert.equal(formatDimensions(15.74, 24.5), "15.7 × 24.5");

  assert.equal(
    formatElementSpecs({
      borderRadius: "16px",
      gap: "16px",
      fontSize: "15.7px",
      fontFamily: "var(--font-geist), sans-serif",
    }),
    "r16 · gap 16",
  );

  assert.equal(
    formatElementSpecs({
      borderRadius: "9999px",
      fontSize: "12px",
      fontFamily: "Geist Mono, monospace",
    }),
    "r∞ · 12px mono",
  );
});

test("spec pill clamping keeps overlay readable near viewport edges", () => {
  const topEdge = clampSpecPillPosition({
    rect: { left: 20, top: 4, right: 200, bottom: 44 },
    viewportWidth: 1200,
    viewportHeight: 800,
    pillWidth: 190,
    pillHeight: 24,
  });
  assert.ok(topEdge.top >= 8);
  assert.equal(topEdge.top, 50);

  const rightEdge = clampSpecPillPosition({
    rect: { left: 310, top: 100, right: 370, bottom: 140 },
    viewportWidth: 375,
    viewportHeight: 667,
    pillWidth: 190,
    pillHeight: 24,
  });
  assert.ok(rightEdge.left + 190 <= 375 - 8);
});

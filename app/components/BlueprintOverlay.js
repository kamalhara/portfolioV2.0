"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { detentTickEvent } from "@/app/components/InteractionSounds";
import {
  clampSpecPillPosition,
  describeBlueprintElement,
  formatDimensions,
  formatElementSpecs,
  formatPxValue,
} from "@/app/lib/blueprintSpec";
import {
  blueprintStorageKey,
  setBlueprint,
  toggleBlueprint,
  useBlueprint,
} from "@/app/lib/useBlueprint";

const TEXT_INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [contenteditable=""]';

const SVG_PRIMITIVE_SELECTOR =
  "path, line, circle, rect, ellipse, polygon, polyline, g, text";

function resolveInspectTarget(element) {
  if (element.matches(SVG_PRIMITIVE_SELECTOR)) {
    const svg = element.closest("svg");
    if (svg) return svg;
  }
  if (!element.hasAttribute("data-blueprint")) {
    const interactiveAncestor = element.closest(
      "button, a[href], [role='button']",
    );
    if (interactiveAncestor && interactiveAncestor !== element) {
      return interactiveAncestor;
    }
  }
  return element;
}

function inspectDomElement(element) {
  if (!(element instanceof Element)) return null;
  if (
    element === document.documentElement ||
    element === document.body ||
    element.closest('[data-blueprint-hud="true"]')
  ) {
    return null;
  }

  const target = resolveInspectTarget(element);
  const rect = target.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;

  const computed = window.getComputedStyle(target);
  const label = describeBlueprintElement({
    tagName: target.tagName,
    id: target.id,
    dataBlueprint: target.getAttribute("data-blueprint") ?? "",
    classes: Array.from(target.classList),
  });
  const size = formatDimensions(rect.width, rect.height);
  const specs = formatElementSpecs({
    fontSize: computed.fontSize,
    fontFamily: computed.fontFamily,
    borderRadius: computed.borderRadius,
    gap: computed.gap,
  });

  return {
    target,
    rect: {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    },
    label,
    size,
    specs,
  };
}

function measureMainColumn() {
  const main =
    document.getElementById("main-content") ?? document.getElementById("main");
  if (!main) return null;
  const rect = main.getBoundingClientRect();
  if (rect.width < 40) return null;
  return {
    left: rect.left,
    right: rect.right,
    width: rect.width,
  };
}

export default function BlueprintOverlay() {
  const blueprint = useBlueprint();
  const [inspection, setInspection] = useState(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [mainRect, setMainRect] = useState(null);
  const pointerPosRef = useRef({ x: -1, y: -1 });
  const lastTargetRef = useRef(null);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(blueprintStorageKey) === "1") {
        setBlueprint(true);
      }
    } catch {
      // Session storage may be blocked.
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      const activeTarget = event.target;
      const isTyping =
        activeTarget instanceof Element &&
        Boolean(activeTarget.closest(TEXT_INPUT_SELECTOR));

      if (
        !isTyping &&
        event.shiftKey &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.key.toLowerCase() === "b"
      ) {
        event.preventDefault();
        toggleBlueprint();
        window.dispatchEvent(new CustomEvent(detentTickEvent));
        return;
      }

      if (
        event.key === "Escape" &&
        blueprint &&
        !document.querySelector('[role="dialog"]')
      ) {
        setBlueprint(false);
        window.dispatchEvent(new CustomEvent(detentTickEvent));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [blueprint]);

  useEffect(() => {
    if (!blueprint) return undefined;

    let frameId = 0;

    const syncViewport = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      setMainRect(measureMainColumn());
    };

    const syncFromPoint = () => {
      frameId = 0;
      const { x, y } = pointerPosRef.current;
      if (x < 0 || y < 0) return;
      const el = document.elementFromPoint(x, y);
      const next = inspectDomElement(el);
      lastTargetRef.current = next?.target ?? null;
      setInspection(next);
    };

    const scheduleSync = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(syncFromPoint);
      }
    };

    const onPointerMove = (event) => {
      pointerPosRef.current = { x: event.clientX, y: event.clientY };
      scheduleSync();
    };

    const onFocusIn = (event) => {
      const next = inspectDomElement(event.target);
      if (next) {
        lastTargetRef.current = next.target;
        setInspection(next);
      }
    };

    const onScrollOrResize = () => {
      syncViewport();
      if (pointerPosRef.current.x >= 0) {
        scheduleSync();
      } else if (lastTargetRef.current?.isConnected) {
        setInspection(inspectDomElement(lastTargetRef.current));
      }
    };

    const onLeave = () => {
      lastTargetRef.current = null;
      pointerPosRef.current = { x: -1, y: -1 };
      setInspection(null);
    };

    const initFrame = window.requestAnimationFrame(() => {
      syncViewport();
      setInspection(null);
    });

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      window.cancelAnimationFrame(initFrame);
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [blueprint]);

  if (!blueprint) return null;

  const pillPos =
    inspection && viewport.width > 0
      ? clampSpecPillPosition({
          rect: inspection.rect,
          viewportWidth: viewport.width,
          viewportHeight: viewport.height,
          pillWidth: inspection.specs ? 245 : 175,
          pillHeight: 24,
        })
      : null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9990] overflow-hidden"
    >
      {/* Subtle viewport architectural drafting grid */}
      <div className="blueprint-grid-overlay fixed inset-0" />

      {/* Main container column guides */}
      {mainRect && (
        <>
          <div
            className="fixed inset-y-0 border-l border-dashed border-foreground/15"
            style={{ left: `${mainRect.left}px` }}
          />
          <div
            className="fixed inset-y-0 border-l border-dashed border-foreground/15"
            style={{ left: `${mainRect.right}px` }}
          />
          <div
            className="fixed top-2 hidden items-center justify-between border-b border-foreground/12 pb-0.5 text-[9px] text-muted-foreground/80 [font-family:var(--font-geist-mono)] sm:flex"
            style={{
              left: `${mainRect.left}px`,
              width: `${mainRect.width}px`,
            }}
          >
            <span>0</span>
            <span>container · {formatPxValue(mainRect.width)}px</span>
            <span>{formatPxValue(mainRect.width)}</span>
          </div>
        </>
      )}

      {/* Active Element Redline Guides & Selection Box */}
      {inspection && (
        <>
          <div
            className="fixed inset-x-0 border-t border-dashed border-foreground/20"
            style={{ top: `${inspection.rect.top}px` }}
          />
          <div
            className="fixed inset-x-0 border-t border-dashed border-foreground/20"
            style={{ top: `${inspection.rect.bottom}px` }}
          />
          <div
            className="fixed inset-y-0 border-l border-dashed border-foreground/20"
            style={{ left: `${inspection.rect.left}px` }}
          />
          <div
            className="fixed inset-y-0 border-l border-dashed border-foreground/20"
            style={{ left: `${inspection.rect.right}px` }}
          />

          <div
            className="fixed border border-foreground/65 bg-foreground/[0.03]"
            style={{
              left: `${inspection.rect.left}px`,
              top: `${inspection.rect.top}px`,
              width: `${inspection.rect.width}px`,
              height: `${inspection.rect.height}px`,
            }}
          >
            <span className="absolute -top-[3px] -left-[3px] size-[5px] border border-foreground/75 bg-background" />
            <span className="absolute -top-[3px] -right-[3px] size-[5px] border border-foreground/75 bg-background" />
            <span className="absolute -bottom-[3px] -left-[3px] size-[5px] border border-foreground/75 bg-background" />
            <span className="absolute -right-[3px] -bottom-[3px] size-[5px] border border-foreground/75 bg-background" />
          </div>

          {pillPos && (
            <div
              className="fixed flex max-w-[calc(100vw-16px)] items-center gap-1.5 rounded-md border border-border-strong bg-card/95 px-2 py-0.5 text-[10px] leading-tight whitespace-nowrap text-foreground shadow-sm backdrop-blur-sm [font-family:var(--font-geist-mono)]"
              style={{
                left: `${pillPos.left}px`,
                top: `${pillPos.top}px`,
              }}
            >
              <span className="font-medium text-foreground">
                {inspection.label}
              </span>
              <span className="text-muted-foreground">{inspection.size}</span>
              {inspection.specs && (
                <span className="hidden text-muted-foreground/80 sm:inline">
                  · {inspection.specs}
                </span>
              )}
            </div>
          )}
        </>
      )}

      {/* Corner/Top Tactile Spec Bar */}
      <div
        data-blueprint-hud="true"
        className="pointer-events-auto fixed top-3 left-1/2 z-[9992] flex -translate-x-1/2 items-center gap-2 rounded-full border border-border-strong bg-card/92 px-3 py-1 text-[10px] text-foreground shadow-md backdrop-blur-md [font-family:var(--font-geist-mono)]"
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
        <span className="font-medium tracking-[0.06em] uppercase">Spec</span>
        {viewport.width > 0 && (
          <span className="text-muted-foreground tabular-nums">
            {viewport.width}×{viewport.height}
          </span>
        )}
        <span aria-hidden="true" className="h-3 w-px bg-border" />
        <button
          type="button"
          onClick={() => setBlueprint(false)}
          aria-label="Exit Blueprint spec mode"
          className="inline-flex cursor-pointer items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <span className="hidden sm:inline">Esc</span>
          <X className="size-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

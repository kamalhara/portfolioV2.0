"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  CopyStateIcon,
  DownloadStateIcon,
  NotificationStateIcon,
  PaymentStateIcon,
  SaveStateIcon,
  SendStateIcon,
  UploadStateIcon,
} from "@stateglyph/react";
import { Play, RotateCcw } from "lucide-react";
import CardSpotlight from "@/app/components/ui/CardSpotlight";

const DEMOS = [
  {
    id: "save",
    componentName: "SaveStateIcon",
    states: ["idle", "saving", "saved", "error"],
    successFlow: ["idle", "saving", "saved"],
    errorFlow: ["idle", "saving", "error"],
    renderIcon: (state, size) => <SaveStateIcon state={state} size={size} />,
  },
  {
    id: "upload",
    componentName: "UploadStateIcon",
    states: ["idle", "loading", "success", "error"],
    successFlow: ["idle", "loading", "success"],
    errorFlow: ["idle", "loading", "error"],
    renderIcon: (state, size) => <UploadStateIcon state={state} size={size} />,
  },
  {
    id: "download",
    componentName: "DownloadStateIcon",
    states: ["idle", "loading", "success", "error"],
    successFlow: ["idle", "loading", "success"],
    errorFlow: ["idle", "loading", "error"],
    renderIcon: (state, size) => (
      <DownloadStateIcon state={state} size={size} />
    ),
  },
  {
    id: "send",
    componentName: "SendStateIcon",
    states: ["idle", "sending", "sent", "error"],
    successFlow: ["idle", "sending", "sent"],
    errorFlow: ["idle", "sending", "error"],
    renderIcon: (state, size) => <SendStateIcon state={state} size={size} />,
  },
  {
    id: "payment",
    componentName: "PaymentStateIcon",
    states: ["idle", "processing", "success", "error"],
    successFlow: ["idle", "processing", "success"],
    errorFlow: ["idle", "processing", "error"],
    renderIcon: (state, size) => <PaymentStateIcon state={state} size={size} />,
  },
  {
    id: "notification",
    componentName: "NotificationStateIcon",
    states: ["off", "on", "unread"],
    successFlow: ["off", "on", "unread"],
    errorFlow: ["unread", "on", "off"],
    renderIcon: (state, size) => (
      <NotificationStateIcon state={state} size={size} />
    ),
  },
];

/** Interactive live React demo powered by @stateglyph/react for /project/stateglyph. */
export default function StateGlyphPlayground() {
  const [selectedId, setSelectedId] = useState(DEMOS[0].id);
  const [stateIndex, setStateIndex] = useState(0);
  const [size, setSize] = useState(28);
  const [copied, setCopied] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const timersRef = useRef([]);
  const reducedMotion = useReducedMotion();

  const demo = DEMOS.find((item) => item.id === selectedId) ?? DEMOS[0];
  const currentState = demo.states[stateIndex] ?? demo.states[0];
  const snippet = `import { ${demo.componentName} } from "@stateglyph/react";\n\n<${demo.componentName} state="${currentState}" size={${size}} />`;

  function clearTimers() {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }

  useEffect(() => clearTimers, []);

  function selectDemo(nextId) {
    clearTimers();
    setSimulating(false);
    setSelectedId(nextId);
    setStateIndex(0);
  }

  function runFlow(useError = false) {
    clearTimers();
    setSimulating(true);
    const sequence = useError ? demo.errorFlow : demo.successFlow;

    sequence.forEach((stepState, stepIdx) => {
      const targetIdx = demo.states.indexOf(stepState);
      const timer = window.setTimeout(() => {
        setStateIndex(targetIdx >= 0 ? targetIdx : 0);
        if (stepIdx === sequence.length - 1) setSimulating(false);
      }, stepIdx * 750);
      timersRef.current.push(timer);
    });
  }

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked in restricted browser contexts.
    }
  }

  return (
    <section
      aria-labelledby="stateglyph-demo-heading"
      className="project-detail-section"
    >
      <p className="project-section-kicker">Live demo</p>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="stateglyph-demo-heading"
          className="text-xl font-medium tracking-[-.035em]"
        >
          Interactive @stateglyph/react playground
        </h2>
        <span className="text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
          Live package output
        </span>
      </div>

      <div className="relative overflow-hidden rounded-[15px] border border-border bg-card p-5">
        <CardSpotlight />

        <div className="relative z-20 space-y-5">
          <div
            role="tablist"
            aria-label="Choose StateGlyph component"
            className="flex flex-wrap gap-1.5"
          >
            {DEMOS.map((item) => {
              const active = item.id === demo.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectDemo(item.id)}
                  className={`ui-press relative cursor-pointer rounded-full border px-2.5 py-1 text-[11px] transition-colors [font-family:var(--font-geist-mono)] ${
                    active
                      ? "border-foreground/30 text-foreground"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      aria-hidden="true"
                      layoutId="stateglyph-demo-tab"
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 380, damping: 30 }
                      }
                      className="pointer-events-none absolute inset-0 rounded-full bg-background"
                    />
                  )}
                  <span className="relative z-10">{item.componentName}</span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 min-[640px]:grid-cols-[180px_1fr]">
            <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-background/70 p-6">
              <div className="flex size-16 items-center justify-center rounded-2xl border border-border bg-card text-foreground shadow-xs">
                {demo.renderIcon(currentState, size)}
              </div>
              <span className="mt-3 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] text-foreground [font-family:var(--font-geist-mono)]">
                state=&quot;{currentState}&quot;
              </span>
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="mb-2 text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                  Click any state or run the async lifecycle:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {demo.states.map((stateName, idx) => {
                    const selected = stateName === currentState;
                    return (
                      <button
                        key={stateName}
                        type="button"
                        onClick={() => {
                          clearTimers();
                          setSimulating(false);
                          setStateIndex(idx);
                        }}
                        className={`ui-press relative cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition-colors [font-family:var(--font-geist-mono)] ${
                          selected
                            ? "border-foreground/30 text-foreground"
                            : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {selected && (
                          <motion.span
                            aria-hidden="true"
                            layoutId="stateglyph-active-state"
                            transition={
                              reducedMotion
                                ? { duration: 0 }
                                : {
                                    type: "spring",
                                    stiffness: 400,
                                    damping: 30,
                                  }
                            }
                            className="pointer-events-none absolute inset-0 rounded-lg bg-background"
                          />
                        )}
                        <span className="relative z-10">{stateName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={() => runFlow(false)}
                    className="project-action project-action-primary cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Play size={12} />
                    {simulating ? "Running..." : "Simulate flow"}
                  </button>
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={() => runFlow(true)}
                    className="project-action cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RotateCcw size={12} />
                    Trigger error
                  </button>
                </div>

                <label className="inline-flex items-center gap-2 text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                  <span>size {size}px</span>
                  <input
                    type="range"
                    min={18}
                    max={40}
                    step={2}
                    value={size}
                    onChange={(event) => setSize(Number(event.target.value))}
                    className="w-20 accent-foreground"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/80 px-3.5 py-2.5">
            <pre className="min-w-0 overflow-x-auto text-[11.5px] leading-[1.55] text-foreground [font-family:var(--font-geist-mono)]">
              <code>{snippet}</code>
            </pre>
            <button
              type="button"
              onClick={() => void copySnippet()}
              aria-label="Copy JSX snippet"
              className="project-action shrink-0 cursor-pointer"
            >
              <CopyStateIcon state={copied ? "copied" : "idle"} size={13} />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

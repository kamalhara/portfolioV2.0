"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { assistantOpenEvent } from "@/app/lib/assistantEvents";

export default function AboutInteractive({ highlights }) {
  const reducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState(highlights[0]?.id ?? null);

  const activeHighlight = highlights.find((item) => item.id === selectedId);

  function openAssistant(question, event) {
    window.dispatchEvent(
      new CustomEvent(assistantOpenEvent, {
        detail: {
          question,
          trigger: event.currentTarget,
        },
      }),
    );
  }

  return (
    <div className="mt-7 space-y-2.5">
      <div
        className="grid grid-cols-2 gap-2.5 max-[560px]:grid-cols-1"
        role="tablist"
        aria-label="How Kamal thinks and builds"
      >
        {highlights.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() =>
                setSelectedId((prev) => (prev === item.id ? null : item.id))
              }
              className={`ui-press flex cursor-pointer flex-col items-start rounded-xl border px-3.5 py-3 text-left transition-colors ${
                isSelected
                  ? "border-foreground/30 bg-[#F9F8F8] dark:bg-[#171717]"
                  : "border-border bg-[#F9F8F8]/65 hover:border-border-strong hover:bg-[#F9F8F8] dark:bg-[#171717]/65 dark:hover:bg-[#171717]"
              }`}
            >
              <span
                className={`text-[13.5px] font-medium tracking-[-0.02em] transition-colors ${
                  isSelected ? "text-foreground" : "text-foreground/80"
                }`}
              >
                {item.title}
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                {item.summary}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeHighlight && (
          <motion.div
            key={activeHighlight.id}
            role="tabpanel"
            initial={reducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
            transition={{
              duration: reducedMotion ? 0 : 0.18,
              ease: [0.2, 0.8, 0.2, 1],
            }}
            className="rounded-xl border border-border bg-[#F9F8F8] px-4 py-3.5 dark:bg-[#171717]"
          >
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              {activeHighlight.detail}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px] [font-family:var(--font-geist-mono)]">
              <span className="text-muted-foreground/80">
                {activeHighlight.meta}
              </span>
              <button
                type="button"
                onClick={(event) =>
                  openAssistant(activeHighlight.prompt, event)
                }
                aria-haspopup="dialog"
                className="ui-nudge cursor-pointer text-muted-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:text-foreground"
              >
                Ask AI →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

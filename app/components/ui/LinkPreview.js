"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";

/** Floating monochrome preview popover on link hover/focus (desktop pointer). */
export default function LinkPreview({
  title,
  handle,
  description,
  icon,
  align = "center",
  children,
}) {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  const positionClass =
    align === "right"
      ? "right-0"
      : align === "left"
        ? "left-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            role="presentation"
            aria-hidden="true"
            initial={
              reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }
            }
            animate={
              reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }
            }
            transition={
              reducedMotion
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 380, damping: 28 }
            }
            className={`pointer-events-none absolute bottom-full z-40 mb-2.5 hidden w-56 rounded-xl border border-border-strong bg-card p-3 text-left shadow-xl shadow-black/15 min-[720px]:block dark:shadow-black/45 ${positionClass}`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground [font-family:var(--font-geist)]">
                {icon}
                <span className="truncate">{title}</span>
              </span>
              <ArrowUpRight
                size={12}
                className="shrink-0 text-muted-foreground"
              />
            </span>
            {handle && (
              <span className="mt-1 block truncate text-[10.5px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                {handle}
              </span>
            )}
            {description && (
              <span className="mt-1.5 block text-[11.5px] leading-[1.45] text-muted-foreground [font-family:var(--font-geist)]">
                {description}
              </span>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

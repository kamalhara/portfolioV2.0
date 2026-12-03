"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const ROLE_PHRASES = [
  "web apps",
  "mobile products",
  "AI workflows",
  "real-time systems",
];

/** Subtle FlipWords role suffix with full reduced-motion fallback. */
export default function IntroRoleFlip({ fallbackRole }) {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % ROLE_PHRASES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  if (reducedMotion) {
    return <p className="text-muted-foreground">{fallbackRole}</p>;
  }

  return (
    <p className="text-muted-foreground">
      Full-stack software engineer building{" "}
      <span className="relative inline-flex align-baseline">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={ROLE_PHRASES[index]}
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className="inline-block text-foreground/90"
          >
            {ROLE_PHRASES[index]}
          </motion.span>
        </AnimatePresence>
      </span>
    </p>
  );
}

"use client";

import { createContext, useContext, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

const HoverListContext = createContext(null);

/** Container that tracks the currently hovered project row for sliding highlight. */
export function ProjectsHoverList({ children }) {
  const [hoveredId, setHoveredId] = useState(null);

  return (
    <HoverListContext.Provider value={{ hoveredId, setHoveredId }}>
      <ul
        className="relative grid min-w-0 grid-cols-1 gap-1.5"
        onMouseLeave={() => setHoveredId(null)}
      >
        {children}
      </ul>
    </HoverListContext.Provider>
  );
}

/** Individual project row with Aceternity-style layoutId sliding backdrop. */
export function ProjectsHoverItem({ id, preview = null, children }) {
  const ctx = useContext(HoverListContext);
  const reducedMotion = useReducedMotion();
  const isHovered = ctx?.hoveredId === id;

  return (
    <li
      onMouseEnter={() => ctx?.setHoveredId(id)}
      onFocus={() => ctx?.setHoveredId(id)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          ctx?.setHoveredId((prev) => (prev === id ? null : prev));
        }
      }}
      data-active={isHovered ? "true" : undefined}
      className="project-hover-item group -ml-3 w-120 max-w-[calc(100%+1.5rem)]"
    >
      <div className="relative rounded-2xl px-3 py-2">
        {isHovered && (
          <motion.span
            aria-hidden="true"
            layoutId="home-project-hover-card"
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 360, damping: 32 }
            }
            className="pointer-events-none absolute inset-0 z-0 rounded-2xl bg-[#EEECE9] dark:bg-[#1C1C1A]"
          />
        )}
        {children}
      </div>
      {preview}
    </li>
  );
}

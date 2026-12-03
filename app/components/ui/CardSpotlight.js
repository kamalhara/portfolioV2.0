"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";

/** Subtle monochrome cursor spotlight overlay attached to its parent card. */
export default function CardSpotlight() {
  const reducedMotion = useReducedMotion();
  const overlayRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const mouseX = useMotionValue(-240);
  const mouseY = useMotionValue(-240);

  const background = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, var(--spotlight-color), transparent 80%)`;

  useEffect(() => {
    if (reducedMotion) return undefined;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return undefined;
    }

    const parent = overlayRef.current?.parentElement;
    if (!parent) return undefined;

    const onEnter = () => setHovered(true);
    const onLeave = () => setHovered(false);
    const onMove = (event) => {
      const rect = parent.getBoundingClientRect();
      mouseX.set(event.clientX - rect.left);
      mouseY.set(event.clientY - rect.top);
    };

    parent.addEventListener("mouseenter", onEnter);
    parent.addEventListener("mouseleave", onLeave);
    parent.addEventListener("mousemove", onMove);

    return () => {
      parent.removeEventListener("mouseenter", onEnter);
      parent.removeEventListener("mouseleave", onLeave);
      parent.removeEventListener("mousemove", onMove);
    };
  }, [mouseX, mouseY, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <motion.div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] transition-opacity duration-300"
      style={{
        opacity: hovered ? 1 : 0,
        background,
      }}
    />
  );
}

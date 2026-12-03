"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  GraduationCap,
  Layers,
  MapPin,
  Sparkles,
  Terminal,
} from "lucide-react";
import { LuBot } from "react-icons/lu";
import CardSpotlight from "@/app/components/ui/CardSpotlight";
import { assistantOpenEvent } from "@/app/lib/assistantEvents";

const CHAPTERS = [
  {
    id: "roots",
    year: "Roots",
    title: "Ludhiana, Punjab",
    kicker: "Where interface intuition started",
    icon: MapPin,
    summary:
      "Born in 2006 in Ludhiana, India — drawn early to how clean spacing, typography, and motion make software feel calm.",
    points: [
      "Fluent in Punjabi, Hindi, and English.",
      "Approaches features from interface inward so UX and backend data models align.",
    ],
    prompt: "Where is Kamal based and what languages does he speak?",
  },
  {
    id: "education",
    year: "2024 – 2027",
    title: "BCA at Gulzar Group of Institutes",
    kicker: "Computer applications & shipping daily",
    icon: GraduationCap,
    summary:
      "Pursuing a Bachelor of Computer Applications (graduating 2027) while building full-stack web, mobile, and open-source products.",
    points: [
      "Built full-stack web apps with Next.js, Express, PostgreSQL, and MongoDB.",
      "Built native mobile products in React Native, Expo, and NativeWind.",
    ],
    prompt: "What is Kamal studying and when does he graduate?",
  },
  {
    id: "opensource",
    year: "Open Source",
    title: "Created StateGlyph",
    kicker: "Published npm ecosystem",
    icon: Terminal,
    summary:
      "Authored a typed React and TypeScript state-icon system with accessible labels, spring/fade transitions, and a copy-and-own CLI.",
    points: [
      "Ships @stateglyph/core, @stateglyph/react, and CLI tooling.",
      "Focuses on predictable UI feedback across idle, loading, success, and error states.",
    ],
    link: { label: "Explore StateGlyph", href: "/project/stateglyph" },
    prompt: "Tell me about StateGlyph and how Kamal built it.",
  },
  {
    id: "talmee",
    year: "Feb – Aug 2026",
    title: "Software Engineer Intern · Talmee",
    kicker: "Manchester, UK (Remote)",
    icon: Layers,
    summary:
      "Worked remotely from Ludhiana with a UK product team, building web and mobile features across React, Next.js, React Native, and Node.js.",
    points: [
      "Created reusable UI components and full product flows.",
      "Refined existing screens and interactions alongside new feature delivery.",
    ],
    prompt: "What did Kamal build during his internship at Talmee?",
  },
  {
    id: "next",
    year: "Now & Next",
    title: "Open to Engineering Roles",
    kicker: "On-site in India · Global remote",
    icon: Sparkles,
    summary:
      "Seeking software engineering roles (with a preference for on-site teams in India) building full-stack web, mobile, and AI-integrated products.",
    points: [
      "Comfortable taking products from sketch and UI polish to PostgreSQL & APIs.",
      "Always sweating empty states, keyboard flow, and subtle motion.",
    ],
    prompt: "What roles and opportunities is Kamal looking for next?",
  },
];

/** Interactive milestone timeline for /about using CardSpotlight & Motion. */
export default function AboutTimelineInteractive() {
  const [activeId, setActiveId] = useState(CHAPTERS[0].id);
  const reducedMotion = useReducedMotion();
  const activeIndex = CHAPTERS.findIndex((c) => c.id === activeId);
  const active = CHAPTERS[activeIndex] ?? CHAPTERS[0];
  const ActiveIcon = active.icon;

  function askAssistant(question, event) {
    window.dispatchEvent(
      new CustomEvent(assistantOpenEvent, {
        detail: { question, trigger: event.currentTarget },
      }),
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Kamal timeline milestones"
        className="flex flex-wrap gap-2"
      >
        {CHAPTERS.map((chapter) => {
          const selected = chapter.id === activeId;
          const Icon = chapter.icon;
          return (
            <button
              key={chapter.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveId(chapter.id)}
              className={`ui-press relative inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors [font-family:var(--font-geist-mono)] ${
                selected
                  ? "border-foreground/30 text-foreground"
                  : "border-border bg-card/55 text-muted-foreground hover:border-border-strong hover:text-foreground"
              }`}
            >
              {selected && (
                <motion.span
                  aria-hidden="true"
                  layoutId="about-timeline-pill"
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 380, damping: 30 }
                  }
                  className="pointer-events-none absolute inset-0 rounded-full bg-card shadow-xs"
                />
              )}
              <Icon size={12} className="relative z-10" aria-hidden="true" />
              <span className="relative z-10">{chapter.year}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active.id}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: reducedMotion ? 0 : 0.22 }}
          className="relative overflow-hidden rounded-[15px] border border-border bg-card p-5"
        >
          <CardSpotlight />
          <div className="relative z-20">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
                  {String(activeIndex + 1).padStart(2, "0")} / {active.kicker}
                </p>
                <h3 className="mt-1 flex items-center gap-2 text-lg font-medium tracking-[-0.03em] text-foreground">
                  <ActiveIcon
                    size={16}
                    className="text-muted-foreground"
                    aria-hidden="true"
                  />
                  {active.title}
                </h3>
              </div>
              <span className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                {active.year}
              </span>
            </div>

            <p className="mt-3 text-sm leading-[1.7] text-muted-foreground">
              {active.summary}
            </p>

            <ul className="mt-4 space-y-1.5 border-t border-border/80 pt-3.5 text-xs text-muted-foreground">
              {active.points.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-1.75 size-1 shrink-0 rounded-full bg-foreground/70"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={(event) => askAssistant(active.prompt, event)}
                className="project-action cursor-pointer text-xs"
              >
                <LuBot size={13} aria-hidden="true" />
                Ask Assistant
              </button>
              {active.link && (
                <a
                  href={active.link.href}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  {active.link.label}
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

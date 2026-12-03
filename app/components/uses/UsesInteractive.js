"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CopyStateIcon } from "@stateglyph/react";
import { Search, X } from "lucide-react";
import CardSpotlight from "@/app/components/ui/CardSpotlight";

const ROLE_NOTES = {
  TypeScript: "Primary typed language across web, backend, and StateGlyph.",
  JavaScript: "Core runtime language for Next.js, Node, and browser tooling.",
  "React.js": "Component architecture and interactive UI state.",
  "Next.js": "App Router, Server Components, SSR/SSG, and API routes.",
  Redux: "Predictable store patterns for structured client state.",
  Zustand: "Lightweight state stores across mobile and web apps.",
  "Tailwind CSS": "Design tokens, responsive grids, and rapid styling.",
  "Shadcn UI": "Accessible UI primitives adapted to custom design systems.",
  Motion: "Spring transitions, layoutId morphs, and reduced-motion UX.",
  "React Native": "Cross-platform iOS and Android product engineering.",
  Expo: "Fast native workflows, routing, and build pipelines.",
  NativeWind: "Consistent utility styling inside React Native.",
  Firebase: "Realtime sync and authentication for mobile apps.",
  "Node.js": "REST APIs, tooling scripts, and server runtimes.",
  Express: "Structured backend services and middleware routing.",
  PostgreSQL: "Relational schemas paired with Drizzle ORM.",
  MongoDB: "Document storage for flexible data models.",
  Redis: "Low-latency caching and realtime coordination.",
  AWS: "Cloud storage, compute, and deployment services.",
  Supabase: "Managed PostgreSQL, auth, and storage.",
  WebSockets: "Bidirectional real-time chat and live state updates.",
  git: "Daily branching, clean commits, and history hygiene.",
  Claude: "Architecture exploration, refactoring, and code review.",
  ChatGPT: "Quick research, edge-case checks, and brainstorming.",
  Cursor: "Primary AI-assisted code editor.",
  Gemini: "Multimodal prototyping and assistant fallback model.",
  Notion: "Project specs, task tracking, and study notes.",
};

const PORTFOLIO_RUNTIME = [
  { name: "Next.js 16", detail: "App Router · Turbopack · ImageResponse OG" },
  { name: "React 19", detail: "Server Components + targeted Client Islands" },
  {
    name: "Tailwind CSS 4",
    detail: "Custom theme tokens & dark/light surfaces",
  },
  {
    name: "Motion + StateGlyph",
    detail: "Spring transitions & stateful icons",
  },
  { name: "Cloudflare Workers AI", detail: "SQLite Durable Object + RAG chat" },
  {
    name: "Spotify + PostHog",
    detail: "Live track telemetry & proxied insights",
  },
];

/** Interactive searchable stack & portfolio architecture explorer for /uses. */
export default function UsesInteractive({ categories }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const reducedMotion = useReducedMotion();

  const tabNames = ["All", ...categories.map((cat) => cat.title)];
  const term = query.trim().toLowerCase();

  const visibleCategories = categories
    .filter((cat) => activeCategory === "All" || cat.title === activeCategory)
    .map((cat) => ({
      ...cat,
      skills: cat.skills.filter((skill) => {
        if (!term) return true;
        const note = ROLE_NOTES[skill.name] ?? "";
        return `${skill.name} ${cat.title} ${note}`
          .toLowerCase()
          .includes(term);
      }),
    }))
    .filter((cat) => cat.skills.length > 0);

  async function copyItem(name) {
    try {
      await navigator.clipboard.writeText(
        `${name} — ${ROLE_NOTES[name] ?? "Part of Kamal's engineering stack"}`,
      );
      setCopiedId(name);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === name ? null : prev));
      }, 1500);
    } catch {
      // Clipboard blocked in restricted browser contexts.
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Filter stack categories"
        >
          {tabNames.map((name) => {
            const selected = activeCategory === name;
            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveCategory(name)}
                className={`ui-press relative cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors [font-family:var(--font-geist-mono)] ${
                  selected
                    ? "border-foreground/30 text-foreground"
                    : "border-border bg-card/60 text-muted-foreground hover:border-border-strong hover:text-foreground"
                }`}
              >
                {selected && (
                  <motion.span
                    aria-hidden="true"
                    layoutId="uses-category-pill"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 380, damping: 30 }
                    }
                    className="pointer-events-none absolute inset-0 rounded-full bg-card"
                  />
                )}
                <span className="relative z-10">{name}</span>
              </button>
            );
          })}
        </div>

        <label className="relative block w-full min-[560px]:w-56">
          <Search
            size={13}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter tools..."
            aria-label="Filter tools and stack"
            className="w-full rounded-xl border border-border bg-card py-1.5 pr-8 pl-8 text-xs text-foreground placeholder:text-muted-foreground/75 focus:border-border-strong focus:outline-none [font-family:var(--font-geist-mono)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear filter"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={12} />
            </button>
          )}
        </label>
      </div>

      <AnimatePresence mode="popLayout">
        {visibleCategories.length === 0 ? (
          <motion.p
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-[15px] border border-border bg-card p-6 text-center text-sm text-muted-foreground"
          >
            No matching tools for &ldquo;{query}&rdquo;.
          </motion.p>
        ) : (
          <div className="space-y-8">
            {visibleCategories.map((category) => (
              <section key={category.title}>
                <h2 className="mb-3 text-[12px] tracking-[.12em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
                  {category.title} · {category.skills.length}
                </h2>
                <div className="grid grid-cols-2 gap-3 max-[600px]:grid-cols-1">
                  {category.skills.map((skill) => {
                    const isCopied = copiedId === skill.name;
                    return (
                      <button
                        key={skill.name}
                        type="button"
                        onClick={() => void copyItem(skill.name)}
                        className="group relative flex cursor-pointer items-start gap-3 overflow-hidden rounded-[15px] border border-border bg-card p-4 text-left transition-colors hover:border-border-strong"
                      >
                        <CardSpotlight />
                        <span className="relative z-20 flex size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground">
                          {skill.icon}
                        </span>
                        <span className="relative z-20 min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {skill.name}
                            </span>
                            <CopyStateIcon
                              state={isCopied ? "copied" : "idle"}
                              size={13}
                              className="shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                            />
                          </span>
                          <span className="mt-1 block text-xs leading-[1.55] text-muted-foreground">
                            {ROLE_NOTES[skill.name] ??
                              `Used across ${category.title.toLowerCase()} builds.`}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </AnimatePresence>

      <section className="rounded-[15px] border border-border bg-card p-5">
        <p className="text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
          Architecture
        </p>
        <h2 className="mt-1 text-base font-medium tracking-[-0.02em]">
          What powers this portfolio
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-2.5 max-[600px]:grid-cols-1">
          {PORTFOLIO_RUNTIME.map((item) => (
            <div
              key={item.name}
              className="rounded-xl border border-border/75 bg-background/60 px-3.5 py-2.5"
            >
              <p className="text-xs font-medium text-foreground [font-family:var(--font-geist-mono)]">
                {item.name}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

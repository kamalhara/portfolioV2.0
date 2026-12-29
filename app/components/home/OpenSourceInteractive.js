"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SiAppwrite, SiJavascript } from "react-icons/si";
import {
  ArrowUpRight,
  ChevronDown,
  GitMerge,
  Layers,
  Star,
} from "lucide-react";
import {
  formatDiffCount,
  formatMergedDate,
  formatStarCount,
} from "@/app/lib/openSource";

function RepoIcon({ nameWithOwner }) {
  if (nameWithOwner === "appwrite/appwrite") {
    return <SiAppwrite size={17} aria-hidden="true" />;
  }
  if (nameWithOwner === "js-org/js.org") {
    return (
      <SiJavascript size={16} className="rounded-[2px]" aria-hidden="true" />
    );
  }
  return <Layers size={17} strokeWidth={1.75} aria-hidden="true" />;
}

export default function OpenSourceInteractive({
  profile,
  repos,
  pullRequests,
}) {
  const reducedMotion = useReducedMotion();
  const baseId = useId();
  const [openRepo, setOpenRepo] = useState(repos[0]?.nameWithOwner ?? null);

  return (
    <div className="space-y-1.5">
      {repos.map((repo) => {
        const repoPrs = pullRequests.filter(
          (pr) => pr.repo === repo.nameWithOwner,
        );
        const isOpen = openRepo === repo.nameWithOwner;
        const panelId = `${baseId}-${repo.owner}-${repo.name}`;
        const isMaintained = repo.scope === "maintained";
        const badgeLabel = isMaintained
          ? repo.latestVersion
            ? `v${repo.latestVersion}`
            : "Maintainer"
          : `${repoPrs.length} ${repoPrs.length === 1 ? "PR" : "PRs"}`;

        return (
          <div
            key={repo.nameWithOwner}
            className={`-mx-3 rounded-2xl border px-3 py-2.5 transition-colors duration-200 ${
              isOpen
                ? "border-border bg-card/65"
                : "border-transparent hover:border-border/70 hover:bg-card/40"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() =>
                setOpenRepo((prev) =>
                  prev === repo.nameWithOwner ? null : repo.nameWithOwner,
                )
              }
              className="group flex w-full cursor-pointer items-start gap-3.5 text-left max-[480px]:gap-3"
            >
              <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground/85 transition-colors group-hover:border-border-strong group-hover:text-foreground">
                <RepoIcon nameWithOwner={repo.nameWithOwner} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-[14.5px] leading-[1.35] font-medium tracking-[-0.02em] text-foreground">
                    {repo.nameWithOwner}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[11.5px] text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]">
                    <Star
                      size={10.5}
                      aria-hidden="true"
                      className="opacity-70"
                    />
                    {formatStarCount(repo.stars)}
                  </span>
                </span>

                <span className="mt-0.5 block text-[13px] leading-[1.5] text-muted-foreground">
                  {repo.contributionSummary ?? repo.description}
                </span>
              </span>

              <span className="mt-0.5 inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[12px] text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)] max-[480px]:text-[11px]">
                <span className="max-[420px]:hidden">{badgeLabel}</span>
                <motion.span
                  aria-hidden="true"
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 320, damping: 26 }
                  }
                  className="inline-flex items-center justify-center"
                >
                  <ChevronDown size={14.5} />
                </motion.span>
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  initial={
                    reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                  }
                  animate={
                    reducedMotion
                      ? { opacity: 1 }
                      : { height: "auto", opacity: 1 }
                  }
                  exit={
                    reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : {
                          height: {
                            type: "spring",
                            stiffness: 280,
                            damping: 28,
                          },
                          opacity: { duration: 0.18 },
                        }
                  }
                  className="overflow-hidden"
                >
                  <div className="mt-3 ml-13.5 border-t border-border/70 pt-1 max-[480px]:ml-0">
                    <ul className="divide-y divide-border/50">
                      {repoPrs.map((pr) => (
                        <li key={pr.id} className="py-3">
                          <a
                            href={pr.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-ph-capture-attribute-action="oss-pr-open"
                            data-ph-capture-attribute-pr={pr.id}
                            className="group/pr block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <div className="flex items-start gap-2.5">
                              <GitMerge
                                size={13}
                                aria-hidden="true"
                                className="mt-1 shrink-0 text-[#7c3aed]/85 dark:text-[#a78bfa]/90"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-[13.5px] leading-[1.45] font-medium tracking-[-0.01em] text-foreground/95 transition-colors group-hover/pr:text-foreground group-hover/pr:underline group-hover/pr:underline-offset-4">
                                    {pr.title}
                                  </span>
                                  <ArrowUpRight
                                    size={13}
                                    aria-hidden="true"
                                    className="mt-0.75 shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover/pr:translate-x-0.5 group-hover/pr:-translate-y-0.5 group-hover/pr:text-foreground"
                                  />
                                </div>

                                <p className="mt-1 max-w-145 text-[12.5px] leading-[1.55] text-muted-foreground">
                                  {pr.summary}
                                </p>

                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground/85 tabular-nums [font-family:var(--font-geist-mono)]">
                                  <span className="whitespace-nowrap">
                                    #{pr.number}
                                  </span>
                                  <span className="whitespace-nowrap">
                                    {formatMergedDate(pr.mergedAt)}
                                  </span>
                                  <span className="whitespace-nowrap">
                                    +{formatDiffCount(pr.additions)} −
                                    {formatDiffCount(pr.deletions)}
                                  </span>
                                  <span className="whitespace-nowrap">
                                    {pr.changedFiles}{" "}
                                    {pr.changedFiles === 1 ? "file" : "files"}
                                  </span>
                                  {pr.mergedBy &&
                                    pr.mergedBy !== profile.username && (
                                      <span className="whitespace-nowrap">
                                        merged by @{pr.mergedBy}
                                      </span>
                                    )}
                                </div>
                              </div>
                            </div>
                          </a>

                          {pr.fixesIssue && (
                            <div className="mt-1.5 pl-5.5 text-[11px] [font-family:var(--font-geist-mono)]">
                              <a
                                href={pr.fixesIssue.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-muted-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:text-foreground"
                              >
                                Fixes #{pr.fixesIssue.number}
                                <ArrowUpRight size={10} aria-hidden="true" />
                              </a>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/50 pt-2.5 pb-1 text-[11.5px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-ph-capture-attribute-action="oss-repo-open"
                        data-ph-capture-attribute-repo={repo.nameWithOwner}
                        className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                      >
                        {repo.nameWithOwner}
                        <ArrowUpRight size={11} aria-hidden="true" />
                      </a>

                      <span className="opacity-75">{repo.language}</span>

                      {repo.license && (
                        <span className="opacity-75">{repo.license}</span>
                      )}

                      {repo.projectSlug && (
                        <Link
                          href={`/project/${repo.projectSlug}`}
                          className="underline decoration-border-strong underline-offset-4 transition-colors hover:text-foreground"
                        >
                          Case study
                        </Link>
                      )}

                      {repo.homepage && isMaintained && (
                        <a
                          href={repo.homepage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                        >
                          Docs
                          <ArrowUpRight size={11} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

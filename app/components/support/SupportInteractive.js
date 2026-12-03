"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookmarkStateIcon,
  CopyStateIcon,
  LikeStateIcon,
  SendStateIcon,
} from "@stateglyph/react";
import { ArrowUpRight, Mail } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import CardSpotlight from "@/app/components/ui/CardSpotlight";
import LinkPreview from "@/app/components/ui/LinkPreview";
import { contactOpenEvent } from "@/app/lib/contactEvents";

const REPOS = [
  {
    name: "StateGlyph",
    slug: "stateglyph",
    summary: "Typed, accessible state-icon system and CLI for React.",
    href: "https://github.com/kamalhara/StateGlyph",
  },
  {
    name: "Spotus",
    slug: "spotus",
    summary: "Location-aware mobile conversations with Expo & Socket.IO.",
    href: "https://github.com/kamalhara/spotus",
  },
  {
    name: "Productify",
    slug: "productify",
    summary: "Full-stack maker product directory on Next.js & PostgreSQL.",
    href: "https://github.com/kamalhara/productify",
  },
];

const SHARE_SNIPPETS = [
  { id: "npm", label: "Install React icons", code: "npm i @stateglyph/react" },
  {
    id: "cli",
    label: "Copy-and-own CLI",
    code: "npx @stateglyph/cli add save",
  },
  { id: "site", label: "Portfolio link", code: "https://kamalhara.me" },
];

/** Interactive open-source & collaboration support view for /support. */
export default function SupportInteractive({ portfolio }) {
  const [likedRepos, setLikedRepos] = useState({});
  const [savedRepos, setSavedRepos] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  async function copyCommand(id, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch {
      // Clipboard blocked in restricted browser contexts.
    }
  }

  function openQuickNote(event) {
    window.dispatchEvent(
      new CustomEvent(contactOpenEvent, {
        detail: { trigger: event.currentTarget },
      }),
    );
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[15px] border border-border bg-card p-6">
        <CardSpotlight />
        <div className="relative z-20 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-130">
            <p className="text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
              Open source · Work · Referrals
            </p>
            <h2 className="mt-1.5 text-xl font-medium tracking-[-0.03em]">
              Ways to support my work
            </h2>
            <p className="mt-2 text-sm leading-[1.7] text-muted-foreground">
              The biggest support is trying{" "}
              <Link
                href="/project/stateglyph"
                className="text-foreground underline underline-offset-4"
              >
                StateGlyph
              </Link>{" "}
              in a real React project, starring a repository on GitHub, or
              reaching out if your team needs a full-stack or mobile engineer.
            </p>
          </div>
          <button
            type="button"
            onClick={openQuickNote}
            className="project-action project-action-primary cursor-pointer"
          >
            <SendStateIcon state="idle" size={14} />
            Send a note
          </button>
        </div>

        <div className="relative z-20 mt-6 grid grid-cols-3 gap-2.5 max-[640px]:grid-cols-1">
          {SHARE_SNIPPETS.map((snippet) => {
            const isCopied = copiedId === snippet.id;
            return (
              <button
                key={snippet.id}
                type="button"
                onClick={() => void copyCommand(snippet.id, snippet.code)}
                className="ui-press flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-background/70 px-3 py-2.5 text-left transition-colors hover:border-border-strong"
              >
                <span className="min-w-0">
                  <span className="block text-[10px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                    {snippet.label}
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-medium text-foreground [font-family:var(--font-geist-mono)]">
                    {snippet.code}
                  </span>
                </span>
                <CopyStateIcon
                  state={isCopied ? "copied" : "idle"}
                  size={14}
                  className="shrink-0 text-muted-foreground"
                />
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="support-repos-heading">
        <h2
          id="support-repos-heading"
          className="mb-4 text-[15.7px] font-medium tracking-[-0.025em]"
        >
          Star or explore on GitHub
        </h2>
        <div className="grid grid-cols-3 gap-3 max-[680px]:grid-cols-1">
          {REPOS.map((repo) => {
            const isLiked = Boolean(likedRepos[repo.slug]);
            const isSaved = Boolean(savedRepos[repo.slug]);
            return (
              <div
                key={repo.slug}
                className="relative flex flex-col justify-between overflow-hidden rounded-[15px] border border-border bg-card p-4 transition-colors hover:border-border-strong"
              >
                <CardSpotlight />
                <div className="relative z-20">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/project/${repo.slug}`}
                      className="text-sm font-medium text-foreground hover:underline hover:underline-offset-4"
                    >
                      {repo.name}
                    </Link>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Like ${repo.name}`}
                        aria-pressed={isLiked}
                        onClick={() =>
                          setLikedRepos((prev) => ({
                            ...prev,
                            [repo.slug]: !prev[repo.slug],
                          }))
                        }
                        className="ui-press inline-flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-background/70 text-foreground"
                      >
                        <LikeStateIcon
                          state={isLiked ? "liked" : "unliked"}
                          size={13}
                        />
                      </button>
                      <button
                        type="button"
                        aria-label={`Bookmark ${repo.name}`}
                        aria-pressed={isSaved}
                        onClick={() =>
                          setSavedRepos((prev) => ({
                            ...prev,
                            [repo.slug]: !prev[repo.slug],
                          }))
                        }
                        className="ui-press inline-flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-background/70 text-foreground"
                      >
                        <BookmarkStateIcon
                          state={isSaved ? "bookmarked" : "unbookmarked"}
                          size={13}
                        />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-[1.6] text-muted-foreground">
                    {repo.summary}
                  </p>
                </div>

                <div className="relative z-20 mt-4 border-t border-border/70 pt-3">
                  <LinkPreview
                    title={`github.com/kamalhara/${repo.name}`}
                    handle="Star or fork on GitHub"
                    description={repo.summary}
                    icon={<FaGithub size={12} />}
                    align="left"
                  >
                    <a
                      href={repo.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    >
                      <FaGithub size={12} /> Star on GitHub{" "}
                      <ArrowUpRight size={11} />
                    </a>
                  </LinkPreview>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[15px] border border-border bg-card p-5 text-xs">
        <div className="space-y-1">
          <p className="font-medium text-foreground">
            Hiring or planning a product build?
          </p>
          <p className="text-muted-foreground">
            Direct email at {portfolio.email} or connect on LinkedIn.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LinkPreview
            title="Email"
            handle={portfolio.email}
            description="Open your mail client directly."
            icon={<Mail size={12} />}
          >
            <a href={`mailto:${portfolio.email}`} className="project-action">
              <Mail size={13} /> Email
            </a>
          </LinkPreview>
          <LinkPreview
            title="LinkedIn"
            handle="in/kamalveer-singh"
            description="Connect or message about engineering roles."
            icon={<FaLinkedin size={12} />}
            align="right"
          >
            <a
              href={portfolio.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="project-action"
            >
              <FaLinkedin size={13} /> LinkedIn <ArrowUpRight size={12} />
            </a>
          </LinkPreview>
        </div>
      </section>
    </div>
  );
}

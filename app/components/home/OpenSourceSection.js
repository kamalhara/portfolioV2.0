import { ArrowUpRight } from "lucide-react";
import {
  mergedPullRequests,
  openSourceProfile,
  openSourceRepos,
} from "@/app/data/openSource";
import { formatDiffCount, formatMergedDate } from "@/app/lib/openSource";
import OpenSourceInteractive from "./OpenSourceInteractive";

export default function OpenSourceSection() {
  const { stats } = openSourceProfile;

  return (
    <section
      className="mt-15.5 scroll-mt-8 max-[700px]:mt-14.75"
      id="opensource"
      aria-labelledby="opensource-heading"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          className="text-[15.7px] leading-[1.6] font-medium tracking-[-0.025em]"
          id="opensource-heading"
        >
          Open Source
        </h2>
        <span
          className="text-[11.5px] text-muted-foreground tabular-nums [font-family:var(--font-geist-mono)]"
          title={`${stats.publicCommitsLastYear} public commit contributions across ${stats.repositoriesWithCommits} repositories (${stats.totalContributionsLastYear} total incl. ${stats.restrictedContributionsLastYear} private) · Synced ${formatMergedDate(openSourceProfile.syncedAt)}`}
        >
          {stats.totalMergedPrs} merged PRs ·{" "}
          {formatDiffCount(stats.publicCommitsLastYear)} commits
        </span>
      </div>

      <OpenSourceInteractive
        profile={openSourceProfile}
        repos={openSourceRepos}
        pullRequests={mergedPullRequests}
      />

      <a
        href={`${openSourceProfile.profileUrl}?tab=repositories`}
        target="_blank"
        rel="noopener noreferrer"
        data-ph-capture-attribute-action="oss-repos-index"
        data-ph-capture-attribute-location="opensource"
        className="ui-nudge mt-5 inline-flex items-center gap-1 text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
      >
        more on GitHub
        <ArrowUpRight size={13} aria-hidden="true" />
      </a>
    </section>
  );
}

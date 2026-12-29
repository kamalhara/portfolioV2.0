/** Filters pull requests by scope ("all", "upstream", or "maintained"). */
export function filterPullRequests(pullRequests, scope = "all") {
  if (!Array.isArray(pullRequests)) return [];
  if (scope === "upstream" || scope === "maintained") {
    return pullRequests.filter((pr) => pr.scope === scope);
  }
  return [...pullRequests];
}

/** Counts merged pull requests per scope and aggregates diff totals. */
export function summarizeOpenSource(pullRequests) {
  if (!Array.isArray(pullRequests) || pullRequests.length === 0) {
    return {
      total: 0,
      upstream: 0,
      maintained: 0,
      additions: 0,
      deletions: 0,
      changedFiles: 0,
      commits: 0,
      repoCount: 0,
      repoCounts: {},
    };
  }

  let upstream = 0;
  let maintained = 0;
  let additions = 0;
  let deletions = 0;
  let changedFiles = 0;
  let commits = 0;
  const repoCounts = {};

  for (const pr of pullRequests) {
    if (pr.scope === "upstream") upstream += 1;
    else if (pr.scope === "maintained") maintained += 1;

    additions += Number(pr.additions) || 0;
    deletions += Number(pr.deletions) || 0;
    changedFiles += Number(pr.changedFiles) || 0;
    commits += Number(pr.commits) || 0;

    if (pr.repo) {
      repoCounts[pr.repo] = (repoCounts[pr.repo] ?? 0) + 1;
    }
  }

  return {
    total: pullRequests.length,
    upstream,
    maintained,
    additions,
    deletions,
    changedFiles,
    commits,
    repoCount: Object.keys(repoCounts).length,
    repoCounts,
  };
}

/** Formats star counts concisely (e.g., 59554 -> "59.6k", 3 -> "3"). */
export function formatStarCount(count) {
  const num = Number(count);
  if (!Number.isFinite(num) || num < 0) return "0";
  if (num >= 1000) {
    const scaled = num / 1000;
    const rounded = scaled >= 100 ? Math.round(scaled) : Number(scaled.toFixed(1));
    return `${rounded}k`;
  }
  return String(Math.round(num));
}

/** Formats an ISO timestamp or yyyy-MM-dd date string into a short UTC label. */
export function formatMergedDate(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  const trimmed = value.trim();
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T00:00:00Z`
    : trimmed;
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return trimmed;
  return new Date(parsed).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Formats numeric diff counts with thousands separators. */
export function formatDiffCount(value) {
  const num = Math.max(0, Math.round(Number(value) || 0));
  return new Intl.NumberFormat("en-US").format(num);
}

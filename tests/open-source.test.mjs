import assert from "node:assert/strict";
import test from "node:test";
import {
  mergedPullRequests,
  openSourceProfile,
  openSourceRepos,
} from "../app/data/openSource.js";
import {
  filterPullRequests,
  formatDiffCount,
  formatMergedDate,
  formatStarCount,
  summarizeOpenSource,
} from "../app/lib/openSource.js";

test("open-source snapshot entries are unique, valid, and consistent", () => {
  assert.equal(openSourceProfile.username, "kamalhara");
  assert.match(openSourceProfile.profileUrl, /^https:\/\/github\.com\//);
  assert.match(openSourceProfile.syncedAt, /^\d{4}-\d{2}-\d{2}$/);

  const ids = mergedPullRequests.map((pr) => pr.id);
  const urls = mergedPullRequests.map((pr) => pr.url);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(urls).size, urls.length);

  for (const pr of mergedPullRequests) {
    assert.ok(pr.title);
    assert.ok(pr.summary);
    assert.match(pr.url, /^https:\/\/github\.com\/.+\/pull\/\d+$/);
    assert.ok(Number.isFinite(Date.parse(pr.mergedAt)), pr.id);
    assert.ok(pr.scope === "upstream" || pr.scope === "maintained", pr.id);
    assert.ok(Number.isInteger(pr.additions) && pr.additions >= 0, pr.id);
    assert.ok(Number.isInteger(pr.deletions) && pr.deletions >= 0, pr.id);
    assert.ok(Number.isInteger(pr.changedFiles) && pr.changedFiles >= 1, pr.id);
    assert.ok(Number.isInteger(pr.commits) && pr.commits >= 1, pr.id);
  }

  const repoNames = openSourceRepos.map((repo) => repo.nameWithOwner);
  assert.equal(new Set(repoNames).size, repoNames.length);
  for (const repo of openSourceRepos) {
    assert.match(repo.url, /^https:\/\/github\.com\//);
    assert.ok(Number.isInteger(repo.stars) && repo.stars >= 0);
    assert.ok(repo.language);
  }

  const summary = summarizeOpenSource(mergedPullRequests);
  assert.equal(summary.total, openSourceProfile.stats.totalMergedPrs);
  assert.equal(summary.upstream, openSourceProfile.stats.upstreamMergedPrs);
  for (const repo of openSourceRepos) {
    assert.ok(
      (summary.repoCounts[repo.nameWithOwner] ?? 0) > 0,
      `Expected at least one merged PR for ${repo.nameWithOwner}`,
    );
  }
});

test("open-source filtering, summary aggregation, and formatting helpers work cleanly", () => {
  const upstream = filterPullRequests(mergedPullRequests, "upstream");
  const maintained = filterPullRequests(mergedPullRequests, "maintained");
  const all = filterPullRequests(mergedPullRequests, "all");

  assert.equal(all.length, mergedPullRequests.length);
  assert.equal(upstream.length + maintained.length, all.length);
  assert.ok(upstream.every((pr) => pr.scope === "upstream"));
  assert.ok(maintained.every((pr) => pr.scope === "maintained"));
  assert.deepEqual(filterPullRequests(null, "upstream"), []);

  const upstreamSummary = summarizeOpenSource(upstream);
  assert.equal(upstreamSummary.total, 3);
  assert.equal(upstreamSummary.upstream, 3);
  assert.equal(upstreamSummary.maintained, 0);
  assert.equal(upstreamSummary.repoCounts["appwrite/appwrite"], 2);
  assert.equal(upstreamSummary.repoCounts["js-org/js.org"], 1);

  assert.deepEqual(summarizeOpenSource([]), {
    total: 0,
    upstream: 0,
    maintained: 0,
    additions: 0,
    deletions: 0,
    changedFiles: 0,
    commits: 0,
    repoCount: 0,
    repoCounts: {},
  });

  assert.equal(formatStarCount(59554), "59.6k");
  assert.equal(formatStarCount(5938), "5.9k");
  assert.equal(formatStarCount(3), "3");
  assert.equal(formatStarCount(-5), "0");
  assert.equal(formatMergedDate("2026-12-29T06:10:20Z"), "Dec 29, 2026");
  assert.equal(formatMergedDate("2026-12-29"), "Dec 29, 2026");
  assert.equal(formatDiffCount(5157), "5,157");
});

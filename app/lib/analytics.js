const LOCAL_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\.0\.0\.1$/,
  /^\[?::1\]?$/,
  /^0\.0\.0\.0$/,
  /\.local$/i,
  /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
  /^192\.168\.\d{1,3}\.\d{1,3}$/,
  /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/,
];

/** Returns true when analytics should treat the hostname as local dev/preview. */
export function isLocalAnalyticsHost(hostname) {
  if (typeof hostname !== "string") return true;
  const normalized = hostname.trim().toLowerCase();
  if (!normalized) return true;
  return LOCAL_HOST_PATTERNS.some((pattern) => pattern.test(normalized));
}

/** Enables PostHog only in production builds running on a non-local host with a key. */
export function shouldEnableAnalytics({ env, hostname, key }) {
  if (env !== "production") return false;
  if (typeof key !== "string" || !key.trim()) return false;
  return !isLocalAnalyticsHost(hostname);
}

/** Resolves PostHog US or EU Cloud ingestion, static asset, and UI origins. */
export function getPostHogEndpoints(region) {
  const isEu =
    typeof region === "string" && region.trim().toLowerCase() === "eu";
  return isEu
    ? {
        ingestOrigin: "https://eu.i.posthog.com",
        assetsOrigin: "https://eu-assets.i.posthog.com",
        uiOrigin: "https://eu.posthog.com",
      }
    : {
        ingestOrigin: "https://us.i.posthog.com",
        assetsOrigin: "https://us-assets.i.posthog.com",
        uiOrigin: "https://us.posthog.com",
      };
}

/** Builds the PostHog client initialization options for Next.js App Router. */
export function getPostHogConfig({ host, region } = {}) {
  const { uiOrigin } = getPostHogEndpoints(region);
  const apiHost =
    typeof host === "string" && host.trim() ? host.trim() : "/ingest";

  return {
    api_host: apiHost,
    ui_host: uiOrigin,
    defaults: "2026-08-30",
    capture_pageview: "history_change",
    capture_pageleave: true,
    person_profiles: "identified_only",
  };
}

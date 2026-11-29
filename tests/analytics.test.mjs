import assert from "node:assert/strict";
import test from "node:test";
import {
  getPostHogConfig,
  getPostHogEndpoints,
  isLocalAnalyticsHost,
  shouldEnableAnalytics,
} from "../app/lib/analytics.js";

test("detects local and private network hostnames", () => {
  for (const hostname of [
    "",
    null,
    undefined,
    "localhost",
    "LOCALHOST",
    "127.0.0.1",
    "::1",
    "[::1]",
    "0.0.0.0",
    "macbook.local",
    "192.168.1.75",
    "10.0.0.5",
    "172.16.0.12",
  ]) {
    assert.equal(isLocalAnalyticsHost(hostname), true, String(hostname));
  }

  for (const hostname of ["kamalhara.me", "www.kamalhara.me", "172.32.0.1"]) {
    assert.equal(isLocalAnalyticsHost(hostname), false, hostname);
  }
});

test("enables analytics only in production on a public host with a key", () => {
  assert.equal(
    shouldEnableAnalytics({
      env: "development",
      hostname: "kamalhara.me",
      key: "phc_test_key",
    }),
    false,
  );
  assert.equal(
    shouldEnableAnalytics({
      env: "production",
      hostname: "localhost",
      key: "phc_test_key",
    }),
    false,
  );
  assert.equal(
    shouldEnableAnalytics({
      env: "production",
      hostname: "192.168.1.75",
      key: "phc_test_key",
    }),
    false,
  );
  assert.equal(
    shouldEnableAnalytics({
      env: "production",
      hostname: "kamalhara.me",
      key: "   ",
    }),
    false,
  );
  assert.equal(
    shouldEnableAnalytics({
      env: "production",
      hostname: "kamalhara.me",
      key: "phc_test_key",
    }),
    true,
  );
});

test("builds US and EU PostHog endpoints and App Router config", () => {
  assert.deepEqual(getPostHogEndpoints(), {
    ingestOrigin: "https://us.i.posthog.com",
    assetsOrigin: "https://us-assets.i.posthog.com",
    uiOrigin: "https://us.posthog.com",
  });
  assert.deepEqual(getPostHogEndpoints("EU"), {
    ingestOrigin: "https://eu.i.posthog.com",
    assetsOrigin: "https://eu-assets.i.posthog.com",
    uiOrigin: "https://eu.posthog.com",
  });

  assert.deepEqual(getPostHogConfig(), {
    api_host: "/ingest",
    ui_host: "https://us.posthog.com",
    defaults: "2026-08-30",
    capture_pageview: "history_change",
    capture_pageleave: true,
    person_profiles: "identified_only",
  });
});

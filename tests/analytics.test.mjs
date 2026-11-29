import assert from "node:assert/strict";
import test from "node:test";
import {
  getPostHogConfig,
  getPostHogEndpoints,
  isLocalAnalyticsHost,
  shouldEnableAnalytics,
} from "../app/lib/analytics.js";
import {
  createAnalyticsSessionToken,
  isAnalyticsPasscodeRequired,
  isAuthorizedAnalyticsRequest,
  verifyAnalyticsPasscode,
  verifyAnalyticsSessionToken,
} from "../app/lib/analyticsAuth.js";
import {
  mapRowsToObjects,
  parseAnalyticsEnv,
  resolveAnalyticsRange,
} from "../app/lib/posthogApi.js";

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

test("analytics passcode and signed session tokens enforce access control", () => {
  assert.equal(
    isAnalyticsPasscodeRequired({ passcode: "", nodeEnv: "development" }),
    false,
  );
  assert.equal(
    isAnalyticsPasscodeRequired({ passcode: "", nodeEnv: "production" }),
    true,
  );
  assert.equal(
    isAnalyticsPasscodeRequired({ passcode: "secret", nodeEnv: "development" }),
    true,
  );

  assert.equal(verifyAnalyticsPasscode("my-pass", "my-pass"), true);
  assert.equal(verifyAnalyticsPasscode("wrong", "my-pass"), false);
  assert.equal(verifyAnalyticsPasscode("my-pass", ""), false);

  const now = 1_700_000_000_000;
  const token = createAnalyticsSessionToken({
    passcode: "my-pass",
    apiKey: "phx_key",
    now,
  });

  assert.equal(
    verifyAnalyticsSessionToken(token, {
      passcode: "my-pass",
      apiKey: "phx_key",
      now: now + 1000,
    }),
    true,
  );
  assert.equal(
    verifyAnalyticsSessionToken(`${token}tampered`, {
      passcode: "my-pass",
      apiKey: "phx_key",
      now: now + 1000,
    }),
    false,
  );
  assert.equal(
    verifyAnalyticsSessionToken(token, {
      passcode: "my-pass",
      apiKey: "phx_key",
      now: now + 8 * 24 * 60 * 60 * 1000,
    }),
    false,
  );

  assert.equal(
    isAuthorizedAnalyticsRequest({
      cookieValue: undefined,
      passcode: "",
      apiKey: "",
      nodeEnv: "development",
    }),
    true,
  );
  assert.equal(
    isAuthorizedAnalyticsRequest({
      cookieValue: undefined,
      passcode: "",
      apiKey: "",
      nodeEnv: "production",
    }),
    false,
  );
  assert.equal(
    isAuthorizedAnalyticsRequest({
      cookieValue: token,
      passcode: "my-pass",
      apiKey: "phx_key",
      nodeEnv: "production",
      now: now + 1000,
    }),
    true,
  );
});

test("posthog query helpers normalize ranges, env vars, and tabular rows", () => {
  assert.equal(resolveAnalyticsRange("7d").intervalSql, "7 DAY");
  assert.equal(resolveAnalyticsRange("24h").bucketUnit, "hour");
  assert.equal(resolveAnalyticsRange("invalid; DROP TABLE").id, "30d");

  assert.deepEqual(parseAnalyticsEnv({}), {
    configured: false,
    apiKey: "",
    projectId: "",
    region: "us",
    uiOrigin: "https://us.posthog.com",
    missing: ["POSTHOG_PERSONAL_API_KEY", "POSTHOG_PROJECT_ID"],
  });
  assert.deepEqual(
    parseAnalyticsEnv({
      POSTHOG_PERSONAL_API_KEY: "phx_secret",
      POSTHOG_PROJECT_ID: "12345",
      NEXT_PUBLIC_POSTHOG_REGION: "eu",
    }),
    {
      configured: true,
      apiKey: "phx_secret",
      projectId: "12345",
      region: "eu",
      uiOrigin: "https://eu.posthog.com",
      missing: [],
    },
  );

  assert.deepEqual(
    mapRowsToObjects(
      ["path", "views"],
      [
        ["/", 42],
        ["/project", 12],
      ],
    ),
    [
      { path: "/", views: 42 },
      { path: "/project", views: 12 },
    ],
  );
});

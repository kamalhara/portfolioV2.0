import assert from "node:assert/strict";
import test from "node:test";
import {
  getPostHogConfig,
  getPostHogEndpoints,
  isLocalAnalyticsHost,
  shouldEnableAnalytics,
} from "../app/lib/analytics.js";
import {
  checkAuthRateLimit,
  clearAuthRateLimit,
  createAnalyticsGateToken,
  createAnalyticsSessionToken,
  hasAnalyticsGateAccess,
  isAnalyticsPasscodeRequired,
  isAuthorizedAnalyticsRequest,
  isIpAllowed,
  recordAuthFailure,
  verifyAnalyticsGateToken,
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

test("analytics auth fails closed, binds user-agent, enforces stealth gate and IP allowlist", () => {
  assert.equal(isAnalyticsPasscodeRequired(), true);
  assert.equal(verifyAnalyticsPasscode("my-pass", "my-pass"), true);
  assert.equal(verifyAnalyticsPasscode("wrong", "my-pass"), false);
  assert.equal(verifyAnalyticsPasscode("my-pass", ""), false);

  const now = 1_700_000_000_000;
  const ua = "Mozilla/5.0 (Macintosh)";
  const token = createAnalyticsSessionToken({
    passcode: "my-pass",
    apiKey: "phx_key",
    accessKey: "secret-gate",
    userAgent: ua,
    now,
  });

  assert.equal(
    verifyAnalyticsSessionToken(token, {
      passcode: "my-pass",
      apiKey: "phx_key",
      accessKey: "secret-gate",
      userAgent: ua,
      now: now + 1000,
    }),
    true,
  );
  assert.equal(
    verifyAnalyticsSessionToken(token, {
      passcode: "my-pass",
      apiKey: "phx_key",
      accessKey: "secret-gate",
      userAgent: "curl/8.0",
      now: now + 1000,
    }),
    false,
  );
  assert.equal(
    verifyAnalyticsSessionToken(`${token}tampered`, {
      passcode: "my-pass",
      apiKey: "phx_key",
      accessKey: "secret-gate",
      userAgent: ua,
      now: now + 1000,
    }),
    false,
  );
  assert.equal(
    verifyAnalyticsSessionToken(token, {
      passcode: "my-pass",
      apiKey: "phx_key",
      accessKey: "secret-gate",
      userAgent: ua,
      now: now + 13 * 60 * 60 * 1000,
    }),
    false,
  );

  // Fails closed whenever ANALYTICS_PASSCODE is absent, even locally.
  assert.equal(
    isAuthorizedAnalyticsRequest({
      cookieValue: token,
      passcode: "",
      apiKey: "phx_key",
      userAgent: ua,
    }),
    false,
  );
  assert.equal(
    isAuthorizedAnalyticsRequest({
      cookieValue: token,
      passcode: "my-pass",
      apiKey: "phx_key",
      accessKey: "secret-gate",
      userAgent: ua,
      now: now + 1000,
    }),
    true,
  );

  // Gate token checks when ANALYTICS_ACCESS_KEY is configured.
  const gateToken = createAnalyticsGateToken({
    accessKey: "secret-gate",
    passcode: "my-pass",
    apiKey: "phx_key",
    userAgent: ua,
    now,
  });
  assert.equal(
    verifyAnalyticsGateToken(gateToken, {
      accessKey: "secret-gate",
      passcode: "my-pass",
      apiKey: "phx_key",
      userAgent: ua,
      now: now + 1000,
    }),
    true,
  );
  assert.equal(
    hasAnalyticsGateAccess({
      gateCookieValue: undefined,
      sessionCookieValue: undefined,
      accessKey: "secret-gate",
      passcode: "my-pass",
      apiKey: "phx_key",
      userAgent: ua,
      now: now + 1000,
    }),
    false,
  );
  assert.equal(
    hasAnalyticsGateAccess({
      gateCookieValue: gateToken,
      sessionCookieValue: undefined,
      accessKey: "secret-gate",
      passcode: "my-pass",
      apiKey: "phx_key",
      userAgent: ua,
      now: now + 1000,
    }),
    true,
  );

  // IP allowlist checks.
  assert.equal(isIpAllowed("1.2.3.4", ""), true);
  assert.equal(isIpAllowed("1.2.3.4", "1.2.3.4, 5.6.7.8"), true);
  assert.equal(isIpAllowed("9.9.9.9", "1.2.3.4, 5.6.7.8"), false);
});

test("rate limits repeated failed login attempts and clears on success", () => {
  const ip = "203.0.113.10";
  const now = 1_700_000_000_000;
  clearAuthRateLimit(ip);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal(checkAuthRateLimit(ip, now + attempt * 1000).limited, false);
    recordAuthFailure(ip, now + attempt * 1000);
  }

  const blocked = checkAuthRateLimit(ip, now + 6000);
  assert.equal(blocked.limited, true);
  assert.ok(blocked.retryAfterSeconds > 0);

  clearAuthRateLimit(ip);
  assert.equal(checkAuthRateLimit(ip, now + 7000).limited, false);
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

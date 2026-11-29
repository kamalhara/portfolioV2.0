import { getPostHogEndpoints } from "./analytics.js";

const RANGE_OPTIONS = {
  "24h": { id: "24h", label: "24h", intervalSql: "1 DAY", bucketUnit: "hour" },
  "7d": { id: "7d", label: "7d", intervalSql: "7 DAY", bucketUnit: "day" },
  "30d": { id: "30d", label: "30d", intervalSql: "30 DAY", bucketUnit: "day" },
  "90d": { id: "90d", label: "90d", intervalSql: "90 DAY", bucketUnit: "day" },
  "365d": {
    id: "365d",
    label: "1y",
    intervalSql: "365 DAY",
    bucketUnit: "day",
  },
};

export const ANALYTICS_RANGES = Object.values(RANGE_OPTIONS).map(
  ({ id, label }) => ({ id, label }),
);

/** Normalizes a range query parameter to a whitelisted HogQL interval config. */
export function resolveAnalyticsRange(range) {
  if (typeof range === "string" && range in RANGE_OPTIONS) {
    return RANGE_OPTIONS[range];
  }
  return RANGE_OPTIONS["30d"];
}

/** Reads server-side PostHog configuration from environment variables. */
export function parseAnalyticsEnv(env = process.env) {
  const apiKey = env.POSTHOG_PERSONAL_API_KEY?.trim() || "";
  const projectId = env.POSTHOG_PROJECT_ID?.trim() || "";
  const region = env.NEXT_PUBLIC_POSTHOG_REGION?.trim() || "us";
  const { uiOrigin } = getPostHogEndpoints(region);
  const missing = [];
  if (!apiKey) missing.push("POSTHOG_PERSONAL_API_KEY");
  if (!projectId) missing.push("POSTHOG_PROJECT_ID");

  return {
    configured: missing.length === 0,
    apiKey,
    projectId,
    region,
    uiOrigin,
    missing,
  };
}

/** Converts PostHog HogQL columns/results arrays into an array of keyed objects. */
export function mapRowsToObjects(columns, results) {
  if (!Array.isArray(columns) || !Array.isArray(results)) return [];
  return results.map((row) => {
    const entry = {};
    columns.forEach((column, index) => {
      entry[column] = Array.isArray(row) ? row[index] : undefined;
    });
    return entry;
  });
}

async function fetchPostHogJson(config, path, init = {}) {
  const response = await fetch(`${config.uiOrigin}${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    let detail = bodyText;
    try {
      const parsed = JSON.parse(bodyText);
      detail = parsed?.detail || parsed?.error || bodyText;
    } catch {
      // Keep raw response snippet when PostHog returns plain text.
    }
    throw new Error(
      `PostHog API ${response.status}: ${String(detail).slice(0, 180)}`,
    );
  }

  return response.json();
}

async function runHogQL(config, query, name) {
  const payload = await fetchPostHogJson(
    config,
    `/api/projects/${encodeURIComponent(config.projectId)}/query/`,
    {
      method: "POST",
      body: JSON.stringify({
        query: { kind: "HogQLQuery", query },
        name,
      }),
    },
  );
  return mapRowsToObjects(payload.columns, payload.results);
}

function buildQueries(intervalSql, bucketUnit) {
  const bucketExpr =
    bucketUnit === "hour"
      ? "formatDateTime(toStartOfHour(timestamp), '%Y-%m-%d %H:00')"
      : "toString(toDate(timestamp))";

  return {
    overview: `
      SELECT
        uniqExact(person_id) AS visitors,
        countIf(event = '$pageview') AS pageviews,
        countIf(event = '$pageleave') AS pageleaves,
        countIf(event = '$autocapture') AS clicks,
        round(avgIf(toFloat(properties.$prev_pageview_duration), event IN ('$pageview', '$pageleave') AND nullIf(toString(properties.$prev_pageview_duration), '') IS NOT NULL), 1) AS avg_page_seconds
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
    `,
    activeNow: `
      SELECT uniqExact(person_id) AS active_now
      FROM events
      WHERE timestamp >= now() - INTERVAL 5 MINUTE
    `,
    sessionStats: `
      SELECT
        count() AS total_sessions,
        round(avg($session_duration), 1) AS avg_session_seconds,
        round(avg($pageview_count), 1) AS avg_pages_per_session,
        round(if(count() > 0, countIf($pageview_count <= 1) * 100.0 / count(), 0), 1) AS bounce_rate
      FROM sessions
      WHERE $start_timestamp >= now() - INTERVAL ${intervalSql}
    `,
    trend: `
      SELECT
        ${bucketExpr} AS bucket,
        uniqExact(person_id) AS visitors,
        countIf(event = '$pageview') AS pageviews,
        countIf(event = '$autocapture') AS clicks
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
      GROUP BY bucket
      ORDER BY bucket ASC
    `,
    pages: `
      SELECT
        coalesce(nullIf(properties.$pathname, ''), '/') AS path,
        countIf(event = '$pageview') AS views,
        uniqExactIf(person_id, event = '$pageview') AS visitors
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$pageview'
      GROUP BY path
      ORDER BY views DESC
      LIMIT 25
    `,
    pageDurations: `
      SELECT
        coalesce(nullIf(properties.$prev_pageview_pathname, ''), '/') AS path,
        round(avg(toFloat(properties.$prev_pageview_duration)), 1) AS avg_seconds,
        count() AS samples
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event IN ('$pageview', '$pageleave')
        AND nullIf(toString(properties.$prev_pageview_duration), '') IS NOT NULL
      GROUP BY path
    `,
    countries: `
      SELECT
        coalesce(nullIf(properties.$geoip_country_name, ''), 'Unknown') AS country,
        coalesce(nullIf(properties.$geoip_country_code, ''), '') AS code,
        uniqExact(person_id) AS visitors,
        count() AS views
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$pageview'
      GROUP BY country, code
      ORDER BY visitors DESC, views DESC
      LIMIT 15
    `,
    cities: `
      SELECT
        coalesce(nullIf(properties.$geoip_city_name, ''), 'Unknown') AS city,
        coalesce(nullIf(properties.$geoip_country_name, ''), '') AS country,
        uniqExact(person_id) AS visitors,
        count() AS views
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$pageview'
        AND nullIf(properties.$geoip_city_name, '') IS NOT NULL
      GROUP BY city, country
      ORDER BY visitors DESC, views DESC
      LIMIT 15
    `,
    referrers: `
      SELECT
        coalesce(nullIf(properties.$referring_domain, ''), '$direct') AS referrer,
        uniqExact(person_id) AS visitors,
        count() AS views
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$pageview'
      GROUP BY referrer
      ORDER BY visitors DESC, views DESC
      LIMIT 15
    `,
    campaigns: `
      SELECT
        coalesce(
          nullIf(extractURLParameter(properties.$current_url, 'ref'), ''),
          nullIf(properties.utm_source, ''),
          ''
        ) AS source,
        coalesce(nullIf(properties.utm_medium, ''), '') AS medium,
        coalesce(nullIf(properties.utm_campaign, ''), '') AS campaign,
        uniqExact(person_id) AS visitors,
        count() AS views
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$pageview'
        AND (
          nullIf(extractURLParameter(properties.$current_url, 'ref'), '') IS NOT NULL
          OR nullIf(properties.utm_source, '') IS NOT NULL
        )
      GROUP BY source, medium, campaign
      ORDER BY visitors DESC, views DESC
      LIMIT 15
    `,
    channels: `
      SELECT
        coalesce(nullIf($channel_type, ''), 'Direct') AS channel,
        count() AS sessions,
        round(avg($session_duration), 1) AS avg_seconds
      FROM sessions
      WHERE $start_timestamp >= now() - INTERVAL ${intervalSql}
      GROUP BY channel
      ORDER BY sessions DESC
      LIMIT 10
    `,
    browsers: `
      SELECT
        coalesce(nullIf(properties.$browser, ''), 'Unknown') AS name,
        uniqExact(person_id) AS visitors
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$pageview'
      GROUP BY name
      ORDER BY visitors DESC
      LIMIT 10
    `,
    operatingSystems: `
      SELECT
        coalesce(nullIf(properties.$os, ''), 'Unknown') AS name,
        uniqExact(person_id) AS visitors
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$pageview'
      GROUP BY name
      ORDER BY visitors DESC
      LIMIT 10
    `,
    devices: `
      SELECT
        coalesce(nullIf(properties.$device_type, ''), 'Unknown') AS name,
        uniqExact(person_id) AS visitors
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$pageview'
      GROUP BY name
      ORDER BY visitors DESC
      LIMIT 10
    `,
    taggedClicks: `
      SELECT
        coalesce(nullIf(properties.action, ''), 'interaction') AS action,
        coalesce(nullIf(properties.project, ''), '') AS project,
        coalesce(nullIf(properties.platform, ''), '') AS platform,
        coalesce(nullIf(properties.location, ''), '') AS location,
        count() AS clicks,
        uniqExact(person_id) AS visitors
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$autocapture'
        AND nullIf(properties.action, '') IS NOT NULL
      GROUP BY action, project, platform, location
      ORDER BY clicks DESC
      LIMIT 25
    `,
    autocaptureClicks: `
      SELECT
        coalesce(nullIf(properties.$el_text, ''), nullIf(elements_chain_href, ''), '(icon / element)') AS label,
        coalesce(nullIf(elements_chain_href, ''), '') AS href,
        coalesce(nullIf(properties.$pathname, ''), '/') AS path,
        count() AS clicks,
        uniqExact(person_id) AS visitors
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$autocapture'
      GROUP BY label, href, path
      ORDER BY clicks DESC
      LIMIT 25
    `,
    webVitals: `
      SELECT
        round(quantile(0.75)(toFloat(properties.$web_vitals_LCP_value)), 0) AS lcp_ms,
        round(quantile(0.75)(toFloat(properties.$web_vitals_FCP_value)), 0) AS fcp_ms,
        round(quantile(0.75)(toFloat(properties.$web_vitals_INP_value)), 0) AS inp_ms,
        round(quantile(0.75)(toFloat(properties.$web_vitals_CLS_value)), 3) AS cls,
        count() AS samples
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event = '$web_vitals'
    `,
    recentEvents: `
      SELECT
        toString(timestamp) AS timestamp,
        event,
        coalesce(nullIf(properties.$pathname, ''), '/') AS path,
        coalesce(nullIf(properties.$geoip_country_name, ''), '') AS country,
        coalesce(nullIf(properties.$geoip_city_name, ''), '') AS city,
        coalesce(nullIf(properties.$browser, ''), '') AS browser,
        coalesce(nullIf(properties.$device_type, ''), '') AS device,
        coalesce(nullIf(properties.$referring_domain, ''), '') AS referrer,
        coalesce(
          nullIf(properties.action, ''),
          nullIf(properties.$el_text, ''),
          nullIf(elements_chain_href, ''),
          ''
        ) AS target,
        coalesce(nullIf(properties.project, ''), '') AS project,
        coalesce(nullIf(properties.$session_id, ''), '') AS session_id,
        if(nullIf(toString(properties.$prev_pageview_duration), '') IS NOT NULL, round(toFloat(properties.$prev_pageview_duration), 1), NULL) AS prev_seconds
      FROM events
      WHERE timestamp >= now() - INTERVAL ${intervalSql}
        AND event IN ('$pageview', '$pageleave', '$autocapture')
      ORDER BY timestamp DESC
      LIMIT 40
    `,
  };
}

function asNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

/** Fetches PostHog HogQL analytics, Web Vitals, and Session Replay metadata. */
export async function getAnalyticsDashboardData(rangeParam = "30d") {
  const config = parseAnalyticsEnv();
  const range = resolveAnalyticsRange(rangeParam);

  if (!config.configured) {
    return {
      configured: false,
      missing: config.missing,
      range: range.id,
      uiOrigin: config.uiOrigin,
    };
  }

  const queries = buildQueries(range.intervalSql, range.bucketUnit);
  const queryEntries = Object.entries(queries);

  const [queryOutcomes, recordingsOutcome, projectOutcome] = await Promise.all([
    Promise.allSettled(
      queryEntries.map(([name, sql]) => runHogQL(config, sql, name)),
    ),
    fetchPostHogJson(
      config,
      `/api/projects/${encodeURIComponent(config.projectId)}/session_recordings/?limit=20`,
    )
      .then((res) => ({ ok: true, data: res }))
      .catch((error) => ({
        ok: false,
        error: error?.message || "Recordings unavailable",
      })),
    fetchPostHogJson(
      config,
      `/api/projects/${encodeURIComponent(config.projectId)}/`,
    ).catch(() => null),
  ]);

  const dataByName = {};
  const warnings = [];

  queryEntries.forEach(([name], index) => {
    const outcome = queryOutcomes[index];
    if (outcome.status === "fulfilled") {
      dataByName[name] = outcome.value;
    } else {
      dataByName[name] = [];
      warnings.push(`${name}: ${outcome.reason?.message || "Query failed"}`);
    }
  });

  if (!recordingsOutcome.ok) {
    warnings.push(`session_recordings: ${recordingsOutcome.error}`);
  }
  const overviewRow = dataByName.overview[0] ?? {};
  const activeRow = dataByName.activeNow[0] ?? {};
  const sessionRow = dataByName.sessionStats[0] ?? {};
  const vitalsRow = dataByName.webVitals[0] ?? {};

  const durationByPath = new Map(
    (dataByName.pageDurations ?? []).map((row) => [
      row.path,
      {
        avgSeconds: asNumber(row.avg_seconds, null),
        samples: asNumber(row.samples, 0),
      },
    ]),
  );

  const pages = (dataByName.pages ?? []).map((row) => {
    const duration = durationByPath.get(row.path);
    return {
      path: row.path,
      views: asNumber(row.views),
      visitors: asNumber(row.visitors),
      avgSeconds: duration?.avgSeconds ?? null,
    };
  });

  const recordingsRaw = Array.isArray(recordingsOutcome?.data?.results)
    ? recordingsOutcome.data.results
    : [];
  const recordings = recordingsRaw.map((rec) => ({
    id: rec.id,
    duration: asNumber(rec.recording_duration),
    activeSeconds: asNumber(rec.active_seconds),
    clicks: asNumber(rec.click_count),
    keypresses: asNumber(rec.keypress_count),
    startTime: rec.start_time,
    startUrl: rec.start_url || "/",
    viewed: Boolean(rec.viewed),
    personName:
      rec.person?.name || rec.person?.distinct_ids?.[0] || "Anonymous",
    replayUrl: `${config.uiOrigin}/project/${encodeURIComponent(config.projectId)}/replay/${encodeURIComponent(rec.id)}`,
  }));

  const recentEvents = (dataByName.recentEvents ?? []).map((row) => ({
    ...row,
    prevSeconds:
      row.prev_seconds == null ? null : asNumber(row.prev_seconds, null),
    replayUrl: row.session_id
      ? `${config.uiOrigin}/project/${encodeURIComponent(config.projectId)}/replay/${encodeURIComponent(row.session_id)}`
      : null,
  }));

  return {
    configured: true,
    range: range.id,
    rangeLabel: range.label,
    projectName: projectOutcome?.name || `Project ${config.projectId}`,
    posthogDashboardUrl: `${config.uiOrigin}/project/${encodeURIComponent(config.projectId)}`,
    generatedAt: new Date().toISOString(),
    warnings,
    summary: {
      visitors: asNumber(overviewRow.visitors),
      pageviews: asNumber(overviewRow.pageviews),
      pageleaves: asNumber(overviewRow.pageleaves),
      clicks: asNumber(overviewRow.clicks),
      avgPageSeconds: asNumber(overviewRow.avg_page_seconds, null),
      activeNow: asNumber(activeRow.active_now),
      sessions: asNumber(sessionRow.total_sessions),
      avgSessionSeconds: asNumber(sessionRow.avg_session_seconds, null),
      avgPagesPerSession: asNumber(sessionRow.avg_pages_per_session, null),
      bounceRate: asNumber(sessionRow.bounce_rate, null),
    },
    trend: (dataByName.trend ?? []).map((row) => ({
      bucket: row.bucket,
      visitors: asNumber(row.visitors),
      pageviews: asNumber(row.pageviews),
      clicks: asNumber(row.clicks),
    })),
    pages,
    countries: (dataByName.countries ?? []).map((row) => ({
      country: row.country,
      code: row.code,
      visitors: asNumber(row.visitors),
      views: asNumber(row.views),
    })),
    cities: (dataByName.cities ?? []).map((row) => ({
      city: row.city,
      country: row.country,
      visitors: asNumber(row.visitors),
      views: asNumber(row.views),
    })),
    referrers: (dataByName.referrers ?? []).map((row) => ({
      referrer: row.referrer,
      visitors: asNumber(row.visitors),
      views: asNumber(row.views),
    })),
    campaigns: (dataByName.campaigns ?? []).map((row) => ({
      source: row.source,
      medium: row.medium,
      campaign: row.campaign,
      visitors: asNumber(row.visitors),
      views: asNumber(row.views),
    })),
    channels: (dataByName.channels ?? []).map((row) => ({
      channel: row.channel,
      sessions: asNumber(row.sessions),
      avgSeconds: asNumber(row.avg_seconds, null),
    })),
    browsers: (dataByName.browsers ?? []).map((row) => ({
      name: row.name,
      visitors: asNumber(row.visitors),
    })),
    operatingSystems: (dataByName.operatingSystems ?? []).map((row) => ({
      name: row.name,
      visitors: asNumber(row.visitors),
    })),
    devices: (dataByName.devices ?? []).map((row) => ({
      name: row.name,
      visitors: asNumber(row.visitors),
    })),
    taggedClicks: (dataByName.taggedClicks ?? []).map((row) => ({
      action: row.action,
      project: row.project,
      platform: row.platform,
      location: row.location,
      clicks: asNumber(row.clicks),
      visitors: asNumber(row.visitors),
    })),
    autocaptureClicks: (dataByName.autocaptureClicks ?? []).map((row) => ({
      label: row.label,
      href: row.href,
      path: row.path,
      clicks: asNumber(row.clicks),
      visitors: asNumber(row.visitors),
    })),
    webVitals: {
      samples: asNumber(vitalsRow.samples),
      lcpMs: vitalsRow.lcp_ms == null ? null : asNumber(vitalsRow.lcp_ms, null),
      fcpMs: vitalsRow.fcp_ms == null ? null : asNumber(vitalsRow.fcp_ms, null),
      inpMs: vitalsRow.inp_ms == null ? null : asNumber(vitalsRow.inp_ms, null),
      cls: vitalsRow.cls == null ? null : asNumber(vitalsRow.cls, null),
    },
    recordings,
    recentEvents,
  };
}

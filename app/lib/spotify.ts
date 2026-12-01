import crypto from "node:crypto";

export type SpotifyConfig = {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
};

export type NormalizedTrackSeed = {
  title: string;
  artist: string;
  primaryArtist: string;
  album: string | null;
  artwork: string | null;
  spotifyUrl: string;
  isNowPlaying: boolean;
};

type SpotifyImage = { url?: string };
type SpotifyArtist = { name?: string };
type SpotifyTrackItem = {
  type?: string;
  name?: string;
  artists?: SpotifyArtist[];
  album?: { name?: string; images?: SpotifyImage[] };
  external_urls?: { spotify?: string };
};

type SpotifyCurrentlyPlayingResponse = {
  is_playing?: boolean;
  currently_playing_type?: string;
  item?: SpotifyTrackItem | null;
};

type SpotifyRecentlyPlayedResponse = {
  items?: Array<{ track?: SpotifyTrackItem | null }>;
};

let cachedToken: { key: string; token: string; expiresAt: number } | null =
  null;

function secureUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "http:") url.protocol = "https:";
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function tokenCacheKey(config: SpotifyConfig) {
  return crypto
    .createHash("sha256")
    .update(`${config.clientId}:${config.refreshToken}`)
    .digest("hex");
}

/** Reads Spotify OAuth credentials from server environment variables. */
export function parseSpotifyEnv(
  env: Record<string, string | undefined> = process.env,
): { configured: boolean; config: SpotifyConfig | null } {
  const clientId = env.SPOTIFY_CLIENT_ID?.trim() || "";
  const clientSecret = env.SPOTIFY_CLIENT_SECRET?.trim() || "";
  const refreshToken = env.SPOTIFY_REFRESH_TOKEN?.trim() || "";

  if (!clientId || !clientSecret || !refreshToken) {
    return { configured: false, config: null };
  }

  return {
    configured: true,
    config: { clientId, clientSecret, refreshToken },
  };
}

function normalizeSpotifyItem(
  item: SpotifyTrackItem | null | undefined,
  isNowPlaying: boolean,
): NormalizedTrackSeed | null {
  if (!item || (item.type && item.type !== "track")) return null;
  const title = item.name?.trim();
  const artistNames = (item.artists ?? [])
    .map((artist) => artist.name?.trim())
    .filter((name): name is string => Boolean(name));
  const artist = artistNames.join(", ");

  if (!title || !artist) return null;

  return {
    title,
    artist,
    primaryArtist: artistNames[0] ?? artist,
    album: item.album?.name?.trim() || null,
    artwork: secureUrl(item.album?.images?.[0]?.url),
    spotifyUrl:
      secureUrl(item.external_urls?.spotify) ??
      `https://open.spotify.com/search/${encodeURIComponent(`${artist} ${title}`)}`,
    isNowPlaying,
  };
}

/** Extracts normalized track metadata from Spotify's currently-playing payload. */
export function parseSpotifyCurrentlyPlaying(
  payload: SpotifyCurrentlyPlayingResponse | null | undefined,
): NormalizedTrackSeed | null {
  if (!payload?.item) return null;
  if (
    payload.currently_playing_type &&
    payload.currently_playing_type !== "track"
  ) {
    return null;
  }
  return normalizeSpotifyItem(payload.item, Boolean(payload.is_playing));
}

/** Extracts normalized track metadata from Spotify's recently-played payload. */
export function parseSpotifyRecentlyPlayed(
  payload: SpotifyRecentlyPlayedResponse | null | undefined,
): NormalizedTrackSeed | null {
  const track = payload?.items?.[0]?.track;
  return normalizeSpotifyItem(track, false);
}

async function getSpotifyAccessToken(
  config: SpotifyConfig,
  forceRefresh = false,
): Promise<string> {
  const key = tokenCacheKey(config);
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedToken &&
    cachedToken.key === key &&
    cachedToken.expiresAt > now + 60_000
  ) {
    return cachedToken.token;
  }

  const basic = Buffer.from(
    `${config.clientId}:${config.clientSecret}`,
  ).toString("base64");

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: config.refreshToken,
    }).toString(),
  });

  if (!response.ok) {
    throw new Error(`Spotify token exchange failed (${response.status})`);
  }

  const data = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) {
    throw new Error("Spotify token response missing access_token");
  }

  const expiresInMs = Math.max(60, Number(data.expires_in) || 3600) * 1000;
  cachedToken = {
    key,
    token: data.access_token,
    expiresAt: now + expiresInMs,
  };
  return data.access_token;
}

async function spotifyApiGet(url: string, config: SpotifyConfig) {
  let token = await getSpotifyAccessToken(config);
  let response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401) {
    token = await getSpotifyAccessToken(config, true);
    response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  return response;
}

/** Fetches the user's live Spotify track or falls back to the most recent track. */
export async function fetchSpotifyNowPlaying(
  config: SpotifyConfig,
): Promise<NormalizedTrackSeed | null> {
  const currentRes = await spotifyApiGet(
    "https://api.spotify.com/v1/me/player/currently-playing",
    config,
  );

  if (currentRes.status === 200) {
    const payload =
      (await currentRes.json()) as SpotifyCurrentlyPlayingResponse;
    const current = parseSpotifyCurrentlyPlaying(payload);
    if (current) return current;
  } else if (currentRes.status !== 204) {
    throw new Error(`Spotify currently-playing failed (${currentRes.status})`);
  }

  const recentRes = await spotifyApiGet(
    "https://api.spotify.com/v1/me/player/recently-played?limit=1",
    config,
  );
  if (!recentRes.ok) {
    throw new Error(`Spotify recently-played failed (${recentRes.status})`);
  }

  const recentPayload =
    (await recentRes.json()) as SpotifyRecentlyPlayedResponse;
  return parseSpotifyRecentlyPlayed(recentPayload);
}

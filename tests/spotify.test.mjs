import assert from "node:assert/strict";
import test from "node:test";
import {
  parseSpotifyCurrentlyPlaying,
  parseSpotifyEnv,
  parseSpotifyRecentlyPlayed,
} from "../app/lib/spotify.ts";

test("detects configured Spotify credentials", () => {
  assert.deepEqual(parseSpotifyEnv({}), { configured: false, config: null });
  assert.deepEqual(
    parseSpotifyEnv({
      SPOTIFY_CLIENT_ID: "cid",
      SPOTIFY_CLIENT_SECRET: "csec",
      SPOTIFY_REFRESH_TOKEN: "rtok",
    }),
    {
      configured: true,
      config: {
        clientId: "cid",
        clientSecret: "csec",
        refreshToken: "rtok",
      },
    },
  );
});

test("parses currently playing and paused Spotify tracks and skips episodes", () => {
  assert.deepEqual(
    parseSpotifyCurrentlyPlaying({
      is_playing: true,
      currently_playing_type: "track",
      item: {
        type: "track",
        name: "Nights",
        artists: [{ name: "Frank Ocean" }],
        album: {
          name: "Blonde",
          images: [{ url: "http://i.scdn.co/image/cover" }],
        },
        external_urls: { spotify: "https://open.spotify.com/track/123" },
      },
    }),
    {
      title: "Nights",
      artist: "Frank Ocean",
      primaryArtist: "Frank Ocean",
      album: "Blonde",
      artwork: "https://i.scdn.co/image/cover",
      spotifyUrl: "https://open.spotify.com/track/123",
      isNowPlaying: true,
    },
  );

  const paused = parseSpotifyCurrentlyPlaying({
    is_playing: false,
    currently_playing_type: "track",
    item: {
      type: "track",
      name: "Track",
      artists: [{ name: "Artist A" }, { name: "Artist B" }],
    },
  });
  assert.equal(paused?.isNowPlaying, false);
  assert.equal(paused?.primaryArtist, "Artist A");

  assert.equal(
    parseSpotifyCurrentlyPlaying({
      is_playing: true,
      currently_playing_type: "episode",
      item: { type: "episode", name: "Podcast" },
    }),
    null,
  );
});

test("parses recently played fallback as not currently playing", () => {
  const recent = parseSpotifyRecentlyPlayed({
    items: [
      {
        track: {
          type: "track",
          name: "Pink + White",
          artists: [{ name: "Frank Ocean" }],
          album: { name: "Blonde" },
        },
      },
    ],
  });

  assert.equal(recent?.title, "Pink + White");
  assert.equal(recent?.isNowPlaying, false);
});

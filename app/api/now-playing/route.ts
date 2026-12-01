import type { MusicTrack } from "@/app/types/music";
import {
  fetchSpotifyNowPlaying,
  parseSpotifyEnv,
  type NormalizedTrackSeed,
} from "@/app/lib/spotify";

export const dynamic = "force-dynamic";

type LastFmTrack = {
  name?: string;
  artist?: { "#text"?: string };
  album?: { "#text"?: string };
  image?: Array<{ "#text"?: string; size?: string }>;
  url?: string;
  "@attr"?: { nowplaying?: string };
};

type LastFmResponse = {
  error?: number;
  recenttracks?: { track?: LastFmTrack | LastFmTrack[] };
};

type AppleSong = {
  kind?: string;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  trackViewUrl?: string;
  previewUrl?: string;
};

function normalize(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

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

function highResolutionArtwork(value?: string) {
  const artwork = secureUrl(value);
  if (!artwork) return null;

  return artwork.replace(/\/\d+x\d+bb(?=\.[a-z]+(?:\?|$))/i, "/1200x1200bb");
}

function findMatchingSong(
  songs: AppleSong[],
  title: string,
  artist: string,
  album: string | null,
) {
  const titleKey = normalize(title);
  const artistKey = normalize(artist);

  const matches = songs.filter((song) => {
    const songArtist = normalize(song.artistName ?? "");
    const songTitle = normalize(song.trackName ?? "");
    return (
      song.kind === "song" &&
      (songTitle === titleKey || songTitle.startsWith(`${titleKey} feat `)) &&
      songArtist.length > 0 &&
      (songArtist.includes(artistKey) || artistKey.includes(songArtist))
    );
  });

  return (
    matches.find(
      (song) =>
        album && normalize(song.collectionName ?? "") === normalize(album),
    ) ?? matches[0]
  );
}

async function fetchAppleMatch(
  title: string,
  searchArtist: string,
  album: string | null,
) {
  const appleUrl = new URL("https://itunes.apple.com/search");
  appleUrl.search = new URLSearchParams({
    term: `${searchArtist} ${title}`,
    media: "music",
    entity: "song",
    country: "IN",
    limit: "10",
  }).toString();

  try {
    const response = await fetch(appleUrl, { next: { revalidate: 3600 } });
    if (!response.ok) return undefined;
    const data = (await response.json()) as { results?: AppleSong[] };
    return findMatchingSong(data.results ?? [], title, searchArtist, album);
  } catch {
    return undefined;
  }
}

async function fetchLastFmTrack(
  apiKey: string,
  username: string,
): Promise<(NormalizedTrackSeed & { lastFmUrl: string | null }) | null> {
  const lastFmUrl = new URL("https://ws.audioscrobbler.com/2.0/");
  lastFmUrl.search = new URLSearchParams({
    method: "user.getrecenttracks",
    user: username,
    api_key: apiKey,
    format: "json",
    limit: "1",
  }).toString();

  const response = await fetch(lastFmUrl, { next: { revalidate: 10 } });
  if (!response.ok) throw new Error("Last.fm request failed");

  const data = (await response.json()) as LastFmResponse;
  if (data.error) throw new Error("Last.fm API returned an error");

  const tracks = data.recenttracks?.track;
  const track = Array.isArray(tracks) ? tracks[0] : tracks;
  if (!track) return null;

  const title = track.name?.trim();
  const artist = track.artist?.["#text"]?.trim();
  if (!title || !artist) throw new Error("Incomplete track data");

  const lastFmArtwork =
    track.image?.find((image) => image.size === "extralarge")?.["#text"] ||
    track.image?.at(-1)?.["#text"];

  return {
    title,
    artist,
    primaryArtist: artist,
    album: track.album?.["#text"]?.trim() || null,
    artwork: secureUrl(lastFmArtwork),
    spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(`${artist} ${title}`)}`,
    lastFmUrl: secureUrl(track.url),
    isNowPlaying: track["@attr"]?.nowplaying === "true",
  };
}

export async function GET() {
  const spotifyEnv = parseSpotifyEnv(process.env);
  const lastFmKey = process.env.LASTFM_API_KEY?.trim();
  const lastFmUser = process.env.LASTFM_USERNAME?.trim();

  if (!spotifyEnv.configured && (!lastFmKey || !lastFmUser)) {
    return Response.json(
      { error: "Music widget is not configured" },
      { status: 503 },
    );
  }

  let seed: (NormalizedTrackSeed & { lastFmUrl?: string | null }) | null = null;

  if (spotifyEnv.configured && spotifyEnv.config) {
    try {
      seed = await fetchSpotifyNowPlaying(spotifyEnv.config);
    } catch {
      return Response.json({ error: "Unable to load music" }, { status: 502 });
    }
  } else if (lastFmKey && lastFmUser) {
    try {
      seed = await fetchLastFmTrack(lastFmKey, lastFmUser);
    } catch {
      return Response.json({ error: "Unable to load music" }, { status: 502 });
    }
  }

  if (!seed) {
    return Response.json(null, { headers: { "Cache-Control": "no-store" } });
  }

  const appleSong = await fetchAppleMatch(
    seed.title,
    seed.primaryArtist,
    seed.album,
  );

  const musicTrack: MusicTrack = {
    id: [seed.artist, seed.title, seed.album ?? ""].map(normalize).join("|"),
    title: seed.title,
    artist: seed.artist,
    album: appleSong?.collectionName || seed.album,
    artwork: seed.artwork ?? highResolutionArtwork(appleSong?.artworkUrl100),
    appleMusicUrl: secureUrl(appleSong?.trackViewUrl),
    spotifyUrl: seed.spotifyUrl,
    previewUrl: secureUrl(appleSong?.previewUrl),
    lastFmUrl: seed.lastFmUrl ?? null,
    isNowPlaying: seed.isNowPlaying,
  };

  return Response.json(musicTrack, {
    headers: { "Cache-Control": "no-store" },
  });
}

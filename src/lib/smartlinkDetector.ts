/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PlatformKey =
  | "spotify"
  | "appleMusic"
  | "jioSaavn"
  | "youtube"
  | "youtubeMusic"
  | "amazonMusic"
  | "soundCloud"
  | "deezer"
  | "tidal"
  | "wynk"
  | "gaana"
  | "bandcamp"
  | "audiomack"
  | "boomplay"
  | "other";

export interface PlatformMeta {
  key: PlatformKey;
  label: string;
  color: string;
  actionLabel: string;
  placeholder: string;
  primary: boolean;
}

export const PLATFORM_META: Record<PlatformKey, PlatformMeta> = {
  spotify: {
    key: "spotify",
    label: "Spotify",
    color: "#1DB954",
    actionLabel: "Listen",
    placeholder: "https://open.spotify.com/track/...",
    primary: true,
  },
  appleMusic: {
    key: "appleMusic",
    label: "Apple Music",
    color: "#FC3C44",
    actionLabel: "Listen",
    placeholder: "https://music.apple.com/...",
    primary: true,
  },
  jioSaavn: {
    key: "jioSaavn",
    label: "JioSaavn",
    color: "#00D2C4",
    actionLabel: "Play",
    placeholder: "https://www.jiosaavn.com/song/...",
    primary: true,
  },
  youtubeMusic: {
    key: "youtubeMusic",
    label: "YouTube Music",
    color: "#FF3B5C",
    actionLabel: "Listen",
    placeholder: "https://music.youtube.com/watch?v=...",
    primary: false,
  },
  youtube: {
    key: "youtube",
    label: "YouTube",
    color: "#FF0000",
    actionLabel: "Watch",
    placeholder: "https://www.youtube.com/watch?v=...",
    primary: true,
  },
  amazonMusic: {
    key: "amazonMusic",
    label: "Amazon Music",
    color: "#00A8E1",
    actionLabel: "Stream",
    placeholder: "https://music.amazon.in/albums/...",
    primary: false,
  },
  soundCloud: {
    key: "soundCloud",
    label: "SoundCloud",
    color: "#FF5500",
    actionLabel: "Play",
    placeholder: "https://soundcloud.com/...",
    primary: false,
  },
  deezer: {
    key: "deezer",
    label: "Deezer",
    color: "#A238FF",
    actionLabel: "Listen",
    placeholder: "https://www.deezer.com/track/...",
    primary: false,
  },
  tidal: {
    key: "tidal",
    label: "Tidal",
    color: "#38BDF8",
    actionLabel: "Stream",
    placeholder: "https://tidal.com/browse/track/...",
    primary: false,
  },
  wynk: {
    key: "wynk",
    label: "Wynk Music",
    color: "#E11D48",
    actionLabel: "Play",
    placeholder: "https://wynk.in/music/song/...",
    primary: false,
  },
  gaana: {
    key: "gaana",
    label: "Gaana",
    color: "#F97316",
    actionLabel: "Play",
    placeholder: "https://gaana.com/song/...",
    primary: false,
  },
  bandcamp: {
    key: "bandcamp",
    label: "Bandcamp",
    color: "#629AA9",
    actionLabel: "Listen",
    placeholder: "https://artist.bandcamp.com/track/...",
    primary: false,
  },
  audiomack: {
    key: "audiomack",
    label: "Audiomack",
    color: "#FFA200",
    actionLabel: "Play",
    placeholder: "https://audiomack.com/...",
    primary: false,
  },
  boomplay: {
    key: "boomplay",
    label: "Boomplay",
    color: "#10B981",
    actionLabel: "Play",
    placeholder: "https://www.boomplay.com/songs/...",
    primary: false,
  },
  other: {
    key: "other",
    label: "Music Link",
    color: "#A855F7",
    actionLabel: "Open",
    placeholder: "https://...",
    primary: false,
  },
};

export interface DetectedTrackResult {
  url: string;
  platform: PlatformKey;
  platformLabel: string;
  title?: string;
  artist?: string;
  artworkUrl?: string;
  source: "oembed" | "itunes" | "deezer" | "opengraph" | "fallback";
}

export interface DetectBatchResponseItem {
  ok: boolean;
  url?: string;
  data?: DetectedTrackResult;
  error?: string;
}

export function sanitizeExternalUrl(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";
  try {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.includes(".") && !trimmed.includes(":")
        ? `https://${trimmed}`
        : trimmed;
    const parsed = new URL(withProtocol);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function sanitizeArtworkUrl(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeExternalUrl(trimmed);
}

export function detectPlatformFromUrl(rawUrl: string): PlatformKey {
  try {
    const safe = sanitizeExternalUrl(rawUrl);
    if (!safe) return "other";
    const host = new URL(safe).hostname.toLowerCase();
    if (host.includes("spotify.com") || host.includes("spotify.link") || host.includes("spoti.fi")) return "spotify";
    if (host.includes("music.apple.com") || host.includes("itunes.apple.com")) return "appleMusic";
    if (host.includes("music.youtube.com")) return "youtubeMusic";
    if (host.includes("youtube.com") || host.includes("youtu.be")) return "youtube";
    if (host.includes("jiosaavn.com") || host.includes("saavn.com")) return "jioSaavn";
    if (host.includes("soundcloud.com")) return "soundCloud";
    if (host.includes("deezer.com")) return "deezer";
    if (host.includes("tidal.com")) return "tidal";
    if (host.includes("music.amazon.") || host.includes("amzn.to")) return "amazonMusic";
    if (host.includes("wynk.in")) return "wynk";
    if (host.includes("gaana.com")) return "gaana";
    if (host.includes("bandcamp.com")) return "bandcamp";
    if (host.includes("audiomack.com")) return "audiomack";
    if (host.includes("boomplay.com")) return "boomplay";
    return "other";
  } catch {
    return "other";
  }
}

export function extractUrlsFromText(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/https?:\/\/[^\s,;"'<>()]+/gi) || [];
  if (matches.length > 0) {
    return Array.from(new Set(matches.map((u) => u.replace(/[.,;!?]+$/, "").trim())));
  }
  // Fallback for bare domain links pasted line-by-line (e.g. open.spotify.com/track/...)
  const lines = text
    .split(/[\s,]+/)
    .map((token) => token.trim())
    .filter((token) =>
      /^(open\.spotify\.com|spotify\.link|spoti\.fi|music\.apple\.com|itunes\.apple\.com|www\.jiosaavn\.com|jiosaavn\.com|saavn\.com|music\.youtube\.com|www\.youtube\.com|youtube\.com|youtu\.be|soundcloud\.com|www\.deezer\.com|deezer\.com|listen\.tidal\.com|tidal\.com|music\.amazon\.|amzn\.to|wynk\.in|gaana\.com|audiomack\.com|www\.boomplay\.com|boomplay\.com|song\.link|odesli\.co)/i.test(
        token
      )
    );
  return Array.from(new Set(lines.map((l) => `https://${l}`)));
}

export function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[\(\[][^\)\]]*[\)\]]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return slug;
}

// Client-side fallback for static deployments where /api/smartlink/detect may not exist
async function detectClientFallback(rawUrl: string): Promise<DetectedTrackResult> {
  const safeUrl = sanitizeExternalUrl(rawUrl);
  const platform = detectPlatformFromUrl(safeUrl);
  const platformLabel = PLATFORM_META[platform].label;

  if (!safeUrl) {
    throw new Error("Invalid music URL.");
  }

  const parsed = new URL(safeUrl);

  // Spotify oEmbed supports browser fetches (title + thumb); enrich exact artist name via iTunes Search
  if (platform === "spotify") {
    try {
      const res = await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(safeUrl)}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (res.ok) {
        const data = await res.json();
        const title = typeof data.title === "string" ? data.title.trim() : undefined;
        let artist: string | undefined;
        let artworkUrl = sanitizeExternalUrl(data.thumbnail_url) || undefined;

        if (title) {
          try {
            const normTarget = title
              .toLowerCase()
              .replace(/[\(\[][^\)\]]*[\)\]]/g, " ")
              .replace(/[^a-z0-9\s]+/g, " ")
              .replace(/\s+/g, " ")
              .trim();
            const searchRes = await fetch(
              `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&entity=song&limit=5`,
              { signal: AbortSignal.timeout(5000) }
            );
            if (searchRes.ok) {
              const sData = await searchRes.json();
              const match = (sData?.results || []).find((item: any) => {
                const ct = String(item.trackName || "")
                  .toLowerCase()
                  .replace(/[\(\[][^\)\]]*[\)\]]/g, " ")
                  .replace(/[^a-z0-9\s]+/g, " ")
                  .replace(/\s+/g, " ")
                  .trim();
                return ct === normTarget;
              });
              if (match?.artistName) {
                artist = String(match.artistName).trim();
                const hdArt = String(match.artworkUrl100 || "").replace(
                  /\d+x\d+bb\.(jpg|png)$/i,
                  "1000x1000bb.jpg"
                );
                if (!artworkUrl && hdArt) {
                  artworkUrl = sanitizeExternalUrl(hdArt) || undefined;
                }
              }
            }
          } catch {
            // keep Spotify oEmbed fields even if iTunes search fails
          }
        }

        return {
          url: safeUrl,
          platform,
          platformLabel,
          title,
          artist,
          artworkUrl,
          source: "oembed",
        };
      }
    } catch {
      // ignore
    }
  }

  // Apple Music / iTunes Lookup supports CORS
  if (platform === "appleMusic") {
    const trackId = parsed.searchParams.get("i");
    const albumMatch = parsed.pathname.match(/\/id(\d+)/);
    const id = trackId && /^\d+$/.test(trackId) ? trackId : albumMatch?.[1];
    if (id) {
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}`, {
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) {
          const data = await res.json();
          const item = data?.results?.[0];
          if (item) {
            const art = String(item.artworkUrl100 || "").replace(
              /\d+x\d+bb\.(jpg|png)$/i,
              "1000x1000bb.jpg"
            );
            return {
              url: safeUrl,
              platform,
              platformLabel,
              title: item.trackName || item.collectionName,
              artist: item.artistName,
              artworkUrl: sanitizeExternalUrl(art) || undefined,
              source: "itunes",
            };
          }
        }
      } catch {
        // ignore
      }
    }
  }

  // YouTube oEmbed
  if (platform === "youtube" || platform === "youtubeMusic") {
    const v =
      parsed.hostname.includes("youtu.be")
        ? parsed.pathname.replace(/^\//, "").split("/")[0]
        : parsed.searchParams.get("v");
    const videoUrl = v && /^[a-zA-Z0-9_-]{11}$/.test(v)
      ? `https://www.youtube.com/watch?v=${v}`
      : safeUrl;
    try {
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (res.ok) {
        const data = await res.json();
        const rawTitle = String(data.title || "").trim();
        let artist: string | undefined = String(data.author_name || "").replace(/\s*-\s*Topic$/i, "").trim();
        let title = rawTitle.replace(/\s*[\(\[]\s*(official\s*(music\s*)?video|official\s*audio|lyric(s|al)?\s*video|visualizer)\s*[\)\]]/gi, "").trim();
        const isLabel = /official|music|records|vevo|t-series|sony|zee|saregama|tips|yrf|india/i.test(artist || "");
        if (title.includes(" - ")) {
          const [left, ...rest] = title.split(" - ");
          const right = rest.join(" - ").trim();
          if (right.includes("|")) {
            title = left.trim();
            if (isLabel) artist = undefined;
          } else if (left && right && isLabel) {
            artist = left.trim();
            title = right;
          }
        }
        return {
          url: safeUrl,
          platform,
          platformLabel,
          title: title || undefined,
          artist: artist || undefined,
          artworkUrl:
            v && /^[a-zA-Z0-9_-]{11}$/.test(v)
              ? `https://i.ytimg.com/vi/${v}/hqdefault.jpg`
              : sanitizeExternalUrl(data.thumbnail_url) || undefined,
          source: "oembed",
        };
      }
    } catch {
      // ignore
    }
  }

  return {
    url: safeUrl,
    platform,
    platformLabel,
    source: "fallback",
  };
}

export async function detectLinksMetadata(rawUrls: string[]): Promise<DetectBatchResponseItem[]> {
  const cleaned = Array.from(
    new Set(rawUrls.map((u) => sanitizeExternalUrl(u)).filter(Boolean))
  ).slice(0, 12);

  if (cleaned.length === 0) return [];

  try {
    const res = await fetch("/api/smartlink/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ urls: cleaned }),
      signal: AbortSignal.timeout(15000),
    });

    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.results)) {
        return json.results;
      }
    }
  } catch {
    // Fall back to direct browser-safe APIs on static hosts
  }

  const fallbackResults = await Promise.all(
    cleaned.map(async (url): Promise<DetectBatchResponseItem> => {
      try {
        const data = await detectClientFallback(url);
        return { ok: true, data };
      } catch (err: any) {
        return { ok: false, url, error: err?.message || "Could not detect metadata." };
      }
    })
  );
  return fallbackResults;
}

export interface ResolvedPlatformEntry {
  url: string;
  label: string;
  exact: boolean;
}

export interface ResolveSearchLink {
  platform: PlatformKey;
  label: string;
  url: string;
}

export interface ResolveCrossPlatformResponse {
  inputType: "isrc" | "url" | "query";
  isrc?: string;
  title?: string;
  artist?: string;
  artworkUrl?: string;
  links: Partial<Record<PlatformKey, ResolvedPlatformEntry>>;
  searchLinks: ResolveSearchLink[];
  configured?: {
    spotifyApi: boolean;
    youtubeApi: boolean;
  };
}

export function isIsrcCode(raw: string): boolean {
  const cleaned = String(raw || "").toUpperCase().replace(/[\s\-_]+/g, "").trim();
  return /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(cleaned);
}

export async function resolveAllPlatforms(input: string): Promise<ResolveCrossPlatformResponse> {
  const trimmed = String(input || "").trim();
  if (!trimmed) {
    throw new Error("Enter an ISRC code or a streaming link.");
  }

  const res = await fetch("/api/smartlink/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input: trimmed }),
    signal: AbortSignal.timeout(20000),
  });

  if (res.ok) {
    return (await res.json()) as ResolveCrossPlatformResponse;
  }

  let errMsg = "Could not auto-find links for this input.";
  try {
    const errBody = await res.json();
    if (errBody?.error) errMsg = String(errBody.error);
  } catch {
    // ignore non-JSON error
  }

  // Only fall back to client single-link detection if backend route returned 404 (static host)
  if (res.status === 404 && !isIsrcCode(trimmed)) {
    const single = await detectClientFallback(trimmed);
    const links: Partial<Record<PlatformKey, ResolvedPlatformEntry>> = {
      [single.platform]: {
        url: single.url,
        label: single.platformLabel,
        exact: true,
      },
    };
    const q = encodeURIComponent([single.title, single.artist].filter(Boolean).join(" "));
    const searchLinks: ResolveSearchLink[] = q
      ? [
          { platform: "spotify" as PlatformKey, label: "Spotify", url: `https://open.spotify.com/search/${q}` },
          { platform: "appleMusic" as PlatformKey, label: "Apple Music", url: `https://music.apple.com/search?term=${q}` },
          { platform: "jioSaavn" as PlatformKey, label: "JioSaavn", url: `https://www.jiosaavn.com/search/song/${q}` },
          { platform: "youtube" as PlatformKey, label: "YouTube", url: `https://www.youtube.com/results?search_query=${q}` },
          { platform: "amazonMusic" as PlatformKey, label: "Amazon Music", url: `https://music.amazon.in/search/${q}` },
          { platform: "gaana" as PlatformKey, label: "Gaana", url: `https://gaana.com/search/${q}` },
        ].filter((c) => !links[c.platform])
      : [];
    return {
      inputType: "url",
      title: single.title,
      artist: single.artist,
      artworkUrl: single.artworkUrl,
      links,
      searchLinks,
    };
  }

  throw new Error(errMsg);
}

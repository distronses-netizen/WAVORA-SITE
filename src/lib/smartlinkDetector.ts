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
  isrcSource?: string;
  durationSec?: number;
  matchMode?: "isrc_exact" | "pear_ai_verified" | "catalog_exact";
  title?: string;
  artist?: string;
  artworkUrl?: string;
  links: Partial<Record<PlatformKey, ResolvedPlatformEntry>>;
  searchLinks: ResolveSearchLink[];
  configured?: {
    spotifyApi: boolean;
    youtubeApi: boolean;
    pearAi?: boolean;
  };
  pearAi?: {
    used: boolean;
    label: string;
    confidence?: number;
    note?: string;
  };
}

export interface SongSearchCandidate {
  id: string;
  title: string;
  artist: string;
  album?: string;
  year?: string;
  durationSec?: number;
  artworkUrl?: string;
  url: string;
  platform: PlatformKey;
  isrc?: string;
}

// Universal AbortController timeout wrapper (works on older Safari / iOS / Android WebViews where AbortSignal.timeout is missing)
async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 15000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function isJsonResponse(res: Response): boolean {
  const ct = (res.headers.get("content-type") || "").toLowerCase();
  return ct.includes("application/json") || ct.includes("+json");
}

function normalizeForMatch(raw: string): string {
  return String(raw || "")
    .toLowerCase()
    .replace(/[\(\[][^\)\]]*[\)\]]/g, " ")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanArtistName(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const cleaned = raw
    .replace(/^(?:song|track|album|single|music)\s+by\s+/i, "")
    .replace(/\s*-\s*Topic$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || undefined;
}

const ARTIST_STOP_WORDS = new Set([
  "the",
  "official",
  "music",
  "records",
  "label",
  "productions",
  "entertainment",
  "vevo",
  "topic",
  "singh",
  "kumar",
  "sharma",
  "khan",
  "kapoor",
  "verma",
  "rao",
  "das",
  "roy",
  "sen",
  "ali",
  "kaur",
  "devi",
  "lal",
  "raj",
  "dev",
  "india",
  "studio",
  "studios",
  "channel",
  "audio",
  "video",
  "lyrics",
  "original",
  "soundtrack",
  "feat",
  "ft",
  "and",
  "with",
]);

function splitArtistNames(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,&/;]|feat\.?|ft\.?|\s+x\s+|\s+and\s+/i)
    .map((p) => normalizeForMatch(p))
    .filter((p) => p.length >= 2 && !ARTIST_STOP_WORDS.has(p));
}

function isDurationClose(refSec?: number, candSec?: number, toleranceSec = 7): boolean {
  if (!refSec || !candSec || refSec <= 0 || candSec <= 0) return true;
  return Math.abs(refSec - candSec) <= toleranceSec;
}

function diceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigramsA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) || 0) + 1);
  }
  let matches = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) || 0;
    if (count > 0) {
      matches++;
      bigramsA.set(bg, count - 1);
    }
  }
  return (2 * matches) / (a.length - 1 + (b.length - 1));
}

function isStrictTrackMatch(
  targetTitle: string,
  targetArtist: string | undefined,
  candTitle: string,
  candArtist: string,
  refDurationSec?: number,
  candDurationSec?: number
): boolean {
  const normTarget = normalizeForMatch(targetTitle);
  const normCand = normalizeForMatch(candTitle);
  if (!normTarget || !normCand) return false;
  const titleOk =
    normCand === normTarget ||
    normCand.startsWith(`${normTarget} from `) ||
    normTarget.startsWith(`${normCand} from `) ||
    normCand === `${normTarget} original` ||
    normTarget === `${normCand} original`;
  if (!titleOk) return false;
  if (!isDurationClose(refDurationSec, candDurationSec, 7)) return false;

  if (!targetArtist) return normCand === normTarget;
  const targetArtists = splitArtistNames(targetArtist);
  const candArtists = splitArtistNames(candArtist);
  const normCandArtist = normalizeForMatch(candArtist);
  if (targetArtists.length === 0) return normCand === normTarget;

  return targetArtists.some((ta) => {
    if (candArtists.some((ca) => ca === ta || diceSimilarity(ca, ta) >= 0.8)) {
      return true;
    }
    return ta.length >= 4 && normCandArtist.includes(ta) && !ARTIST_STOP_WORDS.has(ta);
  });
}

// Strict JSONP loader for Deezer API only (api.deezer.com does not send Access-Control-Allow-Origin headers)
function fetchDeezerJsonp(apiPath: string, timeoutMs = 7000): Promise<any | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(null);
  }
  if (!apiPath.startsWith("/")) return Promise.resolve(null);

  return new Promise((resolve) => {
    const cbName = `__wavoraDz_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const script = document.createElement("script");
    let settled = false;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        delete (window as unknown as Record<string, unknown>)[cbName];
      } catch {
        (window as unknown as Record<string, unknown>)[cbName] = undefined;
      }
      script.remove();
    };

    const timer = setTimeout(() => {
      cleanup();
      resolve(null);
    }, timeoutMs);

    (window as unknown as Record<string, unknown>)[cbName] = (data: any) => {
      cleanup();
      resolve(data || null);
    };

    const sep = apiPath.includes("?") ? "&" : "?";
    script.src = `https://api.deezer.com${apiPath}${sep}output=jsonp&callback=${encodeURIComponent(cbName)}`;
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.onerror = () => {
      cleanup();
      resolve(null);
    };
    document.head.appendChild(script);
  });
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
  return title
    .toLowerCase()
    .replace(/[\(\[][^\)\]]*[\)\]]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function isIsrcCode(raw: string): boolean {
  const cleaned = String(raw || "").toUpperCase().replace(/[\s\-_]+/g, "").trim();
  return /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(cleaned);
}

function normalizeIsrcCode(raw: string): string | null {
  const cleaned = String(raw || "").toUpperCase().replace(/[\s\-_]+/g, "").trim();
  return /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(cleaned) ? cleaned : null;
}

function buildClientSearchLinks(
  query: string,
  existing: Partial<Record<PlatformKey, ResolvedPlatformEntry>>
): ResolveSearchLink[] {
  const q = encodeURIComponent(query.trim());
  if (!q) return [];
  const candidates: ResolveSearchLink[] = [
    { platform: "spotify", label: "Spotify", url: `https://open.spotify.com/search/${q}` },
    { platform: "appleMusic", label: "Apple Music", url: `https://music.apple.com/search?term=${q}` },
    { platform: "jioSaavn", label: "JioSaavn", url: `https://www.jiosaavn.com/search/song/${q}` },
    { platform: "youtube", label: "YouTube", url: `https://www.youtube.com/results?search_query=${q}` },
    { platform: "youtubeMusic", label: "YouTube Music", url: `https://music.youtube.com/search?q=${q}` },
    { platform: "amazonMusic", label: "Amazon Music", url: `https://music.amazon.in/search/${q}` },
    { platform: "gaana", label: "Gaana", url: `https://gaana.com/search/${q}` },
    { platform: "tidal", label: "Tidal", url: `https://listen.tidal.com/search?q=${q}` },
    { platform: "deezer", label: "Deezer", url: `https://www.deezer.com/search/${q}` },
  ];
  return candidates.filter((c) => !existing[c.platform]);
}

async function searchItunesClient(
  term: string,
  targetTitle?: string,
  targetArtist?: string,
  refDurationSec?: number
): Promise<{
  url?: string;
  title?: string;
  artist?: string;
  artworkUrl?: string;
  durationSec?: number;
}> {
  try {
    const res = await fetchWithTimeout(
      `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=10`,
      undefined,
      6500
    );
    if (!res.ok) return {};
    const data = await res.json();
    const items: any[] = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) return {};

    let match: any;
    if (targetTitle) {
      const normTarget = normalizeForMatch(targetTitle);
      const candidates = items.filter((item) => {
        const candDur = item.trackTimeMillis
          ? Math.round(Number(item.trackTimeMillis) / 1000)
          : undefined;
        return isStrictTrackMatch(
          targetTitle,
          targetArtist,
          String(item.trackName || ""),
          String(item.artistName || ""),
          refDurationSec,
          candDur
        );
      });
      match =
        candidates.find((item) => normalizeForMatch(String(item.trackName || "")) === normTarget) ||
        candidates[0];
    } else {
      const normRaw = normalizeForMatch(term);
      match = items.find((item) => {
        const nt = normalizeForMatch(String(item.trackName || ""));
        const artists = splitArtistNames(String(item.artistName || ""));
        return (
          nt === normRaw ||
          (Boolean(nt) &&
            normRaw.includes(nt) &&
            artists.some((a) => a.length >= 4 && normRaw.includes(a)))
        );
      });
    }

    if (!match) return {};
    const artRaw = String(match.artworkUrl100 || "").replace(
      /\d+x\d+bb\.(jpg|png)$/i,
      "1000x1000bb.jpg"
    );
    return {
      url: sanitizeExternalUrl(match.trackViewUrl) || undefined,
      title: match.trackName ? String(match.trackName).trim() : undefined,
      artist: cleanArtistName(match.artistName),
      artworkUrl: sanitizeExternalUrl(artRaw) || undefined,
      durationSec: match.trackTimeMillis
        ? Math.round(Number(match.trackTimeMillis) / 1000)
        : undefined,
    };
  } catch {
    return {};
  }
}

async function resolveDeezerClient(
  isrc?: string | null,
  title?: string,
  artist?: string,
  refDurationSec?: number
): Promise<{
  url?: string;
  title?: string;
  artist?: string;
  artworkUrl?: string;
  isrc?: string;
  durationSec?: number;
}> {
  if (isrc) {
    const data = await fetchDeezerJsonp(`/track/isrc:${encodeURIComponent(isrc)}`);
    if (data && !data.error && data.link) {
      return {
        url: sanitizeExternalUrl(data.link) || undefined,
        title: data.title ? String(data.title).trim() : undefined,
        artist: cleanArtistName(data.artist?.name),
        artworkUrl:
          sanitizeExternalUrl(data.album?.cover_xl || data.album?.cover_big || data.cover_xl) ||
          undefined,
        isrc: normalizeIsrcCode(data.isrc || isrc) || isrc,
        durationSec: Number(data.duration) > 0 ? Number(data.duration) : undefined,
      };
    }
  }
  if (title) {
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const q = primaryArtist ? `artist:"${primaryArtist}" track:"${title}"` : title;
    const data = await fetchDeezerJsonp(`/search/track?q=${encodeURIComponent(q)}&limit=8`);
    const items: any[] = Array.isArray(data?.data) ? data.data : [];
    const normTarget = normalizeForMatch(title);
    const candidates = items.filter((item) => {
      const candDur = Number(item.duration) > 0 ? Number(item.duration) : undefined;
      return isStrictTrackMatch(
        title,
        artist,
        String(item.title || ""),
        String(item.artist?.name || ""),
        refDurationSec,
        candDur
      );
    });
    const match =
      candidates.find((item) => normalizeForMatch(String(item.title || "")) === normTarget) ||
      candidates[0];
    if (match?.link) {
      return {
        url: sanitizeExternalUrl(match.link) || undefined,
        title: match.title ? String(match.title).trim() : undefined,
        artist: cleanArtistName(match.artist?.name),
        artworkUrl:
          sanitizeExternalUrl(match.album?.cover_xl || match.album?.cover_big) || undefined,
        isrc: normalizeIsrcCode(match.isrc || "") || undefined,
        durationSec: Number(match.duration) > 0 ? Number(match.duration) : undefined,
      };
    }
  }
  return {};
}

// Client-side fallback for static deployments or unreachable backend routes
async function detectClientFallback(rawUrl: string): Promise<DetectedTrackResult> {
  const safeUrl = sanitizeExternalUrl(rawUrl);
  const platform = detectPlatformFromUrl(safeUrl);
  const platformLabel = PLATFORM_META[platform].label;

  if (!safeUrl) {
    throw new Error("Invalid music URL.");
  }

  const parsed = new URL(safeUrl);

  // Spotify oEmbed supports CORS; enrich artist via iTunes Search
  if (platform === "spotify") {
    try {
      const res = await fetchWithTimeout(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(safeUrl)}`,
        undefined,
        6000
      );
      if (res.ok) {
        const data = await res.json();
        const title = typeof data.title === "string" ? data.title.trim() : undefined;
        let artist: string | undefined;
        let artworkUrl = sanitizeExternalUrl(data.thumbnail_url) || undefined;

        if (title) {
          const itunesHit = await searchItunesClient(title, title);
          if (itunesHit.artist) artist = itunesHit.artist;
          if (itunesHit.artworkUrl) artworkUrl = itunesHit.artworkUrl;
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
        const res = await fetchWithTimeout(
          `https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}`,
          undefined,
          6000
        );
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
              artist: cleanArtistName(item.artistName),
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

  // Deezer track/album via JSONP
  if (platform === "deezer") {
    const m = parsed.pathname.match(/\/(track|album)\/(\d+)/);
    if (m) {
      const data = await fetchDeezerJsonp(`/${m[1]}/${m[2]}`);
      if (data && !data.error) {
        return {
          url: safeUrl,
          platform,
          platformLabel,
          title: data.title ? String(data.title).trim() : undefined,
          artist: cleanArtistName(data.artist?.name),
          artworkUrl:
            sanitizeExternalUrl(data.album?.cover_xl || data.album?.cover_big || data.cover_xl) ||
            undefined,
          source: "deezer",
        };
      }
    }
  }

  // YouTube oEmbed supports CORS
  if (platform === "youtube" || platform === "youtubeMusic") {
    const v = parsed.hostname.includes("youtu.be")
      ? parsed.pathname.replace(/^\//, "").split("/")[0]
      : parsed.searchParams.get("v");
    const videoUrl =
      v && /^[a-zA-Z0-9_-]{11}$/.test(v)
        ? `https://www.youtube.com/watch?v=${v}`
        : safeUrl;
    try {
      const res = await fetchWithTimeout(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`,
        undefined,
        6000
      );
      if (res.ok) {
        const data = await res.json();
        const rawTitle = String(data.title || "").trim();
        let artist = cleanArtistName(data.author_name);
        let title = rawTitle
          .replace(
            /\s*[\(\[]\s*(official\s*(music\s*)?video|official\s*audio|lyric(s|al)?\s*video|visualizer|full\s*song|hd|4k)\s*[\)\]]/gi,
            ""
          )
          .trim();
        const isLabel =
          /official|music|records|vevo|t-series|sony|zee|saregama|tips|yrf|india/i.test(artist || "");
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
          artist,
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

// Full browser-native cross-platform fallback (works on static hosts / Netlify / Cloudflare / offline API)
async function resolveClientCrossPlatformFallback(
  input: string
): Promise<ResolveCrossPlatformResponse> {
  const trimmed = input.trim();
  const isrc = normalizeIsrcCode(trimmed);
  const extractedUrls = extractUrlsFromText(trimmed);
  const hasUrl = extractedUrls.length > 0 && !isrc;

  let inputType: "isrc" | "url" | "query" = "query";
  let title: string | undefined;
  let artist: string | undefined;
  let artworkUrl: string | undefined;
  let refDurationSec: number | undefined;
  const links: Partial<Record<PlatformKey, ResolvedPlatformEntry>> = {};

  if (isrc) {
    inputType = "isrc";
    const dz = await resolveDeezerClient(isrc);
    if (dz.url) {
      links.deezer = { url: dz.url, label: "Deezer", exact: true };
      title = dz.title;
      artist = dz.artist;
      artworkUrl = dz.artworkUrl;
      refDurationSec = dz.durationSec;
    }
    if (title) {
      const it = await searchItunesClient(
        [title, artist].filter(Boolean).join(" "),
        title,
        artist,
        refDurationSec
      );
      if (it.url) {
        links.appleMusic = { url: it.url, label: "Apple Music", exact: true };
        if (it.artworkUrl) artworkUrl = it.artworkUrl;
        if (!refDurationSec && it.durationSec) refDurationSec = it.durationSec;
      }
    }
  } else if (hasUrl) {
    inputType = "url";
    const single = await detectClientFallback(extractedUrls[0]);
    links[single.platform] = {
      url: single.url,
      label: single.platformLabel,
      exact: true,
    };
    title = single.title;
    artist = single.artist;
    artworkUrl = single.artworkUrl;

    if (single.platform === "deezer") {
      const m = new URL(single.url).pathname.match(/\/track\/(\d+)/);
      if (m) {
        const dzExact = await fetchDeezerJsonp(`/track/${m[1]}`);
        if (dzExact && !dzExact.error) {
          if (Number(dzExact.duration) > 0) refDurationSec = Number(dzExact.duration);
          if (!artist && dzExact.artist?.name) artist = cleanArtistName(dzExact.artist.name);
        }
      }
    } else if (single.platform === "appleMusic") {
      const parsed = new URL(single.url);
      const id = parsed.searchParams.get("i") || parsed.pathname.match(/\/id(\d+)/)?.[1];
      if (id && /^\d+$/.test(id)) {
        try {
          const res = await fetchWithTimeout(
            `https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}`,
            undefined,
            6000
          );
          if (res.ok) {
            const d = await res.json();
            const item = d?.results?.[0];
            if (item?.trackTimeMillis) {
              refDurationSec = Math.round(Number(item.trackTimeMillis) / 1000);
            }
          }
        } catch {
          // ignore
        }
      }
    }

    if (title) {
      const [it, dz] = await Promise.all([
        !links.appleMusic
          ? searchItunesClient(
              [title, artist].filter(Boolean).join(" "),
              title,
              artist,
              refDurationSec
            )
          : Promise.resolve(
              {} as {
                url?: string;
                title?: string;
                artist?: string;
                artworkUrl?: string;
                durationSec?: number;
              }
            ),
        !links.deezer
          ? resolveDeezerClient(null, title, artist, refDurationSec)
          : Promise.resolve(
              {} as {
                url?: string;
                title?: string;
                artist?: string;
                artworkUrl?: string;
                isrc?: string;
                durationSec?: number;
              }
            ),
      ]);
      if (it.url) {
        links.appleMusic = { url: it.url, label: "Apple Music", exact: true };
        if (!artist && it.artist) artist = it.artist;
        if (it.artworkUrl) artworkUrl = it.artworkUrl;
        if (!refDurationSec && it.durationSec) refDurationSec = it.durationSec;
      }
      if (dz.url) {
        links.deezer = { url: dz.url, label: "Deezer", exact: true };
        if (!artworkUrl && dz.artworkUrl) artworkUrl = dz.artworkUrl;
      }
    }
  } else {
    inputType = "query";
    const it = await searchItunesClient(trimmed);
    if (it.url || it.title) {
      title = it.title;
      artist = it.artist;
      artworkUrl = it.artworkUrl;
      refDurationSec = it.durationSec;
      if (it.url) {
        links.appleMusic = { url: it.url, label: "Apple Music", exact: true };
      }
      if (title) {
        const dz = await resolveDeezerClient(null, title, artist, refDurationSec);
        if (dz.url) {
          links.deezer = { url: dz.url, label: "Deezer", exact: true };
          if (!artist && dz.artist) artist = dz.artist;
          if (!artworkUrl && dz.artworkUrl) artworkUrl = dz.artworkUrl;
        }
      }
    }
  }

  const query = [title, artist].filter(Boolean).join(" ");
  return {
    inputType,
    isrc: isrc || undefined,
    title,
    artist,
    artworkUrl,
    links,
    searchLinks: query ? buildClientSearchLinks(query, links) : [],
  };
}

export async function detectLinksMetadata(rawUrls: string[]): Promise<DetectBatchResponseItem[]> {
  const cleaned = Array.from(
    new Set(rawUrls.map((u) => sanitizeExternalUrl(u)).filter(Boolean))
  ).slice(0, 12);

  if (cleaned.length === 0) return [];

  try {
    const res = await fetchWithTimeout(
      "/api/smartlink/detect",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ urls: cleaned }),
      },
      15000
    );

    if (res.ok && isJsonResponse(res)) {
      const json = await res.json();
      if (Array.isArray(json?.results)) {
        return json.results;
      }
    }
  } catch {
    // Fall back to direct browser-safe APIs on static hosts / network hiccups
  }

  return Promise.all(
    cleaned.map(async (url): Promise<DetectBatchResponseItem> => {
      try {
        const data = await detectClientFallback(url);
        return { ok: true, data };
      } catch (err: any) {
        return { ok: false, url, error: err?.message || "Could not detect metadata." };
      }
    })
  );
}

export async function resolveAllPlatforms(input: string): Promise<ResolveCrossPlatformResponse> {
  const trimmed = String(input || "").trim();
  if (!trimmed) {
    throw new Error("Enter an ISRC code, a streaming link, or a song title.");
  }

  let serverValidationError = "";

  try {
    const res = await fetchWithTimeout(
      "/api/smartlink/resolve",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ input: trimmed }),
      },
      35000
    );

    const jsonOk = isJsonResponse(res);

    if (res.ok && jsonOk) {
      return (await res.json()) as ResolveCrossPlatformResponse;
    }

    // Surface real validation / rate-limit errors from Express backend
    if ((res.status === 400 || res.status === 429) && jsonOk) {
      try {
        const errBody = await res.json();
        if (errBody?.error) {
          serverValidationError = String(errBody.error);
        }
      } catch {
        // ignore malformed error JSON
      }
    }
  } catch {
    // Backend unavailable, blocked, or timed out — use browser-native CORS/JSONP fallback
  }

  if (serverValidationError) {
    throw new Error(serverValidationError);
  }

  return resolveClientCrossPlatformFallback(trimmed);
}

async function searchExactSongsClientFallback(query: string): Promise<SongSearchCandidate[]> {
  const results: SongSearchCandidate[] = [];
  const seen = new Set<string>();

  const [itunesRes, deezerData] = await Promise.all([
    fetchWithTimeout(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=8`,
      undefined,
      6500
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchDeezerJsonp(`/search/track?q=${encodeURIComponent(query)}&limit=6`),
  ]);

  const iItems: any[] = Array.isArray(itunesRes?.results) ? itunesRes.results : [];
  for (const item of iItems) {
    const title = typeof item.trackName === "string" ? item.trackName.trim() : "";
    const artist = cleanArtistName(item.artistName) || "";
    const url = sanitizeExternalUrl(item.trackViewUrl);
    if (!title || !artist || !url) continue;
    const key = `${normalizeForMatch(title)}::${normalizeForMatch(artist.split(/[,&]/)[0])}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const art = String(item.artworkUrl100 || "").replace(
      /\d+x\d+bb\.(jpg|png)$/i,
      "300x300bb.jpg"
    );
    results.push({
      id: `apple-${item.trackId}`,
      title,
      artist,
      album: typeof item.collectionName === "string" ? item.collectionName.trim() : undefined,
      year: typeof item.releaseDate === "string" ? item.releaseDate.slice(0, 4) : undefined,
      durationSec: item.trackTimeMillis
        ? Math.round(Number(item.trackTimeMillis) / 1000)
        : undefined,
      artworkUrl: sanitizeExternalUrl(art) || undefined,
      url,
      platform: "appleMusic",
    });
  }

  const dItems: any[] = Array.isArray(deezerData?.data) ? deezerData.data : [];
  for (const item of dItems) {
    const title =
      typeof (item.title || item.title_short) === "string"
        ? String(item.title || item.title_short).trim()
        : "";
    const artist = cleanArtistName(item.artist?.name) || "";
    const url = sanitizeExternalUrl(item.link);
    if (!title || !artist || !url) continue;
    const key = `${normalizeForMatch(title)}::${normalizeForMatch(artist.split(/[,&]/)[0])}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({
      id: `deezer-${item.id}`,
      title,
      artist,
      album: typeof item.album?.title === "string" ? item.album.title.trim() : undefined,
      durationSec: Number(item.duration) > 0 ? Number(item.duration) : undefined,
      artworkUrl:
        sanitizeExternalUrl(item.album?.cover_medium || item.album?.cover_big) || undefined,
      url,
      platform: "deezer",
      isrc: normalizeIsrcCode(item.isrc || "") || undefined,
    });
  }

  return results.slice(0, 8);
}

export async function searchExactSongs(query: string): Promise<SongSearchCandidate[]> {
  const q = String(query || "").trim();
  if (q.length < 2) return [];

  try {
    const res = await fetchWithTimeout(
      "/api/smartlink/search",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query: q }),
      },
      10000
    );
    if (res.ok && isJsonResponse(res)) {
      const json = await res.json();
      if (Array.isArray(json?.candidates)) {
        return json.candidates as SongSearchCandidate[];
      }
    }
  } catch {
    // Fallback to browser-native CORS + JSONP search
  }

  return searchExactSongsClientFallback(q);
}

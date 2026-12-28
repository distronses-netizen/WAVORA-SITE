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

function isStrictTrackMatch(
  targetTitle: string,
  targetArtist: string | undefined,
  candTitle: string,
  candArtist: string
): boolean {
  const normTarget = normalizeForMatch(targetTitle);
  const normCand = normalizeForMatch(candTitle);
  if (!normTarget || !normCand) return false;
  const titleOk =
    normCand === normTarget ||
    normCand.startsWith(`${normTarget} `) ||
    normTarget.startsWith(`${normCand} `);
  if (!titleOk) return false;
  if (!targetArtist) return normCand === normTarget;
  const normCandArtist = normalizeForMatch(candArtist);
  const tokens = targetArtist
    .split(/[,&/]|feat\.?|ft\.?|x/i)
    .map((t) => normalizeForMatch(t))
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return normCand === normTarget;
  return tokens.some((tok) => normCandArtist.includes(tok));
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
  targetArtist?: string
): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string }> {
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
      const candidates = items.filter((item) =>
        isStrictTrackMatch(
          targetTitle,
          targetArtist,
          String(item.trackName || ""),
          String(item.artistName || "")
        )
      );
      match =
        candidates.find((item) => normalizeForMatch(String(item.trackName || "")) === normTarget) ||
        candidates[0];
    } else {
      const normRaw = normalizeForMatch(term);
      match =
        items.find((item) => {
          const nt = normalizeForMatch(String(item.trackName || ""));
          const na = normalizeForMatch(String(item.artistName || ""));
          return (
            nt === normRaw ||
            (Boolean(nt) && normRaw.includes(nt) && Boolean(na) && normRaw.includes(na.split(" ")[0]))
          );
        }) || items[0];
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
    };
  } catch {
    return {};
  }
}

async function resolveDeezerClient(
  isrc?: string | null,
  title?: string,
  artist?: string
): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string; isrc?: string }> {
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
      };
    }
  }
  if (title) {
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const q = primaryArtist ? `artist:"${primaryArtist}" track:"${title}"` : title;
    const data = await fetchDeezerJsonp(`/search/track?q=${encodeURIComponent(q)}&limit=8`);
    const items: any[] = Array.isArray(data?.data) ? data.data : [];
    const normTarget = normalizeForMatch(title);
    const candidates = items.filter((item) =>
      isStrictTrackMatch(title, artist, String(item.title || ""), String(item.artist?.name || ""))
    );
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
  const links: Partial<Record<PlatformKey, ResolvedPlatformEntry>> = {};

  if (isrc) {
    inputType = "isrc";
    const dz = await resolveDeezerClient(isrc);
    if (dz.url) {
      links.deezer = { url: dz.url, label: "Deezer", exact: true };
      title = dz.title;
      artist = dz.artist;
      artworkUrl = dz.artworkUrl;
    }
    if (title) {
      const it = await searchItunesClient([title, artist].filter(Boolean).join(" "), title, artist);
      if (it.url) {
        links.appleMusic = { url: it.url, label: "Apple Music", exact: true };
        if (it.artworkUrl) artworkUrl = it.artworkUrl;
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

    if (title) {
      const [it, dz] = await Promise.all([
        !links.appleMusic
          ? searchItunesClient([title, artist].filter(Boolean).join(" "), title, artist)
          : Promise.resolve({} as { url?: string; title?: string; artist?: string; artworkUrl?: string }),
        !links.deezer
          ? resolveDeezerClient(null, title, artist)
          : Promise.resolve({} as { url?: string; title?: string; artist?: string; artworkUrl?: string; isrc?: string }),
      ]);
      if (it.url) {
        links.appleMusic = { url: it.url, label: "Apple Music", exact: true };
        if (!artist && it.artist) artist = it.artist;
        if (it.artworkUrl) artworkUrl = it.artworkUrl;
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
      if (it.url) {
        links.appleMusic = { url: it.url, label: "Apple Music", exact: true };
      }
    } else {
      title = trimmed;
    }
    if (title) {
      const dz = await resolveDeezerClient(null, title, artist);
      if (dz.url) {
        links.deezer = { url: dz.url, label: "Deezer", exact: true };
        if (!artist && dz.artist) artist = dz.artist;
        if (!artworkUrl && dz.artworkUrl) artworkUrl = dz.artworkUrl;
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
      20000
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

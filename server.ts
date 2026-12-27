import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

type PlatformKey =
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

interface DetectedTrack {
  url: string;
  platform: PlatformKey;
  platformLabel: string;
  title?: string;
  artist?: string;
  artworkUrl?: string;
  description?: string;
  source: "oembed" | "itunes" | "deezer" | "opengraph" | "fallback";
}

const ALLOWED_HOST_SUFFIXES = [
  "spotify.com",
  "spotify.link",
  "spoti.fi",
  "apple.com",
  "youtube.com",
  "youtu.be",
  "jiosaavn.com",
  "saavn.com",
  "soundcloud.com",
  "deezer.com",
  "tidal.com",
  "amazon.com",
  "amazon.in",
  "amazon.co.uk",
  "amazon.de",
  "amazon.fr",
  "amazon.ca",
  "amazon.com.au",
  "amazon.co.jp",
  "amzn.to",
  "wynk.in",
  "gaana.com",
  "bandcamp.com",
  "audiomack.com",
  "boomplay.com",
  "song.link",
  "album.link",
  "odesli.co",
];

const PLATFORM_LABELS: Record<PlatformKey, string> = {
  spotify: "Spotify",
  appleMusic: "Apple Music",
  jioSaavn: "JioSaavn",
  youtube: "YouTube",
  youtubeMusic: "YouTube Music",
  amazonMusic: "Amazon Music",
  soundCloud: "SoundCloud",
  deezer: "Deezer",
  tidal: "Tidal",
  wynk: "Wynk Music",
  gaana: "Gaana",
  bandcamp: "Bandcamp",
  audiomack: "Audiomack",
  boomplay: "Boomplay",
  other: "Music Link",
};

function isHostAllowed(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (
    !host ||
    host === "localhost" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
    host.includes(":")
  ) {
    return false;
  }
  return ALLOWED_HOST_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`)
  );
}

function parseAllowedUrl(raw: string): URL | null {
  try {
    const trimmed = String(raw || "").trim();
    if (!trimmed || trimmed.length > 2048) return null;
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (!isHostAllowed(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeHttpUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  try {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 2048) return undefined;
    const parsed = new URL(trimmed.startsWith("//") ? `https:${trimmed}` : trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function detectPlatform(hostname: string): PlatformKey {
  const host = hostname.toLowerCase();
  if (host.includes("spotify.com") || host.includes("spotify.link") || host.includes("spoti.fi")) {
    return "spotify";
  }
  if (host.includes("music.apple.com") || host.includes("itunes.apple.com")) {
    return "appleMusic";
  }
  if (host.includes("music.youtube.com")) {
    return "youtubeMusic";
  }
  if (host.includes("youtube.com") || host.includes("youtu.be")) {
    return "youtube";
  }
  if (host.includes("jiosaavn.com") || host.includes("saavn.com")) {
    return "jioSaavn";
  }
  if (host.includes("soundcloud.com")) {
    return "soundCloud";
  }
  if (host.includes("deezer.com")) {
    return "deezer";
  }
  if (host.includes("tidal.com")) {
    return "tidal";
  }
  if (host.includes("music.amazon.") || host.includes("amzn.to")) {
    return "amazonMusic";
  }
  if (host.includes("wynk.in")) {
    return "wynk";
  }
  if (host.includes("gaana.com")) {
    return "gaana";
  }
  if (host.includes("bandcamp.com")) {
    return "bandcamp";
  }
  if (host.includes("audiomack.com")) {
    return "audiomack";
  }
  if (host.includes("boomplay.com")) {
    return "boomplay";
  }
  return "other";
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&#x27;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    });
}

function cleanText(raw?: string | null, maxLen = 200): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const cleaned = decodeHtmlEntities(raw)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, maxLen);
}

function isGenericTitle(title?: string): boolean {
  if (!title) return true;
  const t = title.trim().toLowerCase();
  return (
    !t ||
    t === "spotify" ||
    t === "spotify – web player" ||
    t === "spotify - web player" ||
    t === "web player" ||
    t === "page not found" ||
    t === "not found" ||
    t === "404" ||
    t === "just a moment..." ||
    t === "access denied" ||
    t === "attention required" ||
    t === "apple music" ||
    t === "youtube" ||
    t === "youtube music" ||
    t === "jiosaavn" ||
    t === "soundcloud" ||
    t === "deezer" ||
    t === "tidal" ||
    t === "amazon music" ||
    t === "wynk music" ||
    t === "gaana"
  );
}

async function safeFetchWithRedirects(
  initialUrl: string,
  headers: Record<string, string>,
  maxBytes = 600_000,
  maxRedirects = 3
): Promise<{ text: string; finalUrl: string; ok: boolean; contentType: string }> {
  let current = initialUrl;
  for (let i = 0; i <= maxRedirects; i++) {
    const parsed = parseAllowedUrl(current);
    if (!parsed) {
      throw new Error("URL host not permitted");
    }
    const response = await fetch(parsed.toString(), {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(7000),
    });

    if (
      response.status >= 300 &&
      response.status < 400 &&
      response.headers.get("location")
    ) {
      const location = response.headers.get("location")!;
      const resolved = new URL(location, parsed.toString()).toString();
      if (!parseAllowedUrl(resolved)) {
        throw new Error("Redirect target not permitted");
      }
      current = resolved;
      continue;
    }

    const contentType = response.headers.get("content-type") || "";
    if (!response.body) {
      return { text: "", finalUrl: parsed.toString(), ok: response.ok, contentType };
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          chunks.push(value.subarray(0, Math.max(0, value.byteLength - (total - maxBytes))));
          await reader.cancel().catch(() => {});
          break;
        }
        chunks.push(value);
      }
    }
    const text = Buffer.concat(chunks).toString("utf8");
    return { text, finalUrl: parsed.toString(), ok: response.ok, contentType };
  }
  throw new Error("Too many redirects");
}

function extractMetaTags(html: string): Record<string, string> {
  const metas: Record<string, string> = {};
  const metaRegex = /<meta\s+[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRegex.exec(html)) !== null) {
    const tag = match[0];
    const keyMatch = tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i);
    const valMatch = tag.match(/content\s*=\s*["']([^"']*)["']/i);
    if (keyMatch && valMatch) {
      const key = keyMatch[1].toLowerCase().trim();
      if (!metas[key]) {
        metas[key] = decodeHtmlEntities(valMatch[1]).trim();
      }
    }
  }
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch && !metas["__title"]) {
    metas["__title"] = decodeHtmlEntities(titleMatch[1]).replace(/\s+/g, " ").trim();
  }
  return metas;
}

function extractJsonLd(html: string): { title?: string; artist?: string; artworkUrl?: string } {
  const ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = ldRegex.exec(html)) !== null) {
    try {
      const rawJson = match[1].trim();
      if (!rawJson) continue;
      const parsed = JSON.parse(rawJson);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const typeStr = String(item["@type"] || "");
        if (/MusicRecording|MusicAlbum|MusicGroup|AudioObject|VideoObject/i.test(typeStr)) {
          const title = cleanText(item.name);
          let artist: string | undefined;
          if (typeof item.byArtist === "string") artist = cleanText(item.byArtist);
          else if (item.byArtist?.name) artist = cleanText(item.byArtist.name);
          else if (Array.isArray(item.byArtist) && item.byArtist[0]?.name) {
            artist = cleanText(item.byArtist[0].name);
          } else if (item.author?.name) {
            artist = cleanText(item.author.name);
          }
          const imgRaw = typeof item.image === "string"
            ? item.image
            : Array.isArray(item.image)
              ? item.image[0]
              : item.thumbnailUrl;
          const artworkUrl = sanitizeHttpUrl(
            typeof imgRaw === "string" ? imgRaw : imgRaw?.url
          );
          if (title || artist || artworkUrl) {
            return { title, artist, artworkUrl };
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return {};
}

function parseArtistAndTitle(
  platform: PlatformKey,
  rawTitle?: string,
  rawDesc?: string,
  authorHint?: string
): { title?: string; artist?: string } {
  let title = cleanText(rawTitle);
  let artist = cleanText(authorHint);

  if (!title) return { title, artist };

  // Strip common platform suffixes
  title = title
    .replace(/\s*\|\s*Spotify.*$/i, "")
    .replace(/\s*-\s*song and lyrics by\s+(.+)$/i, (_, by) => {
      if (!artist) artist = cleanText(by);
      return "";
    })
    .replace(/\s*-\s*Single by\s+(.+?)\s*on Apple Music$/i, (_, by) => {
      if (!artist) artist = cleanText(by);
      return "";
    })
    .replace(/\s*by\s+(.+?)\s*on Apple Music$/i, (_, by) => {
      if (!artist) artist = cleanText(by);
      return "";
    })
    .replace(/\s*on Apple Music$/i, "")
    .replace(/\s*-\s*Listen.*on\s+(JioSaavn|Wynk|Gaana|Amazon Music|Deezer|TIDAL).*$/i, "")
    .replace(/\s*\|\s*(JioSaavn|Wynk Music|Wynk|Gaana|Deezer|TIDAL|SoundCloud|YouTube Music|YouTube|Bandcamp|Audiomack|Boomplay).*$/i, "")
    .replace(/\s*-\s*YouTube Music$/i, "")
    .replace(/\s*-\s*YouTube$/i, "")
    .replace(/^Listen to\s+/i, "")
    .trim();

  // Handle YouTube Music auto-generated "Artist - Topic"
  if (artist) {
    artist = artist.replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "").trim();
  }

  // Spotify OG description format: "Artist · Song · Year" or "Listen to X on Spotify. Artist · Song · Year"
  if (platform === "spotify" && rawDesc && !artist) {
    const cleanedDesc = decodeHtmlEntities(rawDesc);
    const middleDotParts = cleanedDesc
      .replace(/^.*?Spotify\.\s*/i, "")
      .split("·")
      .map((s) => s.trim())
      .filter(Boolean);
    if (middleDotParts.length >= 2) {
      const candidate = middleDotParts[0].replace(/\s*-\s*Single$/i, "").trim();
      if (candidate && !/^(song|album|single|playlist|listen)/i.test(candidate)) {
        artist = cleanText(candidate);
      }
    }
  }

  // JioSaavn / Wynk / Gaana OG descriptions often contain "by Artist Name" or "Song by Artist"
  if (!artist && rawDesc) {
    const desc = decodeHtmlEntities(rawDesc);
    const byMatch =
      desc.match(/(?:song|track|album|single|music)\s+by\s+([^.,|•-]+)/i) ||
      desc.match(/\bby\s+([A-Z][^.,|•\n]{1,50}?)(?:\s+on\s+|\s*[.,|•]|$)/);
    if (byMatch?.[1]) {
      artist = cleanText(byMatch[1]);
    }
  }

  // Split "Artist - Track Title" for YouTube / SoundCloud / JioSaavn if artist not set or generic
  if (
    (platform === "youtube" ||
      platform === "youtubeMusic" ||
      platform === "soundCloud" ||
      platform === "jioSaavn" ||
      platform === "gaana" ||
      platform === "wynk") &&
    title.includes(" - ")
  ) {
    const parts = title.split(" - ").map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const genericChannel =
        !artist ||
        /official|music|records|labels|t-series|sony|zee|saregama|tips|yrf|vevo|productions|studios|entertainment/i.test(
          artist
        );
      if (genericChannel || platform === "jioSaavn") {
        // Check if second part is just song suffix
        const left = parts[0];
        const right = parts.slice(1).join(" - ");
        if (left.length <= 45 && right.length >= 2) {
          if (platform === "jioSaavn" && parts.length === 2) {
            // JioSaavn titles are often "Song - Artist"
            title = cleanText(left);
            if (!artist) artist = cleanText(right);
          } else {
            artist = cleanText(left);
            title = cleanText(right);
          }
        }
      }
    }
  }

  // Clean trailing video noise from YouTube titles
  if ((platform === "youtube" || platform === "youtubeMusic") && title) {
    title = title
      .replace(/\s*[\(\[]\s*(official\s*(music\s*)?video|official\s*audio|lyric(s|al)?\s*video|visualizer|full\s*song|hd|4k)\s*[\)\]]/gi, "")
      .replace(/\s*\|\s*[^|]*(official|latest|new|song|video|hits|music)[^|]*$/i, "")
      .trim();
  }

  return {
    title: isGenericTitle(title) ? undefined : cleanText(title),
    artist: cleanText(artist),
  };
}

function extractSpotifyTrackId(url: URL): string | null {
  const m = url.pathname.match(/\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/);
  return m ? m[2] : null;
}

function extractAppleMusicIds(url: URL): { trackId?: string; albumId?: string } {
  const trackId = url.searchParams.get("i") || undefined;
  const albumMatch = url.pathname.match(/\/id(\d+)/);
  const albumId = albumMatch ? albumMatch[1] : undefined;
  return {
    trackId: trackId && /^\d+$/.test(trackId) ? trackId : undefined,
    albumId,
  };
}

function extractYouTubeVideoId(url: URL): string | null {
  if (url.hostname.includes("youtu.be")) {
    const id = url.pathname.replace(/^\//, "").split("/")[0];
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }
  const v = url.searchParams.get("v");
  if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
  const m = url.pathname.match(/\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function extractDeezerId(url: URL): { type: "track" | "album"; id: string } | null {
  const m = url.pathname.match(/\/(track|album)\/(\d+)/);
  if (!m) return null;
  return { type: m[1] as "track" | "album", id: m[2] };
}

function titleFromUrlSlug(url: URL): string | undefined {
  const parts = url.pathname.split("/").filter(Boolean);
  const candidate = parts.find(
    (p) =>
      p.length > 2 &&
      !/^\d+$/.test(p) &&
      !/^(song|track|album|single|playlist|artist|watch|us|in|gb|intl-[a-z]+)$/i.test(p)
  );
  if (!candidate) return undefined;
  const decoded = decodeURIComponent(candidate)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
  return decoded.length > 1 && decoded.length < 80 ? decoded : undefined;
}

async function detectTrackMetadata(rawUrl: string): Promise<DetectedTrack> {
  const parsed = parseAllowedUrl(rawUrl);
  if (!parsed) {
    throw new Error("Please paste a valid music streaming platform link.");
  }

  const platform = detectPlatform(parsed.hostname);
  const platformLabel = PLATFORM_LABELS[platform];
  const baseResult: DetectedTrack = {
    url: parsed.toString(),
    platform,
    platformLabel,
    source: "fallback",
  };

  const browserHeaders = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
  };

  // 1. SPOTIFY: oEmbed + OG HTML for artist name
  if (platform === "spotify") {
    let title: string | undefined;
    let artist: string | undefined;
    let artworkUrl: string | undefined;

    try {
      const oembedRes = await safeFetchWithRedirects(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(parsed.toString())}`,
        { Accept: "application/json", "User-Agent": browserHeaders["User-Agent"] },
        100_000
      );
      if (oembedRes.ok) {
        const data = JSON.parse(oembedRes.text);
        title = cleanText(data.title);
        artworkUrl = sanitizeHttpUrl(data.thumbnail_url);
        baseResult.source = "oembed";
      }
    } catch {
      // Continue to OG fallback
    }

    try {
      const htmlRes = await safeFetchWithRedirects(parsed.toString(), {
        ...browserHeaders,
        "User-Agent": "facebookexternalhit/1.1",
      });
      if (htmlRes.text) {
        const metas = extractMetaTags(htmlRes.text);
        const ogUrl = sanitizeHttpUrl(metas["og:image"] || metas["twitter:image"]);
        if (ogUrl && !/favicon|placeholder/i.test(ogUrl)) artworkUrl = ogUrl;
        const parsedNames = parseArtistAndTitle(
          "spotify",
          title || metas["og:title"] || metas["__title"],
          metas["og:description"] || metas["description"],
          metas["music:musician_description"]
        );
        if (parsedNames.title && !isGenericTitle(parsedNames.title)) title = parsedNames.title;
        if (parsedNames.artist) artist = parsedNames.artist;
        if (baseResult.source === "fallback" && ((title && !isGenericTitle(title)) || artworkUrl)) {
          baseResult.source = "opengraph";
        }
        // Keep short link resolved target
        if (htmlRes.finalUrl && extractSpotifyTrackId(new URL(htmlRes.finalUrl))) {
          baseResult.url = htmlRes.finalUrl;
        }
      }
    } catch {
      // Keep oEmbed results if HTML blocked
    }

    return {
      ...baseResult,
      title: isGenericTitle(title) ? undefined : title,
      artist,
      artworkUrl,
    };
  }

  // 2. APPLE MUSIC: Official iTunes Lookup API + OG fallback
  if (platform === "appleMusic") {
    const { trackId, albumId } = extractAppleMusicIds(parsed);
    const lookupId = trackId || albumId;
    if (lookupId) {
      try {
        const res = await safeFetchWithRedirects(
          `https://itunes.apple.com/lookup?id=${encodeURIComponent(lookupId)}`,
          { Accept: "application/json", "User-Agent": browserHeaders["User-Agent"] },
          200_000
        );
        if (res.ok) {
          const data = JSON.parse(res.text);
          const item = data?.results?.[0];
          if (item) {
            const artRaw = String(item.artworkUrl100 || item.artworkUrl60 || "").replace(
              /\d+x\d+bb\.(jpg|png)$/i,
              "1000x1000bb.jpg"
            );
            return {
              ...baseResult,
              title: cleanText(item.trackName || item.collectionName),
              artist: cleanText(item.artistName),
              artworkUrl: sanitizeHttpUrl(artRaw),
              source: "itunes",
            };
          }
        }
      } catch {
        // Fall through to OG
      }
    }
  }

  // 3. YOUTUBE / YOUTUBE MUSIC: Official oEmbed
  if (platform === "youtube" || platform === "youtubeMusic") {
    const videoId = extractYouTubeVideoId(parsed);
    const canonicalUrl =
      videoId ? `https://www.youtube.com/watch?v=${videoId}` : parsed.toString();
    try {
      const oembedRes = await safeFetchWithRedirects(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`,
        { Accept: "application/json", "User-Agent": browserHeaders["User-Agent"] },
        100_000
      );
      if (oembedRes.ok) {
        const data = JSON.parse(oembedRes.text);
        const parsedNames = parseArtistAndTitle(
          platform,
          data.title,
          undefined,
          data.author_name
        );
        const thumb = videoId
          ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
          : sanitizeHttpUrl(data.thumbnail_url);
        return {
          ...baseResult,
          title: parsedNames.title,
          artist: parsedNames.artist,
          artworkUrl: sanitizeHttpUrl(thumb) || sanitizeHttpUrl(data.thumbnail_url),
          source: "oembed",
        };
      }
    } catch {
      // Fall through to OG
    }
  }

  // 4. SOUNDCLOUD: Official oEmbed
  if (platform === "soundCloud") {
    try {
      const oembedRes = await safeFetchWithRedirects(
        `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(parsed.toString())}`,
        { Accept: "application/json", "User-Agent": browserHeaders["User-Agent"] },
        100_000
      );
      if (oembedRes.ok) {
        const data = JSON.parse(oembedRes.text);
        const parsedNames = parseArtistAndTitle(
          "soundCloud",
          data.title,
          undefined,
          data.author_name
        );
        const art = typeof data.thumbnail_url === "string"
          ? data.thumbnail_url.replace("-large.jpg", "-t500x500.jpg")
          : undefined;
        return {
          ...baseResult,
          title: parsedNames.title,
          artist: parsedNames.artist,
          artworkUrl: sanitizeHttpUrl(art),
          source: "oembed",
        };
      }
    } catch {
      // Fall through to OG
    }
  }

  // 5. DEEZER: Official public API
  if (platform === "deezer") {
    const info = extractDeezerId(parsed);
    if (info) {
      try {
        const apiRes = await safeFetchWithRedirects(
          `https://api.deezer.com/${info.type}/${info.id}`,
          { Accept: "application/json", "User-Agent": browserHeaders["User-Agent"] },
          150_000
        );
        if (apiRes.ok) {
          const data = JSON.parse(apiRes.text);
          if (data && !data.error) {
            const art =
              data.album?.cover_xl ||
              data.album?.cover_big ||
              data.cover_xl ||
              data.cover_big;
            return {
              ...baseResult,
              title: cleanText(data.title || data.title_short),
              artist: cleanText(data.artist?.name),
              artworkUrl: sanitizeHttpUrl(art),
              source: "deezer",
            };
          }
        }
      } catch {
        // Fall through to OG
      }
    }
  }

  // 6. GENERIC OPEN GRAPH + JSON-LD (JioSaavn, Amazon Music, Tidal, Wynk, Gaana, Bandcamp, Audiomack, Boomplay, fallbacks)
  try {
    const htmlRes = await safeFetchWithRedirects(parsed.toString(), browserHeaders);
    if (htmlRes.text) {
      const metas = extractMetaTags(htmlRes.text);
      const ld = extractJsonLd(htmlRes.text);
      const rawTitle = ld.title || metas["og:title"] || metas["twitter:title"] || metas["__title"];
      const rawDesc = metas["og:description"] || metas["description"] || metas["twitter:description"];
      const rawArt = ld.artworkUrl || metas["og:image"] || metas["twitter:image"] || metas["twitter:image:src"];
      const parsedNames = parseArtistAndTitle(
        platform,
        rawTitle,
        rawDesc,
        ld.artist || metas["music:musician_description"]
      );

      let artworkUrl = sanitizeHttpUrl(rawArt);
      if (artworkUrl && platform === "jioSaavn") {
        artworkUrl = artworkUrl.replace(/-\d+x\d+\.(jpg|jpeg|png)/i, "-500x500.$1");
      }
      if (parsedNames.title || parsedNames.artist || artworkUrl) {
        return {
          ...baseResult,
          url: htmlRes.finalUrl || baseResult.url,
          title: parsedNames.title,
          artist: parsedNames.artist,
          artworkUrl,
          source: "opengraph",
        };
      }
    }
  } catch {
    // Graceful fallback below
  }

  return {
    ...baseResult,
    title: titleFromUrlSlug(parsed),
    source: "fallback",
  };
}

// Lightweight in-memory rate limiter for /api/smartlink/detect
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string, limit = 40, windowMs = 60_000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json({ limit: "64kb" }));

  // Auto-detect metadata for one or multiple music streaming links
  app.post("/api/smartlink/detect", async (req, res) => {
    const clientIp = String(req.ip || req.socket.remoteAddress || "unknown");
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: "Too many detection requests. Please wait a moment." });
      return;
    }

    try {
      const body = req.body || {};
      const urlsInput: string[] = Array.isArray(body.urls)
        ? body.urls
        : typeof body.url === "string"
          ? [body.url]
          : [];

      const uniqueUrls = Array.from(
        new Set(
          urlsInput
            .map((u) => (typeof u === "string" ? u.trim() : ""))
            .filter(Boolean)
        )
      ).slice(0, 12);

      if (uniqueUrls.length === 0) {
        res.status(400).json({ error: "Please provide at least one music platform URL." });
        return;
      }

      const results = await Promise.all(
        uniqueUrls.map(async (u) => {
          try {
            return { ok: true, data: await detectTrackMetadata(u) };
          } catch (err: any) {
            return {
              ok: false,
              url: u,
              error: err?.message || "Could not inspect this link.",
            };
          }
        })
      );

      res.json({ results });
    } catch {
      res.status(500).json({ error: "Failed to detect metadata from the provided links." });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (req, res) => {
        if (req.path.startsWith("/api/")) {
          res.status(404).json({ error: "API route not found" });
          return;
        }
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Wavora Live server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

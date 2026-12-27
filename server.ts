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
    t.includes("page not found") ||
    t.includes("404 not found") ||
    t.includes("hear the world’s sounds") ||
    t.includes("hear the world's sounds") ||
    t === "spotify" ||
    t === "spotify – web player" ||
    t === "spotify - web player" ||
    t === "web player" ||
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

function isGenericArtist(artist?: string): boolean {
  if (!artist) return true;
  const a = artist.trim().toLowerCase();
  return (
    !a ||
    a === "spotify" ||
    a === "soundcloud" ||
    a === "youtube" ||
    a === "youtube music" ||
    a === "apple music" ||
    a === "jiosaavn" ||
    a === "deezer" ||
    a === "tidal" ||
    a === "amazon music" ||
    a === "wynk" ||
    a === "wynk music" ||
    a === "gaana" ||
    a === "unknown" ||
    a === "unknown artist" ||
    a === "various artists"
  );
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\(\[][^\)\]]*[\)\]]/g, " ")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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

  // Split "Artist - Track Title" OR Bollywood/Indian "Song Title - Movie | Cast | Composer | Singer"
  if (
    (platform === "youtube" ||
      platform === "youtubeMusic" ||
      platform === "soundCloud" ||
      platform === "jioSaavn" ||
      platform === "gaana" ||
      platform === "wynk") &&
    title.includes(" - ")
  ) {
    const rawPipePresent = title.includes("|");
    const parts = title.split(" - ").map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const left = parts[0];
      const right = parts.slice(1).join(" - ");
      const labelChannel =
        !artist ||
        isGenericArtist(artist) ||
        /official|music|records|labels|t-series|sony|zee|saregama|tips|yrf|vevo|productions|studios|entertainment|pictures|films|originals|india/i.test(
          artist
        );

      if ((platform === "youtube" || platform === "youtubeMusic") && rawPipePresent && right.includes("|")) {
        // Common Indian/film release format: "Song Name - Movie | Actors | Music | Singer | Lyricist"
        const credits = right
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean);
        title = cleanText(left);
        // Check explicit "Singer:" / "Artist:" / "By:" in credits or description first
        const labeledCredit = credits.find((c) =>
          /^(singer|artist|vocals?|ft\.?|feat\.?|by)\s*[:\-]/i.test(c)
        );
        if (labeledCredit) {
          artist = cleanText(labeledCredit.replace(/^(singer|artist|vocals?|ft\.?|feat\.?|by)\s*[:\-]\s*/i, ""));
        } else if (labelChannel) {
          // Do NOT assign the song name as artist; leave artist undefined so verified lookup or fallback fills it
          artist = undefined;
        }
      } else if (labelChannel || platform === "jioSaavn") {
        if (left.length <= 45 && right.length >= 2) {
          if (platform === "jioSaavn" && parts.length === 2) {
            // JioSaavn titles are often "Song - Artist"
            title = cleanText(left);
            if (!artist || isGenericArtist(artist)) artist = cleanText(right);
          } else {
            artist = cleanText(left);
            title = cleanText(right);
          }
        }
      }
    }
  }

  // Handle pipe-only YouTube titles like "Song Title | Singer Name | Official Video"
  if ((platform === "youtube" || platform === "youtubeMusic") && title && title.includes("|")) {
    const segs = title.split("|").map((s) => s.trim()).filter(Boolean);
    if (segs.length >= 2) {
      const firstSeg = segs[0];
      const secondSeg = segs[1];
      title = cleanText(firstSeg);
      const labelChannel =
        !artist ||
        isGenericArtist(artist) ||
        /official|music|records|labels|t-series|sony|zee|saregama|tips|yrf|vevo|productions|studios|entertainment|pictures|films|india/i.test(
          artist
        );
      if (
        labelChannel &&
        secondSeg &&
        secondSeg.length <= 45 &&
        !/official|video|audio|lyric|4k|hd|teaser|trailer|full\s*song|out\s*now|new\s*song|latest|punjabi|hindi/i.test(
          secondSeg
        )
      ) {
        artist = cleanText(secondSeg);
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
    artist: isGenericArtist(artist) ? undefined : cleanText(artist),
  };
}

function extractSpotifyEntity(url: URL): { type: string; id: string } | null {
  const m = url.pathname.match(/\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/);
  return m ? { type: m[1], id: m[2] } : null;
}

function extractSpotifyTrackId(url: URL): string | null {
  const entity = extractSpotifyEntity(url);
  return entity ? entity.id : null;
}

async function lookupArtistViaItunes(
  title: string,
  hintText: string,
  userAgent: string
): Promise<{ artist?: string; artworkUrl?: string }> {
  const normTitle = normalizeForMatch(title);
  if (!normTitle || normTitle.length < 2) return {};
  const normHint = normalizeForMatch(hintText);
  try {
    const res = await safeFetchWithRedirects(
      `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&entity=song&limit=6`,
      { Accept: "application/json", "User-Agent": userAgent },
      180_000
    );
    if (!res.ok) return {};
    const data = JSON.parse(res.text);
    const items: any[] = Array.isArray(data?.results) ? data.results : [];
    for (const item of items) {
      const candidateTitle = normalizeForMatch(String(item.trackName || ""));
      if (!candidateTitle) continue;
      const titleMatches =
        candidateTitle === normTitle ||
        candidateTitle.startsWith(`${normTitle} `) ||
        normTitle.startsWith(`${candidateTitle} `);
      if (!titleMatches) continue;
      const artistName = String(item.artistName || "").trim();
      if (!artistName) continue;
      // Require at least one artist token to appear in the video title/description hint so indie songs never get misattributed
      const artistTokens = artistName
        .split(/[,&]|feat\.?|ft\.?/i)
        .map((t) => normalizeForMatch(t))
        .filter((t) => t.length >= 3);
      const tokenMatches = artistTokens.some((tok) => normHint.includes(tok));
      if (tokenMatches) {
        const artRaw = String(item.artworkUrl100 || "").replace(
          /\d+x\d+bb\.(jpg|png)$/i,
          "1000x1000bb.jpg"
        );
        return {
          artist: cleanText(artistName),
          artworkUrl: sanitizeHttpUrl(artRaw),
        };
      }
    }
  } catch {
    // ignore lookup failure
  }
  return {};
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

    // 1b. Spotify Embed JSON fallback — gives exact artist array for tracks, albums, and collabs
    const spotifyEntity = extractSpotifyEntity(parsed);
    if (spotifyEntity && (!artist || !title || !artworkUrl)) {
      try {
        const embedRes = await safeFetchWithRedirects(
          `https://open.spotify.com/embed/${spotifyEntity.type}/${spotifyEntity.id}`,
          { Accept: "text/html", "User-Agent": browserHeaders["User-Agent"] },
          400_000
        );
        if (embedRes.ok && embedRes.text) {
          const artistsMatch = embedRes.text.match(/"artists"\s*:\s*(\[[\s\S]*?\])/);
          if (!artist && artistsMatch?.[1]) {
            try {
              const arr = JSON.parse(artistsMatch[1]);
              const names = Array.isArray(arr)
                ? arr.map((a: any) => cleanText(a?.name)).filter(Boolean)
                : [];
              if (names.length > 0) artist = names.join(", ");
            } catch {
              // ignore malformed snippet
            }
          }
          if (!artist) {
            const subMatch = embedRes.text.match(/"subtitle"\s*:\s*"([^"]+)"/);
            if (subMatch?.[1] && !isGenericArtist(decodeHtmlEntities(subMatch[1]))) {
              artist = cleanText(subMatch[1]);
            }
          }
          if (!title) {
            const tMatch = embedRes.text.match(/"title"\s*:\s*"([^"]+)"/);
            if (tMatch?.[1] && !isGenericTitle(decodeHtmlEntities(tMatch[1]))) {
              title = cleanText(tMatch[1]);
            }
          }
          if (!artworkUrl) {
            const imgMatch = embedRes.text.match(/"url"\s*:\s*"(https:\/\/i\.scdn\.co\/image\/[^"]+)"/);
            if (imgMatch?.[1]) {
              artworkUrl = sanitizeHttpUrl(imgMatch[1]);
            }
          }
          if (baseResult.source === "fallback" && (title || artist || artworkUrl)) {
            baseResult.source = "oembed";
          }
        }
      } catch {
        // ignore embed error
      }
    }

    return {
      ...baseResult,
      title: isGenericTitle(title) ? undefined : title,
      artist: isGenericArtist(artist) ? undefined : artist,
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
        const rawYtTitle = typeof data.title === "string" ? data.title : "";
        const parsedNames = parseArtistAndTitle(
          platform,
          rawYtTitle,
          undefined,
          data.author_name
        );
        let finalArtist = parsedNames.artist;
        let finalArtwork = videoId
          ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
          : sanitizeHttpUrl(data.thumbnail_url);

        // If artist wasn't cleanly parsed (e.g. Bollywood "Song - Movie | Cast | Pritam | Arijit Singh"),
        // verify against iTunes Search using exact title + matching artist credit in the video title
        if (!finalArtist && parsedNames.title) {
          const verified = await lookupArtistViaItunes(
            parsedNames.title,
            `${rawYtTitle} ${data.author_name || ""}`,
            browserHeaders["User-Agent"]
          );
          if (verified.artist) finalArtist = verified.artist;
          if (verified.artworkUrl && platform === "youtubeMusic") {
            finalArtwork = verified.artworkUrl;
          }
        }

        return {
          ...baseResult,
          title: parsedNames.title,
          artist: finalArtist,
          artworkUrl: sanitizeHttpUrl(finalArtwork) || sanitizeHttpUrl(data.thumbnail_url),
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
      const isErrorRedirect = /\/no-match(?:[/?#]|$)/i.test(htmlRes.finalUrl || "");
      const validTitle = !isErrorRedirect && !isGenericTitle(parsedNames.title) ? parsedNames.title : undefined;
      const validArtist = !isErrorRedirect && !isGenericArtist(parsedNames.artist) ? parsedNames.artist : undefined;
      const validArt = !isErrorRedirect && artworkUrl && !/favicon|placeholder/i.test(artworkUrl) ? artworkUrl : undefined;
      if (validTitle || validArtist || validArt) {
        return {
          ...baseResult,
          url: isErrorRedirect ? baseResult.url : (htmlRes.finalUrl || baseResult.url),
          title: validTitle,
          artist: validArtist,
          artworkUrl: validArt,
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

  // ---- Cross-Platform ISRC / Single-Link Auto-Resolver ----
  let cachedSpotifyToken: { token: string; expiresAt: number } | null = null;

  function normalizeIsrc(raw: string): string | null {
    const cleaned = String(raw || "").toUpperCase().replace(/[\s\-_]+/g, "").trim();
    if (/^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(cleaned)) {
      return cleaned;
    }
    return null;
  }

  function isStrictTrackMatch(
    targetTitle: string,
    targetArtist: string | undefined,
    candidateTitle: string,
    candidateArtist: string
  ): boolean {
    const normTargetTitle = normalizeForMatch(targetTitle);
    const normCandTitle = normalizeForMatch(candidateTitle);
    if (!normTargetTitle || !normCandTitle) return false;
    const titleOk =
      normCandTitle === normTargetTitle ||
      normCandTitle.startsWith(`${normTargetTitle} `) ||
      normTargetTitle.startsWith(`${normCandTitle} `);
    if (!titleOk) return false;

    if (!targetArtist) {
      return normCandTitle === normTargetTitle;
    }
    const normCandArtist = normalizeForMatch(candidateArtist);
    const tokens = targetArtist
      .split(/[,&/]|feat\.?|ft\.?|x/i)
      .map((t) => normalizeForMatch(t))
      .filter((t) => t.length >= 2);
    if (tokens.length === 0) return normCandTitle === normTargetTitle;
    return tokens.some((tok) => normCandArtist.includes(tok));
  }

  async function fetchJsonSafe(url: string, init?: RequestInit, maxBytes = 250_000): Promise<any | null> {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok || !response.body) return null;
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
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return null;
    }
  }

  async function getSpotifyAppToken(): Promise<string | null> {
    const clientId = (process.env.SPOTIFY_CLIENT_ID || "").trim();
    const clientSecret = (process.env.SPOTIFY_CLIENT_SECRET || "").trim();
    if (!clientId || !clientSecret) return null;

    if (cachedSpotifyToken && Date.now() < cachedSpotifyToken.expiresAt - 60_000) {
      return cachedSpotifyToken.token;
    }
    try {
      const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
      const res = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "grant_type=client_credentials",
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.access_token) {
        cachedSpotifyToken = {
          token: String(data.access_token),
          expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
        };
        return cachedSpotifyToken.token;
      }
    } catch {
      return null;
    }
    return null;
  }

  async function resolveDeezerByIsrcOrQuery(
    isrc?: string | null,
    title?: string,
    artist?: string
  ): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string; isrc?: string }> {
    if (isrc) {
      const data = await fetchJsonSafe(`https://api.deezer.com/track/isrc:${encodeURIComponent(isrc)}`);
      if (data && !data.error && data.link) {
        return {
          url: sanitizeHttpUrl(data.link),
          title: cleanText(data.title || data.title_short),
          artist: cleanText(data.artist?.name),
          artworkUrl: sanitizeHttpUrl(
            data.album?.cover_xl || data.album?.cover_big || data.cover_xl
          ),
          isrc: normalizeIsrc(data.isrc || isrc) || isrc,
        };
      }
    }
    if (title) {
      const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
      const q = primaryArtist ? `artist:"${primaryArtist}" track:"${title}"` : title;
      const data = await fetchJsonSafe(
        `https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=8`
      );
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
          url: sanitizeHttpUrl(match.link),
          title: cleanText(match.title || match.title_short),
          artist: cleanText(match.artist?.name),
          artworkUrl: sanitizeHttpUrl(
            match.album?.cover_xl || match.album?.cover_big
          ),
          isrc: normalizeIsrc(match.isrc || "") || undefined,
        };
      }
    }
    return {};
  }

  async function resolveAppleMusicByQuery(
    title?: string,
    artist?: string
  ): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string }> {
    if (!title) return {};
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const term = [title, primaryArtist].filter(Boolean).join(" ");
    const data = await fetchJsonSafe(
      `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=10`
    );
    const items: any[] = Array.isArray(data?.results) ? data.results : [];
    const normTarget = normalizeForMatch(title);
    const candidates = items.filter((item) =>
      isStrictTrackMatch(title, artist, String(item.trackName || ""), String(item.artistName || ""))
    );
    const match =
      candidates.find((item) => normalizeForMatch(String(item.trackName || "")) === normTarget) ||
      candidates[0];
    if (match?.trackViewUrl) {
      const artRaw = String(match.artworkUrl100 || "").replace(
        /\d+x\d+bb\.(jpg|png)$/i,
        "1000x1000bb.jpg"
      );
      return {
        url: sanitizeHttpUrl(match.trackViewUrl),
        title: cleanText(match.trackName),
        artist: cleanText(match.artistName),
        artworkUrl: sanitizeHttpUrl(artRaw),
      };
    }
    return {};
  }

  async function resolveJioSaavnByQuery(
    title?: string,
    artist?: string
  ): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string }> {
    if (!title) return {};
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const q = [title, primaryArtist].filter(Boolean).join(" ");
    const data = await fetchJsonSafe(
      `https://www.jiosaavn.com/api.php?__call=search.getResults&q=${encodeURIComponent(q)}&_format=json&_marker=0&n=10`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "application/json",
        },
      }
    );
    const items: any[] = Array.isArray(data?.results) ? data.results : [];
    const normTarget = normalizeForMatch(title);
    const candidates = items.filter((item) => {
      const candTitle = decodeHtmlEntities(String(item.song || item.title || ""));
      const candArtist = decodeHtmlEntities(
        String(item.primary_artists || item.more_info?.artistMap?.primary_artists?.map((a: any) => a?.name).join(", ") || item.singers || "")
      );
      return isStrictTrackMatch(title, artist, candTitle, candArtist);
    });
    const match =
      candidates.find((item) =>
        normalizeForMatch(decodeHtmlEntities(String(item.song || item.title || ""))) === normTarget
      ) || candidates[0];
    if (match?.perma_url) {
      const safeUrl = sanitizeHttpUrl(String(match.perma_url));
      if (safeUrl && safeUrl.includes("jiosaavn.com")) {
        const img = typeof match.image === "string"
          ? match.image.replace(/-\d+x\d+\.(jpg|jpeg|png)$/i, "-500x500.$1")
          : undefined;
        return {
          url: safeUrl,
          title: cleanText(match.song || match.title),
          artist: cleanText(match.primary_artists || match.singers),
          artworkUrl: sanitizeHttpUrl(img),
        };
      }
    }
    return {};
  }

  async function resolveSpotifyViaApi(
    isrc?: string | null,
    title?: string,
    artist?: string
  ): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string }> {
    const token = await getSpotifyAppToken();
    if (!token) return {};

    let q = "";
    if (isrc) {
      q = `isrc:${isrc}`;
    } else if (title) {
      q = artist ? `track:${title} artist:${artist}` : `track:${title}`;
    } else {
      return {};
    }

    const data = await fetchJsonSafe(
      `https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=track&limit=3`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const items: any[] = Array.isArray(data?.tracks?.items) ? data.tracks.items : [];
    const match = isrc
      ? items[0]
      : items.find((item) =>
          isStrictTrackMatch(
            title || "",
            artist,
            String(item.name || ""),
            Array.isArray(item.artists) ? item.artists.map((a: any) => a?.name).join(", ") : ""
          )
        );
    if (match?.external_urls?.spotify) {
      return {
        url: sanitizeHttpUrl(match.external_urls.spotify),
        title: cleanText(match.name),
        artist: Array.isArray(match.artists)
          ? cleanText(match.artists.map((a: any) => a?.name).filter(Boolean).join(", "))
          : undefined,
        artworkUrl: sanitizeHttpUrl(match.album?.images?.[0]?.url),
      };
    }
    return {};
  }

  async function resolveYouTubeViaApi(
    isrc?: string | null,
    title?: string,
    artist?: string
  ): Promise<{ youtubeUrl?: string; youtubeMusicUrl?: string }> {
    const apiKey = (process.env.YOUTUBE_API_KEY || "").trim();
    if (!apiKey) return {};
    const query = [title, artist].filter(Boolean).join(" ") || (isrc ? String(isrc) : "");
    if (!query) return {};

    const data = await fetchJsonSafe(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=3&q=${encodeURIComponent(
        query
      )}&key=${encodeURIComponent(apiKey)}`
    );
    const items: any[] = Array.isArray(data?.items) ? data.items : [];
    const videoId = items[0]?.id?.videoId;
    if (typeof videoId === "string" && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
        youtubeMusicUrl: `https://music.youtube.com/watch?v=${videoId}`,
      };
    }
    return {};
  }

  function buildSearchLinks(
    query: string,
    existing: Partial<Record<PlatformKey, { url: string; label: string; exact: boolean }>>
  ): Array<{ platform: PlatformKey; label: string; url: string }> {
    const q = encodeURIComponent(query.trim());
    if (!q) return [];
    const candidates: Array<{ platform: PlatformKey; label: string; url: string }> = [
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

  app.post("/api/smartlink/resolve", async (req, res) => {
    const clientIp = String(req.ip || req.socket.remoteAddress || "unknown");
    if (!checkRateLimit(clientIp, 25, 60_000)) {
      res.status(429).json({ error: "Too many lookup requests. Please wait a moment." });
      return;
    }

    try {
      const body = req.body || {};
      const rawInput = typeof body.input === "string" ? body.input.trim() : "";
      const explicitIsrc = normalizeIsrc(rawInput) || normalizeIsrc(String(body.isrc || ""));
      const hasUrl = /^https?:\/\//i.test(rawInput) || Boolean(parseAllowedUrl(rawInput));

      let inputType: "isrc" | "url" | "query" = "query";
      let isrc: string | null = explicitIsrc;
      let title: string | undefined = cleanText(body.title);
      let artist: string | undefined = cleanText(body.artist);
      let artworkUrl: string | undefined;

      const links: Partial<Record<PlatformKey, { url: string; label: string; exact: boolean }>> = {};

      if (explicitIsrc && !hasUrl) {
        inputType = "isrc";
      } else if (hasUrl) {
        inputType = "url";
        const parsed = parseAllowedUrl(rawInput);
        if (!parsed) {
          res.status(400).json({ error: "Please enter a valid ISRC code (e.g. INZ031410467) or a supported streaming link." });
          return;
        }
        const detected = await detectTrackMetadata(parsed.toString());
        links[detected.platform] = {
          url: detected.url,
          label: detected.platformLabel,
          exact: true,
        };
        if (detected.title) title = detected.title;
        if (detected.artist) artist = detected.artist;
        if (detected.artworkUrl) artworkUrl = detected.artworkUrl;

        // If input is a Deezer URL, grab exact ISRC directly
        if (detected.platform === "deezer") {
          const dInfo = extractDeezerId(parsed);
          if (dInfo?.type === "track") {
            const dData = await fetchJsonSafe(`https://api.deezer.com/track/${dInfo.id}`);
            const dIsrc = normalizeIsrc(dData?.isrc || "");
            if (dIsrc) isrc = dIsrc;
          }
        }
      } else if (rawInput) {
        // Treat plain text like "Artist - Song" or "Song Artist" as a query
        if (rawInput.includes(" - ")) {
          const [left, ...rest] = rawInput.split(" - ");
          artist = cleanText(left);
          title = cleanText(rest.join(" - "));
        } else {
          title = cleanText(rawInput);
        }
      }

      if (!isrc && !title) {
        res.status(400).json({
          error: "Enter a valid ISRC (like INZ031410467), a single streaming link, or a song title.",
        });
        return;
      }

      // First resolve via Deezer & Spotify API (when ISRC is provided) to lock down exact title/artist/cover
      type ResolvedTrack = { url?: string; title?: string; artist?: string; artworkUrl?: string; isrc?: string };
      type ResolvedYouTube = { youtubeUrl?: string; youtubeMusicUrl?: string };

      if (isrc) {
        const [dzIsrc, spIsrc] = await Promise.all([
          !links.deezer ? resolveDeezerByIsrcOrQuery(isrc, title, artist) : Promise.resolve({} as ResolvedTrack),
          !links.spotify ? resolveSpotifyViaApi(isrc, title, artist) : Promise.resolve({} as ResolvedTrack),
        ]);
        if (dzIsrc.url) {
          links.deezer = { url: dzIsrc.url, label: "Deezer", exact: true };
          if (!title && dzIsrc.title) title = dzIsrc.title;
          if (!artist && dzIsrc.artist) artist = dzIsrc.artist;
          if (!artworkUrl && dzIsrc.artworkUrl) artworkUrl = dzIsrc.artworkUrl;
        }
        if (spIsrc.url) {
          links.spotify = { url: spIsrc.url, label: "Spotify", exact: true };
          if (!title && spIsrc.title) title = spIsrc.title;
          if (!artist && spIsrc.artist) artist = spIsrc.artist;
          if (!artworkUrl && spIsrc.artworkUrl) artworkUrl = spIsrc.artworkUrl;
        }
      }

      // Now cross-match remaining platforms in parallel using verified title + artist
      const [appleRes, saavnRes, dzRes, spRes, ytRes] = await Promise.all([
        !links.appleMusic && title ? resolveAppleMusicByQuery(title, artist) : Promise.resolve({} as ResolvedTrack),
        !links.jioSaavn && title ? resolveJioSaavnByQuery(title, artist) : Promise.resolve({} as ResolvedTrack),
        !links.deezer && title ? resolveDeezerByIsrcOrQuery(null, title, artist) : Promise.resolve({} as ResolvedTrack),
        !links.spotify && title ? resolveSpotifyViaApi(null, title, artist) : Promise.resolve({} as ResolvedTrack),
        !links.youtube && (title || isrc) ? resolveYouTubeViaApi(isrc, title, artist) : Promise.resolve({} as ResolvedYouTube),
      ]);

      if (appleRes.url) {
        links.appleMusic = { url: appleRes.url, label: "Apple Music", exact: true };
        if (!title && appleRes.title) title = appleRes.title;
        if (!artist && appleRes.artist) artist = appleRes.artist;
        if (!artworkUrl && appleRes.artworkUrl) artworkUrl = appleRes.artworkUrl;
      }
      if (saavnRes.url) {
        links.jioSaavn = { url: saavnRes.url, label: "JioSaavn", exact: true };
        if (!title && saavnRes.title) title = saavnRes.title;
        if (!artist && saavnRes.artist) artist = saavnRes.artist;
        if (!artworkUrl && saavnRes.artworkUrl) artworkUrl = saavnRes.artworkUrl;
      }
      if (dzRes.url) {
        links.deezer = { url: dzRes.url, label: "Deezer", exact: true };
        if (!isrc && dzRes.isrc) isrc = dzRes.isrc;
        if (!artworkUrl && dzRes.artworkUrl) artworkUrl = dzRes.artworkUrl;
      }
      if (spRes.url) {
        links.spotify = { url: spRes.url, label: "Spotify", exact: true };
        if (!artworkUrl && spRes.artworkUrl) artworkUrl = spRes.artworkUrl;
      }
      if (ytRes.youtubeUrl) {
        links.youtube = { url: ytRes.youtubeUrl, label: "YouTube", exact: true };
      }
      if (ytRes.youtubeMusicUrl && !links.youtubeMusic) {
        links.youtubeMusic = { url: ytRes.youtubeMusicUrl, label: "YouTube Music", exact: true };
      }

      const searchQuery = [title, artist].filter(Boolean).join(" ");
      const searchLinks = searchQuery ? buildSearchLinks(searchQuery, links) : [];

      res.json({
        inputType,
        isrc: isrc || undefined,
        title,
        artist,
        artworkUrl,
        links,
        searchLinks,
        configured: {
          spotifyApi: Boolean((process.env.SPOTIFY_CLIENT_ID || "").trim() && (process.env.SPOTIFY_CLIENT_SECRET || "").trim()),
          youtubeApi: Boolean((process.env.YOUTUBE_API_KEY || "").trim()),
        },
      });
    } catch {
      res.status(500).json({ error: "Could not auto-find links right now. Please try again." });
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

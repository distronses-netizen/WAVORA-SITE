import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const PEAR_AI_MODEL = "gemini-helium";
const pearAiApiKey = (process.env.GEMINI_API_KEY || "").trim();
const pearAiClient = pearAiApiKey
  ? new GoogleGenAI({
      apiKey: pearAiApiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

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

  // Gaana song page OG title format: "Song Name Song|Artist Name|Album Name| Listen to new songs..."
  if (platform === "gaana" && title.includes("|")) {
    const segs = title.split("|").map((s) => s.trim()).filter(Boolean);
    if (segs.length >= 2 && /listen to|mp3 song|download|gaana\.com/i.test(title)) {
      title = cleanText(segs[0].replace(/\s+song$/i, ""));
      const gaanaArtist = cleanText(segs[1]);
      if (gaanaArtist && !isGenericArtist(gaanaArtist) && !/listen to|mp3|download|gaana/i.test(gaanaArtist)) {
        artist = gaanaArtist;
      }
      if (!artist && rawDesc) {
        const descMatch = decodeHtmlEntities(rawDesc).match(/\bsong\s+by\s+([^.,|•\n]+?)(?:\s*\.\s*Play|\s+on\s+|$)/i);
        if (descMatch?.[1] && !isGenericArtist(descMatch[1])) artist = cleanText(descMatch[1]);
      }
      return {
        title: isGenericTitle(title) ? undefined : cleanText(title),
        artist: isGenericArtist(artist) ? undefined : cleanText(artist),
      };
    }
  }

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
            // JioSaavn titles are often "Song - Artist" or "Song - Song by Artist"
            title = cleanText(left);
            const cleanedRight = cleanText(
              right.replace(/^(?:song|track|album|single|music)\s+by\s+/i, "")
            );
            if (!artist || isGenericArtist(artist)) artist = cleanedRight;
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

  // Strip any leftover leading "Song by " / "Music by " prefix on artist names
  if (artist) {
    artist = cleanText(artist.replace(/^(?:song|track|album|single|music)\s+by\s+/i, ""));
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

  // 5b. AMAZON MUSIC: song.link SSR metadata (exact title, artist, clean artwork) + watermark-free OG fallback
  if (platform === "amazonMusic") {
    try {
      const slData = await fetchSongLinkData(parsed.toString());
      if (slData.title || slData.artist || slData.artworkUrl) {
        return {
          ...baseResult,
          title: slData.title && !isGenericTitle(slData.title) ? slData.title : undefined,
          artist: slData.artist && !isGenericArtist(slData.artist) ? slData.artist : undefined,
          artworkUrl: cleanAmazonArtworkUrl(slData.artworkUrl) || slData.artworkUrl,
          source: "opengraph",
        };
      }
    } catch {
      // Fall through to Amazon OG
    }

    try {
      const amzRes = await safeFetchWithRedirects(parsed.toString(), {
        ...browserHeaders,
        "User-Agent": "facebookexternalhit/1.1",
      });
      if (amzRes.text) {
        const metas = extractMetaTags(amzRes.text);
        const ld = extractJsonLd(amzRes.text);
        const rawTitle = ld.title || metas["og:title"] || metas["twitter:title"] || metas["__title"];
        const rawDesc = metas["og:description"] || metas["description"] || metas["twitter:description"];
        const rawArt = ld.artworkUrl || metas["og:image"] || metas["twitter:image"] || metas["twitter:image:src"];
        const parsedNames = parseArtistAndTitle("amazonMusic", rawTitle, rawDesc, ld.artist);
        const validTitle = !isGenericTitle(parsedNames.title) ? parsedNames.title : undefined;
        let validArtist = !isGenericArtist(parsedNames.artist) ? parsedNames.artist : undefined;
        let validArt = cleanAmazonArtworkUrl(sanitizeHttpUrl(rawArt));

        if (validTitle && !validArtist) {
          const itunesHit = await lookupArtistViaItunes(
            validTitle,
            `${rawTitle || ""} ${rawDesc || ""}`,
            browserHeaders["User-Agent"]
          );
          if (itunesHit.artist) validArtist = itunesHit.artist;
          if (!validArt && itunesHit.artworkUrl) validArt = itunesHit.artworkUrl;
        }
        if (validTitle || validArtist || validArt) {
          return {
            ...baseResult,
            url: amzRes.finalUrl || baseResult.url,
            title: validTitle,
            artist: validArtist,
            artworkUrl: validArt,
            source: "opengraph",
          };
        }
      }
    } catch {
      // Fall through to generic OG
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
      if (artworkUrl && platform === "gaana") {
        artworkUrl = artworkUrl.replace(/\/size_(?:s|m)\.(jpg|jpeg|png)$/i, "/size_l.$1");
      }
      if (artworkUrl && platform === "amazonMusic") {
        artworkUrl = cleanAmazonArtworkUrl(artworkUrl);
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

function cleanAmazonArtworkUrl(raw?: string): string | undefined {
  const safe = sanitizeHttpUrl(raw);
  if (!safe) return undefined;
  // Strip Amazon Music sticker overlay suffix (._US500_..._PJamznMusicLogoSticker..._.jpg -> .jpg)
  return safe.replace(/\._[^/]+\.(jpg|jpeg|png)$/i, ".$1");
}

function diceSimilarity(a: string, b: string): number {
  const s1 = normalizeForMatch(a).replace(/\s+/g, "");
  const s2 = normalizeForMatch(b).replace(/\s+/g, "");
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (s1.length < 2 || s2.length < 2) return 0;
  const bigrams = new Map<string, number>();
  for (let i = 0; i < s1.length - 1; i++) {
    const bg = s1.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
  }
  let matches = 0;
  for (let i = 0; i < s2.length - 1; i++) {
    const bg = s2.slice(i, i + 2);
    const count = bigrams.get(bg) || 0;
    if (count > 0) {
      matches++;
      bigrams.set(bg, count - 1);
    }
  }
  return (2 * matches) / (s1.length + s2.length - 2);
}

function isFuzzyArtistMatch(targetArtist: string | undefined, candidateArtist: string): boolean {
  if (!targetArtist) return true;
  const normCand = normalizeForMatch(candidateArtist);
  if (!normCand) return false;
  const targetTokens = targetArtist
    .split(/[,&/]|feat\.?|ft\.?|x/i)
    .map((t) => normalizeForMatch(t))
    .filter((t) => t.length >= 2);
  if (targetTokens.length === 0) return true;
  if (targetTokens.some((tok) => normCand.includes(tok))) return true;
  const candTokens = normCand.split(" ").filter((t) => t.length >= 3);
  for (const t of targetTokens) {
    if (diceSimilarity(t, normCand) >= 0.72) return true;
    const tWords = t.split(" ").filter((w) => w.length >= 3);
    if (
      tWords.length >= 1 &&
      tWords.every((tw) => candTokens.some((cw) => diceSimilarity(tw, cw) >= 0.72))
    ) {
      return true;
    }
  }
  return false;
}

const SONG_LINK_PLATFORM_MAP: Record<string, PlatformKey> = {
  spotify: "spotify",
  appleMusic: "appleMusic",
  youtube: "youtube",
  youtubeMusic: "youtubeMusic",
  amazonMusic: "amazonMusic",
  deezer: "deezer",
  tidal: "tidal",
  soundcloud: "soundCloud",
  audiomack: "audiomack",
  boomplay: "boomplay",
};

async function fetchSongLinkData(target: string): Promise<{
  title?: string;
  artist?: string;
  artworkUrl?: string;
  links: Partial<Record<PlatformKey, string>>;
}> {
  const result: {
    title?: string;
    artist?: string;
    artworkUrl?: string;
    links: Partial<Record<PlatformKey, string>>;
  } = { links: {} };

  let slUrl = "";
  if (/^https?:\/\//i.test(target)) {
    const parsedTarget = parseAllowedUrl(target);
    if (!parsedTarget) return result;
    slUrl = `https://song.link/${parsedTarget.toString()}`;
  } else if (/^[sidy]\/[a-zA-Z0-9_-]+$/.test(target)) {
    slUrl = `https://song.link/${target}`;
  } else {
    return result;
  }

  try {
    const res = await safeFetchWithRedirects(
      slUrl,
      {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      750_000
    );
    if (!res.ok || !res.text) return result;
    const match = res.text.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!match?.[1]) return result;
    const payload = JSON.parse(match[1]);
    const sections: any[] = payload?.props?.pageProps?.pageData?.sections;
    if (!Array.isArray(sections)) return result;

    for (const sec of sections) {
      if (sec?.sectionId === "section|auto|albumArt") {
        if (!result.title && typeof sec.title === "string") result.title = cleanText(sec.title);
        if (!result.artist && typeof sec.artistName === "string") result.artist = cleanText(sec.artistName);
        if (!result.artworkUrl && typeof sec.thumbnailUrl === "string") {
          result.artworkUrl = sanitizeHttpUrl(sec.thumbnailUrl);
        }
      }
      if (Array.isArray(sec?.links)) {
        for (const link of sec.links) {
          const mappedKey = SONG_LINK_PLATFORM_MAP[String(link?.platform || "")];
          const safeUrl = sanitizeHttpUrl(link?.url);
          if (mappedKey && safeUrl && !result.links[mappedKey]) {
            result.links[mappedKey] = safeUrl;
          }
        }
      }
    }
  } catch {
    // Graceful fallback if song.link times out or changes layout
  }
  return result;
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

  const ARTIST_STOP_WORDS = new Set([
    "the", "and", "official", "music", "records", "record", "studio", "studios",
    "label", "labels", "productions", "entertainment", "films", "pictures", "india",
    "various", "artists", "artist", "feat", "featuring", "ft", "vevo", "topic",
    "original", "soundtrack", "motion", "picture", "presents", "channel", "audio",
    "video", "lyrics", "singh", "kumar", "sharma", "khan", "kapoor", "verma",
  ]);

  function splitArtistNames(raw: string): string[] {
    return raw
      .split(/[,&;/|]|(?:\s+(?:feat|ft|with|vs)\.?\s+)|(?:\s+x\s+)/i)
      .map((t) => normalizeForMatch(t))
      .filter((t) => t.length >= 2);
  }

  function isDurationClose(refDurationSec?: number | null, candDurationSec?: number | null, toleranceSec = 7): boolean {
    if (!refDurationSec || !candDurationSec || refDurationSec <= 0 || candDurationSec <= 0) {
      return true;
    }
    return Math.abs(refDurationSec - candDurationSec) <= toleranceSec;
  }

  function isStrictTrackMatch(
    targetTitle: string,
    targetArtist: string | undefined,
    candidateTitle: string,
    candidateArtist: string,
    refDurationSec?: number | null,
    candDurationSec?: number | null
  ): boolean {
    const normTargetTitle = normalizeForMatch(targetTitle);
    const normCandTitle = normalizeForMatch(candidateTitle);
    if (!normTargetTitle || !normCandTitle) return false;

    const titleOk =
      normCandTitle === normTargetTitle ||
      normCandTitle.startsWith(`${normTargetTitle} from `) ||
      normTargetTitle.startsWith(`${normCandTitle} from `) ||
      normCandTitle === `${normTargetTitle} original` ||
      normTargetTitle === `${normCandTitle} original`;
    if (!titleOk) return false;

    if (!isDurationClose(refDurationSec, candDurationSec, 7)) {
      return false;
    }

    if (!targetArtist) {
      return normCandTitle === normTargetTitle;
    }

    const normCandArtist = normalizeForMatch(candidateArtist);
    if (!normCandArtist) return false;

    const targetNames = splitArtistNames(targetArtist);
    const candNames = splitArtistNames(candidateArtist);
    if (targetNames.length === 0) return normCandTitle === normTargetTitle;

    // Require a full artist name match (or high similarity >= 0.80) — never match only "Singh" / "Kumar" / "Official"
    for (const tn of targetNames) {
      if (ARTIST_STOP_WORDS.has(tn)) continue;
      if (candNames.some((cn) => cn === tn || diceSimilarity(tn, cn) >= 0.80)) {
        return true;
      }
      // If full multi-word artist name appears intact inside candidate artist string
      if (tn.includes(" ") && normCandArtist.includes(tn)) {
        return true;
      }
    }
    return false;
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
    artist?: string,
    refDurationSec?: number | null
  ): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string; isrc?: string; durationSec?: number }> {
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
          durationSec: Number(data.duration) > 0 ? Number(data.duration) : undefined,
        };
      }
    }
    if (title) {
      const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
      const q = primaryArtist ? `artist:"${primaryArtist}" track:"${title}"` : title;
      const data = await fetchJsonSafe(
        `https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=10`
      );
      const items: any[] = Array.isArray(data?.data) ? data.data : [];
      const normTarget = normalizeForMatch(title);
      const candidates = items.filter((item) =>
        isStrictTrackMatch(
          title,
          artist,
          String(item.title || ""),
          String(item.artist?.name || ""),
          refDurationSec,
          Number(item.duration) || undefined
        )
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
          durationSec: Number(match.duration) > 0 ? Number(match.duration) : undefined,
        };
      }
    }
    return {};
  }

  async function resolveAppleMusicByQuery(
    title?: string,
    artist?: string,
    refDurationSec?: number | null
  ): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string; durationSec?: number }> {
    if (!title) return {};
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const term = [title, primaryArtist].filter(Boolean).join(" ");
    const data = await fetchJsonSafe(
      `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=12`
    );
    const items: any[] = Array.isArray(data?.results) ? data.results : [];
    const normTarget = normalizeForMatch(title);
    const candidates = items.filter((item) =>
      isStrictTrackMatch(
        title,
        artist,
        String(item.trackName || ""),
        String(item.artistName || ""),
        refDurationSec,
        item.trackTimeMillis ? Math.round(Number(item.trackTimeMillis) / 1000) : undefined
      )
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
        durationSec: match.trackTimeMillis ? Math.round(Number(match.trackTimeMillis) / 1000) : undefined,
      };
    }
    return {};
  }

  async function resolveJioSaavnByQuery(
    title?: string,
    artist?: string,
    refDurationSec?: number | null
  ): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string; durationSec?: number }> {
    if (!title) return {};
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const q = [title, primaryArtist].filter(Boolean).join(" ");
    const data = await fetchJsonSafe(
      `https://www.jiosaavn.com/api.php?__call=search.getResults&q=${encodeURIComponent(q)}&_format=json&_marker=0&n=12`,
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
    const wantsSpecial = /\b(karaoke|instrumental|remix|lofi|slowed|reverb|cover|ringtone|8d|unplugged|reprise|mashup)\b/i.test(title);
    const candidates = items.filter((item) => {
      const candTitleRaw = decodeHtmlEntities(String(item.song || item.title || ""));
      if (!wantsSpecial && /\b(karaoke|instrumental|originally\s+perf|in\s+the\s+style\s+of|ringtone|8d\s+audio|lofi\s+flip|dance\s+mix)\b/i.test(candTitleRaw)) {
        return false;
      }
      const candArtist = decodeHtmlEntities(
        String(item.primary_artists || item.more_info?.artistMap?.primary_artists?.map((a: any) => a?.name).join(", ") || item.singers || "")
      );
      const candDur = Number(item.duration || item.more_info?.duration) || undefined;
      return isStrictTrackMatch(title, artist, candTitleRaw, candArtist, refDurationSec, candDur);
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
          durationSec: Number(match.duration || match.more_info?.duration) || undefined,
        };
      }
    }
    return {};
  }

  async function resolveGaanaByQuery(
    title?: string,
    artist?: string
  ): Promise<{ url?: string; title?: string; artist?: string; artworkUrl?: string }> {
    if (!title) return {};
    const normTitle = normalizeForMatch(title);
    if (!normTitle || normTitle.length < 2) return {};
    const baseSlug = normTitle.replace(/\s+/g, "-").replace(/^-+|-+$/g, "");
    const titleWords = normTitle.split(" ").filter((w) => w.length >= 2);
    const wantsSpecial = /\b(karaoke|instrumental|remix|lofi|slowed|reverb|cover|ringtone|8d|unplugged|reprise|mashup)\b/i.test(title);
    const specialSlugRe = /(karaoke|instrumental|in-the-style-of|originally-performed-by|ringtone|8d-audio|remix|mashup|unplugged|reprise|slowed|reverb|lofi|dj-)/i;
    const browserUa =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

    const candidateSlugs: string[] = [];
    if (baseSlug) candidateSlugs.push(baseSlug);

    // Also pull candidate song slugs from Gaana SSR search HTML
    try {
      const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
      const q = [title, primaryArtist].filter(Boolean).join(" ");
      const searchRes = await safeFetchWithRedirects(
        `https://gaana.com/search/${encodeURIComponent(q)}`,
        {
          "User-Agent": browserUa,
          Accept: "text/html,application/xhtml+xml",
        },
        600_000
      );
      if (searchRes.ok && searchRes.text) {
        const slugMatches = searchRes.text.match(/\/song\/[a-z0-9-]+/g) || [];
        const unique = Array.from(new Set(slugMatches.map((m) => m.replace(/^\/song\//, ""))));
        const scored = unique
          .filter((slug) => {
            if (!wantsSpecial && specialSlugRe.test(slug)) {
              return false;
            }
            const slugNorm = slug.replace(/-\d+(?:-\d+)*$/, "").replace(/-/g, " ");
            return slugNorm === normTitle || slugNorm.startsWith(`${normTitle} from `);
          })
          .sort((a, b) => {
            const score = (s: string) => {
              let pts = 0;
              if (s === baseSlug) pts += 100;
              if (s.startsWith(`${baseSlug}-from-`)) pts += 80;
              const sw = s.split("-");
              for (const w of titleWords) {
                if (sw.includes(w)) pts += 10;
              }
              return pts - s.length * 0.05;
            };
            return score(b) - score(a);
          });
        for (const s of scored.slice(0, 4)) {
          if (!candidateSlugs.includes(s)) candidateSlugs.push(s);
        }
      }
    } catch {
      // Keep direct slug attempt
    }

    const slugsToCheck = candidateSlugs.slice(0, 4);
    const checks = await Promise.all(
      slugsToCheck.map(async (slug) => {
        const url = `https://gaana.com/song/${slug}`;
        try {
          const res = await safeFetchWithRedirects(
            url,
            { "User-Agent": browserUa, Accept: "text/html,application/xhtml+xml" },
            350_000
          );
          if (!res.ok || !res.text) return null;
          const metas = extractMetaTags(res.text);
          const rawTitle = metas["og:title"] || metas["twitter:title"] || metas["__title"];
          const rawDesc = metas["og:description"] || metas["description"];
          const parsedNames = parseArtistAndTitle("gaana", rawTitle, rawDesc);
          if (!parsedNames.title || isGenericTitle(parsedNames.title)) return null;
          const candNormTitle = normalizeForMatch(parsedNames.title);
          const titleOk =
            candNormTitle === normTitle ||
            candNormTitle.startsWith(`${normTitle} from `) ||
            normTitle.startsWith(`${candNormTitle} from `);
          if (!titleOk) return null;
          if (
            !wantsSpecial &&
            /\b(karaoke|instrumental|in the style of|remix|mashup|unplugged|reprise|slowed|reverb|lofi)\b/i.test(
              `${rawTitle || ""} ${slug}`
            )
          ) {
            return null;
          }
          // When target artist is known, require a verified artist extracted from the Gaana page
          if (artist && (!parsedNames.artist || !isFuzzyArtistMatch(artist, parsedNames.artist))) {
            return null;
          }
          const rawArt = metas["og:image"] || metas["twitter:image"];
          const art = sanitizeHttpUrl(
            rawArt ? rawArt.replace(/\/size_(?:s|m)(?:_\d+)?\.(jpg|jpeg|png)$/i, "/size_l.$1") : undefined
          );
          return {
            url: res.finalUrl && res.finalUrl.includes("gaana.com/song/") ? res.finalUrl : url,
            title: parsedNames.title,
            artist: parsedNames.artist,
            artworkUrl: art,
            exactTitle: candNormTitle === normTitle,
          };
        } catch {
          return null;
        }
      })
    );

    const valid = checks.filter((c): c is NonNullable<typeof c> => Boolean(c));
    const best = valid.find((c) => c.exactTitle) || valid[0];
    if (best) {
      return {
        url: best.url,
        title: best.title,
        artist: best.artist,
        artworkUrl: best.artworkUrl,
      };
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

  async function resolveYouTubeViaSearch(
    title?: string,
    artist?: string
  ): Promise<{ youtubeUrl?: string; youtubeMusicUrl?: string }> {
    if (!title) return {};
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const query = [title, primaryArtist, "official"].filter(Boolean).join(" ");
    const normTarget = normalizeForMatch(title);
    const wantsSpecial = /\b(karaoke|instrumental|remix|lofi|slowed|reverb|cover|ringtone|8d|unplugged|reprise|mashup|reaction|live)\b/i.test(title);
    const badRe = /\b(karaoke|instrumental|reaction|tutorial|lesson|guitar|piano cover|status|whatsapp|shorts|8d audio|slowed|reverb|ringtone)\b/i;

    try {
      const searchRes = await safeFetchWithRedirects(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
        {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
          Accept: "text/html,application/xhtml+xml",
        },
        900_000
      );
      if (!searchRes.ok || !searchRes.text) return {};
      const idMatches = searchRes.text.match(/"videoId":"([a-zA-Z0-9_-]{11})"/g) || [];
      const uniqueIds = Array.from(
        new Set(idMatches.map((m) => m.slice(11, 22)))
      ).slice(0, 6);
      if (uniqueIds.length === 0) return {};

      const checks = await Promise.all(
        uniqueIds.map(async (vid) => {
          const vUrl = `https://www.youtube.com/watch?v=${vid}`;
          const oembed = await fetchJsonSafe(
            `https://www.youtube.com/oembed?url=${encodeURIComponent(vUrl)}&format=json`,
            undefined,
            80_000
          );
          if (!oembed?.title) return null;
          const rawYtTitle = String(oembed.title);
          const author = String(oembed.author_name || "");
          if (!wantsSpecial && badRe.test(rawYtTitle)) return null;
          const normYt = normalizeForMatch(rawYtTitle);
          const titleTokens = normTarget.split(" ").filter((w) => w.length >= 2);
          const matchesTitle =
            normYt.includes(normTarget) ||
            (titleTokens.length > 0 && titleTokens.every((w) => normYt.includes(w)));
          if (!matchesTitle) return null;
          const isTopic = /-\s*topic$/i.test(author.trim());
          const isOfficial =
            isTopic ||
            /vevo|official|t-series|sony music|zee music|saregama|tips|yrf|universal|warner|atlantic|columbia|republic/i.test(
              author
            ) ||
            /official\s*(music\s*)?video|official\s*audio/i.test(rawYtTitle);
          return {
            vid,
            isTopic,
            isOfficial,
            artistMatch: isFuzzyArtistMatch(artist, `${author} ${rawYtTitle}`),
          };
        })
      );

      const valid = checks.filter((c): c is NonNullable<typeof c> => Boolean(c));
      if (valid.length === 0) return {};
      // When artist is known, ONLY accept a video whose channel/title actually matches that artist
      const artistMatched = artist ? valid.filter((c) => c.artistMatch) : valid;
      if (artistMatched.length === 0) return {};
      const preferredVideo =
        artistMatched.find((c) => c.isOfficial) || artistMatched[0];
      const preferredTopic =
        artistMatched.find((c) => c.isTopic) || preferredVideo;

      return {
        youtubeUrl: `https://www.youtube.com/watch?v=${preferredVideo.vid}`,
        youtubeMusicUrl: `https://music.youtube.com/watch?v=${preferredTopic.vid}`,
      };
    } catch {
      return {};
    }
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

  // Candidate song picker endpoint so users searching by song name pick the EXACT track (never a wrong #1 guess)
  app.post("/api/smartlink/search", async (req, res) => {
    const clientIp = String(req.ip || req.socket.remoteAddress || "unknown");
    if (!checkRateLimit(clientIp, 30, 60_000)) {
      res.status(429).json({ error: "Too many search requests. Please wait a moment." });
      return;
    }
    try {
      const q = typeof req.body?.query === "string" ? req.body.query.trim() : "";
      if (q.length < 2) {
        res.status(400).json({ error: "Enter at least 2 characters to search." });
        return;
      }

      const [itunesData, deezerData] = await Promise.all([
        fetchJsonSafe(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=8`),
        fetchJsonSafe(`https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=6`),
      ]);

      type Candidate = {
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
      };
      const results: Candidate[] = [];
      const seen = new Set<string>();

      const iItems: any[] = Array.isArray(itunesData?.results) ? itunesData.results : [];
      for (const item of iItems) {
        const title = cleanText(item.trackName);
        const artist = cleanText(item.artistName);
        const url = sanitizeHttpUrl(item.trackViewUrl);
        if (!title || !artist || !url) continue;
        const key = `${normalizeForMatch(title)}::${normalizeForMatch(artist.split(/[,&]/)[0])}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const art = String(item.artworkUrl100 || "").replace(/\d+x\d+bb\.(jpg|png)$/i, "300x300bb.jpg");
        results.push({
          id: `apple-${item.trackId}`,
          title,
          artist,
          album: cleanText(item.collectionName),
          year: typeof item.releaseDate === "string" ? item.releaseDate.slice(0, 4) : undefined,
          durationSec: item.trackTimeMillis ? Math.round(Number(item.trackTimeMillis) / 1000) : undefined,
          artworkUrl: sanitizeHttpUrl(art),
          url,
          platform: "appleMusic",
        });
      }

      const dItems: any[] = Array.isArray(deezerData?.data) ? deezerData.data : [];
      for (const item of dItems) {
        const title = cleanText(item.title || item.title_short);
        const artist = cleanText(item.artist?.name);
        const url = sanitizeHttpUrl(item.link);
        if (!title || !artist || !url) continue;
        const key = `${normalizeForMatch(title)}::${normalizeForMatch(artist.split(/[,&]/)[0])}`;
        if (seen.has(key)) continue;
        seen.add(key);
        results.push({
          id: `deezer-${item.id}`,
          title,
          artist,
          album: cleanText(item.album?.title),
          durationSec: Number(item.duration) > 0 ? Number(item.duration) : undefined,
          artworkUrl: sanitizeHttpUrl(item.album?.cover_medium || item.album?.cover_big),
          url,
          platform: "deezer",
          isrc: normalizeIsrc(item.isrc || "") || undefined,
        });
      }

      res.json({ candidates: results.slice(0, 8) });
    } catch {
      res.status(500).json({ error: "Search unavailable right now." });
    }
  });

  interface PoolCandidate {
    index: number;
    url: string;
    title: string;
    artist: string;
    album?: string;
    durationSec?: number;
    artworkUrl?: string;
    isrc?: string;
    author?: string;
    isOfficial?: boolean;
    isTopic?: boolean;
  }

  interface PearAiNormalizedMeta {
    title?: string;
    artist?: string;
    album?: string;
    searchQuery?: string;
    isSpecialVersion?: boolean;
  }

  function safeParseJsonObject(raw?: string): Record<string, any> | null {
    if (!raw || typeof raw !== "string") return null;
    const trimmed = raw
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch {
      const start = trimmed.indexOf("{");
      const end = trimmed.lastIndexOf("}");
      if (start !== -1 && end > start) {
        try {
          const parsed = JSON.parse(trimmed.slice(start, end + 1));
          return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  async function withPearAiTimeout<T>(promise: Promise<T>, ms = 12000): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new Error("Pear AI timeout")), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function pearAiNormalizeSeed(params: {
    rawInput: string;
    inputType: "isrc" | "url" | "query";
    title?: string;
    artist?: string;
    isrc?: string | null;
  }): Promise<{ data: PearAiNormalizedMeta | null; used: boolean; error?: string }> {
    if (!pearAiClient) {
      return { data: null, used: false, error: "missing_key" };
    }
    try {
      const interaction = await withPearAiTimeout(
        pearAiClient.interactions.create({
          model: PEAR_AI_MODEL,
          store: false,
          generation_config: { thinking_level: "low" },
          system_instruction:
            "You are Pear AI, an expert music metadata normalizer for Indian and global releases. " +
            "Clean messy titles/artists extracted from YouTube, Spotify, Apple Music, JioSaavn, Gaana, Amazon Music, or text queries. " +
            "Strip record labels (T-Series, Zee Music, YRF, Sony Music, Saregama, Tips, VEVO), movie actor names, video tags (Official Video, Lyrical, 4K, HD, Full Song), and pipes. " +
            "Preserve true singers/composers in artist. Keep 'From \"Movie\"' out of title and put movie/album in album. " +
            "Set isSpecialVersion true ONLY if the input specifically requests remix, lofi, slowed, reverb, instrumental, karaoke, unplugged, reprise, mashup, cover, or live version. " +
            "Provide a clean short searchQuery (3-6 words, song title + primary artist) suitable for music store APIs. Return strict JSON only.",
          input: JSON.stringify({
            inputType: params.inputType,
            rawInput: params.rawInput.slice(0, 300),
            detectedTitle: params.title || "",
            detectedArtist: params.artist || "",
            isrc: params.isrc || "",
          }),
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                title: { type: "string" },
                artist: { type: "string" },
                album: { type: "string" },
                searchQuery: { type: "string" },
                isSpecialVersion: { type: "boolean" },
              },
              required: ["title", "artist", "searchQuery", "isSpecialVersion"],
            },
          },
        }),
        10000
      );

      const parsed = safeParseJsonObject(interaction.output_text);
      if (!parsed) return { data: null, used: true };
      return {
        used: true,
        data: {
          title: cleanText(parsed.title) || undefined,
          artist: cleanText(parsed.artist) || undefined,
          album: cleanText(parsed.album) || undefined,
          searchQuery: cleanText(parsed.searchQuery) || undefined,
          isSpecialVersion: Boolean(parsed.isSpecialVersion),
        },
      };
    } catch (err: any) {
      const msg = String(err?.message || "Pear AI unavailable");
      console.warn("[Pear AI normalize]", msg.slice(0, 180));
      return { data: null, used: false, error: msg.includes("429") ? "quota" : "unavailable" };
    }
  }

  async function collectAppleMusicPool(searchTerm: string): Promise<PoolCandidate[]> {
    if (!searchTerm) return [];
    const data = await fetchJsonSafe(
      `https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&entity=song&limit=8`
    );
    const items: any[] = Array.isArray(data?.results) ? data.results : [];
    const out: PoolCandidate[] = [];
    for (const item of items) {
      const url = sanitizeHttpUrl(item.trackViewUrl);
      const title = cleanText(item.trackName);
      const artist = cleanText(item.artistName);
      if (!url || !title || !artist) continue;
      const artRaw = String(item.artworkUrl100 || "").replace(
        /\d+x\d+bb\.(jpg|png)$/i,
        "1000x1000bb.jpg"
      );
      out.push({
        index: out.length,
        url,
        title,
        artist,
        album: cleanText(item.collectionName) || undefined,
        durationSec: item.trackTimeMillis ? Math.round(Number(item.trackTimeMillis) / 1000) : undefined,
        artworkUrl: sanitizeHttpUrl(artRaw),
      });
    }
    return out;
  }

  async function collectDeezerPool(searchTerm: string, title?: string, artist?: string): Promise<PoolCandidate[]> {
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const q = primaryArtist && title ? `artist:"${primaryArtist}" track:"${title}"` : searchTerm;
    if (!q) return [];
    let data = await fetchJsonSafe(
      `https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=8`
    );
    let items: any[] = Array.isArray(data?.data) ? data.data : [];
    if (items.length === 0 && searchTerm && searchTerm !== q) {
      data = await fetchJsonSafe(
        `https://api.deezer.com/search/track?q=${encodeURIComponent(searchTerm)}&limit=8`
      );
      items = Array.isArray(data?.data) ? data.data : [];
    }
    const out: PoolCandidate[] = [];
    for (const item of items) {
      const url = sanitizeHttpUrl(item.link);
      const t = cleanText(item.title || item.title_short);
      const a = cleanText(item.artist?.name);
      if (!url || !t || !a) continue;
      out.push({
        index: out.length,
        url,
        title: t,
        artist: a,
        album: cleanText(item.album?.title) || undefined,
        durationSec: Number(item.duration) > 0 ? Number(item.duration) : undefined,
        artworkUrl: sanitizeHttpUrl(item.album?.cover_xl || item.album?.cover_big),
        isrc: normalizeIsrc(item.isrc || "") || undefined,
      });
    }
    return out;
  }

  async function collectJioSaavnPool(searchTerm: string): Promise<PoolCandidate[]> {
    if (!searchTerm) return [];
    const data = await fetchJsonSafe(
      `https://www.jiosaavn.com/api.php?__call=search.getResults&q=${encodeURIComponent(searchTerm)}&_format=json&_marker=0&n=8`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "application/json",
        },
      }
    );
    const items: any[] = Array.isArray(data?.results) ? data.results : [];
    const out: PoolCandidate[] = [];
    for (const item of items) {
      const safeUrl = sanitizeHttpUrl(String(item.perma_url || ""));
      if (!safeUrl || !safeUrl.includes("jiosaavn.com")) continue;
      const t = cleanText(decodeHtmlEntities(String(item.song || item.title || "")));
      const a = cleanText(
        decodeHtmlEntities(
          String(
            item.primary_artists ||
              item.more_info?.artistMap?.primary_artists?.map((x: any) => x?.name).join(", ") ||
              item.singers ||
              ""
          )
        )
      );
      if (!t || !a) continue;
      const img =
        typeof item.image === "string"
          ? item.image.replace(/-\d+x\d+\.(jpg|jpeg|png)$/i, "-500x500.$1")
          : undefined;
      out.push({
        index: out.length,
        url: safeUrl,
        title: t,
        artist: a,
        album: cleanText(decodeHtmlEntities(String(item.album || ""))) || undefined,
        durationSec: Number(item.duration || item.more_info?.duration) || undefined,
        artworkUrl: sanitizeHttpUrl(img),
      });
    }
    return out;
  }

  async function collectGaanaPool(title: string, artist?: string): Promise<PoolCandidate[]> {
    if (!title) return [];
    const primaryArtist = artist ? artist.split(/[,&]/)[0].trim() : "";
    const q = [title, primaryArtist].filter(Boolean).join(" ");
    const normTitle = normalizeForMatch(title);
    const browserUa =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

    try {
      const searchRes = await safeFetchWithRedirects(
        `https://gaana.com/search/${encodeURIComponent(q)}`,
        { "User-Agent": browserUa, Accept: "text/html,application/xhtml+xml" },
        600_000
      );
      const slugSet = new Set<string>();
      const baseSlug = normTitle.replace(/\s+/g, "-").replace(/^-+|-+$/g, "");
      if (baseSlug) slugSet.add(baseSlug);
      if (searchRes.ok && searchRes.text) {
        const slugMatches = searchRes.text.match(/\/song\/[a-z0-9-]+/g) || [];
        for (const m of slugMatches) {
          slugSet.add(m.replace(/^\/song\//, ""));
          if (slugSet.size >= 8) break;
        }
      }
      const slugs = Array.from(slugSet).slice(0, 5);
      const checked = await Promise.all(
        slugs.map(async (slug) => {
          const songUrl = `https://gaana.com/song/${slug}`;
          const res = await safeFetchWithRedirects(
            songUrl,
            { "User-Agent": browserUa, Accept: "text/html,application/xhtml+xml" },
            400_000
          );
          if (!res.ok || !res.text) return null;
          const metas = extractMetaTags(res.text);
          const ogTitle = metas["og:title"] || metas["twitter:title"] || metas["__title"];
          const ogDesc = metas["og:description"] || metas["description"];
          const ogImage = metas["og:image"] || metas["twitter:image"];
          if (!ogTitle || (/404|not found|gaana\.com/i.test(ogTitle) && ogTitle.toLowerCase().trim() === "gaana")) {
            return null;
          }
          const parsed = parseArtistAndTitle("gaana", ogTitle, ogDesc);
          const t = cleanText(parsed.title);
          const a = cleanText(parsed.artist);
          if (!t || isGenericTitle(t)) return null;
          const hiArt = ogImage ? ogImage.replace(/size_[a-z]\.jpg/i, "size_l.jpg") : undefined;
          return {
            url: res.finalUrl || songUrl,
            title: t,
            artist: a || "",
            artworkUrl: sanitizeHttpUrl(hiArt),
          };
        })
      );
      const out: PoolCandidate[] = [];
      for (const item of checked) {
        if (!item) continue;
        out.push({ index: out.length, ...item });
      }
      return out;
    } catch {
      return [];
    }
  }

  async function collectYouTubePool(searchTerm: string): Promise<PoolCandidate[]> {
    if (!searchTerm) return [];
    try {
      const searchRes = await safeFetchWithRedirects(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(`${searchTerm} official`)}`,
        {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
          Accept: "text/html,application/xhtml+xml",
        },
        900_000
      );
      if (!searchRes.ok || !searchRes.text) return [];
      const idMatches = searchRes.text.match(/"videoId":"([a-zA-Z0-9_-]{11})"/g) || [];
      const uniqueIds = Array.from(new Set(idMatches.map((m) => m.slice(11, 22)))).slice(0, 6);
      if (uniqueIds.length === 0) return [];

      const checks = await Promise.all(
        uniqueIds.map(async (vid) => {
          const vUrl = `https://www.youtube.com/watch?v=${vid}`;
          const oembed = await fetchJsonSafe(
            `https://www.youtube.com/oembed?url=${encodeURIComponent(vUrl)}&format=json`,
            undefined,
            80_000
          );
          if (!oembed?.title) return null;
          const rawYtTitle = cleanText(oembed.title) || "";
          const author = cleanText(oembed.author_name) || "";
          const isTopic = /-\s*topic$/i.test(author);
          const isOfficial =
            isTopic ||
            /vevo|official|t-series|sony music|zee music|saregama|tips|yrf|universal|warner|atlantic|columbia|republic/i.test(author) ||
            /official\s*(music\s*)?video|official\s*audio/i.test(rawYtTitle);
          return {
            url: vUrl,
            title: rawYtTitle,
            artist: author,
            author,
            isTopic,
            isOfficial,
          };
        })
      );
      const out: PoolCandidate[] = [];
      for (const item of checks) {
        if (!item) continue;
        out.push({ index: out.length, ...item });
      }
      return out;
    } catch {
      return [];
    }
  }

  interface PearAiVerifyResult {
    used: boolean;
    canonicalTitle?: string;
    canonicalArtist?: string;
    confidence?: number;
    note?: string;
    picks: Partial<Record<"appleMusic" | "deezer" | "jioSaavn" | "gaana" | "youtube" | "youtubeMusic", number | null>>;
    error?: string;
  }

  async function pearAiVerifyCandidates(params: {
    reference: {
      inputType: "isrc" | "url" | "query";
      rawInput: string;
      title?: string;
      artist?: string;
      album?: string;
      isrc?: string | null;
      durationSec?: number;
      isSpecialVersion?: boolean;
    };
    pools: {
      appleMusic: PoolCandidate[];
      deezer: PoolCandidate[];
      jioSaavn: PoolCandidate[];
      gaana: PoolCandidate[];
      youtube: PoolCandidate[];
    };
  }): Promise<PearAiVerifyResult> {
    if (!pearAiClient) {
      return { used: false, picks: {}, error: "missing_key" };
    }
    const totalCandidates =
      params.pools.appleMusic.length +
      params.pools.deezer.length +
      params.pools.jioSaavn.length +
      params.pools.gaana.length +
      params.pools.youtube.length;
    if (totalCandidates === 0) {
      return { used: false, picks: {}, error: "no_candidates" };
    }

    const compact = (list: PoolCandidate[]) =>
      list.map((c) => ({
        i: c.index,
        title: c.title,
        artist: c.artist,
        album: c.album || undefined,
        dur: c.durationSec || undefined,
        official: c.isOfficial || undefined,
        topic: c.isTopic || undefined,
      }));

    try {
      const interaction = await withPearAiTimeout(
        pearAiClient.interactions.create({
          model: PEAR_AI_MODEL,
          store: false,
          generation_config: { thinking_level: "low" },
          system_instruction:
            "You are Pear AI, a super-accurate music track matching engine for Wavora Live Smart Links. " +
            "Given a reference track and REAL candidate lists from streaming platforms, select the exact matching candidate index `i` for each platform, or `-1` if NONE of the candidates is the exact same recording. " +
            "STRICT RULES:\n" +
            "1. Match the EXACT recording: same song title (ignore movie/from suffix differences and transliteration variants like Brahmastra/Brahmāstra) and overlapping primary singer/composer.\n" +
            "2. NEVER pick covers, karaoke, tributes, instrumental, lofi flip, dance mix, remix, slowed/reverb, sped-up, ringtone, reaction, guitar lesson, or mashup unless reference.isSpecialVersion is true.\n" +
            "3. For audio stores (appleMusic, deezer, jioSaavn), prefer duration within ±7 seconds of reference.durationSec when known.\n" +
            "4. For youtube, prefer the official music video or official audio; for youtubeMusic, prefer the '- Topic' auto-generated audio track if present (otherwise official video). Music videos may be up to ~90s longer than studio audio due to intro/outro scenes.\n" +
            "5. If a platform has NO exact match (only remixes, different songs sharing words like 'Dil' or 'Kesariya Balama', or wrong artists), return -1 for that platform. Accuracy beats completeness.\n" +
            "6. Return strict JSON with canonicalTitle, canonicalArtist, confidence (0-100), short note (<=12 words), and picks.",
          input: JSON.stringify({
            reference: params.reference,
            candidates: {
              appleMusic: compact(params.pools.appleMusic),
              deezer: compact(params.pools.deezer),
              jioSaavn: compact(params.pools.jioSaavn),
              gaana: compact(params.pools.gaana),
              youtube: compact(params.pools.youtube),
            },
          }),
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                canonicalTitle: { type: "string" },
                canonicalArtist: { type: "string" },
                confidence: { type: "integer" },
                note: { type: "string" },
                picks: {
                  type: "object",
                  properties: {
                    appleMusic: { type: "integer" },
                    deezer: { type: "integer" },
                    jioSaavn: { type: "integer" },
                    gaana: { type: "integer" },
                    youtube: { type: "integer" },
                    youtubeMusic: { type: "integer" },
                  },
                  required: [
                    "appleMusic",
                    "deezer",
                    "jioSaavn",
                    "gaana",
                    "youtube",
                    "youtubeMusic",
                  ],
                },
              },
              required: ["canonicalTitle", "canonicalArtist", "confidence", "note", "picks"],
            },
          },
        }),
        14000
      );

      const parsed = safeParseJsonObject(interaction.output_text);
      if (!parsed || !parsed.picks) {
        return { used: true, picks: {} };
      }
      const normIdx = (v: unknown, len: number): number | null => {
        const n = typeof v === "number" ? v : Number(v);
        if (!Number.isInteger(n) || n < 0 || n >= len) return null;
        return n;
      };
      return {
        used: true,
        canonicalTitle: cleanText(parsed.canonicalTitle) || undefined,
        canonicalArtist: cleanText(parsed.canonicalArtist) || undefined,
        confidence: Math.max(0, Math.min(100, Number(parsed.confidence) || 0)),
        note: cleanText(parsed.note)?.slice(0, 120) || undefined,
        picks: {
          appleMusic: normIdx(parsed.picks.appleMusic, params.pools.appleMusic.length),
          deezer: normIdx(parsed.picks.deezer, params.pools.deezer.length),
          jioSaavn: normIdx(parsed.picks.jioSaavn, params.pools.jioSaavn.length),
          gaana: normIdx(parsed.picks.gaana, params.pools.gaana.length),
          youtube: normIdx(parsed.picks.youtube, params.pools.youtube.length),
          youtubeMusic: normIdx(parsed.picks.youtubeMusic, params.pools.youtube.length),
        },
      };
    } catch (err: any) {
      const msg = String(err?.message || "Pear AI verification failed");
      console.warn("[Pear AI verify]", msg.slice(0, 180));
      return { used: false, picks: {}, error: msg.includes("429") ? "quota" : "unavailable" };
    }
  }

  async function fetchSpotifyTrackMeta(trackId: string): Promise<{
    isrc?: string;
    durationSec?: number;
    title?: string;
    artist?: string;
    album?: string;
    artworkUrl?: string;
  }> {
    // 1. Direct Spotify API lookup when credentials are configured (gives exact external_ids.isrc)
    const token = await getSpotifyAppToken();
    if (token) {
      const apiData = await fetchJsonSafe(
        `https://api.spotify.com/v1/tracks/${encodeURIComponent(trackId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (apiData?.id) {
        return {
          isrc: normalizeIsrc(apiData.external_ids?.isrc || "") || undefined,
          durationSec: Number(apiData.duration_ms) > 0 ? Math.round(Number(apiData.duration_ms) / 1000) : undefined,
          title: cleanText(apiData.name),
          artist: Array.isArray(apiData.artists)
            ? cleanText(apiData.artists.map((a: any) => a?.name).filter(Boolean).join(", "))
            : undefined,
          album: cleanText(apiData.album?.name),
          artworkUrl: sanitizeHttpUrl(apiData.album?.images?.[0]?.url),
        };
      }
    }

    // 2. Keyless HTML meta extraction from open.spotify.com/track/{id} (exact music:duration + artist + album!)
    try {
      const htmlRes = await safeFetchWithRedirects(
        `https://open.spotify.com/track/${encodeURIComponent(trackId)}`,
        {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
        450_000
      );
      if (htmlRes.ok && htmlRes.text) {
        const metas = extractMetaTags(htmlRes.text);
        const rawDur = Number(metas["music:duration"] || "");
        const ogTitle = cleanText(metas["og:title"]);
        const ogDesc = cleanText(metas["og:description"] || "");
        let artist: string | undefined;
        let album: string | undefined;
        if (ogDesc && ogDesc.includes("·")) {
          const parts = ogDesc.split("·").map((p) => p.trim()).filter(Boolean);
          if (parts[0] && !/^(song|single|album|listen)$/i.test(parts[0])) artist = parts[0];
          if (parts[1] && !/^(song|single|album|\d{4})$/i.test(parts[1])) album = parts[1];
        }
        return {
          durationSec: Number.isFinite(rawDur) && rawDur > 0 ? Math.round(rawDur) : undefined,
          title: ogTitle && ogTitle.toLowerCase() !== "spotify" ? ogTitle : undefined,
          artist,
          album,
          artworkUrl: sanitizeHttpUrl(metas["og:image"]),
        };
      }
    } catch {
      // ignore
    }
    return {};
  }

  function isBannedSpecialTitle(rawTitle: string): boolean {
    return /\b(karaoke|instrumental|in\s+the\s+style\s+of|originally\s+performed\s+by|lofi\s+flip|dance\s+mix|slowed|reverb|sped\s+up|ringtone|8d\s+audio|remix|mashup|guitar\s+lesson|piano\s+cover|reaction)\b/i.test(
      rawTitle
    );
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
      let isrcSource: string | undefined = explicitIsrc ? "input" : undefined;
      let title: string | undefined = cleanText(body.title);
      let artist: string | undefined = cleanText(body.artist);
      let album: string | undefined;
      let artworkUrl: string | undefined;
      let durationSec: number | undefined;
      let isSpecialVersion = false;
      let pearAiUsed = false;
      let pearAiConfidence: number | undefined;
      let pearAiNote: string | undefined;
      const usedSongLinkSeeds = new Set<string>();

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
      } else if (rawInput) {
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

      let artworkPriority = artworkUrl
        ? artworkUrl.includes("mzstatic.com")
          ? 100
          : artworkUrl.includes("dzcdn.net")
            ? 95
            : artworkUrl.includes("scdn.co")
              ? 90
              : artworkUrl.includes("media-amazon.com")
                ? 85
                : artworkUrl.includes("saavncdn.com")
                  ? 75
                  : artworkUrl.includes("gaanacdn.com")
                    ? 65
                    : artworkUrl.includes("ytimg.com")
                      ? 30
                      : 50
        : 0;
      const setBestArtwork = (url: string | undefined, priority: number) => {
        const safe = sanitizeHttpUrl(url);
        if (!safe) return;
        if (priority > artworkPriority) {
          artworkUrl = safe;
          artworkPriority = priority;
        }
      };

      const mergeDeezerTrackById = async (trackId: string, sourceTag: string) => {
        const dData = await fetchJsonSafe(`https://api.deezer.com/track/${encodeURIComponent(trackId)}`);
        if (!dData || dData.error) return false;
        const dIsrc = normalizeIsrc(dData.isrc || "");
        if (dIsrc && !isrc) {
          isrc = dIsrc;
          isrcSource = sourceTag;
        }
        if (!durationSec && Number(dData.duration) > 0) durationSec = Number(dData.duration);
        if (!album && dData.album?.title) album = cleanText(dData.album.title);
        if (dData.title && (!title || inputType === "isrc" || (links.youtube?.url && !links.appleMusic?.url))) {
          title = cleanText(dData.title);
        }
        if (dData.artist?.name && (!artist || inputType === "isrc" || (links.youtube?.url && !links.appleMusic?.url))) {
          artist = cleanText(dData.artist.name);
        }
        setBestArtwork(dData.album?.cover_xl || dData.album?.cover_big, 95);
        if (dData.link && !links.deezer) {
          links.deezer = {
            url: sanitizeHttpUrl(dData.link) || String(dData.link),
            label: "Deezer",
            exact: true,
          };
        }
        return Boolean(dIsrc);
      };

      const runSongLinkSeed = async (seed: string) => {
        if (!seed || usedSongLinkSeeds.has(seed)) return;
        usedSongLinkSeeds.add(seed);
        const slData = await fetchSongLinkData(seed);
        if (!title && slData.title && !isGenericTitle(slData.title)) title = slData.title;
        if (!artist && slData.artist && !isGenericArtist(slData.artist)) artist = slData.artist;
        setBestArtwork(cleanAmazonArtworkUrl(slData.artworkUrl) || slData.artworkUrl, 80);
        for (const [k, urlVal] of Object.entries(slData.links)) {
          const pk = k as PlatformKey;
          if (urlVal && !links[pk]) {
            links[pk] = {
              url: urlVal,
              label: PLATFORM_LABELS[pk] || pk,
              exact: true,
            };
          }
        }
      };

      const buildSongLinkSeed = (prefer?: "deezer" | "spotify" | "apple") => {
        const order: Array<"deezer" | "spotify" | "apple" | "youtube" | "amazon"> =
          prefer === "deezer"
            ? ["deezer", "spotify", "apple", "youtube", "amazon"]
            : prefer === "apple"
              ? ["apple", "deezer", "spotify", "youtube", "amazon"]
              : ["spotify", "deezer", "apple", "youtube", "amazon"];
        for (const kind of order) {
          try {
            if (kind === "spotify" && links.spotify?.url) {
              const ent = extractSpotifyEntity(new URL(links.spotify.url));
              if (ent?.type === "track") return `s/${ent.id}`;
            }
            if (kind === "deezer" && links.deezer?.url) {
              const dz = extractDeezerId(new URL(links.deezer.url));
              if (dz?.type === "track") return `d/${dz.id}`;
            }
            if (kind === "apple" && links.appleMusic?.url) {
              const ap = extractAppleMusicIds(new URL(links.appleMusic.url));
              if (ap.trackId) return `i/${ap.trackId}`;
            }
            if (kind === "youtube" && links.youtube?.url) {
              const yt = extractYouTubeVideoId(new URL(links.youtube.url));
              if (yt) return `y/${yt}`;
            }
            if (kind === "amazon" && links.amazonMusic?.url) {
              return links.amazonMusic.url;
            }
          } catch { /* ignore */ }
        }
        return "";
      };

      // PHASE 1: Extract exact source metadata & duration directly from the pasted URL
      if (inputType === "url" && hasUrl) {
        const parsedInput = parseAllowedUrl(rawInput);
        if (parsedInput && links.deezer?.url) {
          const dInfo = extractDeezerId(parsedInput);
          if (dInfo?.type === "track") {
            await mergeDeezerTrackById(dInfo.id, "deezer_id");
          }
        } else if (parsedInput && links.appleMusic?.url) {
          const aInfo = extractAppleMusicIds(parsedInput);
          if (aInfo.trackId) {
            const aData = await fetchJsonSafe(`https://itunes.apple.com/lookup?id=${encodeURIComponent(aInfo.trackId)}`);
            const item = aData?.results?.[0];
            if (item?.trackTimeMillis) durationSec = Math.round(Number(item.trackTimeMillis) / 1000);
            if (item?.collectionName) album = cleanText(item.collectionName);
            if (item?.trackName) title = cleanText(item.trackName);
            if (item?.artistName) artist = cleanText(item.artistName);
          }
        } else if (parsedInput && links.spotify?.url) {
          const sEnt = extractSpotifyEntity(parsedInput);
          if (sEnt?.type === "track") {
            const spMeta = await fetchSpotifyTrackMeta(sEnt.id);
            if (spMeta.isrc && !isrc) {
              isrc = spMeta.isrc;
              isrcSource = "spotify_api";
            }
            if (spMeta.durationSec) durationSec = spMeta.durationSec;
            if (spMeta.title) title = spMeta.title;
            if (spMeta.artist) artist = spMeta.artist;
            if (spMeta.album) album = spMeta.album;
            setBestArtwork(spMeta.artworkUrl, 90);
          }
        }

        // Immediately run ID-to-ID song.link on the exact input link to get Deezer ID -> exact ISRC!
        const directSeed = buildSongLinkSeed();
        if (directSeed) {
          await runSongLinkSeed(directSeed);
          if (!isrc && links.deezer?.url) {
            try {
              const dzInfo = extractDeezerId(new URL(links.deezer.url));
              if (dzInfo?.type === "track") {
                await mergeDeezerTrackById(dzInfo.id, "songlink_deezer");
              }
            } catch { /* ignore */ }
          }
        }
      }

      // PHASE 2: Normalize raw title with Pear AI (especially helpful for YouTube/JioSaavn/Gaana/text)
      let searchTerm = [title, artist ? artist.split(/[,&]/)[0].trim() : ""].filter(Boolean).join(" ");
      if (title && !isrc && (inputType === "url" || inputType === "query")) {
        const normRes = await pearAiNormalizeSeed({
          rawInput,
          inputType,
          title,
          artist,
          isrc,
        });
        if (normRes.used) pearAiUsed = true;
        if (normRes.data) {
          if (normRes.data.searchQuery) searchTerm = normRes.data.searchQuery;
          if (!album && normRes.data.album) album = normRes.data.album;
          isSpecialVersion = Boolean(normRes.data.isSpecialVersion);
          if (
            (links.youtube?.url && inputType === "url" && !links.appleMusic?.url && !links.deezer?.url) ||
            (inputType === "query" && !artist)
          ) {
            if (normRes.data.title) title = normRes.data.title;
            if (normRes.data.artist && !artist) artist = normRes.data.artist;
          }
        }
      }

      // If we STILL don't have an ISRC (e.g. YouTube video / JioSaavn / Gaana link),
      // find exact Apple Music ID first -> song.link -> Deezer ID -> EXACT ISRC!
      type ResolvedTrack = { url?: string; title?: string; artist?: string; artworkUrl?: string; isrc?: string; durationSec?: number };
      let preFetchedApplePool: PoolCandidate[] | null = null;
      if (!isrc && (searchTerm || title)) {
        if (!links.appleMusic) {
          preFetchedApplePool = await collectAppleMusicPool(searchTerm || title!);
          const strictApple = preFetchedApplePool.find((c) => {
            if (!isSpecialVersion && isBannedSpecialTitle(c.title)) return false;
            return isStrictTrackMatch(title || searchTerm, artist, c.title, c.artist, durationSec, c.durationSec);
          });
          if (strictApple) {
            links.appleMusic = { url: strictApple.url, label: "Apple Music", exact: true };
            if (!durationSec && strictApple.durationSec) durationSec = strictApple.durationSec;
            if (!album && strictApple.album) album = strictApple.album;
            setBestArtwork(strictApple.artworkUrl, 100);
          }
        }
        if (links.appleMusic?.url) {
          const apSeed = buildSongLinkSeed("apple");
          if (apSeed && !usedSongLinkSeeds.has(apSeed)) {
            await runSongLinkSeed(apSeed);
            if (!isrc && links.deezer?.url) {
              try {
                const dzInfo = extractDeezerId(new URL(links.deezer.url));
                if (dzInfo?.type === "track") {
                  await mergeDeezerTrackById(dzInfo.id, "apple_songlink_deezer");
                }
              } catch { /* ignore */ }
            }
          }
        }
        // Fallback ISRC probe via Spotify API search (when creds exist) or Deezer strict search + /track/{id}
        if (!isrc && title) {
          const [spProbe, dzProbe] = await Promise.all([
            !links.spotify ? resolveSpotifyViaApi(null, title, artist) : Promise.resolve({} as ResolvedTrack),
            !links.deezer ? resolveDeezerByIsrcOrQuery(null, title, artist, durationSec) : Promise.resolve({} as ResolvedTrack),
          ]);
          if (spProbe.url) {
            links.spotify = { url: spProbe.url, label: "Spotify", exact: true };
            try {
              const ent = extractSpotifyEntity(new URL(spProbe.url));
              if (ent?.type === "track") {
                const spMeta = await fetchSpotifyTrackMeta(ent.id);
                if (spMeta.isrc && !isrc) {
                  isrc = spMeta.isrc;
                  isrcSource = "spotify_api_search";
                }
              }
            } catch { /* ignore */ }
          }
          if (dzProbe.url) {
            links.deezer = { url: dzProbe.url, label: "Deezer", exact: true };
            if (dzProbe.isrc && !isrc) {
              isrc = dzProbe.isrc;
              isrcSource = "deezer_search";
            } else if (!isrc) {
              try {
                const dzInfo = extractDeezerId(new URL(dzProbe.url));
                if (dzInfo?.type === "track") {
                  await mergeDeezerTrackById(dzInfo.id, "deezer_search");
                }
              } catch { /* ignore */ }
            }
          }
        }
      }

      // PHASE 3: LOCK CANONICAL METADATA & CORE PLATFORMS TO THE EXACT ISRC!
      if (isrc) {
        const dzIsrcData = await fetchJsonSafe(`https://api.deezer.com/track/isrc:${encodeURIComponent(isrc)}`);
        let isrcDeezerId: string | null = null;
        if (dzIsrcData && !dzIsrcData.error && dzIsrcData.id) {
          isrcDeezerId = String(dzIsrcData.id);
          // Canonical exact metadata from the ISRC recording
          const canonTitle = cleanText(dzIsrcData.title || dzIsrcData.title_short);
          const canonArtist = cleanText(dzIsrcData.artist?.name);
          const canonAlbum = cleanText(dzIsrcData.album?.title);
          if (canonTitle) title = canonTitle;
          if (canonArtist && (!artist || inputType === "isrc" || isGenericArtist(artist) || links.youtube?.url && !links.spotify?.url)) {
            artist = canonArtist;
          }
          if (canonAlbum) album = canonAlbum;
          if (Number(dzIsrcData.duration) > 0) durationSec = Number(dzIsrcData.duration);
          setBestArtwork(dzIsrcData.album?.cover_xl || dzIsrcData.album?.cover_big, 95);
          if (dzIsrcData.link) {
            links.deezer = {
              url: sanitizeHttpUrl(dzIsrcData.link) || String(dzIsrcData.link),
              label: "Deezer",
              exact: true,
            };
          }
        }

        // Exact ISRC -> Spotify API + Exact ISRC Deezer ID -> song.link (Amazon, Tidal, Apple, Spotify, Boomplay, YouTube!)
        const [spIsrc] = await Promise.all([
          !links.spotify ? resolveSpotifyViaApi(isrc, title, artist) : Promise.resolve({} as ResolvedTrack),
          isrcDeezerId ? runSongLinkSeed(`d/${isrcDeezerId}`) : Promise.resolve(),
        ]);
        if (spIsrc.url) {
          links.spotify = { url: spIsrc.url, label: "Spotify", exact: true };
          setBestArtwork(spIsrc.artworkUrl, 90);
        }

        // Update searchTerm from the canonical ISRC title + primary artist
        searchTerm = [title, artist ? artist.split(/[,&]/)[0].trim() : ""].filter(Boolean).join(" ");
        if (title) {
          isSpecialVersion = isBannedSpecialTitle(title);
        }
      }

      // PHASE 4: Gather REAL candidate pools ONLY for platforms still missing after ISRC lock
      const hasYtApiKey = Boolean((process.env.YOUTUBE_API_KEY || "").trim());
      const [applePool, deezerPool, saavnPool, gaanaPool, ytPool, ytApiRes] = await Promise.all([
        !links.appleMusic && (searchTerm || title)
          ? preFetchedApplePool && preFetchedApplePool.length > 0 && !isrc
            ? Promise.resolve(preFetchedApplePool)
            : collectAppleMusicPool(searchTerm || title!)
          : Promise.resolve([] as PoolCandidate[]),
        !links.deezer && (searchTerm || title)
          ? collectDeezerPool(searchTerm || title!, title, artist)
          : Promise.resolve([] as PoolCandidate[]),
        !links.jioSaavn && (searchTerm || title)
          ? collectJioSaavnPool(searchTerm || title!)
          : Promise.resolve([] as PoolCandidate[]),
        !links.gaana && title
          ? collectGaanaPool(title, artist)
          : Promise.resolve([] as PoolCandidate[]),
        !links.youtube && !hasYtApiKey && (searchTerm || title)
          ? collectYouTubePool(searchTerm || title!)
          : Promise.resolve([] as PoolCandidate[]),
        !links.youtube && hasYtApiKey && (title || isrc)
          ? resolveYouTubeViaApi(isrc, title, artist)
          : Promise.resolve({} as { youtubeUrl?: string; youtubeMusicUrl?: string }),
      ]);

      if (ytApiRes.youtubeUrl) {
        links.youtube = { url: ytApiRes.youtubeUrl, label: "YouTube", exact: true };
      }
      if (ytApiRes.youtubeMusicUrl && !links.youtubeMusic) {
        links.youtubeMusic = { url: ytApiRes.youtubeMusicUrl, label: "YouTube Music", exact: true };
      }

      // Hard post-AI guard: never allow wrong duration (>±6s), conflicting ISRC, or remix/karaoke/cover mismatch
      const passesExactGuard = (
        platform: "appleMusic" | "deezer" | "jioSaavn" | "gaana" | "youtube" | "youtubeMusic",
        pick: PoolCandidate
      ) => {
        if (platform === "deezer" && isrc && pick.isrc && pick.isrc !== isrc) {
          return false;
        }
        if ((platform === "appleMusic" || platform === "deezer" || platform === "jioSaavn") && durationSec && pick.durationSec) {
          if (Math.abs(durationSec - pick.durationSec) > 6) {
            return false;
          }
        }
        if (!isSpecialVersion && platform !== "youtube" && platform !== "youtubeMusic" && isBannedSpecialTitle(pick.title)) {
          return false;
        }
        if (platform === "youtube" || platform === "youtubeMusic") {
          if (!isSpecialVersion && isBannedSpecialTitle(pick.title)) return false;
        }
        return true;
      };

      // PHASE 5: Pear AI verifies EVERY remaining real candidate against the ISRC-locked reference
      const hasAnyPool =
        applePool.length > 0 ||
        deezerPool.length > 0 ||
        saavnPool.length > 0 ||
        gaanaPool.length > 0 ||
        ytPool.length > 0;

      if (hasAnyPool) {
        const aiVerdict = await pearAiVerifyCandidates({
          reference: {
            inputType,
            rawInput: rawInput.slice(0, 260),
            title,
            artist,
            album,
            isrc,
            durationSec,
            isSpecialVersion,
          },
          pools: {
            appleMusic: applePool,
            deezer: deezerPool,
            jioSaavn: saavnPool,
            gaana: gaanaPool,
            youtube: ytPool,
          },
        });

        if (aiVerdict.used) {
          pearAiUsed = true;
          pearAiConfidence = aiVerdict.confidence;
          pearAiNote = aiVerdict.note;

          if (!isrc && aiVerdict.canonicalTitle && (!title || inputType === "query" || (links.youtube?.url && !links.appleMusic && !links.deezer))) {
            title = aiVerdict.canonicalTitle;
          }
          if (!isrc && aiVerdict.canonicalArtist && (!artist || inputType === "query")) {
            artist = aiVerdict.canonicalArtist;
          }

          if (aiVerdict.picks.appleMusic !== null && aiVerdict.picks.appleMusic !== undefined) {
            const pick = applePool[aiVerdict.picks.appleMusic];
            if (pick && passesExactGuard("appleMusic", pick)) {
              links.appleMusic = { url: pick.url, label: "Apple Music", exact: true };
              if (!durationSec && pick.durationSec) durationSec = pick.durationSec;
              if (!album && pick.album) album = pick.album;
              setBestArtwork(pick.artworkUrl, 100);
            }
          }
          if (aiVerdict.picks.deezer !== null && aiVerdict.picks.deezer !== undefined) {
            const pick = deezerPool[aiVerdict.picks.deezer];
            if (pick && passesExactGuard("deezer", pick)) {
              links.deezer = { url: pick.url, label: "Deezer", exact: true };
              if (!isrc && pick.isrc) {
                isrc = pick.isrc;
                isrcSource = "deezer_ai";
              }
              if (!durationSec && pick.durationSec) durationSec = pick.durationSec;
              setBestArtwork(pick.artworkUrl, 95);
            }
          }
          if (aiVerdict.picks.jioSaavn !== null && aiVerdict.picks.jioSaavn !== undefined) {
            const pick = saavnPool[aiVerdict.picks.jioSaavn];
            if (pick && passesExactGuard("jioSaavn", pick)) {
              links.jioSaavn = { url: pick.url, label: "JioSaavn", exact: true };
              if (!durationSec && pick.durationSec) durationSec = pick.durationSec;
              setBestArtwork(pick.artworkUrl, 75);
            }
          }
          if (aiVerdict.picks.gaana !== null && aiVerdict.picks.gaana !== undefined) {
            const pick = gaanaPool[aiVerdict.picks.gaana];
            if (pick && passesExactGuard("gaana", pick)) {
              links.gaana = { url: pick.url, label: "Gaana", exact: true };
              setBestArtwork(pick.artworkUrl, 65);
            }
          }
          if (aiVerdict.picks.youtube !== null && aiVerdict.picks.youtube !== undefined) {
            const pick = ytPool[aiVerdict.picks.youtube];
            if (pick && passesExactGuard("youtube", pick)) {
              links.youtube = { url: pick.url, label: "YouTube", exact: true };
            }
          }
          if (aiVerdict.picks.youtubeMusic !== null && aiVerdict.picks.youtubeMusic !== undefined) {
            const pick = ytPool[aiVerdict.picks.youtubeMusic];
            if (pick && passesExactGuard("youtubeMusic", pick)) {
              const ytMusicUrl = pick.url.replace("www.youtube.com", "music.youtube.com");
              links.youtubeMusic = { url: ytMusicUrl, label: "YouTube Music", exact: true };
            }
          }
        } else {
          // Strict deterministic fallback if Pear AI is unavailable
          const [appleRes, saavnRes, gaanaRes, dzRes, ytRes] = await Promise.all([
            !links.appleMusic && title ? resolveAppleMusicByQuery(title, artist, durationSec) : Promise.resolve({} as ResolvedTrack),
            !links.jioSaavn && title ? resolveJioSaavnByQuery(title, artist, durationSec) : Promise.resolve({} as ResolvedTrack),
            !links.gaana && title ? resolveGaanaByQuery(title, artist) : Promise.resolve({} as ResolvedTrack),
            !links.deezer && title ? resolveDeezerByIsrcOrQuery(null, title, artist, durationSec) : Promise.resolve({} as ResolvedTrack),
            !links.youtube && title ? resolveYouTubeViaSearch(title, artist) : Promise.resolve({} as { youtubeUrl?: string; youtubeMusicUrl?: string }),
          ]);
          if (appleRes.url) {
            links.appleMusic = { url: appleRes.url, label: "Apple Music", exact: true };
            if (!durationSec && appleRes.durationSec) durationSec = appleRes.durationSec;
            setBestArtwork(appleRes.artworkUrl, 100);
          }
          if (saavnRes.url) {
            links.jioSaavn = { url: saavnRes.url, label: "JioSaavn", exact: true };
            setBestArtwork(saavnRes.artworkUrl, 75);
          }
          if (gaanaRes.url) {
            links.gaana = { url: gaanaRes.url, label: "Gaana", exact: true };
            setBestArtwork(gaanaRes.artworkUrl, 65);
          }
          if (dzRes.url) {
            links.deezer = { url: dzRes.url, label: "Deezer", exact: true };
            if (!isrc && dzRes.isrc) isrc = dzRes.isrc;
            setBestArtwork(dzRes.artworkUrl, 95);
          }
          if (ytRes.youtubeUrl) links.youtube = { url: ytRes.youtubeUrl, label: "YouTube", exact: true };
          if (ytRes.youtubeMusicUrl && !links.youtubeMusic) {
            links.youtubeMusic = { url: ytRes.youtubeMusicUrl, label: "YouTube Music", exact: true };
          }
        }
      }

      // Final exact song.link pass if Apple/Deezer was just added by Pear AI and Amazon/Tidal are still missing
      if (!links.amazonMusic || !links.tidal || !links.spotify) {
        const finalSeed = buildSongLinkSeed("deezer");
        if (finalSeed && !usedSongLinkSeeds.has(finalSeed)) {
          await runSongLinkSeed(finalSeed);
          if (!isrc && links.deezer?.url) {
            try {
              const dzInfo = extractDeezerId(new URL(links.deezer.url));
              if (dzInfo?.type === "track") {
                await mergeDeezerTrackById(dzInfo.id, "songlink_deezer");
              }
            } catch { /* ignore */ }
          }
        }
      }

      if (inputType === "query" && Object.keys(links).length === 0 && !isrc) {
        title = undefined;
        artist = undefined;
      }

      const searchQuery = [title, artist].filter(Boolean).join(" ");
      const searchLinks = searchQuery ? buildSearchLinks(searchQuery, links) : [];

      res.json({
        inputType,
        isrc: isrc || undefined,
        isrcSource,
        durationSec,
        matchMode: isrc ? "isrc_exact" : pearAiUsed ? "pear_ai_verified" : "catalog_exact",
        title,
        artist,
        artworkUrl,
        links,
        searchLinks,
        pearAi: {
          used: pearAiUsed,
          label: "Pear AI",
          confidence: pearAiConfidence,
          note: pearAiNote,
        },
        configured: {
          spotifyApi: Boolean((process.env.SPOTIFY_CLIENT_ID || "").trim() && (process.env.SPOTIFY_CLIENT_SECRET || "").trim()),
          youtubeApi: Boolean((process.env.YOUTUBE_API_KEY || "").trim()),
          pearAi: Boolean(pearAiClient),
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

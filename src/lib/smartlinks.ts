/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabase } from "./supabase";
import { PlatformKey, sanitizeArtworkUrl, sanitizeExternalUrl } from "./smartlinkDetector";

export interface ExtraPlatformLink {
  platform: PlatformKey;
  label: string;
  url: string;
}

export interface SmartLink {
  id: string; // URL slug e.g. "electro-rush"
  title: string;
  artist: string;
  artworkUrl: string; // Base64 or remote URL
  description: string;
  spotifyUrl: string;
  appleMusicUrl: string;
  jioSaavnUrl: string;
  youtubeUrl?: string;
  extraLinks?: ExtraPlatformLink[];
  visits: number;
  createdAt: string;
}

export const PRESET_ARTWORKS = [
  "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1557672172-298e090bd0f1?q=80&w=600&auto=format&fit=crop",
];

const DEFAULT_LINKS: SmartLink[] = [
  {
    id: "electro-rush",
    title: "Electro Rush (Sunset Mix)",
    artist: "ElectroVibe",
    artworkUrl: PRESET_ARTWORKS[0],
    description: "The ultimate hyper-energetic synthwave anthem designed for high speed driving and neon-soaked nights.",
    spotifyUrl: "https://open.spotify.com/track/4PTG3Z6ehGkBF36qHkY6EG",
    appleMusicUrl: "https://music.apple.com/us/album/electro-rush-single/1234567890",
    jioSaavnUrl: "https://www.jiosaavn.com/song/electro-rush/RlteByRZXgQ",
    youtubeUrl: "https://youtube.com/watch?v=dQw4w9WgXcQ",
    extraLinks: [],
    visits: 342,
    createdAt: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: "raga-blue",
    title: "Sitar Raga Blue (Chillout)",
    artist: "Sitar Odyssey",
    artworkUrl: PRESET_ARTWORKS[1],
    description: "An evocative fusion of traditional Indian classical Sitar paired with ambient lo-fi and deep house elements.",
    spotifyUrl: "https://open.spotify.com/album/37i9dQZF1DX8Uebhn99m0v",
    appleMusicUrl: "https://music.apple.com/us/album/raga-blue-single/987654321",
    jioSaavnUrl: "https://www.jiosaavn.com/song/raga-blue/AlFeBCRZ",
    youtubeUrl: "https://youtube.com/watch?v=dQw4w9WgXcQ",
    extraLinks: [],
    visits: 198,
    createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
  },
];

const EXTRA_LINKS_STORAGE_KEY = "wavora_smart_links_extra";

function readExtraLinksMap(): Record<string, ExtraPlatformLink[]> {
  try {
    const raw = localStorage.getItem(EXTRA_LINKS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveExtraLinksForSlug(slug: string, extraLinks?: ExtraPlatformLink[]) {
  try {
    const map = readExtraLinksMap();
    if (extraLinks && extraLinks.length > 0) {
      map[slug.toLowerCase()] = extraLinks;
    } else {
      delete map[slug.toLowerCase()];
    }
    localStorage.setItem(EXTRA_LINKS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeExtraLinks(raw: unknown): ExtraPlatformLink[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is ExtraPlatformLink => Boolean(item && typeof item === "object"))
    .map((item) => ({
      platform: (item.platform || "other") as PlatformKey,
      label: String(item.label || "Music Link").slice(0, 60),
      url: sanitizeExternalUrl(item.url),
    }))
    .filter((item) => Boolean(item.url));
}

export function getPublicSmartLinkUrl(slug: string): string {
  const safeSlug = encodeURIComponent(slug.toLowerCase().trim());
  const isLocal =
    typeof window !== "undefined" &&
    (window.location.host.includes(".run.app") ||
      window.location.host.includes("localhost") ||
      window.location.host.includes("127.0.0.1"));
  if (isLocal) {
    return `${window.location.protocol}//${window.location.host}/s/${safeSlug}`;
  }
  return `https://wavora.live/s/${safeSlug}`;
}

export function getSmartLinks(): SmartLink[] {
  const stored = localStorage.getItem("wavora_smart_links");
  if (!stored) {
    localStorage.setItem("wavora_smart_links", JSON.stringify(DEFAULT_LINKS));
    return DEFAULT_LINKS;
  }
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return DEFAULT_LINKS;
    const extraMap = readExtraLinksMap();
    return parsed.map((item: SmartLink) => ({
      ...item,
      extraLinks:
        Array.isArray(item.extraLinks) && item.extraLinks.length > 0
          ? normalizeExtraLinks(item.extraLinks)
          : extraMap[String(item.id || "").toLowerCase()] || [],
    }));
  } catch {
    return DEFAULT_LINKS;
  }
}

export function saveSmartLinks(links: SmartLink[]) {
  localStorage.setItem("wavora_smart_links", JSON.stringify(links));
  window.dispatchEvent(new Event("wavora_smart_links_updated"));
}

// Convert DB row (snake_case) from Supabase to client SmartLink (camelCase)
export function mapDbRowToSmartLink(row: any): SmartLink {
  const slug = String(row.id || "").toLowerCase();
  const extraMap = readExtraLinksMap();
  const dbExtra = normalizeExtraLinks(row.extra_links);
  return {
    id: row.id,
    title: String(row.title || ""),
    artist: String(row.artist || ""),
    artworkUrl: sanitizeArtworkUrl(row.artwork_url) || PRESET_ARTWORKS[0],
    description: row.description || "",
    spotifyUrl: sanitizeExternalUrl(row.spotify_url),
    appleMusicUrl: sanitizeExternalUrl(row.apple_music_url),
    jioSaavnUrl: sanitizeExternalUrl(row.jio_saavn_url),
    youtubeUrl: sanitizeExternalUrl(row.youtube_url) || undefined,
    extraLinks: dbExtra.length > 0 ? dbExtra : extraMap[slug] || [],
    visits: Number(row.visits || 0),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

// Convert SmartLink back to DB row format for inserting
export function mapSmartLinkToDbRow(
  link: SmartLink,
  userId?: string | null,
  includeExtraLinks = true
) {
  const baseRow: Record<string, any> = {
    id: link.id,
    user_id: userId || null,
    title: link.title,
    artist: link.artist,
    artwork_url: sanitizeArtworkUrl(link.artworkUrl) || PRESET_ARTWORKS[0],
    description: link.description || null,
    spotify_url: sanitizeExternalUrl(link.spotifyUrl) || null,
    apple_music_url: sanitizeExternalUrl(link.appleMusicUrl) || null,
    jio_saavn_url: sanitizeExternalUrl(link.jioSaavnUrl) || null,
    youtube_url: sanitizeExternalUrl(link.youtubeUrl) || null,
    visits: link.visits,
    created_at: link.createdAt,
  };
  if (includeExtraLinks) {
    baseRow.extra_links = normalizeExtraLinks(link.extraLinks);
  }
  return baseRow;
}

// Fetch all dynamic links from Supabase and sync with localStorage
export async function getSmartLinksFromSupabase(): Promise<SmartLink[]> {
  try {
    const { data, error } = await supabase
      .from("smart_links")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Error reading from Supabase smart_links, loading fallback client links:", error);
      return getSmartLinks();
    }

    if (data) {
      const mapped = data.map(mapDbRowToSmartLink);
      localStorage.setItem("wavora_smart_links", JSON.stringify(mapped));
      window.dispatchEvent(new Event("wavora_smart_links_updated"));
      return mapped;
    }
  } catch (err) {
    console.warn("Exception in getSmartLinksFromSupabase:", err);
  }
  return getSmartLinks();
}

export function incrementSmartLinkVisits(id: string): SmartLink | null {
  const links = getSmartLinks();
  const index = links.findIndex((l) => l.id.toLowerCase() === id.toLowerCase().trim());
  if (index === -1) return null;

  links[index].visits += 1;
  saveSmartLinks(links);
  return links[index];
}

// Fetch single smart link by slug (Supabase first, local fallback) and increment visit count
export async function incrementSmartLinkVisitsInSupabase(id: string): Promise<SmartLink | null> {
  const slug = id.toLowerCase().trim();
  const localResult = incrementSmartLinkVisits(slug);

  try {
    const { data: current, error: getError } = await supabase
      .from("smart_links")
      .select("*")
      .eq("id", slug)
      .maybeSingle();

    if (getError || !current) {
      return localResult;
    }

    const nextVisits = Number(current.visits || 0) + 1;
    const { data: updated, error: updateError } = await supabase
      .from("smart_links")
      .update({ visits: nextVisits })
      .eq("id", slug)
      .select()
      .maybeSingle();

    const mapped = mapDbRowToSmartLink(updateError || !updated ? { ...current, visits: nextVisits } : updated);
    const localLinks = getSmartLinks();
    const idx = localLinks.findIndex((l) => l.id.toLowerCase() === slug);
    if (idx !== -1) {
      localLinks[idx] = mapped;
    } else {
      localLinks.unshift(mapped);
    }
    saveSmartLinks(localLinks);
    return mapped;
  } catch (e) {
    console.warn("Exception during visits update:", e);
    return localResult;
  }
}

export function createSmartLink(
  link: Omit<SmartLink, "visits" | "createdAt">
): { success: boolean; error?: string; slug?: string } {
  const links = getSmartLinks();
  const slug = link.id.toLowerCase().trim();

  const slugRegex = /^[a-z0-9-_]+$/i;
  if (!slugRegex.test(slug)) {
    return {
      success: false,
      error: "Link identifier must contain only letters, numbers, hyphens, and underscores.",
    };
  }

  const exists = links.some((l) => l.id.toLowerCase() === slug);
  if (exists) {
    return { success: false, error: "This URL handle is already taken. Try a different one!" };
  }

  const extraLinks = normalizeExtraLinks(link.extraLinks);
  const newLink: SmartLink = {
    ...link,
    id: slug,
    artworkUrl: sanitizeArtworkUrl(link.artworkUrl) || PRESET_ARTWORKS[0],
    spotifyUrl: sanitizeExternalUrl(link.spotifyUrl),
    appleMusicUrl: sanitizeExternalUrl(link.appleMusicUrl),
    jioSaavnUrl: sanitizeExternalUrl(link.jioSaavnUrl),
    youtubeUrl: sanitizeExternalUrl(link.youtubeUrl) || undefined,
    extraLinks,
    visits: 0,
    createdAt: new Date().toISOString(),
  };

  saveExtraLinksForSlug(slug, extraLinks);
  links.unshift(newLink);
  saveSmartLinks(links);
  return { success: true, slug };
}

// Async insert of Smart Links to Supabase database (gracefully handles missing extra_links column)
export async function createSmartLinkInSupabase(
  link: Omit<SmartLink, "visits" | "createdAt">
): Promise<{ success: boolean; error?: string; slug?: string; savedRemote?: boolean }> {
  const slug = link.id.toLowerCase().trim();
  const slugRegex = /^[a-z0-9-_]+$/i;

  if (!slugRegex.test(slug)) {
    return {
      success: false,
      error: "Link identifier must contain only letters, numbers, hyphens, and underscores.",
    };
  }

  try {
    const { data: existing, error: checkError } = await supabase
      .from("smart_links")
      .select("id")
      .eq("id", slug)
      .maybeSingle();

    if (checkError) {
      console.warn("Supabase slug verification error:", checkError);
    }

    if (existing) {
      return { success: false, error: "This URL handle is already taken. Try a different one!" };
    }

    let userId: string | null = null;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) userId = user.id;
    } catch {
      // unauthenticated artist flow is allowed by RLS policy
    }

    const extraLinks = normalizeExtraLinks(link.extraLinks);
    const newLink: SmartLink = {
      ...link,
      id: slug,
      artworkUrl: sanitizeArtworkUrl(link.artworkUrl) || PRESET_ARTWORKS[0],
      spotifyUrl: sanitizeExternalUrl(link.spotifyUrl),
      appleMusicUrl: sanitizeExternalUrl(link.appleMusicUrl),
      jioSaavnUrl: sanitizeExternalUrl(link.jioSaavnUrl),
      youtubeUrl: sanitizeExternalUrl(link.youtubeUrl) || undefined,
      extraLinks,
      visits: 0,
      createdAt: new Date().toISOString(),
    };

    // First attempt with extra_links column
    let insertResult = await supabase
      .from("smart_links")
      .insert([mapSmartLinkToDbRow(newLink, userId, true)]);

    // Retry without extra_links if the live Supabase table hasn't added that column yet
    if (
      insertResult.error &&
      /extra_links|PGRST204|column/i.test(
        `${insertResult.error.code || ""} ${insertResult.error.message || ""}`
      )
    ) {
      insertResult = await supabase
        .from("smart_links")
        .insert([mapSmartLinkToDbRow(newLink, userId, false)]);
    }

    if (insertResult.error) {
      console.warn("Supabase insert error. Saving locally as fallback.", insertResult.error);
      const localRes = createSmartLink(newLink);
      return { ...localRes, savedRemote: false };
    }

    saveExtraLinksForSlug(slug, extraLinks);
    const localLinks = getSmartLinks().filter((l) => l.id.toLowerCase() !== slug);
    localLinks.unshift(newLink);
    saveSmartLinks(localLinks);

    return { success: true, slug, savedRemote: true };
  } catch (err) {
    console.warn("Exception raised during Supabase smart link creation:", err);
    const localRes = createSmartLink(link);
    return { ...localRes, savedRemote: false };
  }
}

export function deleteSmartLink(id: string) {
  const links = getSmartLinks();
  const filtered = links.filter((l) => l.id !== id);
  saveExtraLinksForSlug(id, undefined);
  saveSmartLinks(filtered);
}

export async function deleteSmartLinkFromSupabase(id: string) {
  deleteSmartLink(id);
  try {
    const { error } = await supabase.from("smart_links").delete().eq("id", id);
    if (error) {
      console.warn("Failed to delete record on database tier:", error);
    }
  } catch (err) {
    console.warn("Exception during remote delete task execution:", err);
  }
}

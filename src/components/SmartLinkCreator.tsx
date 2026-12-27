/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Sparkles,
  AlertCircle,
  Copy,
  Check,
  Trash2,
  Upload,
  Smartphone,
  ArrowRight,
  Radio,
  ExternalLink,
  CheckCircle2,
  BarChart3,
  Link2,
  Loader2,
  Wand2,
  Plus,
  X,
  RefreshCw,
  Share2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  getSmartLinks,
  PRESET_ARTWORKS,
  SmartLink,
  ExtraPlatformLink,
  getSmartLinksFromSupabase,
  createSmartLinkInSupabase,
  deleteSmartLinkFromSupabase,
  getPublicSmartLinkUrl,
} from "../lib/smartlinks";
import {
  PLATFORM_META,
  PlatformKey,
  extractUrlsFromText,
  detectPlatformFromUrl,
  detectLinksMetadata,
  sanitizeExternalUrl,
  sanitizeArtworkUrl,
  slugifyTitle,
} from "../lib/smartlinkDetector";

interface SmartLinkCreatorProps {
  onBackToMain?: () => void;
  onOpenViewer?: (id: string) => void;
}

const EXTRA_PLATFORM_CHOICES: PlatformKey[] = [
  "youtubeMusic",
  "amazonMusic",
  "soundCloud",
  "deezer",
  "tidal",
  "wynk",
  "gaana",
  "bandcamp",
  "audiomack",
  "boomplay",
  "other",
];

function getPlatformIconDotColor(platform: PlatformKey): string {
  return PLATFORM_META[platform]?.color || "#A855F7";
}

export default function SmartLinkCreator({
  onBackToMain,
  onOpenViewer,
}: SmartLinkCreatorProps) {
  const [links, setLinks] = useState<SmartLink[]>([]);
  const [quickPasteText, setQuickPasteText] = useState("");
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectingField, setDetectingField] = useState<string | null>(null);
  const [detectSummary, setDetectSummary] = useState<{
    tone: "success" | "info" | "error";
    message: string;
    platforms: PlatformKey[];
  } | null>(null);

  const [formData, setFormData] = useState({
    id: "",
    title: "",
    artist: "",
    artworkUrl: PRESET_ARTWORKS[0],
    description: "",
    spotifyUrl: "",
    appleMusicUrl: "",
    jioSaavnUrl: "",
    youtubeUrl: "",
  });
  const [extraLinks, setExtraLinks] = useState<ExtraPlatformLink[]>([]);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [autoDetectedFields, setAutoDetectedFields] = useState<{
    title: boolean;
    artist: boolean;
    artwork: boolean;
  }>({ title: false, artist: false, artwork: false });

  const [showAddPlatform, setShowAddPlatform] = useState(false);
  const [newPlatformKey, setNewPlatformKey] = useState<PlatformKey>("amazonMusic");
  const [newPlatformUrl, setNewPlatformUrl] = useState("");

  const [dragActive, setDragActive] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isCreating, setIsCreating] = useState(false);
  const [createdLink, setCreatedLink] = useState<SmartLink | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLinks(getSmartLinks());
    getSmartLinksFromSupabase().then((latest) => {
      setLinks(latest);
    });

    const handleUpdated = () => {
      setLinks(getSmartLinks());
    };
    window.addEventListener("wavora_smart_links_updated", handleUpdated);
    return () => window.removeEventListener("wavora_smart_links_updated", handleUpdated);
  }, []);

  // Build ordered preview list of ONLY the platforms the artist actually added
  const activePreviewPlatforms = useMemo(() => {
    const items: { key: string; label: string; color: string; action: string }[] = [];
    if (sanitizeExternalUrl(formData.spotifyUrl)) {
      items.push({
        key: "spotify",
        label: "Spotify",
        color: PLATFORM_META.spotify.color,
        action: PLATFORM_META.spotify.actionLabel,
      });
    }
    if (sanitizeExternalUrl(formData.appleMusicUrl)) {
      items.push({
        key: "appleMusic",
        label: "Apple Music",
        color: PLATFORM_META.appleMusic.color,
        action: PLATFORM_META.appleMusic.actionLabel,
      });
    }
    if (sanitizeExternalUrl(formData.jioSaavnUrl)) {
      items.push({
        key: "jioSaavn",
        label: "JioSaavn",
        color: PLATFORM_META.jioSaavn.color,
        action: PLATFORM_META.jioSaavn.actionLabel,
      });
    }
    if (sanitizeExternalUrl(formData.youtubeUrl)) {
      const isYtMusic = detectPlatformFromUrl(formData.youtubeUrl) === "youtubeMusic";
      items.push({
        key: "youtube",
        label: isYtMusic ? "YouTube Music" : "YouTube",
        color: isYtMusic ? PLATFORM_META.youtubeMusic.color : PLATFORM_META.youtube.color,
        action: isYtMusic ? "Listen" : "Watch",
      });
    }
    for (const extra of extraLinks) {
      if (sanitizeExternalUrl(extra.url)) {
        const meta = PLATFORM_META[extra.platform] || PLATFORM_META.other;
        items.push({
          key: `${extra.platform}-${extra.url}`,
          label: extra.label || meta.label,
          color: meta.color,
          action: meta.actionLabel,
        });
      }
    }
    return items;
  }, [formData.spotifyUrl, formData.appleMusicUrl, formData.jioSaavnUrl, formData.youtubeUrl, extraLinks]);

  const applyUrlToSlot = (platform: PlatformKey, url: string) => {
    const safeUrl = sanitizeExternalUrl(url);
    if (!safeUrl) return;

    if (platform === "spotify") {
      setFormData((prev) => ({ ...prev, spotifyUrl: safeUrl }));
    } else if (platform === "appleMusic") {
      setFormData((prev) => ({ ...prev, appleMusicUrl: safeUrl }));
    } else if (platform === "jioSaavn") {
      setFormData((prev) => ({ ...prev, jioSaavnUrl: safeUrl }));
    } else if (platform === "youtube") {
      setFormData((prev) => ({ ...prev, youtubeUrl: safeUrl }));
    } else if (platform === "youtubeMusic") {
      // Place in youtubeUrl if empty so it syncs across all devices natively in Supabase; otherwise add as extra link
      setFormData((prev) => {
        if (!prev.youtubeUrl.trim()) {
          return { ...prev, youtubeUrl: safeUrl };
        }
        return prev;
      });
      setExtraLinks((prev) => {
        if (prev.some((e) => e.url === safeUrl || e.platform === "youtubeMusic")) {
          return prev.map((e) =>
            e.platform === "youtubeMusic" ? { ...e, url: safeUrl } : e
          );
        }
        return [
          ...prev,
          { platform: "youtubeMusic", label: "YouTube Music", url: safeUrl },
        ];
      });
    } else {
      const label = PLATFORM_META[platform]?.label || "Music Link";
      setExtraLinks((prev) => {
        const existsIdx = prev.findIndex((e) => e.url === safeUrl);
        if (existsIdx !== -1) return prev;
        if (platform !== "other") {
          const samePlatformIdx = prev.findIndex((e) => e.platform === platform);
          if (samePlatformIdx !== -1) {
            return prev.map((item, i) =>
              i === samePlatformIdx ? { ...item, url: safeUrl } : item
            );
          }
        }
        return [...prev, { platform, label, url: safeUrl }];
      });
    }
  };

  // Run auto-detection on one or many URLs and merge best metadata
  const runAutoDetect = async (
    rawUrls: string[],
    options?: { forceOverwriteMeta?: boolean; sourceField?: string }
  ) => {
    const urls = Array.from(new Set(rawUrls.map((u) => sanitizeExternalUrl(u)).filter(Boolean)));
    if (urls.length === 0) {
      setDetectSummary({
        tone: "error",
        message: "Paste at least one valid Spotify, Apple Music, YouTube, JioSaavn, or other music link.",
        platforms: [],
      });
      return;
    }

    if (options?.sourceField) {
      setDetectingField(options.sourceField);
    } else {
      setIsDetecting(true);
    }
    setDetectSummary(null);

    // Immediately place recognized links in their slots for instant feedback
    const detectedPlatforms: PlatformKey[] = [];
    let youtubeSlotClaimed = Boolean(formData.youtubeUrl.trim());
    const placeDetectedUrl = (platform: PlatformKey, url: string) => {
      const safeUrl = sanitizeExternalUrl(url);
      if (!safeUrl) return;
      if (platform === "youtube") {
        youtubeSlotClaimed = true;
        applyUrlToSlot("youtube", safeUrl);
      } else if (platform === "youtubeMusic") {
        if (!youtubeSlotClaimed) {
          youtubeSlotClaimed = true;
          setFormData((prev) => ({ ...prev, youtubeUrl: safeUrl }));
        } else {
          setExtraLinks((prev) => {
            if (prev.some((e) => e.url === safeUrl)) return prev;
            if (prev.some((e) => e.platform === "youtubeMusic")) {
              return prev.map((e) =>
                e.platform === "youtubeMusic" ? { ...e, url: safeUrl } : e
              );
            }
            return [...prev, { platform: "youtubeMusic", label: "YouTube Music", url: safeUrl }];
          });
        }
      } else {
        applyUrlToSlot(platform, safeUrl);
      }
    };

    for (const url of urls) {
      const p = detectPlatformFromUrl(url);
      if (!detectedPlatforms.includes(p)) detectedPlatforms.push(p);
      placeDetectedUrl(p, url);
    }

    try {
      const results = await detectLinksMetadata(urls);
      const successful = results
        .filter((r) => r.ok && r.data)
        .map((r) => r.data!);

      // Rank metadata sources for cleanest track name, artist name, and HD cover art
      const sourceScore = (src: string, platform: PlatformKey) => {
        if (src === "itunes") return 100;
        if (src === "deezer") return 95;
        if (platform === "spotify" && src !== "fallback") return 90;
        if (src === "opengraph") return 80;
        if (src === "oembed") return 75;
        return 10;
      };

      const ranked = [...successful].sort(
        (a, b) => sourceScore(b.source, b.platform) - sourceScore(a.source, a.platform)
      );

      let bestTitle: string | undefined;
      let bestArtist: string | undefined;
      let bestArtwork: string | undefined;
      let metaSourceLabel = "";

      for (const item of ranked) {
        if (item.url) {
          placeDetectedUrl(item.platform, item.url);
        }
        if (!bestTitle && item.title) {
          bestTitle = item.title;
          if (!metaSourceLabel) metaSourceLabel = item.platformLabel;
        }
        if (!bestArtist && item.artist) {
          bestArtist = item.artist;
          if (!metaSourceLabel) metaSourceLabel = item.platformLabel;
        }
        if (!bestArtwork && item.artworkUrl && sanitizeArtworkUrl(item.artworkUrl)) {
          bestArtwork = sanitizeArtworkUrl(item.artworkUrl);
          if (!metaSourceLabel) metaSourceLabel = item.platformLabel;
        }
      }

      const overwrite = Boolean(options?.forceOverwriteMeta);
      const detectedFlags = { title: false, artist: false, artwork: false };

      setFormData((prev) => {
        const next = { ...prev };
        if (bestTitle && (overwrite || !prev.title.trim())) {
          next.title = bestTitle;
          detectedFlags.title = true;
          if (!slugManuallyEdited && !prev.id.trim()) {
            const generatedSlug = slugifyTitle(bestTitle);
            if (generatedSlug) next.id = generatedSlug;
          }
        }
        if (bestArtist && (overwrite || !prev.artist.trim())) {
          next.artist = bestArtist;
          detectedFlags.artist = true;
        }
        if (bestArtwork && (overwrite || PRESET_ARTWORKS.includes(prev.artworkUrl))) {
          next.artworkUrl = bestArtwork;
          detectedFlags.artwork = true;
        }
        return next;
      });

      setAutoDetectedFields((prev) => ({
        title: prev.title || detectedFlags.title,
        artist: prev.artist || detectedFlags.artist,
        artwork: prev.artwork || detectedFlags.artwork,
      }));

      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.platforms;
        if (detectedFlags.title) delete copy.title;
        if (detectedFlags.artist) delete copy.artist;
        return copy;
      });

      const foundParts: string[] = [];
      if (bestTitle) foundParts.push("title");
      if (bestArtist) foundParts.push("artist");
      if (bestArtwork) foundParts.push("cover art");

      if (foundParts.length > 0) {
        setDetectSummary({
          tone: "success",
          message: `Added ${urls.length} link${urls.length > 1 ? "s" : ""} and auto-detected ${foundParts.join(", ")}${metaSourceLabel ? ` from ${metaSourceLabel}` : ""}.`,
          platforms: detectedPlatforms,
        });
      } else {
        setDetectSummary({
          tone: "info",
          message: `Added ${urls.length} platform link${urls.length > 1 ? "s" : ""}. Enter the song title, artist name, or cover art below (or paste a Spotify / Apple Music / YouTube link to auto-fill).`,
          platforms: detectedPlatforms,
        });
      }

      if (!options?.sourceField) {
        setQuickPasteText("");
      }
    } catch {
      setDetectSummary({
        tone: "info",
        message: `Added ${urls.length} platform link${urls.length > 1 ? "s" : ""}. We couldn't fetch metadata automatically — please confirm the title, artist, and cover art below.`,
        platforms: detectedPlatforms,
      });
    } finally {
      setIsDetecting(false);
      setDetectingField(null);
    }
  };

  const handleQuickDetectSubmit = async () => {
    const urls = extractUrlsFromText(quickPasteText);
    await runAutoDetect(urls, { forceOverwriteMeta: false });
  };

  const handleQuickPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData("text");
    const urls = extractUrlsFromText(pasted);
    if (urls.length > 0) {
      // Allow textarea to update briefly, then auto-detect immediately
      setTimeout(() => {
        runAutoDetect(urls, { forceOverwriteMeta: false });
      }, 60);
    }
  };

  const handleFieldPaste = (
    fieldKey: "spotifyUrl" | "appleMusicUrl" | "jioSaavnUrl" | "youtubeUrl",
    e: React.ClipboardEvent<HTMLInputElement>
  ) => {
    const pasted = e.clipboardData.getData("text");
    const urls = extractUrlsFromText(pasted);
    if (urls.length > 0) {
      const url = urls[0];
      setTimeout(() => {
        runAutoDetect([url], { sourceField: fieldKey, forceOverwriteMeta: false });
      }, 80);
    }
  };

  const handleAddExtraPlatform = async () => {
    const safeUrl = sanitizeExternalUrl(newPlatformUrl);
    if (!safeUrl) {
      setErrors((prev) => ({
        ...prev,
        extraPlatform: "Please enter a valid https:// music link.",
      }));
      return;
    }
    const detected = detectPlatformFromUrl(safeUrl);
    const chosenKey = detected !== "other" ? detected : newPlatformKey;
    const label = PLATFORM_META[chosenKey]?.label || "Music Link";

    if (
      chosenKey === "spotify" ||
      chosenKey === "appleMusic" ||
      chosenKey === "jioSaavn" ||
      chosenKey === "youtube"
    ) {
      applyUrlToSlot(chosenKey, safeUrl);
    } else {
      setExtraLinks((prev) => [
        ...prev.filter((item) => item.url !== safeUrl),
        { platform: chosenKey, label, url: safeUrl },
      ]);
    }

    setNewPlatformUrl("");
    setShowAddPlatform(false);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.extraPlatform;
      delete next.platforms;
      return next;
    });

    // Trigger metadata detection if title/artist/artwork aren't set yet
    if (!formData.title.trim() || !formData.artist.trim() || PRESET_ARTWORKS.includes(formData.artworkUrl)) {
      await runAutoDetect([safeUrl], { sourceField: "extra", forceOverwriteMeta: false });
    }
  };

  // Drag & Drop Cover Image
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const fileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.match("image/png") && !file.type.match("image/jpeg") && !file.type.match("image/webp")) {
      setErrors((prev) => ({
        ...prev,
        artworkUrl: "Only PNG, JPG, or WEBP cover images are supported.",
      }));
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        artworkUrl: "Please choose a cover image smaller than 4 MB.",
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setFormData((prev) => ({ ...prev, artworkUrl: e.target!.result as string }));
        setAutoDetectedFields((prev) => ({ ...prev, artwork: false }));
        setErrors((prev) => {
          const res = { ...prev };
          delete res.artworkUrl;
          return res;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    const slug = formData.id.toLowerCase().trim();

    if (!slug) {
      newErrors.id = "Custom link path is required.";
    } else if (!/^[a-z0-9-_]+$/i.test(slug)) {
      newErrors.id = "Use only letters, numbers, hyphens, and underscores.";
    }

    if (!formData.title.trim()) {
      newErrors.title = "Track title is required.";
    }
    if (!formData.artist.trim()) {
      newErrors.artist = "Artist name is required.";
    }

    const checkUrl = (url: string, key: string) => {
      if (url.trim() && !sanitizeExternalUrl(url)) {
        newErrors[key] = "Enter a valid link starting with https://";
      }
    };
    checkUrl(formData.spotifyUrl, "spotifyUrl");
    checkUrl(formData.appleMusicUrl, "appleMusicUrl");
    checkUrl(formData.jioSaavnUrl, "jioSaavnUrl");
    checkUrl(formData.youtubeUrl, "youtubeUrl");

    if (activePreviewPlatforms.length === 0) {
      newErrors.platforms = "Add at least one streaming platform link above.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsCreating(true);
    const slug = formData.id.toLowerCase().trim();
    const cleanedExtra = extraLinks
      .map((item) => ({
        ...item,
        url: sanitizeExternalUrl(item.url),
      }))
      .filter((item) => Boolean(item.url));

    const payload = {
      id: slug,
      title: formData.title.trim(),
      artist: formData.artist.trim(),
      artworkUrl: sanitizeArtworkUrl(formData.artworkUrl) || PRESET_ARTWORKS[0],
      description: formData.description.trim(),
      spotifyUrl: sanitizeExternalUrl(formData.spotifyUrl),
      appleMusicUrl: sanitizeExternalUrl(formData.appleMusicUrl),
      jioSaavnUrl: sanitizeExternalUrl(formData.jioSaavnUrl),
      youtubeUrl: sanitizeExternalUrl(formData.youtubeUrl) || undefined,
      extraLinks: cleanedExtra,
    };

    try {
      const result = await createSmartLinkInSupabase(payload);
      if (result.success) {
        const finalSlug = result.slug || slug;
        const created: SmartLink = {
          ...payload,
          id: finalSlug,
          visits: 0,
          createdAt: new Date().toISOString(),
        };
        setCreatedLink(created);
        setFormData({
          id: "",
          title: "",
          artist: "",
          artworkUrl: PRESET_ARTWORKS[0],
          description: "",
          spotifyUrl: "",
          appleMusicUrl: "",
          jioSaavnUrl: "",
          youtubeUrl: "",
        });
        setExtraLinks([]);
        setQuickPasteText("");
        setDetectSummary(null);
        setSlugManuallyEdited(false);
        setAutoDetectedFields({ title: false, artist: false, artwork: false });
        setErrors({});
        const latest = await getSmartLinksFromSupabase();
        setLinks(latest);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setErrors({ id: result.error || "Could not create smart link." });
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyLink = (slug: string) => {
    const fullUrl = getPublicSmartLinkUrl(slug);
    navigator.clipboard.writeText(fullUrl).catch(() => {});
    setCopiedId(slug);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleConfirmDelete = async (id: string) => {
    setConfirmDeleteId(null);
    await deleteSmartLinkFromSupabase(id);
    const latest = await getSmartLinksFromSupabase();
    setLinks(latest);
  };

  const safePreviewArtwork = sanitizeArtworkUrl(formData.artworkUrl) || PRESET_ARTWORKS[0];
  const liveTitle = formData.title || "Your Track Title";
  const liveArtist = formData.artist || "Artist Name";
  const liveDescription = formData.description || "Stream now on your favorite platform.";

  return (
    <div
      className="min-h-screen bg-[#0B0B0F] text-white pt-24 sm:pt-28 pb-20 px-4 sm:px-6 lg:px-8 font-sans relative overflow-x-clip"
      id="smart-link-creator-workbench"
    >
      {/* Subtle Ambient Glow */}
      <div className="absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(139,92,246,0.14),transparent)] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-8 relative z-10">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-white/10 pb-6 gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-purple-300 text-xs font-bold uppercase tracking-widest">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span>wavora.live/smartlink</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Create Your Smart Link
            </h1>
            <p className="text-sm text-gray-400 max-w-2xl leading-relaxed">
              Paste your song links from Spotify, Apple Music, YouTube, JioSaavn, or other platforms. We automatically detect the track title, artist name, and cover art to build one shareable link.
            </p>
          </div>
          {onBackToMain && (
            <button
              type="button"
              onClick={onBackToMain}
              className="self-start md:self-auto py-2.5 px-5 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              ← Back to Home
            </button>
          )}
        </div>

        {/* Created Success Banner */}
        <AnimatePresence>
          {createdLink && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-[0_12px_40px_rgba(16,185,129,0.12)]"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={createdLink.artworkUrl}
                  alt={createdLink.title}
                  className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Smart Link Ready</span>
                  </div>
                  <p className="text-base font-bold text-white truncate mt-0.5">
                    {createdLink.title} — <span className="text-purple-300">{createdLink.artist}</span>
                  </p>
                  <p className="text-xs font-mono text-gray-300 truncate mt-0.5">
                    {getPublicSmartLinkUrl(createdLink.id)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                <button
                  type="button"
                  onClick={() => handleCopyLink(createdLink.id)}
                  className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-white text-black hover:bg-gray-100 text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  {copiedId === createdLink.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Link
                    </>
                  )}
                </button>
                {onOpenViewer && (
                  <button
                    type="button"
                    onClick={() => onOpenViewer(createdLink.id)}
                    className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-cyan-300" /> Open Page
                  </button>
                )}
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Listen to ${createdLink.title} by ${createdLink.artist} on all platforms: ${getPublicSmartLinkUrl(createdLink.id)}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/40 text-[#4ade80] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
                >
                  <Share2 className="h-3.5 w-3.5" /> WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setCreatedLink(null)}
                  className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Dismiss banner"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Form & Auto-Detect */}
          <div className="lg:col-span-7 space-y-6">
            {/* STEP 1: QUICK PASTE AUTO-DETECT BOX */}
            <div className="glassmorphism-card-premium rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                    <Wand2 className="h-4 w-4 text-cyan-400" />
                    Step 1 — Paste Platform Links (Auto-Detect)
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    Paste one link or multiple links (one per line). We detect the platform, song title, artist name, and cover artwork automatically.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <textarea
                  rows={3}
                  value={quickPasteText}
                  onChange={(e) => setQuickPasteText(e.target.value)}
                  onPaste={handleQuickPaste}
                  placeholder={`Paste Spotify, Apple Music, YouTube, JioSaavn, SoundCloud, Deezer, Amazon Music links here...\nExample: https://open.spotify.com/track/...`}
                  className="w-full bg-[#07070B]/90 border border-white/10 focus:border-purple-500/70 rounded-xl p-3.5 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20 resize-y transition-all"
                />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5 text-[10px] text-gray-400 font-medium">
                    {["Spotify", "Apple Music", "YouTube", "JioSaavn", "SoundCloud", "Deezer", "Amazon Music", "+ more"].map(
                      (name) => (
                        <span
                          key={name}
                          className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10"
                        >
                          {name}
                        </span>
                      )
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isDetecting || !quickPasteText.trim()}
                    onClick={handleQuickDetectSubmit}
                    className="px-5 py-2.5 rounded-xl bg-gradient-purple-cyan text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0 shadow-[0_0_20px_rgba(139,92,246,0.3)]"
                  >
                    {isDetecting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Detecting...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        Detect &amp; Fill
                      </>
                    )}
                  </button>
                </div>
              </div>

              {detectSummary && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                    detectSummary.tone === "success"
                      ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                      : detectSummary.tone === "error"
                        ? "bg-red-500/10 border-red-500/25 text-red-300"
                        : "bg-cyan-500/10 border-cyan-500/25 text-cyan-200"
                  }`}
                >
                  {detectSummary.tone === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1.5 min-w-0">
                    <p className="font-medium leading-relaxed">{detectSummary.message}</p>
                    {detectSummary.platforms.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {detectSummary.platforms.map((p) => (
                          <span
                            key={p}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/30 border border-white/10 text-[10px] font-semibold text-white"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: getPlatformIconDotColor(p) }}
                            />
                            {PLATFORM_META[p]?.label || "Link"}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* MAIN FORM */}
            <form
              onSubmit={handleSubmit}
              className="bg-[#0f0f16]/80 border border-white/10 rounded-2xl p-5 sm:p-7 shadow-[0_15px_35px_rgba(0,0,0,0.55)] space-y-6"
            >
              {/* STEP 2: PLATFORM LINKS */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <h2 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-purple-400" />
                    Step 2 — Streaming Links
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAddPlatform((v) => !v)}
                    className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Platform
                  </button>
                </div>

                {errors.platforms && (
                  <p className="text-xs text-red-400 flex items-center gap-1.5 font-medium">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.platforms}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(
                    [
                      { key: "spotifyUrl", platform: "spotify" },
                      { key: "appleMusicUrl", platform: "appleMusic" },
                      { key: "jioSaavnUrl", platform: "jioSaavn" },
                      { key: "youtubeUrl", platform: "youtube" },
                    ] as const
                  ).map(({ key, platform }) => {
                    const meta = PLATFORM_META[platform];
                    const value = formData[key];
                    const fieldBusy = detectingField === key;
                    return (
                      <div key={key} className="space-y-1.5">
                        <label className="flex items-center justify-between text-[11px] font-bold text-gray-300">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: meta.color }}
                            />
                            {meta.label}
                          </span>
                          {value && (
                            <button
                              type="button"
                              onClick={() =>
                                runAutoDetect([value], {
                                  sourceField: key,
                                  forceOverwriteMeta: true,
                                })
                              }
                              disabled={fieldBusy}
                              className="text-[10px] font-semibold text-purple-300 hover:text-white flex items-center gap-1 cursor-pointer"
                              title={`Re-detect title & cover from ${meta.label}`}
                            >
                              {fieldBusy ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3 w-3" />
                              )}
                              Detect
                            </button>
                          )}
                        </label>
                        <input
                          type="url"
                          placeholder={meta.placeholder}
                          value={value}
                          onPaste={(e) => handleFieldPaste(key, e)}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="w-full bg-[#060609] border border-white/10 focus:border-purple-500 rounded-xl px-3 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono transition-all"
                        />
                        {errors[key] && (
                          <p className="text-[10px] text-red-400">{errors[key]}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Extra Detected / Manually Added Platforms */}
                {extraLinks.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    {extraLinks.map((extra, idx) => {
                      const meta = PLATFORM_META[extra.platform] || PLATFORM_META.other;
                      return (
                        <div
                          key={`${extra.platform}-${idx}`}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-black/30 border border-white/10"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="text-[11px] font-bold text-gray-200 whitespace-nowrap min-w-[92px]">
                            {extra.label || meta.label}
                          </span>
                          <input
                            type="url"
                            value={extra.url}
                            onChange={(e) =>
                              setExtraLinks((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, url: e.target.value } : item
                                )
                              )
                            }
                            className="flex-1 min-w-0 bg-transparent border-0 text-xs font-mono text-gray-300 focus:outline-none focus:text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setExtraLinks((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                            aria-label={`Remove ${extra.label}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Inline Add Another Platform Panel */}
                <AnimatePresence>
                  {showAddPlatform && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row gap-2.5">
                        <select
                          value={newPlatformKey}
                          onChange={(e) => setNewPlatformKey(e.target.value as PlatformKey)}
                          className="bg-[#060609] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 sm:w-44"
                        >
                          {EXTRA_PLATFORM_CHOICES.map((k) => (
                            <option key={k} value={k}>
                              {PLATFORM_META[k].label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="url"
                          placeholder={PLATFORM_META[newPlatformKey].placeholder}
                          value={newPlatformUrl}
                          onChange={(e) => setNewPlatformUrl(e.target.value)}
                          className="flex-1 bg-[#060609] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-gray-600 focus:outline-none focus:border-purple-500"
                        />
                        <button
                          type="button"
                          onClick={handleAddExtraPlatform}
                          className="px-4 py-2 rounded-xl bg-white text-black hover:bg-gray-200 text-xs font-bold cursor-pointer shrink-0"
                        >
                          Add
                        </button>
                      </div>
                      {errors.extraPlatform && (
                        <p className="text-[10px] text-red-400 mt-1">{errors.extraPlatform}</p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* STEP 3: TRACK IDENTITY & COVER ART */}
              <div className="space-y-4 pt-2 border-t border-white/10">
                <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
                  Step 3 — Track Details &amp; Cover Art
                </h2>

                {/* Custom URL Handle */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-gray-300 block">
                    Your Smart Link URL <span className="text-red-400">*</span>
                  </label>
                  <div className="flex items-stretch">
                    <div className="bg-[#050507] border border-white/10 border-r-0 rounded-l-xl px-3 py-2.5 text-xs text-gray-400 font-mono select-none flex items-center whitespace-nowrap">
                      wavora.live/s/
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={32}
                      placeholder="my-song-name"
                      value={formData.id}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setFormData((prev) => ({
                          ...prev,
                          id: e.target.value
                            .toLowerCase()
                            .replace(/\s+/g, "-")
                            .replace(/[^a-z0-9-_]/g, ""),
                        }));
                      }}
                      className="flex-1 min-w-0 bg-[#09090D] border border-white/10 rounded-r-xl px-3 py-2.5 text-xs font-mono text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
                    />
                  </div>
                  {errors.id && (
                    <p className="text-[11px] text-red-400 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> {errors.id}
                    </p>
                  )}
                </div>

                {/* Title & Artist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="flex items-center justify-between text-[11px] font-bold text-gray-300">
                      <span>
                        Track Title <span className="text-red-400">*</span>
                      </span>
                      {autoDetectedFields.title && (
                        <span className="text-[10px] text-emerald-400 font-semibold">
                          Auto-detected
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Midnight Echoes"
                      value={formData.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAutoDetectedFields((prev) => ({ ...prev, title: false }));
                        setFormData((prev) => ({
                          ...prev,
                          title: val,
                          id: !slugManuallyEdited ? slugifyTitle(val) : prev.id,
                        }));
                      }}
                      className="w-full bg-[#060609] border border-white/10 focus:border-purple-500 rounded-xl px-3 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
                    />
                    {errors.title && <p className="text-[10px] text-red-400">{errors.title}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="flex items-center justify-between text-[11px] font-bold text-gray-300">
                      <span>
                        Artist Name <span className="text-red-400">*</span>
                      </span>
                      {autoDetectedFields.artist && (
                        <span className="text-[10px] text-emerald-400 font-semibold">
                          Auto-detected
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Arijit Singh"
                      value={formData.artist}
                      onChange={(e) => {
                        setAutoDetectedFields((prev) => ({ ...prev, artist: false }));
                        setFormData((prev) => ({ ...prev, artist: e.target.value }));
                      }}
                      className="w-full bg-[#060609] border border-white/10 focus:border-purple-500 rounded-xl px-3 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
                    />
                    {errors.artist && <p className="text-[10px] text-red-400">{errors.artist}</p>}
                  </div>
                </div>

                {/* Tagline */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-gray-300 block">
                    Short Message (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="Out now on all streaming platforms!"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className="w-full bg-[#060609] border border-white/10 focus:border-purple-500 rounded-xl px-3 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
                  />
                </div>

                {/* Cover Artwork */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-gray-300">
                      Cover Artwork
                    </label>
                    {autoDetectedFields.artwork && (
                      <span className="text-[10px] text-emerald-400 font-semibold">
                        Auto-detected from release
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-3">
                      <div className="aspect-square w-24 sm:w-full rounded-xl overflow-hidden border border-white/15 bg-black/40 shadow-lg">
                        <img
                          src={safePreviewArtwork}
                          alt="Cover preview"
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-9 space-y-3">
                      <div
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`border border-dashed rounded-xl p-3.5 flex items-center gap-3 cursor-pointer transition-all ${
                          dragActive
                            ? "border-purple-400 bg-purple-500/10"
                            : "border-white/15 bg-black/25 hover:border-white/30"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp"
                          onChange={fileSelected}
                          className="hidden"
                        />
                        <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/25 flex items-center justify-center shrink-0">
                          <Upload className="h-4 w-4 text-purple-300" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">
                            Upload custom cover image
                          </p>
                          <p className="text-[11px] text-gray-400">
                            PNG, JPG, or WEBP (square recommended)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider shrink-0">
                          Presets:
                        </span>
                        <div className="flex gap-2">
                          {PRESET_ARTWORKS.map((art, idx) => (
                            <button
                              type="button"
                              key={idx}
                              onClick={() => {
                                setAutoDetectedFields((prev) => ({ ...prev, artwork: false }));
                                setFormData((prev) => ({ ...prev, artworkUrl: art }));
                              }}
                              className={`w-9 h-9 rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
                                formData.artworkUrl === art
                                  ? "border-purple-400 scale-105"
                                  : "border-transparent opacity-65 hover:opacity-100"
                              }`}
                            >
                              <img
                                src={art}
                                alt={`Preset ${idx + 1}`}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                  {errors.artworkUrl && (
                    <p className="text-[11px] text-red-400">{errors.artworkUrl}</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full py-4 rounded-xl bg-white hover:bg-gray-100 disabled:opacity-60 text-black font-extrabold tracking-wider text-xs uppercase transition-all shadow-[0_10px_25px_rgba(255,255,255,0.12)] flex items-center justify-center gap-2 cursor-pointer"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Smart Link...
                  </>
                ) : (
                  <>
                    Create Smart Link
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* RIGHT: LIVE MOBILE PREVIEW */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 flex flex-col items-center">
            <span className="text-[11px] font-bold uppercase tracking-widest text-purple-300 mb-3 flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5" />
              Live Fan Preview
            </span>

            <div className="w-full max-w-[330px] aspect-[9/18] bg-[#050507] rounded-[40px] p-3 border-[6px] border-[#1f1f25] shadow-2xl relative flex flex-col overflow-hidden">
              <img
                src={safePreviewArtwork}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-35 scale-110 blur-[36px] pointer-events-none select-none"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/45 pointer-events-none" />

              {/* Top Speaker Notch */}
              <div className="absolute top-0 inset-x-0 h-5 flex justify-center z-20">
                <div className="w-24 h-4 rounded-b-xl bg-[#1f1f25]" />
              </div>

              <div className="relative z-10 flex-grow flex flex-col items-center px-4 pt-9 pb-4 overflow-y-auto text-center">
                <div className="aspect-square w-[168px] rounded-2xl overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.65)] border border-white/15 shrink-0">
                  <img
                    src={safePreviewArtwork}
                    alt="Track artwork preview"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="mt-4 w-full">
                  <h3 className="text-base font-extrabold text-white tracking-tight truncate px-1">
                    {liveTitle}
                  </h3>
                  <p className="text-xs font-bold text-purple-300 uppercase tracking-wider mt-0.5 truncate">
                    {liveArtist}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-1 line-clamp-2 max-w-[230px] mx-auto">
                    {liveDescription}
                  </p>
                </div>

                <div className="w-full space-y-2 mt-5 flex-grow">
                  {activePreviewPlatforms.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-white/15 bg-black/30 text-[11px] text-gray-400">
                      Paste your streaming links to preview buttons here.
                    </div>
                  ) : (
                    activePreviewPlatforms.map((item) => (
                      <div
                        key={item.key}
                        className="p-2.5 border border-white/10 bg-black/45 rounded-xl flex items-center justify-between"
                      >
                        <span className="text-[11px] font-bold text-white flex items-center gap-2 truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.label}
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 text-gray-200">
                          {item.action}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <span className="text-[9px] font-mono tracking-widest text-gray-500 uppercase block mt-4 pt-2 border-t border-white/10 w-full">
                  wavora.live/s/{formData.id || "your-song"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* SAVED SMART LINKS & ANALYTICS */}
        <div
          className="bg-[#0d0d13] border border-white/10 rounded-2xl p-5 sm:p-8 shadow-2xl"
          id="smartlink-analytics-section"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5 mb-6">
            <div>
              <h2 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-purple-400" />
                Created Smart Links
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Copy, preview, or manage all your live Wavora smart links.
              </p>
            </div>
            <span className="text-xs font-semibold text-gray-300 bg-white/5 px-3 py-1 rounded-full border border-white/10 self-start sm:self-auto">
              Total Links: <strong className="text-white">{links.length}</strong>
            </span>
          </div>

          {links.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-white/10 rounded-xl">
              <Radio className="h-8 w-8 text-gray-600 mx-auto mb-3" />
              <p className="text-sm text-gray-300 font-bold">No smart links yet</p>
              <p className="text-xs text-gray-500 mt-1">
                Paste your release links above to generate your first smart link.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {links.map((item) => {
                const platformCount = [
                  item.spotifyUrl,
                  item.appleMusicUrl,
                  item.jioSaavnUrl,
                  item.youtubeUrl,
                  ...(item.extraLinks || []).map((e) => e.url),
                ].filter((u) => Boolean(sanitizeExternalUrl(u))).length;

                return (
                  <div
                    key={item.id}
                    className="bg-[#12121b] border border-white/10 rounded-xl p-4 flex flex-col justify-between hover:border-purple-500/35 transition-all"
                    id={`campaign-card-${item.id}`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex gap-3 items-center">
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-neutral-900 border border-white/10 shrink-0">
                          <img
                            src={sanitizeArtworkUrl(item.artworkUrl) || PRESET_ARTWORKS[0]}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0 flex-grow">
                          <h4 className="text-sm font-bold text-white truncate">
                            {item.title}
                          </h4>
                          <p className="text-xs font-semibold text-purple-300 truncate">
                            {item.artist}
                          </p>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {platformCount} platform{platformCount === 1 ? "" : "s"} • {item.visits} visits
                          </p>
                        </div>
                      </div>

                      <div className="px-2.5 py-2 bg-black/40 rounded-lg border border-white/5 text-[11px] font-mono text-gray-300 truncate select-all">
                        wavora.live/s/{item.id}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3.5 mt-4 border-t border-white/10">
                      {confirmDeleteId === item.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(item.id)}
                            className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[11px] font-bold cursor-pointer transition-all"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-gray-200 text-[11px] font-bold cursor-pointer transition-all"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          {onOpenViewer && (
                            <button
                              type="button"
                              onClick={() => onOpenViewer(item.id)}
                              className="flex-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <ExternalLink className="h-3.5 w-3.5 text-cyan-400" /> View
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyLink(item.id)}
                            className="flex-1 py-2 px-3 rounded-lg bg-white hover:bg-gray-100 text-[11px] font-extrabold text-black transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" /> Copy
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-all cursor-pointer"
                            title="Delete smart link"
                            aria-label="Delete smart link"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

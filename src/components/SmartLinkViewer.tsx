/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from "react";
import {
  Check,
  ExternalLink,
  ArrowLeft,
  Headphones,
  Radio,
  Share2,
  Music,
  Sparkles,
} from "lucide-react";
import { motion } from "motion/react";
import {
  incrementSmartLinkVisitsInSupabase,
  getSmartLinks,
  getPublicSmartLinkUrl,
  SmartLink,
} from "../lib/smartlinks";
import {
  PLATFORM_META,
  PlatformKey,
  detectPlatformFromUrl,
  sanitizeExternalUrl,
  sanitizeArtworkUrl,
} from "../lib/smartlinkDetector";

interface SmartLinkViewerProps {
  id: string;
  onBackToMain?: () => void;
  onCreateOwn?: () => void;
}

interface ViewerPlatformButton {
  key: string;
  platform: PlatformKey;
  label: string;
  url: string;
  color: string;
  actionLabel: string;
}

function PlatformIcon({ platform, color }: { platform: PlatformKey; color: string }) {
  if (platform === "spotify") {
    return (
      <svg className="h-4.5 w-4.5 fill-current" style={{ color }} viewBox="0 0 24 24">
        <path d="M12.004 2c-5.525.004-10 4.48-10 10.005s4.475 10.003 10 10.003c5.524 0 10.001-4.477 10.001-10.003s-4.477-10.005-10.001-10.005zm4.582 14.429c-.197.324-.623.428-.948.232-2.617-1.597-5.912-1.957-9.791-1.071-.37.085-.736-.153-.822-.524-.085-.369.153-.736.522-.822 4.24-.967 7.893-.559 10.807 1.22.324.195.429.621.232.945zm1.222-2.72c-.248.404-.775.539-1.18.291-2.996-1.84-7.563-2.378-10.748-1.411-.455.138-.934-.117-1.071-.571-.138-.456.117-.935.572-1.073 3.69-1.12 8.718-.517 12.136 1.583.407.247.54.776.291 1.181zm.106-2.82c-3.593-2.133-9.513-2.329-12.923-1.293-.55.166-1.124-.15-1.29-.7s.152-1.125.7-1.291c3.921-1.191 10.457-.96 14.593 1.493.498.295.66.938.364 1.436-.296.498-.937.662-1.444.355z" />
      </svg>
    );
  }
  if (platform === "appleMusic") {
    return (
      <svg className="h-4.5 w-4.5 fill-current" style={{ color }} viewBox="0 0 24 24">
        <path d="M22.062 10.662c-.104-.083-.756-.632-1.921-.632-1.579 0-2.392 1.01-2.454 1.09s-.021.135-.021.208c0 .031.021.115.062.146.125.073.834.469 1.46.72.636.25 1.543.834 1.543 1.95 0 1.251-.626 2.376-1.543 3.033-.918.657-1.876.813-2.335.813-.24 0-.427.021-.49.031-.104.021-.167.094-.167.198v.636c0 .104.062.188.167.208 3.565.657 5.755-1.928 5.755-4.837.001-2.924-.766-3.21-1.091-3.327zM2.5 12.004C2.5 6.755 6.752 2.5 12.004 2.5s9.504 4.255 9.504 9.504-4.252 9.504-9.504 9.504S2.5 17.253 2.5 12.004zm11.956-4.521v5.776c0 1.95-1.396 2.92-2.793 2.92-1.397 0-2.314-.97-2.314-2.126 0-1.282.917-2.096 2.314-2.096.344 0 .584.052.793.104V7.483l-3.326.699v5.776c0 1.95-1.396 2.92-2.793 2.92-1.397 0-2.314-.97-2.314-2.126 0-1.282.917-2.096 2.314-2.096.344 0 .584.052.793.104V5.783z" />
      </svg>
    );
  }
  if (platform === "youtube" || platform === "youtubeMusic") {
    return (
      <svg className="h-4.5 w-4.5 fill-current" style={{ color }} viewBox="0 0 24 24">
        <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.001 3.001 0 0 0 2.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.001 3.001 0 0 0 2.11-2.11c.502-1.87.502-5.837.502-5.837s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  }
  if (platform === "jioSaavn") {
    return (
      <svg className="h-4.5 w-4.5 fill-current" style={{ color }} viewBox="0 0 24 24">
        <path d="M12.001 2c-5.523 0-10 4.477-10 10s4.477 10 10 10 10-4.477 10-10-4.477-10-10-10zm2.752 14.542V16.7c0 .5-.45.92-.951.92S12.85 17.2 12.85 16.7v-4.148c0-.501-.45-.918-.951-.918S10.95 12.051 10.95 12.552v4.148c0 .5-.45.92-.95.92-.501 0-.952-.422-.952-.92v-5.467c0-.501.451-.919.952-.919.5 0 .95.418.95.919v.216c.3-.391.801-.617 1.352-.617.551 0 1.052.226 1.352.617v-1.925h2.153v6.12c0 .5-.451.92-.952.92z" />
      </svg>
    );
  }
  return <Music className="h-4.5 w-4.5" style={{ color }} />;
}

export default function SmartLinkViewer({
  id,
  onBackToMain,
  onCreateOwn,
}: SmartLinkViewerProps) {
  const [track, setTrack] = useState<SmartLink | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    let active = true;

    const loadTrackData = async () => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      if (!active) return;

      try {
        const activeTrack = await incrementSmartLinkVisitsInSupabase(id);
        if (activeTrack && active) {
          setTrack(activeTrack);
        } else if (active) {
          const all = getSmartLinks();
          const found = all.find(
            (l) => l.id.toLowerCase() === id.toLowerCase().trim()
          );
          if (found) setTrack(found);
        }
      } catch (err) {
        console.warn("Error loading smart link:", err);
        if (active) {
          const all = getSmartLinks();
          const found = all.find(
            (l) => l.id.toLowerCase() === id.toLowerCase().trim()
          );
          if (found) setTrack(found);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTrackData();
    return () => {
      active = false;
    };
  }, [id]);

  const platformButtons = useMemo<ViewerPlatformButton[]>(() => {
    if (!track) return [];
    const seenUrls = new Set<string>();
    const list: ViewerPlatformButton[] = [];

    const add = (platform: PlatformKey, rawUrl?: string, customLabel?: string) => {
      const safeUrl = sanitizeExternalUrl(rawUrl);
      if (!safeUrl || seenUrls.has(safeUrl)) return;
      seenUrls.add(safeUrl);
      const meta = PLATFORM_META[platform] || PLATFORM_META.other;
      list.push({
        key: `${platform}-${safeUrl}`,
        platform,
        label: customLabel || meta.label,
        url: safeUrl,
        color: meta.color,
        actionLabel: meta.actionLabel,
      });
    };

    add("spotify", track.spotifyUrl);
    add("appleMusic", track.appleMusicUrl);
    add("jioSaavn", track.jioSaavnUrl);
    if (track.youtubeUrl) {
      const ytKind = detectPlatformFromUrl(track.youtubeUrl);
      add(ytKind === "youtubeMusic" ? "youtubeMusic" : "youtube", track.youtubeUrl);
    }
    if (Array.isArray(track.extraLinks)) {
      for (const extra of track.extraLinks) {
        add(extra.platform || detectPlatformFromUrl(extra.url), extra.url, extra.label);
      }
    }
    return list;
  }, [track]);

  const handleCopyLink = () => {
    if (!track) return;
    navigator.clipboard.writeText(getPublicSmartLinkUrl(track.id)).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060608] flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-14 h-14">
            <div className="absolute inset-0 rounded-full border-t-2 border-purple-500 animate-spin" />
            <div className="absolute inset-2 rounded-full border-b-2 border-cyan-400 animate-spin" />
          </div>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest animate-pulse font-mono">
            Loading Smart Link...
          </p>
        </div>
      </div>
    );
  }

  if (!track) {
    return (
      <div className="min-h-screen bg-[#060608] flex items-center justify-center p-4 font-sans text-center">
        <div className="max-w-md w-full p-8 rounded-2xl border border-white/10 bg-[#0B0B0F]/95 backdrop-blur-xl">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
            <Radio className="h-7 w-7 animate-pulse" />
          </div>
          <h2 className="text-xl font-bold text-white uppercase tracking-wider font-mono">
            Smart Link Not Found
          </h2>
          <p className="text-sm text-gray-400 mt-2 mb-6 leading-relaxed">
            This Wavora smart link hasn&apos;t been created yet or was removed.
          </p>
          <div className="flex flex-col gap-2.5">
            {onCreateOwn && (
              <button
                type="button"
                onClick={onCreateOwn}
                className="w-full py-3 rounded-xl bg-gradient-purple-cyan text-white font-bold text-xs uppercase tracking-wider cursor-pointer hover:opacity-95 transition-all"
              >
                Create a Smart Link
              </button>
            )}
            {onBackToMain && (
              <button
                type="button"
                onClick={onBackToMain}
                className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold transition-all text-xs uppercase tracking-wider cursor-pointer"
              >
                Go to Wavora Live
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const safeArtwork = sanitizeArtworkUrl(track.artworkUrl);

  return (
    <div className="min-h-screen relative flex items-center justify-center py-12 sm:py-16 px-4 overflow-hidden font-sans bg-[#050507]">
      {/* Blurred Cover Background */}
      {safeArtwork && (
        <img
          src={safeArtwork}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 z-0 w-full h-full object-cover scale-110 pointer-events-none opacity-35 blur-[60px] md:blur-[100px]"
          referrerPolicy="no-referrer"
        />
      )}

      <div className="absolute inset-0 bg-black/55 z-0 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#11111d_1px,transparent_1px)] [background-size:24px_24px] opacity-30 select-none pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative z-10 max-w-[420px] w-full bg-[#0F0F16]/80 backdrop-blur-3xl border border-white/10 rounded-3xl p-6 sm:p-7 shadow-[0_25px_60px_rgba(0,0,0,0.85)] flex flex-col items-center text-center"
        id={`smart-link-landing-${track.id}`}
      >
        {onBackToMain && (
          <button
            type="button"
            onClick={onBackToMain}
            className="absolute top-4 left-4 p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white transition-all cursor-pointer"
            title="Return to Home"
            aria-label="Return to Home"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}

        <div className="absolute top-4 right-4 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-500/15 border border-purple-500/25 text-[10px] font-bold text-purple-300 font-mono tracking-wider uppercase">
          <Headphones className="h-3 w-3" /> Listen Now
        </div>

        {/* Cover Artwork */}
        <div className="relative aspect-square w-[220px] sm:w-[260px] rounded-2xl overflow-hidden mt-8 shadow-[0_15px_40px_rgba(0,0,0,0.6)] border border-white/15 select-none">
          <img
            src={safeArtwork}
            alt={`${track.title} cover art`}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Title & Artist */}
        <div className="mt-6 mb-6 w-full">
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight line-clamp-2 leading-tight">
            {track.title}
          </h1>
          <p className="text-sm font-bold text-purple-300 tracking-wider uppercase mt-1">
            {track.artist}
          </p>
          {track.description && (
            <p className="text-xs text-gray-400 mt-2.5 max-w-xs mx-auto leading-relaxed line-clamp-2 font-medium">
              {track.description}
            </p>
          )}
        </div>

        {/* Dynamic Platform Buttons */}
        <div className="w-full space-y-3 mb-6" id="music-platforms-directory">
          {platformButtons.map((btn) => (
            <a
              key={btn.key}
              href={btn.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3.5 rounded-xl border border-white/10 hover:border-white/25 bg-black/35 hover:bg-white/[0.08] transition-all duration-200 group cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-lg border border-white/10 flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${btn.color}18` }}
                >
                  <PlatformIcon platform={btn.platform} color={btn.color} />
                </div>
                <span className="text-white text-xs font-bold uppercase tracking-wider truncate">
                  {btn.label}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-gray-300 font-extrabold tracking-widest uppercase font-mono group-hover:text-white shrink-0">
                {btn.actionLabel}
                <ExternalLink className="h-3 w-3 inline ml-0.5 text-gray-500 group-hover:text-white transition-colors" />
              </div>
            </a>
          ))}
        </div>

        {/* Share & Branding Footer */}
        <div className="w-full pt-4 border-t border-white/10 space-y-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyLink}
              id="copy-to-clipboard-landing"
              className="flex-1 py-2.5 px-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-gray-200 font-mono text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Copied Link</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-purple-400" />
                  <span>Share Link</span>
                </>
              )}
            </button>

            {onCreateOwn && (
              <button
                type="button"
                onClick={onCreateOwn}
                className="py-2.5 px-3.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-200 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all shrink-0"
              >
                <Sparkles className="h-3 w-3" /> Make Yours
              </button>
            )}
          </div>

          <div className="text-[10px] font-mono tracking-widest text-gray-500 uppercase flex items-center justify-center gap-1.5 select-none">
            <span>Powered by</span>
            <span className="text-purple-400/90 font-black">Wavora Live</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

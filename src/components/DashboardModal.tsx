/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from "react";
import { 
  X, 
  Sparkles, 
  Zap, 
  ExternalLink, 
  Check, 
  LayoutDashboard, 
  Layers, 
  ShieldCheck, 
  TrendingUp, 
  ArrowRight,
  Globe,
  Radio
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface DashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DashboardModal({ isOpen, onClose }: DashboardModalProps) {
  // ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleNavigate = (url: string) => {
    // Open in a new tab / window cleanly, and also set window.location fallback if popup blocked
    const newWindow = window.open(url, "_blank", "noopener,noreferrer");
    if (!newWindow || newWindow.closed || typeof newWindow.closed === "undefined") {
      window.location.href = url;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          id="dashboard-selector-overlay"
        >
          {/* Ambient Backdrop with blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl"
            id="dashboard-backdrop"
          />

          {/* Floating Neon Backlight */}
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-purple-600/20 via-cyan-500/15 to-emerald-500/10 rounded-full blur-[140px] pointer-events-none" />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 15 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            className="relative w-full max-w-4xl bg-[#0B0B0F]/95 border border-white/15 rounded-3xl p-6 sm:p-10 shadow-[0_0_80px_rgba(139,92,246,0.25)] overflow-hidden z-10 my-8"
            id="dashboard-selector-modal"
          >
            {/* Top Multi-Color Neon Accent Bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-400 via-cyan-400 via-purple-500 to-pink-500" />

            {/* Close Button */}
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="absolute top-6 right-6 p-2.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-gray-400 hover:text-white transition-all cursor-pointer z-20"
              aria-label="Close Dashboard Selector"
              id="dashboard-modal-close-btn"
            >
              <X className="h-5 w-5" />
            </motion.button>

            {/* Header Section */}
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono font-bold tracking-widest text-cyan-300 uppercase shadow-[0_0_15px_rgba(6,182,212,0.15)]"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
                <span>Artist Portal Gateway</span>
              </motion.div>

              <motion.h2 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight"
                id="dashboard-modal-title"
              >
                Choose Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400">Dashboard</span>
              </motion.h2>

              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-sm sm:text-base text-gray-400 font-normal leading-relaxed"
              >
                Select your account tier to enter your dedicated management console, track analytics, and manage music releases.
              </motion.p>
            </div>

            {/* 2 Options Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10" id="dashboard-options-grid">
              
              {/* Option 1: Free Plan (free.wavora.live) */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 }}
                whileHover={{ y: -6, scale: 1.02 }}
                className="group relative rounded-2xl border border-emerald-500/30 hover:border-emerald-400/60 bg-gradient-to-b from-emerald-950/20 via-[#0E1217] to-[#0B0B0F] p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 shadow-[0_10px_30px_rgba(16,185,129,0.1)] hover:shadow-[0_15px_40px_rgba(16,185,129,0.25)]"
                id="dashboard-option-free"
              >
                {/* Glow pill badge */}
                <div className="flex items-center justify-between gap-2 mb-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono font-bold uppercase tracking-wider">
                    <Sparkles className="h-3 w-3" />
                    <span>Free Plan</span>
                  </div>

                  <span className="text-[11px] font-mono text-emerald-400/80 bg-emerald-950/40 px-2.5 py-0.5 rounded-md border border-emerald-500/20">
                    free.wavora.live
                  </span>
                </div>

                {/* Content */}
                <div className="space-y-4 mb-8">
                  <div>
                    <h3 className="text-2xl font-bold text-white group-hover:text-emerald-300 transition-colors flex items-center gap-2">
                      Free Distribution Portal
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      For artists utilizing our zero-upfront application plan.
                    </p>
                  </div>

                  <div className="pt-2 pb-1">
                    <div className="text-3xl font-extrabold text-white flex items-baseline gap-1.5">
                      <span>$0</span>
                      <span className="text-xs font-normal text-gray-400">/ forever</span>
                    </div>
                    <p className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                      Keep 85% of your royalties
                    </p>
                  </div>

                  {/* Feature highlights */}
                  <ul className="space-y-2.5 text-xs text-gray-300 pt-2 border-t border-white/5">
                    <li className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                      <span>Release to 150+ Digital DSPs Worldwide</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                      <span>Monthly Stream Analytics & Royalty Dashboard</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                      <span>Standard Artist Verification & Catalog Tools</span>
                    </li>
                  </ul>
                </div>

                {/* Action Button */}
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleNavigate("https://free.wavora.live")}
                  className="w-full py-3.5 px-5 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-500 text-black hover:from-emerald-400 hover:to-teal-400 transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] group/btn cursor-pointer"
                  id="btn-goto-free-dashboard"
                >
                  <span>Go to Free Dashboard</span>
                  <ExternalLink className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                </motion.button>
              </motion.div>

              {/* Option 2: Paid Plans (dashboard.wavora.live) */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ y: -6, scale: 1.02 }}
                className="group relative rounded-2xl border border-purple-500/50 hover:border-purple-400/80 bg-gradient-to-b from-purple-950/30 via-[#120E1C] to-[#0B0B0F] p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 shadow-[0_10px_35px_rgba(168,85,247,0.18)] hover:shadow-[0_15px_45px_rgba(168,85,247,0.35)]"
                id="dashboard-option-paid"
              >
                {/* Glow pill badge */}
                <div className="flex items-center justify-between gap-2 mb-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-[11px] font-mono font-bold uppercase tracking-wider shadow-[0_0_10px_rgba(168,85,247,0.25)]">
                    <Zap className="h-3 w-3 text-cyan-300" />
                    <span>Paid Plans (Pro & Elite)</span>
                  </div>

                  <span className="text-[11px] font-mono text-purple-300/90 bg-purple-950/60 px-2.5 py-0.5 rounded-md border border-purple-500/30">
                    dashboard.wavora.live
                  </span>
                </div>

                {/* Content */}
                <div className="space-y-4 mb-8">
                  <div>
                    <h3 className="text-2xl font-bold text-white group-hover:text-purple-300 transition-colors flex items-center gap-2">
                      Pro & VIP Artist Console
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      For Starter, Pro, Elite, and Lifetime Plan artists.
                    </p>
                  </div>

                  <div className="pt-2 pb-1">
                    <div className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-pink-300 to-cyan-300 flex items-baseline gap-1.5">
                      <span>100%</span>
                      <span className="text-xs font-normal text-gray-400">royalties kept</span>
                    </div>
                    <p className="text-[11px] text-cyan-300 font-semibold mt-0.5">
                      24-Hour Express Ingestion + Content ID
                    </p>
                  </div>

                  {/* Feature highlights */}
                  <ul className="space-y-2.5 text-xs text-gray-300 pt-2 border-t border-white/5">
                    <li className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                      <span>Full 100% Royalties + Instant Payout Request</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                      <span>Real-time Global Trends, Playlists & Shazams</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                      <span>Dolby Atmos Spatial Audio & Dedicated Priority Line</span>
                    </li>
                  </ul>
                </div>

                {/* Action Button */}
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleNavigate("https://dashboard.wavora.live")}
                  className="w-full py-3.5 px-5 rounded-xl font-bold text-sm bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400 text-white hover:opacity-95 transition-all flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(168,85,247,0.4)] group/btn cursor-pointer"
                  id="btn-goto-paid-dashboard"
                >
                  <span>Go to Paid Dashboard</span>
                  <ExternalLink className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                </motion.button>
              </motion.div>

            </div>

            {/* Bottom Helper Bar */}
            <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-400 gap-3">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-cyan-400" />
                <span>Single sign-on active across all Wavora Live subdomains</span>
              </div>
              <div className="flex items-center gap-3">
                <span>Need a new account?</span>
                <button
                  onClick={() => {
                    onClose();
                    window.dispatchEvent(new CustomEvent("open-free-modal"));
                  }}
                  className="text-emerald-400 hover:text-emerald-300 font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Apply Free
                </button>
                <span className="text-gray-600">•</span>
                <a
                  href="#pricing"
                  onClick={(e) => {
                    onClose();
                    const el = document.getElementById("pricing");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="text-purple-400 hover:text-purple-300 font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Explore Pricing
                </a>
              </div>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { 
  X, 
  Sparkles, 
  Zap, 
  ExternalLink, 
  Check, 
  LayoutDashboard, 
  Globe
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PricingPlan } from "../types";
import { getStoredPlans, getPlanPriceDetails } from "../lib/pricing";

interface DashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function extractRoyaltyPercent(plan?: PricingPlan): number | null {
  if (!plan?.features) return null;
  for (const f of plan.features) {
    if (typeof f === "string" && f.toLowerCase().includes("royalt")) {
      const match = f.match(/(\d+)\s*%/);
      if (match) return Number(match[1]);
    }
  }
  return null;
}

function extractTurnaround(plan?: PricingPlan): string | null {
  if (!plan?.features) return null;
  for (const f of plan.features) {
    if (typeof f === "string" && (f.toLowerCase().includes("day") || f.toLowerCase().includes("turnaround"))) {
      return f;
    }
  }
  return null;
}

export default function DashboardModal({ isOpen, onClose }: DashboardModalProps) {
  const [plans, setPlans] = useState<PricingPlan[]>(() => getStoredPlans());

  useEffect(() => {
    const syncPlans = () => setPlans(getStoredPlans());
    window.addEventListener("wavora_plans_updated", syncPlans);
    window.addEventListener("wavora_offers_updated", syncPlans);
    window.addEventListener("storage", syncPlans);
    return () => {
      window.removeEventListener("wavora_plans_updated", syncPlans);
      window.removeEventListener("wavora_offers_updated", syncPlans);
      window.removeEventListener("storage", syncPlans);
    };
  }, []);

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

  // Derive live plan details from pricing store
  const activePlans = plans.filter((p) => p.isActive !== false);
  const freePlan = activePlans.find((p) => p.id === "free" || p.planType === "free");
  const annualPaidPlans = activePlans.filter(
    (p) => p.id !== "free" && p.planType !== "free" && p.planType !== "single" && !p.id.startsWith("single-")
  );
  const singlePaidPlans = activePlans.filter(
    (p) => p.planType === "single" || p.id.startsWith("single-")
  );
  const allPaidPlans = [...annualPaidPlans, ...singlePaidPlans];

  const freeRoyalty = extractRoyaltyPercent(freePlan) ?? 70;
  const freeTurnaround = extractTurnaround(freePlan) || "10 days release turnaround";
  const freeFeatures =
    freePlan?.features && freePlan.features.length > 0
      ? freePlan.features.map((f) =>
          /standard turnaround/i.test(f) ? "10 days release turnaround" : f
        )
      : [
          "No up-front costs",
          "Distribute to 150+ digital streaming platforms",
          `${freeRoyalty}% royalty split to absolute artist`,
          "10 days release turnaround",
          "Workspace dashboard access",
        ];

  const paidRoyalties = allPaidPlans
    .map((p) => extractRoyaltyPercent(p))
    .filter((v): v is number => v !== null);
  const minPaidRoyalty = paidRoyalties.length > 0 ? Math.min(...paidRoyalties) : 80;
  const maxPaidRoyalty = paidRoyalties.length > 0 ? Math.max(...paidRoyalties) : 95;

  const annualPrices = annualPaidPlans.map((p) => getPlanPriceDetails(p.id, true, false).finalPrice);
  const singlePrices = singlePaidPlans.map((p) => getPlanPriceDetails(p.id, false, true).finalPrice);
  const lowestAnnual = annualPrices.length > 0 ? Math.min(...annualPrices) : 399;
  const lowestSingle = singlePrices.length > 0 ? Math.min(...singlePrices) : 19;

  const annualPlanNames = annualPaidPlans.map((p) => p.name);
  const paidTitle =
    annualPlanNames.length > 0
      ? annualPlanNames.length === 1
        ? annualPlanNames[0]
        : `${annualPlanNames.slice(0, -1).map((n) => n.replace(/\s+Plan$/i, "")).join(", ")} & ${annualPlanNames[annualPlanNames.length - 1].replace(/\s+Plan$/i, "")} Plans`
      : "Basic, Pro & Elite Plans";

  const paidSubtitle = `For ${[
    ...annualPaidPlans.map((p) => p.name),
    ...(singlePaidPlans.length > 0 ? ["Single Track Release"] : []),
  ].join(", ")} artists.`;

  const paidFeatures = [
    "Distribute to 150+ digital streaming platforms",
    `${minPaidRoyalty}% – ${maxPaidRoyalty}% royalty split (up to ${maxPaidRoyalty}% on Elite)`,
    "2–7 days release turnaround (2–3 days express on Elite)",
    "OAC setup, Spotify & Apple verification & C/P copyright",
    "Priority WhatsApp, call & email support",
    "Custom label name & Dolby Atmos checks (Elite)",
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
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
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[600px] h-[340px] sm:h-[600px] bg-gradient-to-tr from-purple-600/20 via-cyan-500/15 to-emerald-500/10 rounded-full blur-[120px] sm:blur-[140px] pointer-events-none" />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            className="relative w-full max-w-4xl max-h-[90dvh] flex flex-col bg-[#0B0B0F]/95 border border-white/15 rounded-2xl sm:rounded-3xl shadow-[0_0_80px_rgba(139,92,246,0.25)] overflow-hidden z-10"
            id="dashboard-selector-modal"
          >
            {/* Top Multi-Color Neon Accent Bar */}
            <div className="shrink-0 h-1.5 w-full bg-gradient-to-r from-emerald-400 via-cyan-400 via-purple-500 to-pink-500" />

            {/* Pinned Header Bar with Always-Visible Close Button */}
            <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-8 py-3.5 sm:py-4 border-b border-white/10 bg-[#0B0B0F]/95 backdrop-blur-md z-20">
              <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] sm:text-xs font-mono font-bold tracking-widest text-cyan-300 uppercase shadow-[0_0_15px_rgba(6,182,212,0.15)]">
                <LayoutDashboard className="h-3.5 w-3.5 text-cyan-400 animate-pulse shrink-0" />
                <span>Artist Portal Gateway</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all cursor-pointer active:scale-95"
                aria-label="Close Dashboard Selector"
                id="dashboard-modal-close-btn"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body Content */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-8 md:px-10 py-5 sm:py-8">
              {/* Header Section */}
              <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8 space-y-2.5 sm:space-y-3">
                <motion.h2 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight"
                  id="dashboard-modal-title"
                >
                  Choose Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400">Dashboard</span>
                </motion.h2>

                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.15 }}
                  className="text-xs sm:text-base text-gray-400 font-normal leading-relaxed"
                >
                  Select your account tier to enter your dedicated management console, track analytics, and manage music releases.
                </motion.p>
              </div>

              {/* 2 Options Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 relative z-10" id="dashboard-options-grid">
              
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
                      {freePlan?.name || "Free Distribution Plan"}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      {freePlan?.description || "Launch your music to 150+ digital streaming platforms worldwide with 0 upfront cost."}
                    </p>
                  </div>

                  <div className="pt-2 pb-1">
                    <div className="text-3xl font-extrabold text-white flex items-baseline gap-1.5">
                      <span>₹0</span>
                      <span className="text-xs font-normal text-gray-400">/ {freePlan?.period || "forever"}</span>
                    </div>
                    <p className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                      {freeRoyalty}% Royalties • {/10\s*day/i.test(freeTurnaround) ? "10 Days Release" : freeTurnaround}
                    </p>
                  </div>

                  {/* Feature highlights synced from free plan */}
                  <ul className="space-y-2.5 text-xs text-gray-300 pt-2 border-t border-white/5">
                    {freeFeatures.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <div className="h-4 w-4 mt-0.5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                          <Check className="h-2.5 w-2.5" />
                        </div>
                        <span>{feature}</span>
                      </li>
                    ))}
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
                    <span>Paid Plans</span>
                  </div>

                  <span className="text-[11px] font-mono text-purple-300/90 bg-purple-950/60 px-2.5 py-0.5 rounded-md border border-purple-500/30">
                    dashboard.wavora.live
                  </span>
                </div>

                {/* Content */}
                <div className="space-y-4 mb-8">
                  <div>
                    <h3 className="text-2xl font-bold text-white group-hover:text-purple-300 transition-colors flex items-center gap-2">
                      {paidTitle}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      {paidSubtitle}
                    </p>
                  </div>

                  <div className="pt-2 pb-1">
                    <div className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-pink-300 to-cyan-300 flex items-baseline gap-1.5">
                      <span>Up to {maxPaidRoyalty}%</span>
                      <span className="text-xs font-normal text-gray-400">royalties kept</span>
                    </div>
                    <p className="text-[11px] text-cyan-300 font-semibold mt-0.5">
                      Single tracks from ₹{lowestSingle} • Annual from ₹{lowestAnnual}/year
                    </p>
                  </div>

                  {/* Active paid annual plans quick badges */}
                  {annualPaidPlans.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {annualPaidPlans.map((plan) => {
                        const priceInfo = getPlanPriceDetails(plan.id, true, false);
                        const royalty = extractRoyaltyPercent(plan);
                        return (
                          <span
                            key={plan.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-mono text-gray-200"
                          >
                            <span className="font-bold text-purple-300">{plan.name.replace(/\s+Plan$/i, "")}</span>
                            <span>₹{priceInfo.finalPrice}</span>
                            {royalty !== null && <span className="text-cyan-300">({royalty}%)</span>}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Feature highlights synced with paid plans */}
                  <ul className="space-y-2.5 text-xs text-gray-300 pt-2 border-t border-white/5">
                    {paidFeatures.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <div className="h-4 w-4 mt-0.5 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0">
                          <Check className="h-2.5 w-2.5" />
                        </div>
                        <span>{feature}</span>
                      </li>
                    ))}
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
              <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left text-xs text-gray-400 gap-3">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-cyan-400 shrink-0" />
                  <span>Single sign-on active across all Wavora Live subdomains</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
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
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

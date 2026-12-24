/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Check, Shield, Sparkles, HelpCircle, Trophy, Globe, Zap, Percent } from "lucide-react";
import { motion } from "motion/react";
import { PricingPlan } from "../types";
import { getStoredPlans, getPlanPriceDetails } from "../lib/pricing";

export default function DistributionPricing() {
  const [pricingMode, setPricingMode] = useState<"annual" | "single">("annual");
  const [plansList, setPlansList] = useState<PricingPlan[]>(() => getStoredPlans());
  const [plansVersion, setPlansVersion] = useState(0);

  const isAnnual = pricingMode === "annual";

  useEffect(() => {
    const handleUpdated = () => {
      setPlansList(getStoredPlans());
      setPlansVersion(v => v + 1);
    };
    window.addEventListener("wavora_plans_updated", handleUpdated);
    window.addEventListener("wavora_offers_updated", handleUpdated);
    window.addEventListener("storage", handleUpdated);
    return () => {
      window.removeEventListener("wavora_plans_updated", handleUpdated);
      window.removeEventListener("wavora_offers_updated", handleUpdated);
      window.removeEventListener("storage", handleUpdated);
    };
  }, []);

  const activePlans = plansList
    .filter(plan => plan.isActive !== false)
    .filter(plan => {
      if (pricingMode === "single") {
        return plan.planType === "single" || plan.id.startsWith("single-");
      }
      return plan.planType === "annual" || !plan.id.startsWith("single-");
    });

  return (
    <section id="pricing" className="py-24 relative overflow-hidden bg-[#0B0B0F]">
      {/* Decorative Radial Grid / Circles & Floating Ambient Particles */}
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#0B0B0F] to-transparent pointer-events-none" />
      <motion.div 
        animate={{ scale: [1, 1.2, 1], y: [0, -25, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[60vw] h-[60vw] rounded-full bg-gradient-to-tr from-purple-900/10 to-cyan-900/10 blur-[120px] pointer-events-none" 
      />

      {/* Floating Particle Orbs */}
      <motion.div
        animate={{ y: [0, -20, 0], opacity: [0.2, 0.7, 0.2] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-24 right-1/4 w-3.5 h-3.5 rounded-full bg-purple-400/40 blur-xs shadow-[0_0_12px_#a855f7]"
      />
      <motion.div
        animate={{ y: [0, 25, 0], opacity: [0.3, 0.8, 0.3] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-40 left-1/5 w-4 h-4 rounded-full bg-cyan-400/40 blur-xs shadow-[0_0_14px_#22d3ee]"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Intro Copy Section */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-10" id="pricing-intro">
          <motion.div 
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B0B0F] border border-white/10 text-neutral-300 text-xs font-semibold uppercase tracking-wider shadow-[0_0_15px_rgba(255,255,255,0.03)]"
          >
            Clear, honest pricing
          </motion.div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans" id="pricing-header">
            Seamless Global Distribution
          </h2>
          <p className="text-base sm:text-lg text-gray-400 font-normal">
            Publish your audio tracks across Spotify, Apple Music, TikTok, Deezer, and YouTube Music. Zero hidden upload fees. Choose the tier that matches your career momentum.
          </p>

          {/* Billing Mode Switcher with robust responsive layout (Annual vs Single Release) */}
          <div className="pt-6 flex justify-center w-full" id="pricing-switcher">
            <motion.div 
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="grid grid-cols-2 p-1.5 bg-neutral-900/90 border border-white/10 rounded-2xl gap-1.5 sm:gap-2 w-full max-w-xl mx-auto shadow-xl"
            >
              <button
                onClick={() => setPricingMode("annual")}
                className={`py-2.5 sm:py-3 px-2 sm:px-5 rounded-xl text-[11px] sm:text-sm font-bold uppercase tracking-wider flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer select-none text-center relative ${
                  pricingMode === "annual"
                    ? "bg-white text-black shadow-lg font-black"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full transition-all shrink-0 ${pricingMode === "annual" ? "bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.9)]" : "bg-emerald-500/40"}`} />
                  <span>Annual</span>
                  <span className="hidden sm:inline">Subscription</span>
                </span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded leading-none font-bold uppercase shrink-0 transition-all ${
                  pricingMode === "annual"
                    ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/20"
                    : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/10"
                }`}>
                  Best Value
                </span>
              </button>

              <button
                onClick={() => setPricingMode("single")}
                className={`py-2.5 sm:py-3 px-2 sm:px-5 rounded-xl text-[11px] sm:text-sm font-bold uppercase tracking-wider flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer select-none text-center ${
                  pricingMode === "single"
                    ? "bg-white text-black shadow-lg font-black"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full transition-all shrink-0 ${pricingMode === "single" ? "bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.9)]" : "bg-cyan-500/40"}`} />
                  <span>Single Track</span>
                  <span className="hidden sm:inline">Release</span>
                </span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded leading-none font-bold uppercase shrink-0 ${
                  pricingMode === "single"
                    ? "bg-cyan-500/15 text-cyan-600 border border-cyan-500/20"
                    : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/10"
                }`}>
                  Per Release
                </span>
              </button>
            </motion.div>
          </div>
        </div>

        {/* Free Distribution Featured Highlight Banner */}
        <motion.div 
          id="free-distribution-highlight"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          animate={{ y: [0, -6, 0] }}
          transition={{ 
            opacity: { duration: 0.5 },
            y: { duration: 6, repeat: Infinity, ease: "easeInOut" }
          }}
          className="relative mb-14 max-w-5xl mx-auto rounded-3xl overflow-hidden border border-emerald-400/60 bg-gradient-to-br from-emerald-900/60 via-[#0A1914] to-[#0B0B0F] shadow-[0_0_60px_rgba(16,185,129,0.28)] ring-1 ring-emerald-400/20 group"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400" />
          <div className="absolute top-0 right-0 p-36 opacity-30 group-hover:opacity-45 transition-opacity pointer-events-none">
            <div className="w-full h-full bg-emerald-400 rounded-full blur-[90px]"></div>
          </div>
          <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-teal-500/20 rounded-full blur-[80px] pointer-events-none" />
          <div className="relative p-5 sm:p-8 lg:p-10 flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-8 z-10">
            <div className="space-y-4 flex-1">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-400/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase tracking-widest shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                <Sparkles className="h-3.5 w-3.5 animate-spin text-emerald-300" />
                Featured • Apply For Free
              </div>
              <h3 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">Got potential? Distribute <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300">for free.</span></h3>
              <p className="text-sm sm:text-base text-gray-300 leading-relaxed max-w-2xl">
                We believe in empowering all upcoming artists. Wavora provides free music distribution—giving you 70% royalties and a 10-day release turnaround.
              </p>
              
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="flex items-center gap-1.5 text-xs text-emerald-100 font-medium">
                  <Check className="h-4 w-4 text-emerald-400" />
                  No up-front costs
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-100 font-medium">
                  <Check className="h-4 w-4 text-emerald-400" />
                  70% Royalties
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-100 font-medium">
                  <Check className="h-4 w-4 text-emerald-400" />
                  10 Days Release
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-100 font-medium">
                  <Check className="h-4 w-4 text-emerald-400" />
                  Workspace dashboard
                </div>
              </div>
            </div>

            <div className="shrink-0 w-full md:w-auto">
              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={(e) => {
                  e.preventDefault();
                  window.dispatchEvent(new CustomEvent("open-free-modal"));
                }}
                className="w-full md:w-auto px-8 py-4 bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-[#05100B] rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-300 relative overflow-hidden group/btn shadow-[0_8px_30px_rgba(16,185,129,0.45)] cursor-pointer"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  Apply for Free
                  <Sparkles className="h-4 w-4" />
                </span>
              </motion.button>
              <p className="text-[10px] text-center text-emerald-300/70 mt-3 font-medium uppercase tracking-widest leading-relaxed">
                Open to all artists worldwide
              </p>
            </div>
          </div>
        </motion.div>

        {/* Dynamic Plan Cards Grid */}
        <div className={`grid grid-cols-1 ${activePlans.length === 2 ? 'md:grid-cols-2 max-w-4xl mx-auto' : 'md:grid-cols-2 lg:grid-cols-3'} gap-6 lg:gap-8 items-stretch mb-12`} id="pricing-grid-cards">
          {activePlans.map((plan, idx) => {
            const isOneTime = pricingMode === "single";
            const priceInfo = getPlanPriceDetails(plan.id, isAnnual, isOneTime);
            const cardFloatDuration = 5 + (idx % 3);
            const cardFloatDelay = idx * 0.5;

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                animate={{ y: [0, -8, 0] }}
                transition={{ 
                  y: { duration: cardFloatDuration, repeat: Infinity, ease: "easeInOut", delay: cardFloatDelay },
                  opacity: { duration: 0.5, delay: idx * 0.1 }
                }}
                whileHover={{ y: -14, scale: 1.02 }}
                className={`rounded-2xl border p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 relative ${
                  plan.popular 
                    ? "border-purple-500/80 bg-purple-950/20 backdrop-blur-md shadow-[0_0_50px_rgba(139,92,246,0.25)] md:-translate-y-2 z-10" 
                    : "border-white/10 bg-white/5 hover:border-white/30 hover:bg-white/10"
                }`}
              >
                {plan.popular && (
                  <motion.div 
                    animate={{ y: [0, -3, 0] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-gradient-purple-cyan text-white text-[11px] font-extrabold uppercase tracking-widest flex items-center gap-1.5 shadow-xl whitespace-nowrap border border-white/20"
                  >
                    <Sparkles className="h-3.5 w-3.5 animate-spin text-cyan-300" /> Most Recommended
                  </motion.div>
                )}

                {/* Plan Metadata */}
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-bold text-white tracking-tight">{plan.name}</h3>
                    {plan.id.includes("elite") && <Trophy className="h-5 w-5 text-yellow-400 shrink-0 animate-bounce" />}
                    {plan.id.includes("basic") && <Globe className="h-5 w-5 text-neutral-400 shrink-0" />}
                  </div>

                  <div className="flex flex-col gap-1.5 mb-2">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      {priceInfo.hasOffer ? (
                        <>
                          <span className="text-xl sm:text-2xl font-mono font-extrabold text-gray-500 line-through tracking-tight">₹{priceInfo.basePrice}</span>
                          <span className="text-4xl sm:text-5xl font-mono font-extrabold text-white tracking-tight">₹{priceInfo.finalPrice}</span>
                        </>
                      ) : (
                        <span className="text-4xl sm:text-5xl font-mono font-extrabold text-white tracking-tight">₹{priceInfo.basePrice}</span>
                      )}
                      <span className="text-gray-400 text-xs">/ {priceInfo.period}</span>
                    </div>
                    {priceInfo.hasOffer && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-red-400/10 text-red-400 border border-red-400/15">
                          {priceInfo.discountPercent}% OFF
                        </span>
                        {priceInfo.offerLabel && (
                          <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">
                            🎁 {priceInfo.offerLabel}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-gray-400 text-xs leading-relaxed mb-6 font-normal">
                    {plan.description}
                  </p>

                  {/* Plan Features */}
                  <ul className="space-y-3.5 mb-8 border-t border-white/10 pt-6 text-sm" id={`features-${plan.id}`}>
                    {plan.features.map((feature, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2.5 text-neutral-300">
                        <div className="mt-0.5 rounded bg-purple-500/15 p-0.5 shrink-0 border border-purple-500/30">
                          <Check className="h-3.5 w-3.5 text-purple-400" />
                        </div>
                        <span className="leading-tight text-xs font-normal text-neutral-300">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Button */}
                <div className="pt-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03, y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={(e) => {
                      e.preventDefault();
                      if (pricingMode === "single") {
                        const normalizedPlanId = String(plan.id || "pro").toLowerCase().replace(/^single-/, "");
                        window.dispatchEvent(new CustomEvent("open-single-track-distribute", { detail: { planId: normalizedPlanId } }));
                      } else {
                        window.dispatchEvent(new CustomEvent("open-apply-modal", { detail: { planId: plan.id, isAnnual: true } }));
                      }
                    }}
                    className={`block w-full py-3.5 rounded-xl text-center text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                      plan.popular
                        ? "bg-white text-black hover:bg-gray-100 shadow-[0_0_20px_rgba(255,255,255,0.2)] font-black"
                        : "bg-white/10 hover:bg-white/20 text-white border border-white/15"
                    }`}
                  >
                    {plan.ctaText || (pricingMode === "single" ? "Launch Single Track" : "Apply for Distribution")}
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}

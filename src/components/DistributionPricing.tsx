/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Check, X, Shield, Sparkles, HelpCircle, Trophy, Globe, Zap, Percent } from "lucide-react";
import { motion } from "motion/react";
import { PricingPlan, FeatureComparison } from "../types";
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

  const comparisons: FeatureComparison[] = [
    { category: "Distribution", featureName: "Supported Platforms", basic: "150 platforms", pro: "150 platforms", elite: "150+ platforms" },
    { category: "Distribution", featureName: "Royalty Percentage", basic: "80%", pro: "90%", elite: "95%" },
    { category: "Distribution", featureName: "Release Turnaround", basic: "7 days", pro: "3-5 days", elite: "2-3 days" },
    { category: "Support", featureName: "Channels Covered", basic: "WhatsApp, call & email", pro: "Priority WhatsApp, email, call", elite: "Fastest WhatsApp, call, email" },
    { category: "Verification", featureName: "OAC (Official Artist Channel)", basic: true, pro: true, elite: true },
    { category: "Verification", featureName: "Spotify & Apple verification", basic: false, pro: true, elite: true },
    { category: "Sovereignty", featureName: "C and P copyrighted line", basic: false, pro: true, elite: true },
    { category: "Sovereignty", featureName: "Custom Record Label name", basic: false, pro: false, elite: true },
    { category: "Next-gen Capabilities", featureName: "AI music distribution", basic: false, pro: false, elite: true },
    { category: "Events", featureName: "Get showcased at Wavora events", basic: false, pro: false, elite: true },
    { category: "System", featureName: "Dashboard Access", basic: true, pro: true, elite: true }
  ];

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
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-16" id="pricing-intro">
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
              className="grid grid-cols-2 p-1.5 bg-neutral-900/90 border border-white/10 rounded-2xl gap-2 w-full max-w-xl mx-auto shadow-xl"
            >
              <button
                onClick={() => setPricingMode("annual")}
                className={`py-3 px-3 sm:px-6 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer select-none text-center relative ${
                  pricingMode === "annual"
                    ? "bg-white text-black shadow-lg font-black"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className={`h-2 w-2 rounded-full transition-all shrink-0 ${pricingMode === "annual" ? "bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.9)]" : "bg-emerald-500/40"}`} />
                <span>Annual Subscription</span>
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
                className={`py-3 px-3 sm:px-6 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer select-none text-center ${
                  pricingMode === "single"
                    ? "bg-white text-black shadow-lg font-black"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className={`h-2 w-2 rounded-full transition-all shrink-0 ${pricingMode === "single" ? "bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.9)]" : "bg-cyan-500/40"}`} />
                <span>Single Track Release</span>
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

        {/* Dynamic Plan Cards Grid */}
        <div className={`grid grid-cols-1 ${activePlans.length === 2 ? 'md:grid-cols-2 max-w-4xl mx-auto' : 'md:grid-cols-2 lg:grid-cols-3'} gap-6 lg:gap-8 items-stretch mb-24`} id="pricing-grid-cards">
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
                className={`rounded-2xl border p-8 flex flex-col justify-between transition-all duration-300 relative ${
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
                        window.dispatchEvent(new CustomEvent("open-single-track-distribute", { detail: { planId: plan.id } }));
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

        {/* Free Distribution Card Banner */}
        <motion.div 
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="relative mt-8 mb-20 md:-translate-y-4 max-w-4xl mx-auto rounded-3xl overflow-hidden border border-emerald-500/30 bg-gradient-to-br from-emerald-900/40 via-[#0B0B0F] to-[#0B0B0F] shadow-[0_15px_35px_rgba(16,185,129,0.15)] group"
        >
          <div className="absolute top-0 right-0 p-32 opacity-20 group-hover:opacity-30 transition-opacity pointer-events-none">
            <div className="w-full h-full bg-emerald-500 rounded-full blur-[80px]"></div>
          </div>
          <div className="relative p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8 z-10">
            <div className="space-y-4 flex-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest shadow-sm">
                <Sparkles className="h-3 w-3 animate-spin" />
                Apply For Free
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Got potential? Distribute <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">for free.</span></h3>
              <p className="text-sm text-gray-400 leading-relaxed max-w-2xl">
                We believe in empowering all upcoming artists. Wavora provides free music distribution—giving you 70% royalties and a 7-day release turnaround.
              </p>
              
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-medium">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  No up-front costs
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-medium">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  70% Royalties
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-medium">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  7 Days Release
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-medium">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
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
                className="w-full md:w-auto px-6 py-4 bg-emerald-500 hover:bg-emerald-400 text-[#070709] rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-300 relative overflow-hidden group/btn shadow-[0_4px_20px_rgba(16,185,129,0.3)] cursor-pointer"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  Apply for Free
                  <Sparkles className="h-4 w-4" />
                </span>
              </motion.button>
              <p className="text-[10px] text-center text-gray-500 mt-3 font-medium uppercase tracking-widest leading-relaxed">
                Open to all artists worldwide
              </p>
            </div>
          </div>
        </motion.div>

        {/* Feature Comparison breakdown table/grid */}
        <div className="mt-16" id="pricing-comparison-table">
          <div className="text-center mb-10">
            <h3 className="text-2xl font-bold text-white tracking-tight">Compare All Features</h3>
            <p className="text-gray-400 text-xs mt-1 font-normal">Every plan features 100% royalty payout guarantees.</p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5 backdrop-blur-md">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/5">
                  <th className="py-4 px-6 text-xs font-extrabold uppercase tracking-wider text-neutral-400 w-1/3">Core Deliverable</th>
                  <th className="py-4 px-4 text-xs font-extrabold uppercase tracking-wider text-neutral-400 text-center">Basic</th>
                  <th className="py-4 px-4 text-xs font-extrabold uppercase tracking-wider text-neutral-400 text-center">Pro</th>
                  <th className="py-4 px-4 text-xs font-extrabold uppercase tracking-wider text-neutral-400 text-center">Elite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {comparisons.map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/2 transition-colors">
                    <td className="py-4 px-6 text-xs sm:text-sm font-medium text-white flex flex-col">
                      <span className="font-semibold text-white">{row.featureName}</span>
                      <span className="text-[10px] text-neutral-500 font-mono scale-95 origin-left tracking-wide">{row.category}</span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex items-center justify-center">
                        {typeof row.basic === "boolean" ? (
                          row.basic ? <Check className="h-4 w-4 text-purple-400" /> : <X className="h-4 w-4 text-neutral-600" />
                        ) : (
                          <span className="text-xs font-mono text-neutral-300 font-bold">{row.basic}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center bg-purple-500/2">
                      <div className="inline-flex items-center justify-center">
                        {typeof row.pro === "boolean" ? (
                          row.pro ? <Check className="h-4 w-4 text-purple-400 font-semibold" /> : <X className="h-4 w-4 text-neutral-600" />
                        ) : (
                          <span className="text-xs font-mono text-purple-400 font-bold">{row.pro}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex items-center justify-center">
                        {typeof row.elite === "boolean" ? (
                          row.elite ? <Check className="h-4 w-4 text-cyan-400 font-semibold" /> : <X className="h-4 w-4 text-neutral-600" />
                        ) : (
                          <span className="text-xs font-mono text-cyan-400 font-bold">{row.elite}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </section>
  );
}

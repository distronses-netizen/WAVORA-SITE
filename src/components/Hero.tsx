/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Play, Pause, Sparkles, Star, Headset, ArrowRight, Disc, Volume2, Radio, Zap, ShieldCheck, LayoutDashboard } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function Hero() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMastered, setIsMastered] = useState(true);
  const [activePreset, setActivePreset] = useState<"ATMOS 3D" | "24BIT FLAC" | "AI PURE">("ATMOS 3D");
  const [bpm, setBpm] = useState(128);
  return (
    <section
      id="hero-section"
      className="relative min-h-screen flex items-center justify-center pt-32 pb-24 overflow-hidden bg-[#0B0B0F]"
    >
      {/* Dynamic Background Glows with Floating Motion */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Deep Purple Radial Blur */}
        <motion.div 
          animate={{ 
            scale: [1, 1.15, 1],
            opacity: [0.15, 0.25, 0.15],
            x: ["0%", "5%", "0%"]
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[55vw] h-[55vw] rounded-full bg-purple-900/20 blur-[120px]" 
        />
        {/* Deep Cyan Radial Blur */}
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.15, 0.3, 0.15],
            y: ["0%", "-5%", "0%"]
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-1/4 right-1/4 translate-x-1/12 translate-y-1/12 w-[45vw] h-[45vw] rounded-full bg-cyan-950/25 blur-[140px]" 
        />
        {/* Subtle Dots Matrix Grid */}
        <div className="absolute inset-0 bg-[radial-gradient(#11111d_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />

        {/* Ambient Floating Particle Orbs */}
        <motion.div
          animate={{ y: [0, -25, 0], opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-20 right-1/3 w-3 h-3 rounded-full bg-cyan-400/60 blur-xs shadow-[0_0_15px_#22d3ee]"
        />
        <motion.div
          animate={{ y: [0, 30, 0], opacity: [0.2, 0.7, 0.2] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-32 left-1/4 w-4 h-4 rounded-full bg-purple-500/60 blur-xs shadow-[0_0_18px_#a855f7]"
        />
        <motion.div
          animate={{ x: [0, 20, 0], y: [0, -15, 0], opacity: [0.4, 0.9, 0.4] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute top-1/2 left-10 w-2 h-2 rounded-full bg-emerald-400/70 blur-xs shadow-[0_0_12px_#34d399]"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full font-sans">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Main Hero Copy */}
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left" id="hero-copy-container">
            {/* Launchpad Badge */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: [0, -6, 0] }}
              transition={{ 
                opacity: { duration: 0.5 },
                y: { duration: 4, repeat: Infinity, ease: "easeInOut" }
              }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-gray-300 text-xs font-bold uppercase tracking-widest shadow-[0_0_15px_rgba(255,255,255,0.05)]"
              id="hero-badge"
            >
              <Sparkles className="h-3.5 w-3.5 text-purple-400 animate-spin" />
              Empowering Independent Creators
            </motion.div>

            {/* Title / Headline */}
            <div className="space-y-4">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-5xl sm:text-7xl lg:text-8xl font-black mb-2 bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent uppercase tracking-tighter leading-[0.95]"
                id="hero-headline"
              >
                Artist Services
              </motion.h1>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.15 }}
                className="text-lg sm:text-xl font-bold tracking-widest uppercase text-purple-400 italic"
              >
                Distribution. Growth. Wellness.
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-base sm:text-lg text-gray-400 max-w-xl mx-auto lg:mx-0 font-normal leading-relaxed"
                id="hero-subheadline"
              >
                Welcome to <strong className="text-white font-semibold">Wavora Live</strong> — the ultimate, all-in-one launchpad for independent artists. We offer frictionless global play distribution, deep fanbase growth, and direct stage integration.
              </motion.p>
            </div>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 flex-wrap"
              id="hero-actions"
            >
              {/* Ultra-Cool 'Go to Dashboard' Spotlight Button */}
              <motion.button
                id="hero-dashboard-spotlight-cta"
                whileHover={{ scale: 1.06, y: -4 }}
                whileTap={{ scale: 0.96 }}
                animate={{ y: [0, -5, 0] }}
                transition={{ y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } }}
                onClick={(e) => {
                  e.preventDefault();
                  window.dispatchEvent(new CustomEvent("open-dashboard-modal"));
                }}
                className="relative group w-full sm:w-auto p-[1.5px] rounded-full overflow-hidden shadow-[0_0_35px_rgba(139,92,246,0.45)] hover:shadow-[0_0_50px_rgba(6,182,212,0.65)] transition-all duration-300 cursor-pointer select-none"
              >
                {/* Rotating / Animated Conic Aurora Border */}
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-purple-500 via-pink-500 to-emerald-400 rounded-full animate-pulse blur-[1px] opacity-90 group-hover:opacity-100 transition-opacity" />
                
                <div className="relative px-7 py-3.5 rounded-full bg-[#0E0C15] hover:bg-[#151221] transition-colors flex items-center justify-center gap-3">
                  {/* Live Portal Pulsing Dot */}
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-400 shadow-[0_0_8px_#22d3ee]"></span>
                  </span>

                  <LayoutDashboard className="h-4 w-4 text-cyan-300 group-hover:rotate-12 transition-transform duration-300" />
                  
                  <span className="text-sm font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-purple-200 tracking-wide">
                    Go to Dashboard
                  </span>

                  <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/40 text-[10px] font-mono font-bold text-purple-300 uppercase tracking-wider group-hover:bg-purple-500/30 transition-colors">
                    Portal
                  </span>
                </div>
              </motion.button>

              <motion.a
                id="hero-primary-cta"
                href="#pricing"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
                className="w-full sm:w-auto px-8 py-4 rounded-full text-center text-sm font-bold bg-white text-black hover:bg-gray-100 transition-all duration-300 shadow-[0_0_25px_rgba(255,255,255,0.25)] flex items-center justify-center gap-2 group cursor-pointer"
              >
                Explore Plans
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </motion.a>

              <motion.button
                id="hero-secondary-cta"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
                onClick={(e) => {
                  e.preventDefault();
                  window.dispatchEvent(new CustomEvent("open-apply-modal", { detail: { planId: "pro" } }));
                }}
                className="w-full sm:w-auto px-8 py-4 rounded-full text-center text-sm font-bold border border-white/20 text-white hover:border-white/40 bg-white/5 hover:bg-white/10 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer font-sans"
              >
                Join Wavora Live
              </motion.button>

              <motion.button
                id="hero-free-distribution-cta"
                whileHover={{ scale: 1.05, y: -4 }}
                whileTap={{ scale: 0.98 }}
                animate={{ y: [0, -5, 0] }}
                transition={{ y: { duration: 3.5, repeat: Infinity, ease: "easeInOut" } }}
                onClick={(e) => {
                  e.preventDefault();
                  window.dispatchEvent(new CustomEvent("open-free-modal"));
                }}
                className="w-full sm:w-auto px-8 py-4 rounded-full text-center text-sm font-bold border border-purple-500/50 text-purple-300 hover:border-purple-400 bg-purple-500/10 hover:bg-purple-500/20 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer font-sans shadow-[0_0_20px_rgba(168,85,247,0.2)] hover:shadow-[0_0_30px_rgba(168,85,247,0.4)]"
              >
                <Sparkles className="h-4 w-4 text-purple-400 animate-pulse" />
                Free Distribution
              </motion.button>

              <motion.button
                id="hero-single-track-cta"
                whileHover={{ scale: 1.05, y: -4 }}
                whileTap={{ scale: 0.98 }}
                animate={{ y: [0, 5, 0] }}
                transition={{ y: { duration: 4.2, repeat: Infinity, ease: "easeInOut" } }}
                onClick={(e) => {
                  e.preventDefault();
                  window.dispatchEvent(new CustomEvent("open-single-track-distribute"));
                }}
                className="w-full sm:w-auto px-8 py-4 rounded-full text-center text-sm font-bold border border-cyan-500/50 text-cyan-300 hover:border-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer font-sans shadow-[0_0_20px_rgba(6,182,212,0.2)] hover:shadow-[0_0_30px_rgba(6,182,212,0.4)]"
              >
                <Disc className="h-4 w-4 text-cyan-400 animate-spin" />
                Single Track Release
              </motion.button>
            </motion.div>

            {/* Trust Badges */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4 text-center lg:text-left"
              id="hero-trust-metrics"
            >
              <motion.div 
                whileHover={{ scale: 1.05, y: -2 }}
                className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-purple-500/30 transition-all shadow-sm group"
              >
                <div className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-cyan-300 to-white font-mono flex items-center justify-center lg:justify-start gap-1">
                  <span>95%</span>
                  <motion.span 
                    animate={{ scale: [1, 1.25, 1] }} 
                    transition={{ duration: 2, repeat: Infinity }}
                    className="inline-block w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" 
                  />
                </div>
                <div className="text-[11px] text-neutral-400 uppercase tracking-wider font-semibold mt-1">Keep Royalties</div>
              </motion.div>

              <motion.div 
                whileHover={{ scale: 1.05, y: -2 }}
                className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-cyan-500/30 transition-all shadow-sm group"
              >
                <div className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-purple-400 font-mono flex items-center justify-center lg:justify-start gap-1">
                  <span>150+</span>
                  <motion.span 
                    animate={{ opacity: [0.3, 1, 0.3] }} 
                    transition={{ duration: 1.8, repeat: Infinity }}
                    className="inline-block w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_8px_#a855f7]" 
                  />
                </div>
                <div className="text-[11px] text-neutral-400 uppercase tracking-wider font-semibold mt-1">Stores Reached</div>
              </motion.div>

              <motion.div 
                whileHover={{ scale: 1.05, y: -2 }}
                className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-emerald-500/30 transition-all shadow-sm group"
              >
                <div className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-cyan-300 to-white font-mono flex items-center justify-center lg:justify-start gap-1">
                  <span>24h</span>
                  <motion.span 
                    animate={{ scale: [1, 1.25, 1] }} 
                    transition={{ duration: 2.2, repeat: Infinity }}
                    className="inline-block w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" 
                  />
                </div>
                <div className="text-[11px] text-neutral-400 uppercase tracking-wider font-semibold mt-1">Average Setup</div>
              </motion.div>
            </motion.div>
          </div>

          {/* Premium Floating Music UI Visualizer */}
          <div className="lg:col-span-5 relative" id="hero-visual-panel">
            {/* Floating Badge Card 1 - Top Right */}
            <motion.div
              animate={{ y: [-10, 10, -10], x: [0, 6, 0], rotate: [0, 2, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-6 -right-4 z-30 hidden sm:flex items-center gap-2 bg-[#0d0a1a]/90 backdrop-blur-xl border border-purple-500/40 px-3.5 py-2 rounded-2xl shadow-[0_10px_30px_rgba(168,85,247,0.3)] pointer-events-none"
            >
              <div className="w-7 h-7 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300">
                <Radio className="h-4 w-4 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-black uppercase text-purple-300 block tracking-wider">150+ Streaming Stores</span>
                <span className="text-[9px] text-gray-400 block font-mono">Spotify, Apple, Amazon Sync</span>
              </div>
            </motion.div>

            {/* Floating Badge Card 2 - Bottom Left */}
            <motion.div
              animate={{ y: [12, -12, 12], x: [-4, 4, -4], rotate: [0, -2, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute -bottom-6 -left-4 z-30 hidden sm:flex items-center gap-2 bg-[#08121a]/90 backdrop-blur-xl border border-cyan-500/40 px-3.5 py-2 rounded-2xl shadow-[0_10px_30px_rgba(6,182,212,0.3)] pointer-events-none"
            >
              <div className="w-7 h-7 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                <Sparkles className="h-4 w-4 animate-spin" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-black uppercase text-cyan-300 block tracking-wider">95% Royalty Split</span>
                <span className="text-[9px] text-gray-400 block font-mono">Direct Artist Payouts</span>
              </div>
            </motion.div>

            {/* Floating Badge Card 3 - Center Right Float */}
            <motion.div
              animate={{ y: [-8, 12, -8], scale: [0.98, 1.02, 0.98] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 2 }}
              className="absolute top-1/2 -right-8 z-30 hidden lg:flex items-center gap-1.5 bg-[#0a1812]/90 backdrop-blur-xl border border-emerald-500/40 px-3 py-1.5 rounded-full shadow-[0_10px_25px_rgba(52,211,153,0.25)] pointer-events-none"
            >
              <Zap className="h-3.5 w-3.5 text-emerald-400 animate-bounce" />
              <span className="text-[10px] font-mono font-bold uppercase text-emerald-300 tracking-wider">24h Express Launch</span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
              transition={{ 
                opacity: { duration: 0.8, delay: 0.2 },
                scale: { duration: 0.8, delay: 0.2 },
                y: { duration: 6, repeat: Infinity, ease: "easeInOut" }
              }}
              className="relative mx-auto max-w-[380px] sm:max-w-[420px] lg:max-w-none"
            >
              {/* Outer Decorative Circle */}
              <div className="absolute -inset-4 rounded-full border border-purple-500/10 animate-[spin_40s_linear_infinite]" />
              <div className="absolute -inset-8 rounded-full border border-cyan-500/5 animate-[spin_60s_linear_infinite]" />

              {/* Cyberpunk Hologram Interactive Studio Deck */}
              <div className="glassmorphism-card rounded-3xl p-6 relative overflow-hidden backdrop-blur-2xl border border-purple-500/30 shadow-[0_0_50px_rgba(168,85,247,0.2)]">
                {/* Holographic Glowing Scanner Bar */}
                <motion.div
                  className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent z-20 pointer-events-none"
                  animate={{ top: ["0%", "100%", "0%"] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                />

                {/* Laser Vinyl Deck Stage */}
                <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-gradient-to-b from-neutral-950 via-[#0E0C1B] to-neutral-950 flex items-center justify-center border border-white/10 group mb-6 shadow-inner">
                  {/* Neon Radial Aura */}
                  <div className={`absolute inset-0 transition-opacity duration-700 ${isPlaying ? 'opacity-100' : 'opacity-40'} bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.25)_0%,rgba(168,85,247,0.15)_50%,transparent_80%)]`} />
                  
                  {/* Rotating Laser Vinyl Ring */}
                  <motion.div 
                    className="absolute w-[82%] h-[82%] rounded-full border border-purple-500/30 flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.15)]"
                    animate={{ rotate: isPlaying ? 360 : 0 }}
                    transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                  >
                    <div className="w-[72%] h-[72%] rounded-full border border-dashed border-cyan-500/40 flex items-center justify-center">
                      <div className="w-[52%] h-[52%] rounded-full border border-purple-400/30 flex items-center justify-center">
                        {/* Center Interactive Vinyl Puck */}
                        <motion.button
                          whileHover={{ scale: 1.15 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => setIsPlaying(!isPlaying)}
                          className="w-14 h-14 rounded-full bg-neutral-950 flex items-center justify-center border border-cyan-400/40 shadow-[0_0_20px_rgba(6,182,212,0.4)] cursor-pointer group/btn relative z-30"
                          title={isPlaying ? "Pause Deck" : "Play Hologram"}
                        >
                          {isPlaying ? (
                            <Pause className="h-5 w-5 text-cyan-300 fill-cyan-300" />
                          ) : (
                            <Play className="h-5 w-5 text-purple-300 fill-purple-300 ml-0.5" />
                          )}
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>

                  {/* Reactive Audio Spectrum Bars */}
                  <div className="absolute bottom-5 flex items-end justify-center gap-[3px] h-14 w-full px-8 pointer-events-none">
                    {[4, 8, 5, 9, 3, 10, 7, 9, 4, 6, 8, 10, 5, 8, 6, 10, 7, 9, 4, 3, 7, 9, 5].map((val, idx) => (
                      <motion.div
                        key={idx}
                        className={`w-[3px] rounded-full ${
                          activePreset === "ATMOS 3D" 
                            ? "bg-gradient-to-t from-purple-500 to-cyan-400" 
                            : activePreset === "24BIT FLAC" 
                            ? "bg-gradient-to-t from-emerald-500 to-cyan-300" 
                            : "bg-gradient-to-t from-rose-500 to-purple-400"
                        }`}
                        animate={isPlaying ? { height: [`${val * 9}%`, `${((val + 4) % 10) * 10 + 10}%`, `${val * 9}%`] } : { height: "15%" }}
                        transition={{
                          duration: 0.6 + (idx % 4) * 0.15,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      />
                    ))}
                  </div>

                  {/* High Definition Hologram Tag */}
                  <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-mono font-bold text-cyan-300 border border-cyan-400/30 uppercase tracking-wider shadow-lg">
                    <Radio className="h-3 w-3 text-cyan-400 animate-pulse" />
                    <span>{isPlaying ? `${bpm} BPM - LIVE` : "DECK PAUSED"}</span>
                  </div>

                  {/* Quick Preset Selector Badge */}
                  <div className="absolute top-4 right-4 flex items-center gap-1 bg-purple-950/80 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-mono font-extrabold text-purple-300 border border-purple-500/30">
                    <Zap className="h-3 w-3 text-yellow-400 animate-bounce" />
                    <span>{activePreset}</span>
                  </div>
                </div>

                {/* Hologram Controls & Interactive Sound Engine Selector */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-base font-extrabold text-white tracking-tight flex items-center gap-1.5 font-sans">
                        <span>Wavora Hologram Deck</span>
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      </h3>
                      <p className="text-[11px] text-neutral-400 font-mono">Live Master Output • 100% Artist Split</p>
                    </div>

                    {/* Interactive Audio Mode Switcher */}
                    <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 gap-1">
                      {(["ATMOS 3D", "24BIT FLAC", "AI PURE"] as const).map((preset) => (
                        <button
                          key={preset}
                          onClick={() => setActivePreset(preset)}
                          className={`px-2 py-1 rounded-lg text-[9px] font-mono font-bold transition-all cursor-pointer ${
                            activePreset === preset
                              ? "bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)]"
                              : "text-neutral-400 hover:text-white hover:bg-white/5"
                          }`}
                        >
                          {preset.split(" ")[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Realtime Waveform Progress */}
                  <div className="space-y-1.5">
                    <div className="h-1.5 bg-neutral-900 rounded-full overflow-hidden border border-white/5 p-0.5 relative">
                      <motion.div
                        className="h-full rounded-full bg-gradient-purple-cyan shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                        animate={isPlaying ? { width: ["0%", "100%"] } : { width: "45%" }}
                        transition={isPlaying ? { duration: 18, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-neutral-400 font-medium">
                      <span>01:42</span>
                      <span className="text-cyan-400 font-bold uppercase tracking-wider animate-pulse">
                        {isPlaying ? "Syncing to Spotify & Apple..." : "Ready to Distribute"}
                      </span>
                      <span>03:45</span>
                    </div>
                  </div>

                  {/* AI Mastering Engine Interactive A/B Toggle */}
                  <div className="bg-white/5 rounded-2xl p-3 border border-purple-500/20 space-y-2">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-neutral-300 font-bold flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                        AI Audio Mastering Engine
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isMastered ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'bg-neutral-800 text-neutral-400'}`}>
                        {isMastered ? "-14.0 LUFS Peak (Mastered)" : "Raw Mix (Unmastered)"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsMastered(false)}
                        className={`flex-1 py-1.5 rounded-xl text-[10px] font-mono font-bold transition-all cursor-pointer ${
                          !isMastered ? "bg-neutral-800 text-white border border-white/20 shadow" : "text-neutral-500 hover:text-neutral-300"
                        }`}
                      >
                        Unmastered Raw
                      </button>
                      <button
                        onClick={() => setIsMastered(true)}
                        className={`flex-1 py-1.5 rounded-xl text-[10px] font-mono font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          isMastered 
                            ? "bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)] border border-cyan-400/30" 
                            : "text-neutral-500 hover:text-neutral-300"
                        }`}
                      >
                        <Zap className="h-3 w-3 text-yellow-300 animate-pulse" />
                        Wavora AI Mastered
                      </button>
                    </div>
                  </div>

                  {/* Dual Action Buttons: Distribution & Instant AI Mastering */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={(e) => {
                        e.preventDefault();
                        window.dispatchEvent(new CustomEvent("open-single-track-distribute"));
                      }}
                      className="py-3 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-sans text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] transition-all cursor-pointer border border-white/20 text-center"
                    >
                      <Sparkles className="h-3.5 w-3.5 animate-spin text-cyan-200 shrink-0" />
                      <span className="truncate">Distribute</span>
                    </motion.button>

                    <motion.a
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      href="https://master.wavora.live"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-sans text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 border border-purple-500/40 hover:border-purple-400 shadow-[0_0_15px_rgba(139,92,246,0.2)] transition-all cursor-pointer text-center"
                    >
                      <Zap className="h-3.5 w-3.5 text-yellow-400 shrink-0" />
                      <span className="truncate">AI Mastering</span>
                    </motion.a>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
          
        </div>
      </div>
    </section>
  );
}

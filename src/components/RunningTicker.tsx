/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Sparkles, Disc } from "lucide-react";

export default function RunningTicker() {
  const text = "One of the best Distribution Plans";
  // Repeat the item enough times to create a seamless infinite loop
  const items = Array(12).fill(text);

  const handleOpenFreeModal = () => {
    window.dispatchEvent(new CustomEvent("open-free-modal"));
  };

  return (
    <div 
      onClick={handleOpenFreeModal}
      className="w-full bg-gradient-to-r from-purple-900/40 via-cyan-950/50 to-purple-900/40 border-y border-purple-500/20 py-2.5 overflow-hidden select-none cursor-pointer group hover:border-purple-400/40 transition-colors relative z-20 shadow-[0_0_20px_rgba(139,92,246,0.15)]"
      id="running-ticker-banner"
      title="Click to apply for Free Distribution"
    >
      <div className="flex w-max animate-marquee space-x-8 items-center">
        {items.map((item, index) => (
          <div key={index} className="flex items-center gap-6 shrink-0">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-cyan-200 to-white font-mono flex items-center gap-2 group-hover:scale-105 transition-transform">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
              {item}
            </span>
            <Disc className="h-3 w-3 text-purple-400/60 animate-spin" />
          </div>
        ))}
        {/* Duplicate set for smooth infinite loop */}
        {items.map((item, index) => (
          <div key={`repeat-${index}`} className="flex items-center gap-6 shrink-0">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-cyan-200 to-white font-mono flex items-center gap-2 group-hover:scale-105 transition-transform">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
              {item}
            </span>
            <Disc className="h-3 w-3 text-purple-400/60 animate-spin" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ShieldCheck, HeartHandshake, Zap, Calendar, ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";

export default function About() {
  const pillars = [
    {
      title: "Global Distribution",
      description: "Deliver your tracks to Spotify, Apple Music, TikTok, Amazon Music, and 150+ digital stores globally. Hold onto 100% of your masters and keep your full streaming revenue.",
      icon: ShieldCheck,
      colorClass: "text-purple-400 bg-purple-500/10 border-purple-500/15",
      accent: "purple",
    },
    {
      title: "Artist Wellness & Care",
      description: "We view independent artists as human beings first. Access mental wellness guides, counselor counseling support, and physical safety resources designed for life on the road.",
      icon: HeartHandshake,
      colorClass: "text-rose-400 bg-rose-500/10 border-rose-500/15",
      accent: "rose",
    },
    {
      title: "Smart Social Promotion",
      description: "Pitch to verified playlists, automate strategic newsletter loops, deploy high-impact TikTok audio campaigns, and extract powerful real-time fanbase telemetry.",
      icon: Zap,
      colorClass: "text-cyan-400 bg-cyan-500/10 border-cyan-500/15",
      accent: "cyan",
    },
    {
      title: "Exclusive Live Events",
      description: "Bridge the digital gap and step onto physical stages. From Wavora Showcase Nights to regional intimate gigs, get booked directly via our elite network.",
      icon: Calendar,
      colorClass: "text-amber-400 bg-amber-500/10 border-amber-500/15",
      accent: "amber",
    },
  ];

  return (
    <section id="about" className="py-24 relative bg-transparent overflow-hidden">
      {/* Decorative Blur Backgrounds & Floating Ambient Particles */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], y: [0, -20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute right-0 top-1/2 w-[35vw] h-[35vw] rounded-full bg-cyan-500/5 blur-[100px] pointer-events-none" 
      />
      <motion.div 
        animate={{ scale: [1, 1.15, 1], y: [0, 20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute left-10 bottom-0 w-[30vw] h-[30vw] rounded-full bg-purple-500/5 blur-[120px] pointer-events-none" 
      />

      {/* Floating Particles */}
      <motion.div
        animate={{ y: [0, -18, 0], opacity: [0.3, 0.7, 0.3] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-12 left-1/3 w-3 h-3 rounded-full bg-purple-400/40 blur-xs"
      />
      <motion.div
        animate={{ y: [0, 22, 0], opacity: [0.2, 0.8, 0.2] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute bottom-20 right-1/4 w-4 h-4 rounded-full bg-cyan-400/40 blur-xs"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Header Text */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-20" id="about-header">
          <motion.div 
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-neutral-300 uppercase tracking-widest shadow-[0_0_15px_rgba(255,255,255,0.03)]"
          >
            About Wavora Live
          </motion.div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans" id="about-heading">
            The Complete Craft Platform <br className="sm:inline" />
            Built for <span className="text-gradient-purple-cyan font-sans font-bold">Modern Independent Artists</span>
          </h2>
          <p className="text-base sm:text-lg text-gray-400 px-2 font-normal">
            Most distributors collect their royalty share and disappear. Wavora Live changes the rules. We offer a high-fidelity distribution hub equipped with wellness networks, social acceleration tools, and real stage access.
          </p>
        </div>

        {/* Pillars Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8" id="about-pillars-grid">
          {pillars.map((pillar, idx) => {
            const IconComponent = pillar.icon;
            // Staggered floating effect per card
            const floatDuration = 5 + (idx % 2);
            const floatDelay = idx * 0.7;

            return (
              <motion.div
                key={pillar.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                animate={{ y: [0, -6, 0] }}
                transition={{ 
                  duration: 0.5, 
                  delay: idx * 0.1,
                  y: { duration: floatDuration, repeat: Infinity, ease: "easeInOut", delay: floatDelay } 
                }}
                whileHover={{ y: -12, scale: 1.02 }}
                className="group relative rounded-2xl p-8 bg-white/5 border border-white/10 hover:border-purple-500/40 hover:bg-white/10 transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-lg hover:shadow-[0_15px_35px_rgba(168,85,247,0.15)]"
              >
                {/* Subtle Radial Glow on hover */}
                <div className={`absolute top-0 right-0 w-32 h-32 bg-violet-500/0 group-hover:bg-${pillar.accent}-500/5 blur-2xl rounded-full transition-colors duration-500 pointer-events-none`} />

                <div>
                  {/* Icon Block */}
                  <div className={`inline-flex p-3.5 rounded-xl border ${pillar.colorClass} mb-6 transition-transform group-hover:scale-110 duration-300`}>
                    <IconComponent className="h-6 w-6" />
                  </div>

                  {/* Copy */}
                  <h3 className="text-xl font-bold text-white mb-3 tracking-tight group-hover:text-neutral-100 transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="text-gray-400 text-sm leading-relaxed mb-6 font-normal">
                    {pillar.description}
                  </p>
                </div>

                {/* Micro Action link */}
                <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 group-hover:text-white transition-colors pt-2 border-t border-white/5">
                  <span>Explore Core Ecosystem</span>
                  <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Integrated Core Philosophy Statement Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          animate={{ y: [0, -5, 0] }}
          transition={{ 
            duration: 0.6,
            y: { duration: 6, repeat: Infinity, ease: "easeInOut" } 
          }}
          className="mt-16 bg-gradient-to-r from-purple-950/40 via-[#0B0B0F] to-cyan-950/30 rounded-2xl border border-purple-500/20 p-8 sm:p-10 relative overflow-hidden shadow-[0_0_40px_rgba(139,92,246,0.15)]"
          id="about-editorial-card"
        >
          <div className="absolute inset-0 bg-[radial-gradient(#1c1a2f_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <h4 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Our Non-Negotiable Contract: You Own 100% of Your Masters
              </h4>
              <p className="text-gray-400 text-sm sm:text-base leading-relaxed">
                Many platforms bind independent musicians with strict exclusive rights or collect perpetual percentages of digital streaming income. We believe in absolute creative sovereignty. When you distribute with Wavora Live, you retain complete copyright control, absolute royalty access, and the freedom to leave whenever you wish.
              </p>
            </div>
            <div className="lg:col-span-4 flex justify-start lg:justify-end">
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
                href="#pricing"
                className="px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider bg-white/5 border border-white/10 text-white hover:bg-white/10 hover:text-white transition-all cursor-pointer shadow-lg"
              >
                Inspect Pricing Plans
              </motion.a>
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  );
}

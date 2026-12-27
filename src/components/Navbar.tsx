/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Menu, X, Music, Disc, Sparkles, LayoutDashboard, Link2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Logo from "./Logo";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Toggle navbar background on scroll
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  type NavLink = {
    name: string;
    href: string;
    icon: any;
    external: boolean;
    hash?: string;
    action?: string;
  };

  const navLinks: NavLink[] = [
    { name: "About", href: "#about", hash: "about", icon: Disc, external: false },
    { name: "Distribution & Pricing", href: "#pricing", hash: "pricing", icon: Music, external: false },
    { name: "Smart Link", href: "/smartlink", hash: "", icon: Link2, external: false, action: "smartlink" },
    { name: "Mastering", href: "https://master.wavora.live", hash: "", icon: Sparkles, external: true },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, link: NavLink) => {
    if (link.external) {
      // Let it open naturally in a new tab
      return;
    }
    if (link.action === "dashboard-modal") {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("open-dashboard-modal"));
      return;
    }
    if (link.action === "free-modal") {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("open-free-modal"));
      return;
    }
    if (link.action === "smartlink") {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("open-smartlink"));
      return;
    }
    if (link.hash) {
      const path = window.location.pathname;
      if (path !== "/") {
        // If not on homepage, let the link naturally direct to /#hash and popstate will handle it or page load will handle it
        return;
      }
      e.preventDefault();
      const element = document.getElementById(link.hash);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <header
      id="navbar-header"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled || isOpen 
          ? "bg-[#0B0B0F]/75 backdrop-blur-xl border-b border-white/10 py-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15),0_10px_30px_rgba(0,0,0,0.7)]" 
          : "bg-[#0B0B0F]/20 backdrop-blur-sm py-5 border-b border-white/5 shadow-[inset_0_1px_0px_rgba(255,255,255,0.05)]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <a href="/" className="flex items-center group py-1" id="nav-brand-logo">
            <Logo width={140} height={46} className="h-10 w-auto" />
          </a>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-7" id="desktop-nav">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link)}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noopener noreferrer" : undefined}
                className="text-gray-400 hover:text-white text-xs xl:text-sm font-medium transition-colors relative py-1 group flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <link.icon className="h-3.5 w-3.5 xl:h-4 xl:w-4 text-purple-400/70 group-hover:text-purple-400 transition-colors shrink-0" />
                {link.name}
                <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-purple-500 transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden lg:flex shrink-0 items-center gap-2 xl:gap-3" id="desktop-cta-container">
            <motion.button
              id="nav-dashboard-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-dashboard-modal"));
              }}
              className="px-3 xl:px-4 py-2 xl:py-2.5 rounded-full text-xs xl:text-sm font-bold border border-white/20 text-white hover:border-white/40 bg-white/5 hover:bg-white/15 transition-all duration-300 cursor-pointer flex items-center gap-1.5 xl:gap-2 shadow-[0_0_15px_rgba(255,255,255,0.08)] whitespace-nowrap"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
              </span>
              <LayoutDashboard className="h-3.5 w-3.5 xl:h-4 xl:w-4 text-cyan-300 shrink-0" />
              <span>Dashboard</span>
            </motion.button>

            <motion.button
              id="nav-free-distribution-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-free-modal"));
              }}
              className="px-3.5 xl:px-5 py-2 xl:py-2.5 rounded-full text-xs xl:text-sm font-bold border border-purple-500/50 text-purple-300 hover:border-purple-400 bg-purple-500/10 hover:bg-purple-500/20 transition-all duration-300 cursor-pointer flex items-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.15)] whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 xl:h-4 xl:w-4 text-purple-400 animate-pulse shrink-0" />
              Free Distribution
            </motion.button>
            <motion.button
              id="nav-apply-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-apply-modal", { detail: { planId: "pro" } }));
              }}
              className="px-3.5 xl:px-5 py-2 xl:py-2.5 rounded-full text-xs xl:text-sm font-extrabold bg-white text-black hover:bg-gray-100 transition-all duration-300 cursor-pointer shadow-[0_0_20px_rgba(255,255,255,0.3)] whitespace-nowrap"
            >
              Apply for Distribution
            </motion.button>
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center shrink-0" id="mobile-menu-btn-container">
            <button
              id="mobile-menu-toggle"
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-white bg-white/5 hover:bg-white/15 border border-white/10 focus:outline-none transition-colors cursor-pointer select-none"
              aria-label={isOpen ? "Close Menu" : "Open Menu"}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="mobile-nav-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden bg-[#0B0B0F]/95 backdrop-blur-xl border-b border-white/10 max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain shadow-[inset_0_1px_1px_rgba(255,255,255,0.1),0_10px_30px_rgba(0,0,0,0.6)]"
          >
            <div className="px-4 pt-4 pb-6 space-y-3">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  onClick={(e) => {
                    setIsOpen(false);
                    if (link.external) {
                      return;
                    }
                    if (link.action === "dashboard-modal") {
                      e.preventDefault();
                      setTimeout(() => {
                        window.dispatchEvent(new CustomEvent("open-dashboard-modal"));
                      }, 100);
                      return;
                    }
                    if (link.action === "free-modal") {
                      e.preventDefault();
                      setTimeout(() => {
                        window.dispatchEvent(new CustomEvent("open-free-modal"));
                      }, 100);
                      return;
                    }
                    if (link.action === "smartlink") {
                      e.preventDefault();
                      setTimeout(() => {
                        window.dispatchEvent(new CustomEvent("open-smartlink"));
                      }, 100);
                      return;
                    }
                    if (link.hash) {
                      const path = window.location.pathname;
                      if (path !== "/") {
                        return; // Let standard link navigation work
                      }
                      e.preventDefault();
                      setTimeout(() => {
                        const element = document.getElementById(link.hash);
                        if (element) {
                          element.scrollIntoView({ behavior: "smooth", block: "start" });
                        }
                      }, 100);
                    }
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
                >
                  <link.icon className="h-5 w-5 text-purple-400" />
                  {link.name}
                </a>
              ))}
              <div className="pt-4 px-4 border-t border-white/5 space-y-3">
                <button
                  key="mobile-dashboard-cta"
                  onClick={() => {
                    setIsOpen(false);
                    setTimeout(() => {
                      window.dispatchEvent(new CustomEvent("open-dashboard-modal"));
                    }, 100);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-full text-sm font-bold bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] hover:opacity-95 transition-all cursor-pointer"
                >
                  <LayoutDashboard className="h-4 w-4 text-cyan-300" />
                  <span>Go to Dashboard</span>
                </button>
                <button
                  key="mobile-single-track-cta"
                  onClick={() => {
                    setIsOpen(false);
                    setTimeout(() => {
                      window.dispatchEvent(new CustomEvent("open-single-track-distribute"));
                    }, 100);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-full text-sm font-semibold border border-cyan-500/50 text-cyan-300 hover:border-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 transition-all cursor-pointer shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                >
                  <Disc className="h-4 w-4" />
                  Single Track Release
                </button>
                <button
                  key="mobile-free-cta"
                  onClick={() => {
                    setIsOpen(false);
                    setTimeout(() => {
                      window.dispatchEvent(new CustomEvent("open-free-modal"));
                    }, 100);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-full text-sm font-semibold border border-purple-500/50 text-purple-300 hover:border-purple-400 bg-purple-500/10 hover:bg-purple-500/20 transition-all cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.15)]"
                >
                  <Sparkles className="h-4 w-4" />
                  Free Distribution
                </button>
                {/* LINK: Dashboard Link Placeholder --> */}
                <button
                  key="mobile-cta"
                  onClick={() => {
                    setIsOpen(false);
                    setTimeout(() => {
                      window.dispatchEvent(new CustomEvent("open-apply-modal", { detail: { planId: "pro" } }));
                    }, 100);
                  }}
                  className="block w-full text-center px-4 py-3 rounded-full text-sm font-semibold bg-gradient-purple-cyan text-white hover:opacity-90 shadow-md transition-all cursor-pointer"
                >
                  Apply for Distribution
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

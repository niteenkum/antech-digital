"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import { Menu, X, ArrowUpRight } from "lucide-react";

const NAV_LINKS = [
  { id: "home", label: "Home", href: "#top" },
  { id: "work", label: "Projects (8)", href: "#work" },
  { id: "services", label: "Services", href: "#services" },
  { id: "hubs", label: "Remote Hubs", href: "#remote-hubs" },
  { id: "faq", label: "FAQ", href: "#faq" },
];

export function Navbar() {
  const [activeId, setActiveId] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const sections: { id: string; el: HTMLElement | null }[] = [
        { id: "faq", el: document.getElementById("faq") },
        { id: "hubs", el: document.getElementById("remote-hubs") },
        { id: "services", el: document.getElementById("services") },
        { id: "work", el: document.getElementById("work") },
        { id: "home", el: document.getElementById("top") },
      ];
      for (const s of sections) {
        if (s.el) {
          const rect = s.el.getBoundingClientRect();
          if (rect.top <= 180) {
            setActiveId(s.id);
            break;
          }
        }
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Vivid Aurora Scroll Progress Indicator */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="fixed top-0 inset-x-0 h-[3px] bg-[#0071e3] origin-left z-[60]"
      />

      <header
        className={`fixed top-0 inset-x-0 z-50 px-4 sm:px-6 transition-all duration-300 ${
          scrolled
            ? "py-2.5 bg-[#ffffff]/88 backdrop-blur-xl border-b border-[#e8e8ed]/80 shadow-[0_4px_24px_rgba(0,0,0,0.04)]"
            : "pt-4 bg-transparent pointer-events-none"
        }`}
      >
        <motion.div
          initial={{ y: -18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-6xl flex items-center justify-between gap-4 pointer-events-auto"
        >
          {/* Left Brand Mark */}
          <a
            href="#top"
            onClick={() => setActiveId("home")}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
              scrolled
                ? "bg-transparent"
                : "bg-white/75 backdrop-blur-md border border-white shadow-2xs"
            }`}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#1d1d1f] text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path
                  d="M12 3L20 12L12 21L4 12L12 3Z"
                  fill="currentColor"
                  opacity="0.95"
                />
                <circle cx="12" cy="12" r="3" fill="#ffffff" />
              </svg>
            </span>
            <span className="text-[15px] font-bold tracking-tight text-[#1d1d1f]">
              Antech<span className="text-[#0071e3]">.</span>
            </span>
          </a>

          {/* Center Frosted Capsule Nav */}
          <nav
            aria-label="Primary"
            className={`hidden md:flex items-center gap-1 rounded-full p-1 ${
              scrolled
                ? "bg-[#f5f5f7]/85 border border-[#e8e8ed]"
                : "frosted-pill"
            }`}
          >
            {NAV_LINKS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setActiveId(item.id)}
                  className={`relative px-4 py-1.5 text-[13px] font-medium rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
                    isActive
                      ? "text-[#1d1d1f] font-semibold"
                      : "text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="relinkNavActive"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            <div
              className={`hidden lg:inline-flex items-center gap-1.5 rounded-full p-1 pr-3 ${
                scrolled
                  ? "bg-[#f5f5f7] border border-[#e8e8ed]"
                  : "frosted-pill"
              }`}
            >
              <span className="rounded-full bg-[#1d1d1f] px-2.5 py-1 text-[11px] font-semibold text-white">
                IN
              </span>
              <span className="text-[11px] font-semibold text-[#424245] flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Remote
              </span>
            </div>

            <a
              href="#contact"
              className="btn-iris btn-shine hidden sm:inline-flex items-center gap-1 rounded-full px-5 py-2 text-[13px] font-semibold text-white transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
            >
              Get a Quote
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex items-center justify-center rounded-full frosted-pill p-2.5 text-[#1d1d1f] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </motion.div>

        {/* Mobile Dropdown */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="md:hidden mx-auto max-w-6xl mt-2 rounded-3xl frosted-pill p-4 pointer-events-auto shadow-xl"
            >
              <div className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      setActiveId(item.id);
                      setMobileOpen(false);
                    }}
                    className="rounded-2xl px-4 py-2.5 text-sm font-medium text-[#424245] hover:bg-white hover:text-[#1d1d1f] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </a>
                ))}
                <a
                  href="#contact"
                  onClick={() => setMobileOpen(false)}
                  className="btn-iris mt-2 inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  Send Direct Enquiry
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}

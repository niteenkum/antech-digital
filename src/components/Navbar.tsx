"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import { Menu, X, ArrowUpRight, LogIn } from "lucide-react";
import { PROJECTS } from "@/data/antech";
import { Logo } from "./Logo";

const NAV_LINKS = [
  { id: "work", label: "Work", href: "#work", badge: String(PROJECTS.length) },
  { id: "services", label: "Services", href: "#services" },
  { id: "process", label: "Process", href: "#process" },
  { id: "hubs", label: "Hubs", href: "#remote-hubs" },
  { id: "faq", label: "FAQ", href: "#faq" },
];

const SECTION_IDS: [string, string][] = [
  ["faq", "faq"],
  ["hubs", "remote-hubs"],
  ["process", "process"],
  ["services", "services"],
  ["work", "work"],
];

export { Logo };

export function Navbar() {
  const [activeId, setActiveId] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      let current = "";
      for (const [id, domId] of SECTION_IDS) {
        const el = document.getElementById(domId);
        if (el && el.getBoundingClientRect().top <= 180) {
          current = id;
          break;
        }
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <motion.div aria-hidden="true" style={{ scaleX }} className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-brand via-accent to-lime" />

      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className={`mx-auto flex items-center justify-between gap-4 rounded-full py-2 pl-3 pr-2 transition-all duration-500 ${
            scrolled ? "max-w-4xl border border-ink/10 bg-white/80 shadow-[0_20px_50px_-20px_rgba(var(--ink-rgb),0.35)] backdrop-blur-xl" : "max-w-6xl border border-transparent"
          }`}
        >
          <a href="#top" aria-label="Antech Digital home" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <Logo />
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-0.5 md:flex">
            {NAV_LINKS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a key={item.id} href={item.href} className={`relative rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${isActive ? "text-white" : "text-muted hover:text-foreground"}`}>
                  {isActive && <motion.span layoutId="navActive" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-full bg-ink" />}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {item.label}
                    {item.badge && <span className={`rounded-full px-1.5 text-[10px] ${isActive ? "bg-lime text-ink" : "bg-ink/10 text-muted"}`}>{item.badge}</span>}
                  </span>
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden items-center gap-1.5 rounded-full border border-ink/15 bg-white/85 px-4 py-2 text-[13.5px] font-semibold text-foreground transition-colors hover:bg-white hover:border-ink/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:inline-flex">
              <LogIn className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              Login
            </Link>
            <a href="#contact" className="btn-shine group hidden items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[13.5px] font-semibold text-white transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 sm:inline-flex">
              Start a project
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
            <button type="button" onClick={() => setMobileOpen((v) => !v)} aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} className="inline-flex items-center justify-center rounded-full border border-ink/10 bg-white/80 p-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:hidden">
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </motion.div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              aria-label="Mobile"
              initial={{ opacity: 0, y: -12, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -12, filter: "blur(8px)" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-2 max-w-6xl rounded-3xl border border-ink/10 bg-white/95 p-3 shadow-xl backdrop-blur-xl md:hidden"
            >
              <div className="flex flex-col">
                {NAV_LINKS.map((item, i) => (
                  <motion.a key={item.id} href={item.href} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }} onClick={() => setMobileOpen(false)} className="flex items-center justify-between rounded-2xl px-4 py-3 text-lg font-medium text-foreground hover:bg-subtle">
                    {item.label}
                    <ArrowUpRight className="h-4 w-4 text-faint" aria-hidden="true" />
                  </motion.a>
                ))}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link href="/login" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-3 text-sm font-semibold text-foreground">
                    <LogIn className="h-4 w-4 text-muted" aria-hidden="true" />
                    Login
                  </Link>
                  <a href="#contact" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white">
                    Start a project
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}

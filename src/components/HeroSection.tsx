"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { ArrowUpRight, Check, Play } from "lucide-react";
import { Magnetic } from "./ui";
import { PROJECTS } from "@/data/antech";

const ROTATING = ["web apps", "mobile apps", "AI agents", "SaaS products", "online stores"];
const EASE = [0.22, 1, 0.36, 1] as const;

function BlurWords({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <motion.span
          key={`${w}-${i}`}
          initial={{ opacity: 0, y: 32, filter: "blur(12px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.85, delay: delay + i * 0.07, ease: EASE }}
          className="mr-[0.22em] inline-block last:mr-0"
        >
          {w}
        </motion.span>
      ))}
    </>
  );
}

function RotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % ROTATING.length), 2400);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="relative inline-grid h-[1.14em] overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={ROTATING[i]}
          initial={{ y: "100%", opacity: 0, filter: "blur(10px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(10px)" }}
          transition={{ duration: 0.65, ease: EASE }}
          className="text-gradient-animated col-start-1 row-start-1 whitespace-nowrap pr-[0.05em]"
        >
          {ROTATING[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function HeroSection() {
  const mx = useMotionValue(50);
  const my = useMotionValue(35);
  const spot = useMotionTemplate`radial-gradient(650px circle at ${mx}% ${my}%, rgba(var(--brand-rgb),0.18), transparent 60%)`;
  function onMove(e: MouseEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 100);
    my.set(((e.clientY - r.top) / r.height) * 100);
  }

  return (
    <section id="top" onMouseMove={onMove} className="relative flex min-h-[92svh] items-center overflow-hidden pb-16 pt-28 sm:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-grid absolute inset-x-0 top-0 h-[760px]" />
        <motion.div className="absolute inset-0" style={{ background: spot }} />
        <div className="blob-a absolute -top-24 left-[8%] h-[420px] w-[520px] rounded-full bg-brand/25 blur-[120px]" />
        <div className="blob-b absolute right-[4%] top-[18%] h-[380px] w-[480px] rounded-full bg-accent/25 blur-[120px]" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 text-center sm:px-6">
        <motion.a
          href="#showcase"
          initial={{ opacity: 0, y: 14, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="conic-border group inline-flex items-center gap-2.5 rounded-full bg-white/80 py-1 pl-1 pr-4 text-[13px] text-muted backdrop-blur-md hover:text-foreground"
        >
          <span className="shrink-0 whitespace-nowrap rounded-full bg-ink px-2.5 py-0.5 text-[12px] font-semibold text-lime">{PROJECTS.length} live</span>
          <span className="sm:hidden">Web · Apps · AI · WordPress</span>
          <span className="hidden sm:inline">Remote studio for Web, Apps, AI &amp; WordPress</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </motion.a>

        <h1 className="mt-7 text-[42px] font-semibold leading-[1.04] tracking-[-0.05em] text-foreground sm:text-6xl md:text-7xl lg:text-[84px]">
          <span className="block">
            <BlurWords text="We build" />
            <motion.span
              initial={{ opacity: 0, scale: 0.94, filter: "blur(14px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              transition={{ duration: 1, delay: 0.3, ease: EASE }}
              className="inline-block"
            >
              <RotatingWord />
            </motion.span>
          </span>
          <span className="block">
            <BlurWords text="that grow your business." delay={0.45} />
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.85, ease: EASE }}
          className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-muted"
        >
          Antech Digital is a remote engineering studio. Fast web apps, mobile apps, AI automations and WordPress sites for growing businesses across India.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1, ease: EASE }}
          className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Magnetic>
            <a
              href="#contact"
              className="btn-shine group inline-flex items-center gap-2 rounded-full bg-brand px-7 py-4 text-[15px] font-semibold text-white shadow-[0_20px_50px_-12px_rgba(var(--brand-rgb),0.65)] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
            >
              Start your project
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-brand transition-transform group-hover:rotate-45">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </a>
          </Magnetic>
          <Magnetic strength={0.25}>
            <a
              href="#showcase"
              className="inline-flex items-center gap-2.5 rounded-full border border-ink/15 bg-white/70 px-6 py-4 text-[15px] font-medium text-foreground backdrop-blur hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink">
                <Play className="h-3 w-3 fill-lime text-lime" aria-hidden="true" />
              </span>
              See live work
            </a>
          </Magnetic>
        </motion.div>

        <motion.ul
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.2 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[14px] text-muted"
        >
          {["Quote within 24 hours", "You own 100% of the code", "Weekly progress updates"].map((t) => (
            <li key={t} className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-brand" aria-hidden="true" />
              {t}
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

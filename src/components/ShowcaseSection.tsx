"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { SectionHeader } from "./ui";

const DEVICES = [
  { name: "TuitionSuite", url: "https://tuitionsuite.in/", note: "Coaching OS · Web & App" },
  { name: "Fleetofy", url: "https://www.fleetofy.com/", note: "Fleet SaaS & App" },
  { name: "Mahalaxmi Visuals", url: "https://www.mahalaxmivisuals.com/", note: "LED Walls Platform" },
];

export function ShowcaseSection() {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 24, restDelta: 0.001 });

  const centerRotateX = useTransform(p, [0, 1], [22, 0]);
  const centerScale = useTransform(p, [0, 1], [0.9, 1]);
  const centerY = useTransform(p, [0, 1], [60, 0]);
  const leftX = useTransform(p, [0, 1], [120, 0]);
  const leftRotate = useTransform(p, [0, 1], [0, -5]);
  const leftOpacity = useTransform(p, [0.1, 0.8], [0, 1]);
  const rightX = useTransform(p, [0, 1], [-120, 0]);
  const rightRotate = useTransform(p, [0, 1], [0, 5]);
  const rightOpacity = useTransform(p, [0.1, 0.8], [0, 1]);

  return (
    <section id="showcase" ref={ref} className="relative overflow-hidden pb-24 pt-8 sm:pb-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[30%] mx-auto h-[420px] max-w-4xl rounded-full bg-gradient-to-r from-brand/25 via-accent/25 to-lime/25 blur-[110px]" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader align="center" label="See it live" title="Real products, running right now." intro="A look at what we've shipped. Tap any screen to open the live site." />

        <div style={{ perspective: 1600 }} className="relative mx-auto mt-16 max-w-5xl">
          {/* Left: Fleetofy tablet */}
          <motion.a
            href={DEVICES[1].url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Fleetofy live website"
            style={{ x: leftX, rotate: leftRotate, opacity: leftOpacity }}
            whileHover={{ scale: 1.03 }}
            className="absolute -left-4 top-[14%] z-10 hidden w-[36%] rounded-[22px] bg-ink p-2 shadow-[0_40px_80px_-25px_rgba(var(--ink-rgb),0.55)] will-change-transform lg:-left-10 md:block"
          >
            <div className="aspect-16/10 overflow-hidden rounded-[15px] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/projects/fleetofy.png" alt="Fleetofy live website screenshot" className="h-full w-full object-cover object-top" />
            </div>
          </motion.a>

          {/* Center: TuitionSuite browser */}
          <motion.a
            href={DEVICES[0].url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TuitionSuite live website"
            style={{ rotateX: centerRotateX, scale: centerScale, y: centerY, transformStyle: "preserve-3d" }}
            className="relative z-20 mx-auto block w-full overflow-hidden rounded-[24px] bg-ink p-2 shadow-[0_60px_120px_-30px_rgba(var(--ink-rgb),0.6)] will-change-transform sm:rounded-[32px] sm:p-3 md:w-[72%]"
          >
            <div className="flex items-center gap-1.5 px-2 pb-2.5 pt-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="mx-auto rounded-md bg-white/10 px-4 py-0.5 font-mono text-[11px] text-white/55">tuitionsuite.in</span>
            </div>
            <div className="aspect-16/10 overflow-hidden rounded-[16px] bg-white sm:rounded-[22px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/projects/tuitionsuite.png" alt="TuitionSuite live website screenshot" className="h-full w-full object-cover object-top" />
            </div>
          </motion.a>

          {/* Right: Mahalaxmi phone */}
          <motion.a
            href={DEVICES[2].url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Mahalaxmi Visuals live website"
            style={{ x: rightX, rotate: rightRotate, opacity: rightOpacity }}
            whileHover={{ scale: 1.04 }}
            className="absolute -right-2 top-[18%] z-30 hidden w-[19%] rounded-[32px] bg-ink p-[7px] shadow-[0_50px_90px_-20px_rgba(var(--ink-rgb),0.65)] ring-1 ring-white/15 will-change-transform sm:block lg:-right-8"
          >
            <div className="relative overflow-hidden rounded-[26px] bg-black">
              <div aria-hidden="true" className="absolute left-1/2 top-2 z-10 h-4 w-[34%] -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/projects/mahalaxmivisuals-mobile.png" alt="Mahalaxmi Visuals mobile screenshot" className="aspect-390/760 w-full object-cover object-top" />
            </div>
          </motion.a>
        </div>

        {/* Captions */}
        <ul className="mx-auto mt-14 grid max-w-3xl gap-4 sm:grid-cols-3">
          {DEVICES.map((d) => (
            <li key={d.name}>
              <a href={d.url} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_16px_30px_-16px_rgba(var(--brand-rgb),0.4)]">
                <span>
                  <span className="block text-[15px] font-semibold text-foreground">{d.name}</span>
                  <span className="block text-[12px] text-muted">{d.note}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

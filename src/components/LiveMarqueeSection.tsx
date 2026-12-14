"use client";

import { useRef, type ReactNode } from "react";
import { motion, useScroll, useSpring, useTransform, useMotionValue, useVelocity, useAnimationFrame } from "framer-motion";
import { PROJECTS } from "@/data/antech";

function wrapRange(min: number, max: number, v: number) {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
}

function VelocityTrack({ baseVelocity, children }: { baseVelocity: number; children: ReactNode }) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const smooth = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 380 });
  const factor = useTransform(smooth, [0, 1000], [0, 4], { clamp: false });
  const skewX = useTransform(smooth, [-1500, 1500], [-6, 6]);
  const x = useTransform(baseX, (v) => `${wrapRange(-50, 0, v)}%`);
  const dir = useRef(1);

  useAnimationFrame((_, delta) => {
    let move = dir.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = -1;
    else if (f > 0) dir.current = 1;
    move += dir.current * move * Math.abs(f);
    baseX.set(baseX.get() + move);
  });

  return (
    <div className="mask-fade-x relative w-full overflow-hidden">
      <motion.div style={{ x, skewX }} className="flex w-max items-center will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

/** Calm, readable strip of live client projects. */
export function LiveMarqueeSection() {
  const items = [...PROJECTS, ...PROJECTS];

  return (
    <section aria-label="Shipped client projects" className="relative border-y border-ink/10 bg-white py-9 sm:py-11">
      <p className="mb-6 text-center text-[13px] font-medium text-muted">
        <span className="font-semibold text-brand">{PROJECTS.length} products</span> shipped &amp; live in production
      </p>

      <VelocityTrack baseVelocity={-1.6}>
        {items.map((p, i) => (
          <a
            key={`${p.id}-${i}`}
            href={p.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex shrink-0 items-center"
          >
            <span className="whitespace-nowrap px-6 text-3xl font-semibold tracking-[-0.035em] text-ink/80 transition-colors duration-300 group-hover:text-brand sm:px-9 sm:text-5xl">
              {p.title}
            </span>
            <span aria-hidden="true" className="select-none text-xl text-brand/70 sm:text-2xl">✦</span>
          </a>
        ))}
      </VelocityTrack>
    </section>
  );
}

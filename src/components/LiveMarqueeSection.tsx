"use client";

import { useRef } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValue,
  useVelocity,
  useAnimationFrame,
} from "framer-motion";
import { ArrowUpRight, MapPin } from "lucide-react";
import { PROJECTS, REMOTE_HUBS } from "@/data/antech";

const CAPABILITY_PILLS = [
  "Web Development",
  "App Development (iOS & Android)",
  "AI Automation & Agents",
  "WordPress Development",
  "100% Remote Engineering Studio",
  "Direct-to-Inbox Support",
];

function wrapRange(min: number, max: number, v: number) {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
}

function VelocityTrack({
  baseVelocity,
  children,
}: {
  baseVelocity: number;
  children: React.ReactNode;
}) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 380,
  });

  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 4.5], {
    clamp: false,
  });
  const skewX = useTransform(smoothVelocity, [-1200, 1200], [-4, 4]);

  const x = useTransform(baseX, (v) => `${wrapRange(-50, 0, v)}%`);
  const directionFactor = useRef<number>(1);

  useAnimationFrame((_, delta) => {
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000);
    const vf = velocityFactor.get();
    if (vf < 0) {
      directionFactor.current = -1;
    } else if (vf > 0) {
      directionFactor.current = 1;
    }
    moveBy += directionFactor.current * moveBy * Math.abs(vf);
    baseX.set(baseX.get() + moveBy);
  });

  return (
    <div className="relative w-full overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-[#ffffff] to-transparent z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-[#ffffff] to-transparent z-10"
      />

      <motion.div
        style={{ x, skewX }}
        className="flex w-max items-center gap-3.5 px-2 will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

export function LiveMarqueeSection() {
  const marqueeProjects = [...PROJECTS, ...PROJECTS];
  const cityAndStackItems = [
    ...REMOTE_HUBS.map((h) => `${h.city} • ${h.state}`),
    ...CAPABILITY_PILLS,
  ];
  const doubledTicker = [...cityAndStackItems, ...cityAndStackItems];

  return (
    <section
      aria-label="Shipped client projects and remote hubs ticker"
      className="py-8 bg-[#ffffff] overflow-hidden border-b border-[#e8e8ed]/80 space-y-3.5"
    >
      {/* Row 1: Scroll-Velocity Reactive Live Client Domains */}
      <VelocityTrack baseVelocity={-2.4}>
        {marqueeProjects.map((project, idx) => (
          <a
            key={`${project.id}-${idx}`}
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-full bg-white hover:bg-[#f5f5f7] border border-[#e8e8ed] hover:border-[#0071e3]/50 px-4 py-2 shadow-2xs hover:shadow-md transition-all shrink-0 cursor-pointer"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs sm:text-[13px] font-bold text-[#1d1d1f] group-hover:text-[#0071e3] transition-colors">
              {project.title}
            </span>
            <span className="text-xs text-[#86868b]">{project.domain}</span>
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#0071e3]">
              <MapPin className="w-3 h-3" aria-hidden="true" />
              {project.city}
            </span>
            <ArrowUpRight
              className="w-3.5 h-3.5 text-[#86868b] group-hover:text-[#0071e3]"
              aria-hidden="true"
            />
          </a>
        ))}
      </VelocityTrack>

      {/* Row 2: Opposite Direction Scroll-Velocity Reactive Cities & Services */}
      <VelocityTrack baseVelocity={2.1}>
        {doubledTicker.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] border border-[#e8e8ed] px-4 py-1.5 text-xs font-medium text-[#424245] shrink-0"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#0071e3]" />
            {item}
          </span>
        ))}
      </VelocityTrack>
    </section>
  );
}

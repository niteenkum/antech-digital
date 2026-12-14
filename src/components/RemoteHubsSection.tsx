"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { REMOTE_HUBS } from "@/data/antech";
import { SectionHeader } from "./ui";

const RADIUS = 40;
const POSITIONS = REMOTE_HUBS.map((_, i) => {
  const a = (i / REMOTE_HUBS.length) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + RADIUS * Math.cos(a), y: 50 + RADIUS * Math.sin(a) };
});

export function RemoteHubsSection() {
  const [selected, setSelected] = useState(0);
  const hub = REMOTE_HUBS[selected];

  return (
    <section id="remote-hubs" className="relative overflow-hidden bg-subtle py-24 sm:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/4 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full bg-accent/20 blur-[130px]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2">
        <div className="relative mx-auto aspect-square w-full max-w-[520px]">
          <div aria-hidden="true" className="absolute inset-[10%] rounded-full border border-ink/10 bg-white/50" />
          <div aria-hidden="true" className="animate-spin-slow absolute inset-[22%] rounded-full border border-dashed border-ink/20" />
          <div aria-hidden="true" className="animate-spin-slower absolute inset-[34%] rounded-full border border-ink/10" />
          <div aria-hidden="true" className="animate-spin-slow absolute inset-[10%] rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(var(--brand-rgb),0.22)_40deg,transparent_60deg)]" style={{ animationDuration: "8s" }} />

          <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            {POSITIONS.map((p, i) => (
              <line key={i} x1="50" y1="50" x2={p.x} y2={p.y} stroke={i === selected ? "var(--brand)" : "rgba(var(--ink-rgb),0.12)"} strokeWidth={i === selected ? 0.6 : 0.3} className={i === selected ? "animate-energy-flow" : ""} style={i === selected ? { strokeDasharray: "1.5 1.5" } : undefined} />
            ))}
          </svg>

          <div className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-brand/25" style={{ animationDuration: "2.6s" }} />
            <span className="relative flex h-20 w-20 flex-col items-center justify-center rounded-full bg-ink text-white shadow-[0_20px_50px_-10px_rgba(var(--ink-rgb),0.6)]">
              <span className="text-lg font-semibold text-lime">A.</span>
              <span className="font-mono text-[8px] uppercase tracking-widest text-white/50">core</span>
            </span>
          </div>

          {REMOTE_HUBS.map((h, i) => {
            const p = POSITIONS[i];
            const active = i === selected;
            return (
              <button
                key={h.city}
                type="button"
                onClick={() => setSelected(i)}
                onMouseEnter={() => setSelected(i)}
                aria-pressed={active}
                aria-label={`${h.city}, ${h.state}`}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 focus-visible:outline-none"
              >
                <span className={`flex h-14 w-14 items-center justify-center rounded-2xl font-mono text-[11px] font-semibold transition-all duration-300 sm:h-16 sm:w-16 sm:text-xs ${active ? "scale-110 bg-brand text-white shadow-[0_0_40px_-4px_rgba(var(--brand-rgb),0.8)]" : "bg-white text-ink ring-1 ring-ink/10 group-hover:ring-brand group-focus-visible:ring-2 group-focus-visible:ring-brand"}`}>
                  {h.code}
                </span>
              </button>
            );
          })}
        </div>

        <div>
          <SectionHeader label="Where we work" title="6 hubs. Zero borders." intro="Same team, same speed and same standards, wherever you are in India. Hover a hub to see what we've shipped there." />

          <div className="mt-8 grid grid-cols-3 gap-2">
            {REMOTE_HUBS.map((h, i) => (
              <button key={h.city} type="button" onClick={() => setSelected(i)} aria-pressed={i === selected} className={`rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${i === selected ? "bg-ink text-white" : "bg-white text-muted ring-1 ring-line hover:text-foreground"}`}>
                {h.city}
              </button>
            ))}
          </div>

          <div className="mt-4 min-h-[132px]">
            <AnimatePresence mode="wait">
              <motion.div key={hub.city} initial={{ opacity: 0, y: 12, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -12, filter: "blur(6px)" }} transition={{ duration: 0.35 }} className="card p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-lg font-semibold text-foreground">
                    <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
                    {hub.city}
                    <span className="text-sm font-normal text-faint">· {hub.state}</span>
                  </span>
                  <span className="rounded-full bg-lime px-2.5 py-1 text-[11px] font-semibold text-ink">{hub.projectsDelivered}</span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{hub.highlight}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

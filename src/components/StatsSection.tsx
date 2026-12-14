"use client";

import { motion } from "framer-motion";
import { CountUp, SpotlightCard } from "./ui";
import { PROJECTS, REMOTE_HUBS } from "@/data/antech";

const STATS = [
  { value: PROJECTS.length, label: "Live products shipped", note: "SaaS, portals & platforms" },
  { value: REMOTE_HUBS.length, label: "Cities we serve", note: "Maharashtra → Tricity" },
  { value: 4, label: "Core services", note: "Web · App · AI · WordPress" },
  { value: 24, prefix: "<", suffix: "h", label: "Quote turnaround", note: "Roadmap + fixed price" },
];

export function StatsSection() {
  return (
    <section aria-label="Studio at a glance" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 36, filter: "blur(8px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, delay: i * 0.09, ease: [0.22, 1, 0.36, 1] }}
            >
              <SpotlightCard className="h-full rounded-3xl p-5 sm:p-7">
                <div className="text-5xl font-semibold tracking-[-0.05em] text-foreground sm:text-6xl">
                  <span className="text-gradient"><CountUp to={s.value} prefix={s.prefix} suffix={s.suffix} /></span>
                </div>
                <div className="mt-4 text-sm font-medium text-foreground sm:text-[15px]">{s.label}</div>
                <div className="mt-1 text-xs text-muted sm:text-[13px]">{s.note}</div>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

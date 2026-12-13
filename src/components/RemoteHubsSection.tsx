"use client";

import { useState, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { MapPin, Globe, Smartphone, Bot, Blocks, Mail } from "lucide-react";
import { REMOTE_HUBS } from "@/data/antech";

const CAPABILITY_NODES = [
  { label: "Web Dev", icon: Globe, color: "text-[#1d1d1f] bg-[#f5f5f7]" },
  { label: "App Dev", icon: Smartphone, color: "text-[#1d1d1f] bg-[#f5f5f7]" },
  { label: "AI Automation", icon: Bot, color: "text-white bg-[#0071e3]" },
  { label: "WordPress", icon: Blocks, color: "text-[#1d1d1f] bg-[#f5f5f7]" },
  { label: "Direct Mail", icon: Mail, color: "text-[#1d1d1f] bg-[#f5f5f7]" },
];

const TOP_X = [55, 153, 251, 349, 447, 545];
const BOTTOM_X = [85, 192, 300, 408, 515];

export function RemoteHubsSection() {
  const [selectedCity, setSelectedCity] = useState<string>(REMOTE_HUBS[0].city);
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const coreRotate = useTransform(scrollYProgress, [0, 1], [-25, 25]);
  const sectionScale = useTransform(scrollYProgress, [0, 0.35], [0.94, 1]);

  const activeHub =
    REMOTE_HUBS.find((h) => h.city === selectedCity) ?? REMOTE_HUBS[0];

  return (
    <section
      id="remote-hubs"
      ref={sectionRef}
      className="py-20 sm:py-28 bg-[#f5f5f7] overflow-hidden"
    >
      <motion.div
        style={{ scale: sectionScale }}
        className="mx-auto max-w-5xl px-4 sm:px-6 will-change-transform"
      >
        {/* Centered Header */}
        <div className="text-center max-w-xl mx-auto">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0071e3]">
            REMOTE DELIVERY NETWORK
          </p>
          <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f]">
            100% Remote. 6 Thriving Hubs.
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-[#6e6e73] leading-relaxed">
            Click any city hub below to inspect our live client footprint across
            Maharashtra, Jharkhand, and Tricity.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-semibold text-white shadow-md">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Async Sprints • antechdigital.com
          </div>
        </div>

        {/* Hub & Spoke Diagram */}
        <div className="mt-14">
          {/* Top Row: 6 Client City Hubs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {REMOTE_HUBS.map((hub, idx) => {
              const isSelected = hub.city === selectedCity;
              return (
                <motion.button
                  key={hub.city}
                  type="button"
                  onClick={() => setSelectedCity(hub.city)}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.97 }}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className={`rounded-2xl p-3.5 text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
                    isSelected
                      ? "bg-white border-2 border-[#0071e3] shadow-[0_16px_34px_-10px_rgba(0,113,227,0.3)]"
                      : "white-widget"
                  }`}
                >
                  <div
                    className={`mx-auto flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-colors ${
                      isSelected
                        ? "btn-iris text-white"
                        : "bg-[#f5f5f7] text-[#6e6e73]"
                    }`}
                  >
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="mt-2 text-xs sm:text-[13px] font-bold text-[#1d1d1f]">
                    {hub.city}
                  </div>
                  <div className="text-[10px] font-semibold text-[#0071e3] mt-0.5">
                    {hub.projectsDelivered}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Center Animated Streaming Energy SVG Lines + Rotating Core Ring */}
          <div className="relative my-2 flex flex-col items-center justify-center">
            <svg
              aria-hidden="true"
              viewBox="0 0 600 92"
              className="hidden md:block w-full h-22 overflow-visible"
            >
              {TOP_X.map((x, idx) => {
                const isSelected = REMOTE_HUBS[idx]?.city === selectedCity;
                const d = `M ${x} 0 C ${x} 52, 300 38, 300 92`;
                return (
                  <g key={x}>
                    <path
                      d={d}
                      fill="none"
                      stroke="#d2d2d7"
                      strokeWidth="1.3"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={isSelected ? "#0071e3" : "#d2d2d7"}
                      strokeWidth={isSelected ? "2.6" : "1.5"}
                      className="animate-energy-flow"
                    />
                  </g>
                );
              })}
            </svg>

            <div className="md:hidden h-8 w-px bg-[#d2d2d7] my-1" />

            {/* Central Glowing Antech Core Badge with Scroll-Linked Rotation */}
            <div className="relative z-10 flex flex-col items-center">
              <motion.div
                style={{ rotate: coreRotate }}
                className="flex h-17 w-17 items-center justify-center rounded-full bg-white border-2 border-[#0071e3] ring-8 ring-[#e8e8ed] shadow-[0_14px_38px_rgba(0,113,227,0.3)]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full btn-iris text-white font-extrabold text-base">
                  A
                </div>
              </motion.div>

              <motion.div
                key={activeHub.city}
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="mt-3 rounded-full bg-white border border-[#e8e8ed] px-4 py-1.5 shadow-sm text-center"
              >
                <span className="text-xs font-bold text-[#0071e3]">
                  {activeHub.city} ({activeHub.state}):
                </span>{" "}
                <span className="text-xs text-[#6e6e73]">{activeHub.highlight}</span>
              </motion.div>
            </div>

            <div className="md:hidden h-8 w-px bg-[#d2d2d7] my-1" />

            <svg
              aria-hidden="true"
              viewBox="0 0 600 84"
              className="hidden md:block w-full h-18 overflow-visible"
            >
              {BOTTOM_X.map((x) => {
                const d = `M 300 0 C 300 44, ${x} 34, ${x} 84`;
                return (
                  <g key={x}>
                    <path d={d} fill="none" stroke="#e8e8ed" strokeWidth="1.2" />
                    <path
                      d={d}
                      fill="none"
                      stroke="#86868b"
                      strokeWidth="1.6"
                      className="animate-energy-flow"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Bottom Row: 5 Service Nodes */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 max-w-4xl mx-auto">
            {CAPABILITY_NODES.map((node, idx) => {
              const Icon = node.icon;
              return (
                <motion.div
                  key={node.label}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  whileHover={{ y: -4 }}
                  className="white-widget rounded-2xl px-3.5 py-3 flex items-center justify-center gap-2"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${node.color}`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#1d1d1f]">
                    {node.label}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, MotionValue } from "framer-motion";
import {
  Globe,
  Bot,
  Smartphone,
  Blocks,
  ArrowUpRight,
  CheckCircle2,
  Zap,
  Sparkles,
} from "lucide-react";

interface ServiceDeckItem {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  theme: "light" | "dark";
  icon: typeof Globe;
  metrics: { label: string; value: string }[];
}

const SERVICE_DECK: ServiceDeckItem[] = [
  {
    number: "01",
    title: "Web Development",
    subtitle: "Next.js • React • Custom SaaS, ERPs & Business Portals",
    description:
      "Architecting sub-second, SEO-dominant web applications, multi-tenant SaaS dashboards, custom ERPs, and interactive calculators engineered for massive scale.",
    tags: [
      "Next.js & TypeScript",
      "Custom SaaS & ERPs",
      "Admin Portals",
      "Razorpay & APIs",
    ],
    theme: "light",
    icon: Globe,
    metrics: [
      { label: "Core Web Vitals", value: "99 / 100" },
      { label: "First Load Speed", value: "< 0.8s" },
      { label: "Architecture", value: "SSR + Edge" },
    ],
  },
  {
    number: "02",
    title: "AI Automation",
    subtitle: "AI Agents • WhatsApp Workflows • CRM & Operations Autopilot",
    description:
      "Replace manual bottlenecks with autonomous 24/7 AI agents — instant WhatsApp & email lead qualification, smart support bots, n8n/Make pipelines, and custom LLM tools.",
    tags: [
      "Custom AI Chatbots",
      "WhatsApp & CRM Sync",
      "n8n / Make Pipelines",
      "OpenAI & Gemini Agents",
    ],
    theme: "dark",
    icon: Bot,
    metrics: [
      { label: "Lead Response Time", value: "< 3 Sec" },
      { label: "Manual Ops Saved", value: "70%+" },
      { label: "Availability", value: "24/7 Live" },
    ],
  },
  {
    number: "03",
    title: "App Development",
    subtitle: "iOS & Android • React Native & Flutter Mobile Suites",
    description:
      "Silky 60fps cross-platform mobile applications with live GPS fleet tracking, push notifications, offline-first sync, UPI payments, and App Store + Play Store launch.",
    tags: [
      "iOS & Android Apps",
      "Live GPS & Maps",
      "Push Notifications",
      "Play Store & App Store",
    ],
    theme: "light",
    icon: Smartphone,
    metrics: [
      { label: "Frame Rate", value: "60 FPS" },
      { label: "Codebase Efficiency", value: "2x Faster" },
      { label: "Platforms", value: "iOS + Android" },
    ],
  },
  {
    number: "04",
    title: "WordPress Development",
    subtitle: "Custom Themes • WooCommerce Stores • High-Conversion CMS",
    description:
      "Bloat-free, custom-crafted WordPress & WooCommerce platforms built for effortless zero-code team editing, top Google rankings, and high-converting lead funnels.",
    tags: [
      "Custom WordPress Themes",
      "WooCommerce D2C",
      "Technical SEO Setup",
      "Zero-Code Team CMS",
    ],
    theme: "dark",
    icon: Blocks,
    metrics: [
      { label: "Content Editing", value: "Zero-Code" },
      { label: "SEO Structure", value: "100% Schema" },
      { label: "Conversion Lift", value: "2.4x Avg" },
    ],
  },
];

function StickyServiceCard({
  item,
  index,
  total,
  progress,
}: {
  item: ServiceDeckItem;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const targetScale = 1 - (total - 1 - index) * 0.045;
  const rangeStart = index * 0.22;
  const scale = useTransform(progress, [rangeStart, 1], [1, targetScale]);

  const Icon = item.icon;
  const stickyTop = 88 + index * 24;

  const cardThemeClasses =
    item.theme === "dark"
      ? "bg-black text-white border-white/10 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.45)]"
      : "bg-[#f5f5f7] text-[#1d1d1f] border-[#e8e8ed] shadow-[0_24px_56px_-22px_rgba(0,0,0,0.12)]";

  const isDark = item.theme === "dark";

  return (
    <div
      style={{ top: `${stickyTop}px` }}
      className="sticky w-full mb-8 last:mb-0"
    >
      <motion.div
        style={{ scale }}
        className={`rounded-[32px] border p-6 sm:p-9 lg:p-10 origin-top will-change-transform ${cardThemeClasses}`}
      >
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-3">
              <span
                className={`font-mono text-xs font-bold px-3 py-1 rounded-full ${
                  isDark
                    ? "bg-white/15 text-white border border-white/20"
                    : "bg-white text-[#1d1d1f] border border-[#e8e8ed]"
                }`}
              >
                {item.number} / 04
              </span>
              <span
                className={`text-xs font-semibold ${
                  isDark ? "text-white/75" : "text-[#6e6e73]"
                }`}
              >
                {item.subtitle}
              </span>
            </div>

            <div className="flex items-center gap-3.5 pt-1">
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  isDark ? "bg-white/10 text-white border border-white/15" : "bg-[#1d1d1f] text-white"
                }`}
              >
                <Icon className="w-6 h-6" aria-hidden="true" />
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {item.title}
              </h3>
            </div>

            <p
              className={`text-sm sm:text-[15px] leading-relaxed max-w-xl ${
                isDark ? "text-white/80" : "text-[#6e6e73]"
              }`}
            >
              {item.description}
            </p>

            {/* Deliverable Pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ${
                    isDark
                      ? "bg-white/12 text-white border border-white/15"
                      : "bg-[#ffffff] text-[#424245] border border-[#e8e8ed]"
                  }`}
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      isDark ? "text-[#2997ff]" : "text-[#0071e3]"
                    }`}
                    aria-hidden="true"
                  />
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Right Visual Metric Panel */}
          <div className="lg:col-span-5">
            <div
              className={`rounded-3xl p-5 sm:p-6 border ${
                isDark
                  ? "bg-white/10 backdrop-blur-md border-white/15"
                  : "bg-white border-[#e8e8ed]"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span
                  className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                    isDark ? "text-white/85" : "text-[#6e6e73]"
                  }`}
                >
                  <Zap
                    className={`w-3.5 h-3.5 ${
                      "text-[#0071e3]"
                    }`}
                    aria-hidden="true"
                  />
                  Service Benchmarks
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                  ● Production Ready
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {item.metrics.map((m) => (
                  <div
                    key={m.label}
                    className={`rounded-2xl p-3 text-center ${
                      isDark
                        ? "bg-black/25 border border-white/10"
                        : "bg-white border border-[#e8e8ed] shadow-2xs"
                    }`}
                  >
                    <div className="text-sm sm:text-base font-extrabold tracking-tight">
                      {m.value}
                    </div>
                    <div
                      className={`text-[10px] mt-1 ${
                        isDark ? "text-white/65" : "text-[#6e6e73]"
                      }`}
                    >
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>

              <a
                href="#contact"
                className={`mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-full py-3 px-5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  isDark
                    ? "bg-white text-[#1d1d1f] hover:bg-[#f5f5f7]"
                    : "btn-iris text-white"
                }`}
              >
                Book {item.title}
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function ServicesSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  return (
    <section
      id="services"
      ref={sectionRef}
      className="py-20 sm:py-28 bg-[#ffffff] relative"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#0071e3]">
              <Sparkles className="w-3.5 h-3.5 text-[#0071e3]" aria-hidden="true" />
              OUR CORE SERVICES
            </span>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] leading-[1.14]">
              Scroll Through What We
              <br />
              Build &amp; Automate Remotely
            </h2>
          </div>

          <p className="text-sm text-[#6e6e73] max-w-sm leading-relaxed">
            Four specialized engineering practices under one agile remote roof —
            designed to ship faster and scale effortlessly.
          </p>
        </div>

        {/* Sticky Scroll-Stacking Service Cards Deck */}
        <div className="relative pb-6">
          {SERVICE_DECK.map((item, idx) => (
            <StickyServiceCard
              key={item.number}
              item={item}
              index={idx}
              total={SERVICE_DECK.length}
              progress={scrollYProgress}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Globe, Bot, Smartphone, Blocks, Check, ArrowUpRight } from "lucide-react";
import { SectionHeader } from "./ui";

interface Service {
  number: string;
  icon: typeof Globe;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  metrics: { value: string; label: string }[];
  card: string;
  sub: string;
  chip: string;
  iconCls: string;
  cta: string;
}

const SERVICES: Service[] = [
  {
    number: "01",
    icon: Globe,
    title: "Web Development",
    subtitle: "Next.js · React · SaaS, ERPs & portals",
    description: "Fast, SEO-friendly web apps, SaaS dashboards, custom ERPs, business portals and interactive calculators built to scale.",
    features: ["Next.js & TypeScript", "Custom SaaS & ERPs", "Admin portals", "Razorpay & APIs"],
    metrics: [{ value: "99/100", label: "Core Web Vitals" }, { value: "<0.8s", label: "First load" }, { value: "SSR+Edge", label: "Architecture" }],
    card: "bg-background text-ink",
    sub: "text-ink/60",
    chip: "bg-ink/5 text-ink ring-1 ring-ink/10",
    iconCls: "bg-ink text-lime",
    cta: "bg-ink text-white",
  },
  {
    number: "02",
    icon: Bot,
    title: "AI Automation",
    subtitle: "Agents · WhatsApp · CRM autopilot",
    description: "Autonomous 24/7 AI agents for instant lead replies, support bots, CRM sync and n8n/Make workflows that remove manual work.",
    features: ["AI chatbots & agents", "WhatsApp & CRM sync", "n8n / Make workflows", "OpenAI & Gemini"],
    metrics: [{ value: "<3 sec", label: "Lead reply" }, { value: "70%+", label: "Manual work saved" }, { value: "24/7", label: "Always on" }],
    card: "bg-brand text-white",
    sub: "text-white/80",
    chip: "bg-white/15 text-white ring-1 ring-white/25",
    iconCls: "bg-white text-brand",
    cta: "bg-white text-brand",
  },
  {
    number: "03",
    icon: Smartphone,
    title: "App Development",
    subtitle: "iOS & Android · React Native & Flutter",
    description: "Silky 60fps mobile apps with live GPS, push notifications, offline sync, UPI payments and full store launch.",
    features: ["iOS & Android", "Live GPS & maps", "Push notifications", "Store launch"],
    metrics: [{ value: "60fps", label: "Frame rate" }, { value: "2-in-1", label: "iOS + Android" }, { value: "Offline", label: "First sync" }],
    card: "bg-lime text-ink",
    sub: "text-ink/65",
    chip: "bg-ink/10 text-ink ring-1 ring-ink/15",
    iconCls: "bg-ink text-lime",
    cta: "bg-ink text-lime",
  },
  {
    number: "04",
    icon: Blocks,
    title: "WordPress Development",
    subtitle: "Custom themes · WooCommerce · CMS",
    description: "Bloat-free WordPress & WooCommerce sites your team edits with zero code, built to rank on Google and convert.",
    features: ["Custom themes", "WooCommerce stores", "Technical SEO", "No-code editing"],
    metrics: [{ value: "No-code", label: "Editing" }, { value: "100%", label: "Schema SEO" }, { value: "2.4x", label: "Conversion lift" }],
    card: "bg-[#efe6d8] text-ink",
    sub: "text-ink/60",
    chip: "bg-white text-ink ring-1 ring-ink/10",
    iconCls: "bg-brand text-white",
    cta: "bg-ink text-white",
  },
];

function StackCard({ s, index, total, progress }: { s: Service; index: number; total: number; progress: MotionValue<number> }) {
  const target = 1 - (total - 1 - index) * 0.045;
  const scale = useTransform(progress, [index * 0.22, 1], [1, target]);
  const Icon = s.icon;

  return (
    <div style={{ top: `${96 + index * 22}px` }} className="sticky mb-8 w-full last:mb-0">
      <motion.div style={{ scale }} className={`origin-top rounded-[32px] p-6 shadow-[0_30px_70px_-25px_rgba(0,0,0,0.7)] will-change-transform sm:p-9 lg:p-10 ${s.card}`}>
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-black/10 px-3 py-1 font-mono text-xs font-bold">{s.number} / 04</span>
              <span className={`text-xs font-medium ${s.sub}`}>{s.subtitle}</span>
            </div>
            <div className="flex items-center gap-4 pt-1">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${s.iconCls}`}>
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{s.title}</h3>
            </div>
            <p className={`max-w-xl text-[15px] leading-relaxed ${s.sub}`}>{s.description}</p>
            <ul className="flex flex-wrap gap-2 pt-1">
              {s.features.map((f) => (
                <li key={f} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium ${s.chip}`}>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-black/10 p-5 sm:p-6">
              <div className="grid grid-cols-3 gap-2.5">
                {s.metrics.map((m) => (
                  <div key={m.label} className="rounded-2xl bg-black/10 p-3 text-center">
                    <div className="text-base font-bold tracking-tight sm:text-lg">{m.value}</div>
                    <div className={`mt-1 text-[10px] ${s.sub}`}>{m.label}</div>
                  </div>
                ))}
              </div>
              <a href="#contact" className={`btn-shine mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-5 py-3 text-sm font-semibold transition-transform hover:scale-[1.02] ${s.cta}`}>
                Get a quote for {s.title}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function ServicesSection() {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <section id="services" ref={ref} className="relative bg-ink py-24 sm:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="bg-grid-dark absolute inset-0" />
        <div className="blob-a absolute right-0 top-1/4 h-[500px] w-[500px] rounded-full bg-brand/20 blur-[140px]" />
      </div>
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeader dark label="What we do" title="Four crafts. One obsessive team." />
          <p className="max-w-sm text-base leading-relaxed text-white/55">Specialised practices under one remote roof, built to ship faster and scale without drama.</p>
        </div>
        <div className="relative pb-6">
          {SERVICES.map((s, i) => (
            <StackCard key={s.number} s={s} index={i} total={SERVICES.length} progress={scrollYProgress} />
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { MessagesSquare, PenTool, Code2, Rocket } from "lucide-react";
import { SectionHeader } from "./ui";

const STEPS = [
  { icon: MessagesSquare, title: "Share your idea", time: "Day 1", body: "Send your brief. Within 24 hours you get a clear plan and a fixed quote, with no sales middlemen." },
  { icon: PenTool, title: "Design in Figma", time: "Week 1", body: "Shared Figma boards you can comment on live. We lock the flows, look and copy before any code." },
  { icon: Code2, title: "Build in sprints", time: "Weekly", body: "A live staging link after every push, async Loom walkthroughs and direct WhatsApp/Slack access to your engineers." },
  { icon: Rocket, title: "Launch & own it", time: "Go-live", body: "Domain, SSL, hosting and store launch handled. The code and IP are 100% yours, with post-launch support." },
];

export function ProcessSection() {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.75", "end 0.6"] });
  const line = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section id="process" className="py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader align="center" label="How we work" title="Remote, but never distant." intro="A delivery rhythm built for async teams: you always know what's shipping, what's next and who's on it." />

        <div ref={ref} className="relative mt-20">
          <div aria-hidden="true" className="absolute bottom-0 left-[27px] top-0 w-px bg-line lg:bottom-auto lg:left-0 lg:right-0 lg:top-[27px] lg:h-px lg:w-auto" />
          <motion.div aria-hidden="true" style={{ scaleY: line }} className="absolute bottom-0 left-[27px] top-0 w-[2px] origin-top bg-brand lg:hidden" />
          <motion.div aria-hidden="true" style={{ scaleX: line }} className="absolute left-0 right-0 top-[26px] hidden h-[2px] origin-left bg-brand lg:block" />

          <ol className="relative grid gap-10 lg:grid-cols-4 lg:gap-6">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.li
                  key={step.title}
                  initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                  whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.7, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex gap-5 lg:flex-col"
                >
                  <motion.span whileHover={{ rotate: -8, scale: 1.08 }} className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-lime shadow-[0_14px_30px_-10px_rgba(var(--ink-rgb),0.5)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </motion.span>
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-brand">
                      {String(i + 1).padStart(2, "0")} · {step.time}
                    </div>
                    <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground">{step.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted">{step.body}</p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

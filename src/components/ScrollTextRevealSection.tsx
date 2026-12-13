"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, MotionValue } from "framer-motion";

interface RevealWord {
  text: string;
  accent?: "violet" | "amber";
}

const MANIFESTO_WORDS: RevealWord[] = [
  { text: "We" },
  { text: "are" },
  { text: "a" },
  { text: "100%", accent: "violet" },
  { text: "remote-first", accent: "violet" },
  { text: "engineering" },
  { text: "studio" },
  { text: "shipping" },
  { text: "blazing-fast" },
  { text: "Web", accent: "amber" },
  { text: "Apps,", accent: "amber" },
  { text: "Mobile", accent: "amber" },
  { text: "Apps,", accent: "amber" },
  { text: "AI", accent: "violet" },
  { text: "Automations", accent: "violet" },
  { text: "&" },
  { text: "WordPress" },
  { text: "platforms" },
  { text: "across" },
  { text: "Nagpur," },
  { text: "Pune," },
  { text: "Maharashtra," },
  { text: "Jamshedpur," },
  { text: "Chandigarh" },
  { text: "&" },
  { text: "Mohali." },
];

function ScrubWord({
  word,
  progress,
  range,
}: {
  word: RevealWord;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  const y = useTransform(progress, range, [8, 0]);

  const colorClass =
    word.accent === "violet"
      ? "text-[#0071e3]"
      : word.accent === "amber"
      ? "text-[#1d1d1f]"
      : "text-[#1d1d1f]";

  return (
    <motion.span
      style={{ opacity, y }}
      className={`inline-block mr-[0.28em] transition-colors ${colorClass}`}
    >
      {word.text}
    </motion.span>
  );
}

export function ScrollTextRevealSection() {
  const containerRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.85", "end 0.4"],
  });

  return (
    <section
      ref={containerRef}
      aria-label="Antech Digital remote studio manifesto"
      className="py-20 sm:py-28 bg-[#ffffff]"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0071e3] mb-5">
          BUILT WITHOUT BORDERS • ANTECHDIGITAL.COM
        </p>
        <h2 className="text-2xl sm:text-4xl md:text-[44px] font-bold tracking-[-0.03em] leading-[1.24]">
          {MANIFESTO_WORDS.map((word, idx) => {
            const start = idx / MANIFESTO_WORDS.length;
            const end = Math.min(1, start + 1.6 / MANIFESTO_WORDS.length);
            return (
              <ScrubWord
                key={`${word.text}-${idx}`}
                word={word}
                progress={scrollYProgress}
                range={[start, end]}
              />
            );
          })}
        </h2>
      </div>
    </section>
  );
}

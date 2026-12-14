"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Mail, ArrowUpRight } from "lucide-react";
import { COMPANY, FAQS } from "@/data/antech";
import { SectionHeader } from "./ui";

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section id="faq" className="py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <SectionHeader label="FAQ" title="Questions, answered." intro="Still curious? Write to us directly. A real engineer replies, not a bot." />
          <a href={`mailto:${COMPANY.email}`} className="group mt-8 inline-flex items-center gap-3 rounded-full border border-line bg-white py-2 pl-2 pr-5 text-sm text-foreground transition-colors hover:border-brand">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            {COMPANY.email}
            <ArrowUpRight className="h-4 w-4 text-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
        </div>

        <div className="divide-y divide-line border-y border-line lg:col-span-7">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <motion.div key={item.question} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6, delay: idx * 0.05 }}>
                <button type="button" onClick={() => setOpenIdx(isOpen ? -1 : idx)} aria-expanded={isOpen} className="group flex w-full items-start gap-5 py-6 text-left focus-visible:outline-none">
                  <span className={`mt-1 font-mono text-xs transition-colors ${isOpen ? "text-brand" : "text-faint"}`}>{String(idx + 1).padStart(2, "0")}</span>
                  <span className={`flex-1 text-lg font-medium tracking-tight transition-colors group-focus-visible:underline sm:text-xl ${isOpen ? "text-foreground" : "text-muted group-hover:text-foreground"}`}>{item.question}</span>
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${isOpen ? "rotate-45 bg-brand text-white" : "bg-subtle text-foreground ring-1 ring-line"}`}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                      <p className="pb-7 pl-9 pr-12 text-[15px] leading-relaxed text-muted">{item.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

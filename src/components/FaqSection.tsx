"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Globe2, Mail, ChevronDown } from "lucide-react";
import { COMPANY, FAQS } from "@/data/antech";

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <section id="faq" className="py-20 sm:py-28 bg-[#ffffff]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Info Column */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0071e3]">
              GOT QUESTIONS?
            </p>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] leading-[1.15]">
              Frequently Asked
              <br />
              Questions
            </h2>

            <a
              href="#contact"
              className="btn-iris btn-shine mt-5 inline-flex items-center justify-center rounded-full px-6 py-2.5 text-xs font-semibold text-white transition-all cursor-pointer"
            >
              Ask Us Directly
            </a>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-[#e8e8ed] text-[#0071e3] shadow-2xs">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-[11px] font-medium text-[#86868b]">
                    100% Remote • Client Hubs
                  </div>
                  <div className="text-xs sm:text-[13px] font-semibold text-[#1d1d1f] leading-relaxed">
                    Nagpur, Pune, Maharashtra, Jamshedpur, Chandigarh &amp; Mohali
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-[#e8e8ed] text-[#0071e3] shadow-2xs">
                  <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-[11px] font-medium text-[#86868b]">Website</div>
                  <div className="text-xs sm:text-[13px] font-semibold text-[#1d1d1f]">
                    {COMPANY.domain}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-[#e8e8ed] text-[#0071e3] shadow-2xs">
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-[11px] font-medium text-[#86868b]">Email</div>
                  <a
                    href={`mailto:${COMPANY.email}`}
                    className="text-xs sm:text-[13px] font-semibold text-[#1d1d1f] hover:text-[#0071e3] transition-colors"
                  >
                    {COMPANY.email}
                  </a>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Accordion Column */}
          <div className="lg:col-span-7 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <motion.div
                  key={item.question}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  className={`rounded-2xl transition-all ${
                    isOpen
                      ? "bg-white border border-[#0071e3]/35 shadow-[0_14px_34px_-14px_rgba(0,113,227,0.16)]"
                      : "bg-[#f5f5f7]/70 border border-[#e8e8ed] hover:bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] rounded-2xl"
                  >
                    <span className="text-sm sm:text-[15px] font-bold text-[#1d1d1f]">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#86868b] transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#0071e3]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24 }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-xs sm:text-[13.5px] text-[#6e6e73] leading-relaxed">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

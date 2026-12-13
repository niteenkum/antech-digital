"use client";

import { useState, useRef, FormEvent } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  Sparkles,
} from "lucide-react";
import { COMPANY } from "@/data/antech";

const PROJECT_TYPES = [
  "Web Development",
  "App Development",
  "AI Automation",
  "WordPress Development",
];

const BUDGET_OPTIONS = [
  "Under ₹50k",
  "₹50k – ₹1.5L",
  "₹1.5L – ₹4L",
  "₹4L+ / Retainer",
];

export function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]);
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [message, setMessage] = useState("");

  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [feedback, setFeedback] = useState("");

  const cardRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ["start 0.95", "start 0.35"],
  });

  const rawScale = useTransform(scrollYProgress, [0, 1], [0.91, 1]);
  const rawY = useTransform(scrollYProgress, [0, 1], [50, 0]);
  const smoothScale = useSpring(rawScale, { stiffness: 160, damping: 24 });
  const smoothY = useSpring(rawY, { stiffness: 160, damping: 24 });

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setFeedback("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          city,
          projectType,
          budget,
          message,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error || "Something went wrong. Please try again.");
        return;
      }

      setStatus("success");
      setFeedback(
        data.message || "Enquiry sent! We'll reply directly to your email within 24h."
      );
      setName("");
      setEmail("");
      setPhone("");
      setCity("");
      setMessage("");
    } catch {
      setStatus("error");
      setFeedback("Network error. Please check your connection and try again.");
    }
  }

  return (
    <section id="contact" className="py-12 sm:py-18 bg-[#ffffff]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Scroll-Driven Black Apple-Style Card */}
        <motion.div
          ref={cardRef}
          style={{ scale: smoothScale, y: smoothY }}
          className="relative overflow-hidden rounded-[36px] bg-black p-6 sm:p-10 lg:p-12 shadow-[0_34px_80px_-24px_rgba(0,0,0,0.4)] will-change-transform"
        >

          <div className="relative z-10 grid lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy & Trust Cards */}
            <div className="lg:col-span-5 space-y-5 text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1 text-xs font-semibold text-white/80">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Direct-to-Inbox Enquiry
              </span>

              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.14]">
                Ready to Build or{" "}
                <span className="text-[#2997ff]">
                  Automate Next?
                </span>
              </h2>

              <p className="text-sm sm:text-[15px] text-white/75 leading-relaxed">
                Submit your project brief — it goes straight to our engineering
                inbox with zero sales middlemen. Expect a detailed roadmap &amp;
                quote within 24 hours.
              </p>

              <div className="space-y-3 pt-2">
                <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-white/12 p-4 flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-white">
                      Direct Engineering Inbox
                    </div>
                    <div className="text-xs text-white/65 mt-0.5">
                      {COMPANY.email} • {COMPANY.domain}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-white/12 p-4 flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-white">
                      100% Remote Across India
                    </div>
                    <div className="text-xs text-white/65 mt-0.5">
                      Delivering in Nagpur, Pune, Maharashtra, Jamshedpur,
                      Chandigarh &amp; Mohali
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Crisp Warm-White Floating Form */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                className="rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl space-y-4"
              >
                {/* Service Type Pill Selector */}
                <div>
                  <span className="block text-xs font-bold text-[#1d1d1f] mb-2">
                    Select Service
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {PROJECT_TYPES.map((type) => {
                      const active = projectType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setProjectType(type)}
                          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
                            active
                              ? "btn-iris text-white"
                              : "bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f] border border-[#e8e8ed]"
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Name & Email */}
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#6e6e73] mb-1"
                    >
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rahul Sharma"
                      className="w-full rounded-xl border border-[#e8e8ed] bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-[#6e6e73] mb-1"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rahul@company.com"
                      className="w-full rounded-xl border border-[#e8e8ed] bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20"
                    />
                  </div>
                </div>

                {/* Phone, City & Budget */}
                <div className="grid sm:grid-cols-3 gap-3.5">
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-medium text-[#6e6e73] mb-1"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full rounded-xl border border-[#e8e8ed] bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-city"
                      className="block text-xs font-medium text-[#6e6e73] mb-1"
                    >
                      Your City
                    </label>
                    <input
                      id="contact-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Pune, Nagpur..."
                      className="w-full rounded-xl border border-[#e8e8ed] bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-budget"
                      className="block text-xs font-medium text-[#6e6e73] mb-1"
                    >
                      Budget Range
                    </label>
                    <select
                      id="contact-budget"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full rounded-xl border border-[#e8e8ed] bg-[#ffffff] px-3 py-2.5 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20 cursor-pointer"
                    >
                      {BUDGET_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Project Brief */}
                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#6e6e73] mb-1"
                  >
                    Project Details *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Briefly describe your Web, App, AI Automation, or WordPress requirements..."
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20 resize-none"
                  />
                </div>

                {status === "success" && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{feedback}</span>
                  </div>
                )}

                {status === "error" && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    <AlertCircle
                      className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{feedback}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="btn-iris btn-shine w-full inline-flex items-center justify-center gap-2 rounded-full disabled:opacity-60 px-6 py-3.5 text-xs sm:text-sm font-semibold text-white transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
                >
                  {status === "submitting" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      Sending to Inbox...
                    </>
                  ) : (
                    <>
                      Send Enquiry to Email
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

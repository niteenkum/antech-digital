"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Send, CheckCircle2, AlertCircle, Loader2, Mail, Clock, ShieldCheck } from "lucide-react";
import { COMPANY } from "@/data/antech";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Magnetic } from "./ui";

const PROJECT_TYPES = ["Web Development", "App Development", "AI Automation", "WordPress Development"];

const inputCls =
  "peer w-full rounded-2xl border border-ink/10 bg-subtle/60 px-4 pb-2.5 pt-6 text-[15px] text-foreground placeholder-transparent transition-colors focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10";
const labelCls =
  "pointer-events-none absolute left-4 top-2 text-[11px] font-medium text-faint transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-[14px] peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-brand";

const POINTS = [
  { icon: Clock, title: "Reply within 24 hours", body: "With a clear plan and a fixed quote." },
  { icon: ShieldCheck, title: "You own everything", body: "Code, domain, hosting and IP from day one." },
  { icon: Mail, title: "Talk to engineers directly", body: COMPANY.email },
];

export function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setFeedback("");
    try {
      const firestorePromise =
        isFirebaseConfigured && db
          ? addDoc(collection(db, "enquiries"), {
              name: name.trim(),
              email: email.trim(),
              phone: phone.trim(),
              city: city.trim(),
              projectType,
              message: message.trim(),
              status: "new",
              notes: "",
              createdAt: serverTimestamp(),
            }).catch((err) => {
              console.warn("[Firestore Enquiry Save Warning]", err);
            })
          : Promise.resolve();

      const [res] = await Promise.all([
        fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, phone, city, projectType, message }),
        }),
        firestorePromise,
      ]);
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error || "Something went wrong. Please try again.");
        return;
      }
      setStatus("success");
      setFeedback(data.message || "Enquiry sent! We'll reply directly to your email within 24h.");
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
    <section id="contact" className="relative overflow-hidden bg-ink py-24 sm:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-grid-dark absolute inset-0 opacity-60" />
        <div className="blob-a absolute bottom-0 left-[8%] h-[500px] w-[600px] rounded-full bg-brand/30 blur-[140px]" />
        <div className="blob-b absolute right-[5%] top-[10%] h-[420px] w-[520px] rounded-full bg-accent/20 blur-[140px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="mx-auto max-w-4xl text-center">
          <h2 className="text-6xl font-semibold leading-[0.92] tracking-[-0.055em] text-white sm:text-7xl md:text-[104px]">
            Let&apos;s build
            <br />
            <span className="text-gradient-animated">something unreal.</span>
          </h2>
          <p className="mx-auto mt-8 max-w-xl text-lg leading-relaxed text-white/60">Your brief goes straight to our engineering inbox, with zero sales middlemen. Expect a roadmap and fixed quote within 24 hours.</p>
        </motion.div>

        <div className="mt-16 grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-4">
            {POINTS.map((p, i) => {
              const Icon = p.icon;
              return (
                <motion.div key={p.title} initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.1 }} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime text-ink">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-[15px] font-medium text-white">{p.title}</div>
                    <div className="mt-0.5 break-all text-[13px] text-white/55">{p.body}</div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <motion.form onSubmit={handleSubmit} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }} className="conic-border space-y-4 rounded-[28px] bg-white p-6 shadow-2xl sm:p-8 lg:col-span-8">
            <fieldset>
              <legend className="mb-3 text-[13px] font-medium text-muted">I&apos;m interested in…</legend>
              <div className="flex flex-wrap gap-2">
                {PROJECT_TYPES.map((type) => {
                  const active = projectType === type;
                  return (
                    <button key={type} type="button" onClick={() => setProjectType(type)} aria-pressed={active} className={`relative rounded-full px-4 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${active ? "text-white" : "text-muted ring-1 ring-line hover:text-foreground"}`}>
                      {active && <motion.span layoutId="projectTypePill" transition={{ type: "spring", stiffness: 400, damping: 32 }} className="absolute inset-0 rounded-full bg-ink" />}
                      <span className="relative z-10">{type}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="relative">
                <input id="contact-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className={inputCls} />
                <label htmlFor="contact-name" className={labelCls}>Your name *</label>
              </div>
              <div className="relative">
                <input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className={inputCls} />
                <label htmlFor="contact-email" className={labelCls}>Email address *</label>
              </div>
              <div className="relative">
                <input id="contact-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className={inputCls} />
                <label htmlFor="contact-phone" className={labelCls}>Phone / WhatsApp</label>
              </div>
              <div className="relative">
                <input id="contact-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className={inputCls} />
                <label htmlFor="contact-city" className={labelCls}>Your city</label>
              </div>
            </div>

            <div className="relative">
              <textarea id="contact-message" rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Project details" className={`${inputCls} resize-none`} />
              <label htmlFor="contact-message" className={labelCls}>Tell us about your project *</label>
            </div>

            {status === "success" && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} role="status" className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{feedback}</span>
              </motion.div>
            )}
            {status === "error" && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <span>{feedback}</span>
              </motion.div>
            )}

            <div className="flex flex-col-reverse items-center justify-between gap-4 pt-2 sm:flex-row">
              <span className="text-xs text-faint">We never share your details. Ever.</span>
              <Magnetic strength={0.2}>
                <button type="submit" disabled={status === "submitting"} className="btn-shine group inline-flex items-center justify-center gap-2 rounded-full bg-brand px-7 py-4 text-[15px] font-semibold text-white shadow-[0_20px_50px_-12px_rgba(var(--brand-rgb),0.65)] transition-transform hover:scale-[1.03] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2">
                  {status === "submitting" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Sending…
                    </>
                  ) : (
                    <>
                      Send enquiry
                      <Send className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </Magnetic>
            </div>
          </motion.form>
        </div>
      </div>
    </section>
  );
}

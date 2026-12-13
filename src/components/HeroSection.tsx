"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { Sparkles, ArrowUpRight } from "lucide-react";

export function HeroSection() {
  const heroRef = useRef<HTMLElement | null>(null);

  // Continuous Scroll-Driven 3D Fan-Out & Parallax Choreography
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    restDelta: 0.001,
  });

  // Copy gently lifts and recedes on scroll
  const copyY = useTransform(smoothProgress, [0, 0.55], [0, -52]);
  const copyOpacity = useTransform(smoothProgress, [0, 0.5], [1, 0.25]);
  const copyScale = useTransform(smoothProgress, [0, 0.55], [1, 0.95]);

  // Center TuitionSuite iPad tilts upright in 3D & scales forward as you scroll
  const centerRotateX = useTransform(smoothProgress, [0, 0.5], [16, 0]);
  const centerScale = useTransform(smoothProgress, [0, 0.5], [0.92, 1.03]);
  const centerY = useTransform(smoothProgress, [0, 0.6], [18, -42]);

  // Left Fleetofy tablet physically fans outward to the left on scroll!
  const leftX = useTransform(smoothProgress, [0, 0.55], [48, -68]);
  const leftY = useTransform(smoothProgress, [0, 0.55], [28, -56]);
  const leftRotate = useTransform(smoothProgress, [0, 0.55], [-2.5, -9.5]);

  // Right Mahalaxmi mobile device physically fans outward to the right & rises faster!
  const rightX = useTransform(smoothProgress, [0, 0.55], [-36, 54]);
  const rightY = useTransform(smoothProgress, [0, 0.55], [38, -82]);
  const rightRotate = useTransform(smoothProgress, [0, 0.55], [2, 8.5]);

  return (
    <section
      id="top"
      ref={heroRef}
      className="relative pt-32 sm:pt-38 pb-4 overflow-hidden bg-gradient-to-b from-[#f5f5f7] to-white"
    >

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        {/* Centered Editorial Copy with Scroll Parallax */}
        <motion.div
          style={{ y: copyY, opacity: copyOpacity, scale: copyScale }}
          className="mx-auto max-w-3xl text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full bg-white/85 backdrop-blur-md border border-[#e8e8ed] px-4 py-1.5 text-xs font-semibold text-[#0071e3] shadow-2xs mb-6"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0071e3]" aria-hidden="true" />
            100% Remote Studio • Web, App, AI Automation &amp; WordPress
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl sm:text-5xl md:text-[58px] font-bold tracking-[-0.035em] text-[#1d1d1f] leading-[1.07]"
          >
            Digital Products &amp;{" "}
            <span className="text-[#0071e3]">AI Systems</span>
            <br />
            Crafted Remotely Across India
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14 }}
            className="mt-5 text-sm sm:text-base text-[#6e6e73] max-w-xl mx-auto leading-relaxed"
          >
            High-speed SaaS apps, mobile experiences, AI automations &amp; WordPress
            platforms delivered across{" "}
            <strong className="text-[#1d1d1f] font-semibold">
              Nagpur, Pune, Maharashtra, Jamshedpur, Chandigarh &amp; Mohali.
            </strong>
          </motion.p>

          {/* Dual Pill CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22 }}
            className="mt-7 flex flex-wrap items-center justify-center gap-3.5"
          >
            <motion.a
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              href="#work"
              className="btn-iris btn-shine inline-flex items-center justify-center gap-1.5 rounded-full px-7 py-3.5 text-xs sm:text-[13px] font-semibold text-white cursor-pointer"
            >
              Explore Live Projects
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </motion.a>

            <motion.a
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              href="#contact"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] hover:bg-[#333336] px-7 py-3.5 text-xs sm:text-[13px] font-semibold text-white shadow-[0_12px_28px_-6px_rgba(0,0,0,0.35)] cursor-pointer"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              Send Direct Enquiry
            </motion.a>
          </motion.div>
        </motion.div>

        {/* Scroll-Driven 3D Fan-Out 3-Device Showcase */}
        <div
          style={{ perspective: 1500 }}
          className="relative mx-auto mt-14 sm:mt-16 max-w-5xl pb-10 sm:pb-12"
        >
          {/* 1. Left Wing Fan-Out Tablet — Fleetofy */}
          <motion.a
            href="https://www.fleetofy.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Fleetofy live website"
            initial={{ opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{
              x: leftX,
              y: leftY,
              rotate: leftRotate,
            }}
            whileHover={{ scale: 1.03 }}
            className="hidden md:block absolute left-2 lg:-left-2 top-8 w-[48%] rounded-[24px] bg-[#1d1d1f] p-[7px] shadow-[0_28px_65px_-15px_rgba(0,0,0,0.32)] z-10 cursor-pointer will-change-transform"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/projects/fleetofy.png"
                alt="Fleetofy live website screenshot"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </motion.a>

          {/* 2. Center Main 3D-Unfolding Tablet — TuitionSuite */}
          <motion.a
            href="https://tuitionsuite.in/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TuitionSuite live website"
            initial={{ opacity: 0, y: 44 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            style={{
              rotateX: centerRotateX,
              scale: centerScale,
              y: centerY,
              transformStyle: "preserve-3d",
            }}
            className="relative z-20 block mx-auto w-full md:w-[75%] rounded-[22px] sm:rounded-[30px] md:rounded-[34px] bg-[#1d1d1f] p-[7px] sm:p-[10px] md:p-[11px] shadow-[0_38px_90px_-16px_rgba(0,0,0,0.38)] cursor-pointer will-change-transform"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] sm:rounded-[21px] md:rounded-[24px] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/projects/tuitionsuite.png"
                alt="TuitionSuite live website screenshot"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </motion.a>

          {/* 3. Right Side Fan-Out Mobile Device — Mahalaxmi Visuals */}
          <motion.a
            href="https://www.mahalaxmivisuals.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Mahalaxmi Visuals live website"
            initial={{ opacity: 0, y: 52 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            style={{
              x: rightX,
              y: rightY,
              rotate: rightRotate,
            }}
            whileHover={{ scale: 1.04 }}
            className="hidden sm:block absolute right-0 md:-right-2 lg:-right-4 top-8 sm:w-[24%] md:w-[22.5%] rounded-[28px] md:rounded-[34px] bg-[#1d1d1f] p-[6px] md:p-[8px] shadow-[0_32px_75px_-12px_rgba(0,0,0,0.5)] ring-1 ring-white/20 z-30 cursor-pointer will-change-transform"
          >
            <div className="relative overflow-hidden rounded-[22px] md:rounded-[27px] bg-[#090b10]">
              <div
                aria-hidden="true"
                className="absolute top-2 left-1/2 -translate-x-1/2 h-1.5 w-11 rounded-full bg-black/90 z-10 ring-1 ring-white/10"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/projects/mahalaxmivisuals-mobile.png"
                alt="Mahalaxmi Visuals mobile device screenshot"
                className="w-full aspect-[390/760] object-cover object-top"
              />
            </div>
          </motion.a>
        </div>
      </div>

      {/* Smooth Warm Pearl Bottom Dissolve */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 sm:h-32 bg-gradient-to-t from-[#ffffff] via-[#ffffff]/95 to-transparent z-40"
      />
    </section>
  );
}

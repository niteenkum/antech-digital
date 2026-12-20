"use client";

import { useEffect, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  footer?: ReactNode;
  widthClass?: string;
  children: ReactNode;
}

export function SideDrawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  footer,
  widthClass = "max-w-xl",
  children,
}: SideDrawerProps) {
  // Close on Escape key & lock background scroll
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Animated Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#14110f]/40 backdrop-blur-[3px]"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative z-10 flex h-full w-full ${widthClass} flex-col bg-white shadow-[-24px_0_64px_-20px_rgba(20,17,15,0.28)] border-l border-[#e8e0d4]`}
          >
            {/* Sticky Header */}
            <div className="shrink-0 flex items-start justify-between gap-4 border-b border-[#efe9df] px-6 py-5 bg-[#fbf8f3]/70">
              <div className="min-w-0">
                {badge && <div className="mb-1.5">{badge}</div>}
                <h3 className="text-lg font-bold tracking-tight text-[#14110f]">
                  {title}
                </h3>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[#6b635b] leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="shrink-0 rounded-full p-2 border border-[#e8e0d4] bg-white text-[#6b635b] hover:bg-[#f3ede4] hover:text-[#14110f] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ee4412]/30"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

            {/* Optional Sticky Footer */}
            {footer && (
              <div className="shrink-0 border-t border-[#efe9df] bg-[#fbf8f3]/80 px-6 py-4">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

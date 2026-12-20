"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, Maximize2, X } from "lucide-react";
import { AnMark } from "@/components/Logo";
import { ProjectChatPanel } from "@/components/shared/ProjectChatPanel";
import { markChatSeen } from "@/lib/chat-unread";

const EASE = [0.22, 1, 0.36, 1] as const;

interface FloatingChatWidgetProps {
  projectId: string;
  projectTitle: string;
  clientUid: string;
  currentUserUid: string;
  currentUserName: string;
  unreadCount?: number;
  onExpandFull: () => void;
  onOpenChange?: (open: boolean) => void;
}

export function FloatingChatWidget({
  projectId,
  projectTitle,
  clientUid,
  currentUserUid,
  currentUserName,
  unreadCount = 0,
  onExpandFull,
  onOpenChange,
}: FloatingChatWidgetProps) {
  const [open, setOpen] = useState(false);

  function setWidgetOpen(next: boolean) {
    setOpen(next);
    onOpenChange?.(next);
    if (next) {
      markChatSeen("client", projectId, Date.now());
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {/* Messenger-Style Chat Popover */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Project chat"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.24, ease: EASE }}
            style={{ transformOrigin: "bottom right" }}
            className="w-[375px] max-w-[calc(100vw-24px)] h-[510px] max-h-[calc(100vh-110px)] rounded-3xl bg-white border border-[#e8e0d4] shadow-[0_24px_70px_-18px_rgba(20,17,15,0.28)] flex flex-col overflow-hidden"
          >
            {/* Compact Messenger Header */}
            <header className="px-4 py-3 bg-[#14110f] text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <AnMark dark className="h-4 w-auto" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#14110f]" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight truncate">
                    Antech Team
                  </div>
                  <div className="text-[10.5px] text-white/60 truncate">
                    {projectTitle}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setWidgetOpen(false);
                    onExpandFull();
                  }}
                  title="View full page"
                  aria-label="Open full page chat"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[10.5px] font-semibold text-white transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Full view</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWidgetOpen(false)}
                  title="Close chat"
                  aria-label="Close chat"
                  className="rounded-full p-1.5 text-white/70 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Live Chat Stream */}
            <div className="flex-1 min-h-0">
              <ProjectChatPanel
                projectId={projectId}
                clientUid={clientUid}
                role="client"
                currentUserUid={currentUserUid}
                currentUserName={currentUserName}
                embedded
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Default Bottom-Right Launcher Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setWidgetOpen(!open)}
        aria-label={
          open
            ? "Minimize chat"
            : unreadCount > 0
            ? `Open chat (${unreadCount} new)`
            : "Open chat"
        }
        aria-expanded={open}
        className="group relative inline-flex items-center gap-2 rounded-full bg-[#14110f] hover:bg-[#ee4412] text-white h-12 px-4 shadow-[0_14px_34px_-10px_rgba(20,17,15,0.45)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ee4412] focus-visible:ring-offset-2"
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="chat"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.7, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center gap-2"
            >
              <MessageSquare className="w-4.5 h-4.5" aria-hidden="true" />
              <span className="text-xs font-semibold tracking-tight">Chat</span>
            </motion.span>
          )}
        </AnimatePresence>
        {!open &&
          (unreadCount > 0 ? (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ee4412] px-1 text-[10px] font-bold text-white ring-2 ring-white shadow-sm">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#14110f]"
            />
          ))}
      </motion.button>
    </div>
  );
}

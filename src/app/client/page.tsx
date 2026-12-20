"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  Timestamp,
} from "firebase/firestore";
import {
  Loader2,
  LogOut,
  ExternalLink,
  FolderKanban,
  LayoutGrid,
  FileText,
  ArrowLeft,
  Minimize2,
} from "lucide-react";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import {
  getChatLastSeen,
  playMessageChime,
  subscribeChatSeenChanges,
} from "@/lib/chat-unread";
import { AnMark } from "@/components/Logo";
import { ProjectBoard } from "@/components/shared/ProjectBoard";
import { ProjectFilesPanel } from "@/components/shared/ProjectFilesPanel";
import { ProjectChatPanel } from "@/components/shared/ProjectChatPanel";
import { FloatingChatWidget } from "@/components/shared/FloatingChatWidget";
import { ClientLogoAvatar } from "@/components/shared/ClientLogoAvatar";
import type {
  ClientRecord,
  ClientStatus,
  ClientProject,
  ClientProjectStatus,
  ClientMilestone,
} from "@/types/admin";

const EASE = [0.22, 1, 0.36, 1] as const;

const STATUS_META: Record<
  ClientProjectStatus,
  { label: string; dotClass: string; className: string }
> = {
  onboarding: {
    label: "Onboarding",
    dotClass: "bg-[#ee4412]",
    className: "bg-[#ffece4]/90 text-[#c73509] border border-[#f8c9b8]",
  },
  "in-progress": {
    label: "In Progress",
    dotClass: "bg-blue-600",
    className: "bg-blue-50 text-blue-700 border border-blue-200",
  },
  review: {
    label: "In Review",
    dotClass: "bg-amber-500",
    className: "bg-amber-50 text-amber-800 border border-amber-200",
  },
  completed: {
    label: "Completed",
    dotClass: "bg-emerald-600",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  "on-hold": {
    label: "On Hold",
    dotClass: "bg-[#6b635b]",
    className: "bg-[#e8e0d4] text-[#6b635b] border border-[#dcd2c4]",
  },
};

function StatusDot({ className }: { className: string }) {
  return <span className={`h-1.5 w-1.5 rounded-full ${className}`} />;
}

export default function ClientPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() =>
    Boolean(isFirebaseConfigured && auth)
  );

  // Client data
  const [profile, setProfile] = useState<ClientRecord | null>(null);
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"board" | "files" | "chat">(
    "board"
  );
  const [logoError, setLogoError] = useState("");
  const [boardStats, setBoardStats] = useState({
    total: 0,
    raised: 0,
    done: 0,
  });
  const [chatOpen, setChatOpen] = useState(false);
  const [seenTick, setSeenTick] = useState(0);
  const [adminMsgTimestamps, setAdminMsgTimestamps] = useState<
    Record<string, number[]>
  >({});
  const chatInitRef = useRef<Set<string>>(new Set());
  const chatOpenRef = useRef(false);
  const activeViewRef = useRef<"board" | "files" | "chat">("board");

  useEffect(() => {
    chatOpenRef.current = chatOpen;
    activeViewRef.current = activeView;
  }, [chatOpen, activeView]);

  useEffect(() => {
    return subscribeChatSeenChanges(() => setSeenTick((n) => n + 1));
  }, []);

  const handleStatsChange = useCallback(
    (stats: { total: number; raised: number; done: number }) => {
      setBoardStats((prev) =>
        prev.total === stats.total &&
          prev.raised === stats.raised &&
          prev.done === stats.done
          ? prev
          : stats
      );
    },
    []
  );

  const loadingData = Boolean(user && db && loadedUid !== user.uid);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      router.replace("/login");
      return;
    }
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setProfile(null);
        setProjects([]);
        setActiveProjectId(null);
        setLoadedUid(null);
        router.replace("/login");
        return;
      }
      setUser(currentUser);
      setChecking(false);
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (!user || !db) return;

    const uid = user.uid;
    const unsubProfile = onSnapshot(doc(db, "clients", uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const ts = data.createdAt as Timestamp | undefined;
        setProfile({
          id: snap.id,
          uid: String(data.uid ?? snap.id),
          name: String(data.name ?? ""),
          company: String(data.company ?? ""),
          email: String(data.email ?? user.email ?? ""),
          phone: String(data.phone ?? ""),
          city: String(data.city ?? ""),
          status: (data.status as ClientStatus) || "active",
          logoKey: data.logoKey ? String(data.logoKey) : undefined,
          logoUrl: data.logoUrl ? String(data.logoUrl) : undefined,
          createdAt: ts?.toDate ? ts.toDate() : null,
        });
      } else {
        setProfile(null);
      }
      setLoadedUid(uid);
    });

    const q = query(
      collection(db, "clientProjects"),
      where("clientUid", "==", uid)
    );
    const unsubProjects = onSnapshot(q, (snap) => {
      const rows: ClientProject[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        const rawMilestones = Array.isArray(data.milestones)
          ? data.milestones
          : [];
        return {
          id: d.id,
          clientUid: String(data.clientUid ?? ""),
          clientName: String(data.clientName ?? ""),
          title: String(data.title ?? ""),
          serviceType: String(data.serviceType ?? "Web Development"),
          status: (data.status as ClientProjectStatus) || "onboarding",
          progress: typeof data.progress === "number" ? data.progress : 0,
          liveUrl: String(data.liveUrl ?? ""),
          targetDate: String(data.targetDate ?? ""),
          summary: String(data.summary ?? ""),
          milestones: rawMilestones.map((m, idx) => ({
            id: String((m as ClientMilestone).id ?? `m-${idx}`),
            title: String((m as ClientMilestone).title ?? ""),
            done: Boolean((m as ClientMilestone).done),
          })),
          createdAt: ts?.toDate ? ts.toDate() : null,
        };
      });
      rows.sort(
        (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
      );
      setProjects(rows);
    });

    const msgQ = query(
      collection(db, "projectMessages"),
      where("clientUid", "==", uid)
    );
    const unsubMessages = onSnapshot(msgQ, (snap) => {
      const grouped: Record<string, number[]> = {};
      let shouldChime = false;
      const isInitial = !chatInitRef.current.has(uid);

      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.senderRole !== "admin") return;
        const pid = String(data.projectId ?? "");
        const ts = data.createdAt as Timestamp | undefined;
        const ms = ts?.toDate ? ts.toDate().getTime() : 0;
        if (!grouped[pid]) grouped[pid] = [];
        grouped[pid].push(ms);
      });

      if (!isInitial) {
        snap.docChanges().forEach((change) => {
          if (change.type === "added") {
            const data = change.doc.data();
            if (
              data.senderRole === "admin" &&
              !chatOpenRef.current &&
              activeViewRef.current !== "chat"
            ) {
              shouldChime = true;
            }
          }
        });
      } else {
        chatInitRef.current.add(uid);
      }

      if (shouldChime) playMessageChime();
      setAdminMsgTimestamps(grouped);
    });

    return () => {
      unsubProfile();
      unsubProjects();
      unsubMessages();
    };
  }, [user]);

  async function handleSignOut() {
    if (!auth) return;
    await signOut(auth);
  }

  if (checking || !user) {
    return (
      <div className="min-h-screen bg-[#fbf8f3] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#ee4412]" />
      </div>
    );
  }

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  const activeUnreadCount = activeProject
    ? (() => {
      void seenTick;
      const lastSeen = getChatLastSeen("client", activeProject.id);
      const list = adminMsgTimestamps[activeProject.id] ?? [];
      return list.filter((ms) => ms > lastSeen).length;
    })()
    : 0;

  const VIEW_TABS = [
    {
      id: "board" as const,
      label: "Task Board",
      icon: LayoutGrid,
      badge: boardStats.total > 0 ? boardStats.total : undefined,
    },
    { id: "files" as const, label: "Documents", icon: FileText },
  ];

  return (
    <div className="relative min-h-screen bg-[#fbf8f3] text-[#14110f] flex flex-col overflow-x-hidden">
      {/* Subtle Ambient Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="bg-grid absolute inset-x-0 top-0 h-[520px] opacity-70" />
        <div className="blob-a absolute -top-28 -left-16 h-[340px] w-[420px] rounded-full bg-[#ee4412]/10 blur-[120px]" />
        <div className="blob-b absolute top-10 -right-20 h-[320px] w-[400px] rounded-full bg-[#ffb52e]/14 blur-[120px]" />
      </div>

      {/* Simple, Airy Single-Line Header */}
      <motion.header
        initial={{ y: -12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-[#e8e0d4]"
      >
        <div className="w-full px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Left: Brand + Project Title + Status */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              title="Back to antechdigital.com"
              className="inline-flex items-center gap-2 shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ee4412]"
            >
              <AnMark className="h-6 w-auto" />
              <span className="text-[15px] font-extrabold tracking-[-0.04em] hidden sm:inline">
                <span className="text-[#ee4412]">AN</span>tech
              </span>
            </Link>

            {activeProject && (
              <>
                <span className="text-[#d6ccc0] hidden sm:inline select-none">
                  /
                </span>
                {projects.length > 1 ? (
                  <div className="flex items-center gap-1 rounded-full bg-[#f3ede4] p-0.5 border border-[#e8e0d4] overflow-x-auto">
                    {projects.map((p) => {
                      const selected = p.id === activeProject.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setActiveProjectId(p.id)}
                          className={`relative rounded-full px-3 py-1 text-xs font-semibold shrink-0 whitespace-nowrap transition-colors cursor-pointer ${selected
                            ? "bg-[#14110f] text-white"
                            : "text-[#6b635b] hover:text-[#14110f]"
                            }`}
                        >
                          {p.title}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 min-w-0">
                    <h1 className="text-sm sm:text-[15px] font-bold tracking-tight text-[#14110f] truncate">
                      {activeProject.title}
                    </h1>
                    <span
                      className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shrink-0 ${STATUS_META[activeProject.status]?.className
                        }`}
                    >
                      <StatusDot
                        className={STATUS_META[activeProject.status]?.dotClass}
                      />
                      {STATUS_META[activeProject.status]?.label}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Center (Desktop): Simple 2-Tab Switcher (Board | Documents) */}
          {activeProject && (
            <nav
              aria-label="Workspace views"
              className="hidden md:inline-flex items-center shrink-0 whitespace-nowrap rounded-full bg-[#f3ede4] p-1 border border-[#e8e0d4]"
            >
              {VIEW_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveView(tab.id)}
                    className={`relative inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ee4412] ${active
                      ? "text-white"
                      : "text-[#6b635b] hover:text-[#14110f]"
                      }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="clientWorkspaceTab"
                        transition={{
                          type: "spring",
                          stiffness: 440,
                          damping: 34,
                        }}
                        className="absolute inset-0 rounded-full bg-[#14110f]"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      {tab.label}
                      {tab.badge !== undefined && (
                        <span
                          className={`rounded-full px-1.5 text-[10px] font-bold leading-tight ${active
                            ? "bg-[#ee4412] text-white"
                            : "bg-white text-[#6b635b] border border-[#e8e0d4]"
                            }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right: Preview + Client Logo/Name + Sign Out */}
          <div className="flex items-center gap-2 shrink-0">
            {activeProject?.liveUrl && (
              <a
                href={activeProject.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden lg:inline-flex items-center gap-1 rounded-full bg-[#f3ede4] hover:bg-[#e8e0d4] px-3 py-1.5 text-xs font-semibold text-[#14110f] transition-colors"
              >
                Preview
                <ExternalLink className="w-3 h-3 text-[#ee4412]" />
              </a>
            )}

            <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white border border-[#e8e0d4] pl-1 pr-3 py-1">
              <ClientLogoAvatar
                clientUid={user.uid}
                name={profile?.name || user.email || "Client"}
                logoKey={profile?.logoKey}
                logoUrl={profile?.logoUrl}
                sizeClass="h-6 w-6"
                editable
                onError={(msg) => {
                  setLogoError(msg);
                  setTimeout(() => setLogoError(""), 5000);
                }}
              />
              <span className="text-xs font-semibold text-[#14110f] max-w-[110px] truncate">
                {profile?.company || profile?.name || "Client"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex items-center gap-1 rounded-full border border-[#e8e0d4] bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 px-3 py-1.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Out</span>
            </button>
          </div>
        </div>
      </motion.header>

      {/* Main Full-Viewport Workspace */}
      <main className="relative z-10 flex-1 w-full px-3 sm:px-5 lg:px-6 py-3.5 flex flex-col gap-3 min-w-0">
        {loadingData ? (
          <div className="flex-1 flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-[#ee4412]" />
          </div>
        ) : !activeProject ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="mx-auto max-w-md my-auto rounded-[28px] bg-white border border-[#e8e0d4] p-12 text-center shadow-sm"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffece4] text-[#ee4412]">
              <FolderKanban className="w-6 h-6" />
            </span>
            <p className="mt-4 text-base font-bold text-[#14110f]">
              Your workspace is being prepared
            </p>
            <p className="mt-1.5 text-xs text-[#6b635b] leading-relaxed">
              Your Antech Digital project manager will link your board,
              documents, and chat here shortly.
            </p>
          </motion.div>
        ) : (
          <>
            {/* Mobile Switcher Only (Board | Documents) */}
            <div className="flex md:hidden items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e8e0d4] p-0.5">
                {VIEW_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveView(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${active
                        ? "bg-[#14110f] text-white"
                        : "text-[#6b635b] hover:text-[#14110f]"
                        }`}
                    >
                      <Icon className="w-3 h-3" aria-hidden="true" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeProject.liveUrl && (
                <a
                  href={activeProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-[#14110f] px-3 py-1.5 text-[11px] font-semibold text-white"
                >
                  Preview
                  <ExternalLink className="w-3 h-3 text-[#d4ff3a]" />
                </a>
              )}
            </div>

            {logoError && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {logoError}
              </p>
            )}

            {/* Full-Width Workspace Card */}
            <div className="flex-1 min-w-0 rounded-[24px] bg-white/90 backdrop-blur-xl border border-[#e8e0d4] p-3 sm:p-4 shadow-[0_20px_50px_-28px_rgba(20,17,15,0.14)]">
              <AnimatePresence mode="wait">
                {activeView === "board" ? (
                  <motion.div
                    key={`board-${activeProject.id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: EASE }}
                  >
                    <ProjectBoard
                      projectId={activeProject.id}
                      projectTitle={activeProject.title}
                      clientUid={user.uid}
                      role="client"
                      currentUserUid={user.uid}
                      currentUserName={profile?.name || user.email || "Client"}
                      compact
                      columnHeightClass="min-h-[calc(100vh-140px)]"
                      onStatsChange={handleStatsChange}
                    />
                  </motion.div>
                ) : activeView === "files" ? (
                  <motion.div
                    key={`files-${activeProject.id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: EASE }}
                  >
                    <ProjectFilesPanel
                      projectId={activeProject.id}
                      clientUid={user.uid}
                      role="client"
                      currentUserUid={user.uid}
                      currentUserName={profile?.name || user.email || "Client"}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key={`chat-${activeProject.id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3 px-1">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveView("board")}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-[#fbf8f3] hover:bg-[#f3ede4] px-3 py-1.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Back to Board
                        </button>
                        <div className="flex items-center gap-1.5 text-xs text-[#6b635b]">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          <span className="font-semibold text-[#14110f]">
                            Antech Team
                          </span>
                          <span className="hidden sm:inline">· Full-Page Chat</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveView("board")}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3 py-1.5 text-xs font-semibold text-[#6b635b] hover:text-[#14110f] transition-colors cursor-pointer"
                      >
                        <Minimize2 className="w-3.5 h-3.5" />
                        Minimize
                      </button>
                    </div>

                    <ProjectChatPanel
                      projectId={activeProject.id}
                      clientUid={user.uid}
                      role="client"
                      currentUserUid={user.uid}
                      currentUserName={profile?.name || user.email || "Client"}
                      heightClass="h-[calc(100vh-195px)] min-h-[420px]"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        )}
      </main>

      {/* Bottom-Right Messenger-Style Floating Chat Widget */}
      {activeProject && activeView !== "chat" && (
        <FloatingChatWidget
          projectId={activeProject.id}
          projectTitle={activeProject.title}
          clientUid={user.uid}
          currentUserUid={user.uid}
          currentUserName={profile?.name || user.email || "Client"}
          unreadCount={activeUnreadCount}
          onExpandFull={() => setActiveView("chat")}
          onOpenChange={setChatOpen}
        />
      )}
    </div>
  );
}

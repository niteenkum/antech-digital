"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  Timestamp,
} from "firebase/firestore";
import {
  Lock,
  Mail,
  AlertCircle,
  Loader2,
  ArrowLeft,
  LogOut,
  ExternalLink,
  Calendar,
  CheckCircle2,
  Circle,
  FolderKanban,
  Sparkles,
} from "lucide-react";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { COMPANY } from "@/data/antech";
import type {
  ClientRecord,
  ClientStatus,
  ClientProject,
  ClientProjectStatus,
  ClientMilestone,
} from "@/types/admin";

const STATUS_META: Record<
  ClientProjectStatus,
  { label: string; className: string }
> = {
  onboarding: {
    label: "Onboarding",
    className: "bg-[#f5f5f7] text-[#1d1d1f] border border-[#e8e8ed]",
  },
  "in-progress": {
    label: "In Progress",
    className: "bg-[#0071e3] text-white",
  },
  review: {
    label: "In Review",
    className: "bg-amber-100 text-amber-900 border border-amber-200",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-100 text-emerald-900 border border-emerald-200",
  },
  "on-hold": {
    label: "On Hold",
    className: "bg-[#e8e8ed] text-[#6e6e73]",
  },
};

export default function ClientPortalPage() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() =>
    Boolean(isFirebaseConfigured && auth)
  );

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");

  // Client data
  const [profile, setProfile] = useState<ClientRecord | null>(null);
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const loadingData = Boolean(user && db && loadedUid !== user.uid);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setProfile(null);
        setProjects([]);
        setLoadedUid(null);
      }
      setChecking(false);
    });
    return () => unsub();
  }, []);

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
          createdAt: ts?.toDate ? ts.toDate() : null,
        });
      } else {
        setProfile(null);
      }
      setLoadedUid(uid);
    });

    const q = query(
      collection(db, "clientProjects"),
      where("clientUid", "==", user.uid)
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

    return () => {
      unsubProfile();
      unsubProjects();
    };
  }, [user]);

  async function handleSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!auth) return;
    setSigningIn(true);
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setError("Invalid email or password. Please check your credentials.");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    if (!auth) return;
    await signOut(auth);
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#0071e3]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6e6e73] hover:text-[#1d1d1f] mb-6 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {COMPANY.domain}
          </Link>

          <div className="rounded-[28px] bg-white border border-[#e8e8ed] p-7 sm:p-8 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0071e3] text-white">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                  <path
                    d="M12 3L20 12L12 21L4 12L12 3Z"
                    fill="currentColor"
                    opacity="0.95"
                  />
                  <circle cx="12" cy="12" r="3" fill="#ffffff" />
                </svg>
              </span>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#1d1d1f] leading-none">
                  Antech<span className="text-[#0071e3]">.</span> Client Portal
                </h1>
                <p className="text-xs text-[#6e6e73] mt-0.5">
                  Track your live projects &amp; milestones
                </p>
              </div>
            </div>

            <form onSubmit={handleSignIn} className="mt-6 space-y-3.5">
              <div>
                <label
                  htmlFor="client-email"
                  className="block text-xs font-medium text-[#6e6e73] mb-1"
                >
                  Client Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#86868b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="client-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] pl-10 pr-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="client-password"
                  className="block text-xs font-medium text-[#6e6e73] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#86868b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="client-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] pl-10 pr-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="btn-iris w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-5 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In to Portal"
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-[11px] text-[#86868b]">
              Need access? Contact{" "}
              <a
                href={`mailto:${COMPANY.email}`}
                className="text-[#0071e3] hover:underline"
              >
                {COMPANY.email}
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-[#e8e8ed]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0071e3] text-white">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <path
                  d="M12 3L20 12L12 21L4 12L12 3Z"
                  fill="currentColor"
                  opacity="0.95"
                />
                <circle cx="12" cy="12" r="3" fill="#ffffff" />
              </svg>
            </span>
            <div>
              <div className="text-sm font-bold leading-none">
                Antech<span className="text-[#0071e3]">.</span> Client Portal
              </div>
              <div className="text-[11px] text-[#6e6e73] mt-0.5">
                {profile?.company || user.email}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e8ed] bg-white hover:bg-[#f5f5f7] px-4 py-2 text-xs font-semibold text-[#1d1d1f] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Welcome Banner */}
        <div className="rounded-[28px] bg-[#1d1d1f] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#2997ff] mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Live Project Workspace
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back{profile?.name ? `, ${profile.name}` : ""}
            </h1>
            <p className="mt-1 text-sm text-white/70">
              Track real-time build progress, milestones, and preview links from
              the Antech Digital team.
            </p>
          </div>
          <a
            href={`mailto:${COMPANY.email}`}
            className="btn-iris shrink-0 inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            Contact Team
          </a>
        </div>

        {/* Projects List */}
        {loadingData ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#0071e3]" />
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#e8e8ed] p-12 text-center">
            <FolderKanban className="w-9 h-9 text-[#86868b] mx-auto" />
            <p className="mt-3 text-sm font-semibold text-[#1d1d1f]">
              No projects assigned yet
            </p>
            <p className="mt-1 text-xs text-[#6e6e73]">
              Your project manager will assign your project and milestones here
              shortly.
            </p>
          </div>
        ) : (
          <div className="grid gap-5">
            {projects.map((project) => (
              <article
                key={project.id}
                className="rounded-[28px] bg-white border border-[#e8e8ed] p-6 sm:p-7 space-y-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-[#1d1d1f]">
                        {project.title}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                          STATUS_META[project.status]?.className
                        }`}
                      >
                        {STATUS_META[project.status]?.label}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#6e6e73]">
                      <span>{project.serviceType}</span>
                      {project.targetDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Target Launch: {project.targetDate}
                        </span>
                      )}
                    </div>
                  </div>

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-iris inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Open Live / Staging
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {project.summary && (
                  <p className="text-sm text-[#424245] leading-relaxed">
                    {project.summary}
                  </p>
                )}

                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#6e6e73]">
                      Overall Completion
                    </span>
                    <span className="font-bold text-[#1d1d1f]">
                      {project.progress}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#f5f5f7] overflow-hidden">
                    <div
                      style={{ width: `${project.progress}%` }}
                      className="h-full rounded-full bg-[#0071e3] transition-all duration-500"
                    />
                  </div>
                </div>

                {/* Milestones */}
                {project.milestones.length > 0 && (
                  <div className="pt-3 border-t border-[#f0f0f2]">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#86868b] mb-3">
                      Project Milestones
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {project.milestones.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center gap-2.5 rounded-2xl bg-[#f5f5f7] px-3.5 py-2.5 text-xs sm:text-sm"
                        >
                          {m.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-[#86868b] shrink-0" />
                          )}
                          <span
                            className={
                              m.done
                                ? "text-[#6e6e73] line-through"
                                : "font-medium text-[#1d1d1f]"
                            }
                          >
                            {m.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

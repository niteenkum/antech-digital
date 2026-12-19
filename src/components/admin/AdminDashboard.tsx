"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { signOut, type User } from "firebase/auth";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import {
  LayoutDashboard,
  Inbox,
  Users,
  FolderKanban,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  CheckCircle2,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";
import { auth, db, firebaseConfig } from "@/lib/firebase";
import type {
  AdminTab,
  EnquiryRecord,
  EnquiryStatus,
  FirestoreProject,
  ClientRecord,
  ClientStatus,
  ClientProject,
  ClientProjectStatus,
  ClientMilestone,
} from "@/types/admin";
import { EnquiriesPanel } from "./EnquiriesPanel";
import { ClientsPanel } from "./ClientsPanel";
import { ProjectsPanel } from "./ProjectsPanel";

const RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email in [
          'niteendrive@gmail.com'
        ];
    }
    match /enquiries/{docId} {
      allow create: if request.resource.data.name is string
                    && request.resource.data.email is string
                    && request.resource.data.message is string;
      allow read, update, delete: if isAdmin();
    }
    match /projects/{docId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }
    match /clients/{uid} {
      allow read: if isAdmin() || (request.auth != null && request.auth.uid == uid);
      allow create, update, delete: if isAdmin();
    }
    match /clientProjects/{projectId} {
      allow read: if isAdmin() || (request.auth != null && resource.data.clientUid == request.auth.uid);
      allow create, update, delete: if isAdmin();
    }
  }
}`;

export function AdminDashboard({ user }: { user: User }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [clientProjects, setClientProjects] = useState<ClientProject[]>([]);
  const [projects, setProjects] = useState<FirestoreProject[]>([]);
  const [copiedRules, setCopiedRules] = useState(false);

  // Real-time Firestore listeners
  useEffect(() => {
    if (!db) return;

    const enquiriesQ = query(
      collection(db, "enquiries"),
      orderBy("createdAt", "desc")
    );
    const unsubEnquiries = onSnapshot(enquiriesQ, (snap) => {
      const rows: EnquiryRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          name: String(data.name ?? ""),
          email: String(data.email ?? ""),
          phone: String(data.phone ?? ""),
          city: String(data.city ?? ""),
          projectType: String(data.projectType ?? "Web Development"),
          message: String(data.message ?? ""),
          status: (data.status as EnquiryStatus) || "new",
          notes: String(data.notes ?? ""),
          createdAt: ts?.toDate ? ts.toDate() : null,
        };
      });
      setEnquiries(rows);
    });

    const projectsQ = query(
      collection(db, "projects"),
      orderBy("order", "asc")
    );
    const unsubProjects = onSnapshot(projectsQ, (snap) => {
      const rows: FirestoreProject[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ""),
          domain: String(data.domain ?? ""),
          liveUrl: String(data.liveUrl ?? ""),
          category: data.category === "platform" ? "platform" : "saas",
          categoryLabel: String(data.categoryLabel ?? "Web Platform"),
          city: String(data.city ?? ""),
          region: String(data.region ?? ""),
          industry: String(data.industry ?? ""),
          summary: String(data.summary ?? ""),
          techStack: Array.isArray(data.techStack)
            ? data.techStack.map(String)
            : [],
          imageSrc: String(data.imageSrc ?? ""),
          featured: Boolean(data.featured),
          order: typeof data.order === "number" ? data.order : 0,
        };
      });
      setProjects(rows);
    });

    const clientsQ = query(
      collection(db, "clients"),
      orderBy("createdAt", "desc")
    );
    const unsubClients = onSnapshot(clientsQ, (snap) => {
      const rows: ClientRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          uid: String(data.uid ?? d.id),
          name: String(data.name ?? ""),
          company: String(data.company ?? ""),
          email: String(data.email ?? ""),
          phone: String(data.phone ?? ""),
          city: String(data.city ?? ""),
          status: (data.status as ClientStatus) || "active",
          createdAt: ts?.toDate ? ts.toDate() : null,
        };
      });
      setClients(rows);
    });

    const clientProjectsQ = query(
      collection(db, "clientProjects"),
      orderBy("createdAt", "desc")
    );
    const unsubClientProjects = onSnapshot(clientProjectsQ, (snap) => {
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
      setClientProjects(rows);
    });

    return () => {
      unsubEnquiries();
      unsubProjects();
      unsubClients();
      unsubClientProjects();
    };
  }, []);

  const newLeadsCount = enquiries.filter((e) => e.status === "new").length;

  const NAV_ITEMS: {
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "enquiries",
      label: "Enquiries",
      icon: Inbox,
      badge: newLeadsCount > 0 ? newLeadsCount : undefined,
    },
    { id: "clients", label: "Clients", icon: Users },
    { id: "projects", label: "Portfolio", icon: FolderKanban },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  async function handleSignOut() {
    if (!auth) return;
    await signOut(auth);
  }

  function handleCopyRules() {
    navigator.clipboard.writeText(RULES_SNIPPET);
    setCopiedRules(true);
    setTimeout(() => setCopiedRules(false), 2000);
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#e8e8ed] p-5 justify-between">
        <div>
          {/* Brand */}
          <div className="flex items-center gap-2.5 px-2 pb-6 border-b border-[#f0f0f2]">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1d1d1f] text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M12 3L20 12L12 21L4 12L12 3Z"
                  fill="currentColor"
                  opacity="0.95"
                />
                <circle cx="12" cy="12" r="3" fill="#ffffff" />
              </svg>
            </span>
            <div>
              <div className="text-sm font-bold tracking-tight leading-none">
                Antech<span className="text-[#0071e3]">.</span> Admin
              </div>
              <div className="text-[11px] text-[#6e6e73] mt-0.5">
                antechdigital.com
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="mt-5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1d1d1f] text-white"
                      : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-[#0071e3] text-white"
                          : "bg-[#0071e3] text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Card */}
        <div className="space-y-2.5 pt-4 border-t border-[#f0f0f2]">
          <Link
            href="/"
            target="_blank"
            className="w-full inline-flex items-center justify-between rounded-2xl bg-[#f5f5f7] hover:bg-[#e8e8ed] px-3.5 py-2.5 text-xs font-semibold text-[#1d1d1f] transition-colors"
          >
            View Live Website
            <ExternalLink className="w-3.5 h-3.5 text-[#6e6e73]" />
          </Link>

          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#1d1d1f] truncate">
                {user.displayName || "Admin"}
              </div>
              <div className="text-[11px] text-[#6e6e73] truncate">
                {user.email}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-full p-2 text-[#6e6e73] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-50 bg-black/40 lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-64 h-full bg-white p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#f0f0f2]">
                <span className="text-sm font-bold">
                  Antech<span className="text-[#0071e3]">.</span> Admin
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-full bg-[#f5f5f7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold cursor-pointer ${
                        active
                          ? "bg-[#1d1d1f] text-white"
                          : "text-[#6e6e73] hover:bg-[#f5f5f7]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <span className="rounded-full bg-[#0071e3] px-2 py-0.5 text-[10px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#e8e8ed] py-2.5 text-xs font-semibold text-rose-600 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#f5f5f7]/85 backdrop-blur-xl border-b border-[#e8e8ed] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden rounded-full bg-white border border-[#e8e8ed] p-2 text-[#1d1d1f] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#1d1d1f] capitalize">
                {activeTab}
              </h1>
              <p className="text-xs text-[#6e6e73]">
                Real-time Firebase workspace for Antech Digital
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#e8e8ed] px-3 py-1.5 text-xs font-semibold text-[#1d1d1f]">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Firebase Connected
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {activeTab === "overview" && (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: "Total Enquiries",
                    value: enquiries.length,
                    sub: "All incoming leads",
                  },
                  {
                    label: "New Unread Leads",
                    value: newLeadsCount,
                    sub: "Needs response",
                    accent: true,
                  },
                  {
                    label: "Active Clients",
                    value: clients.filter((c) => c.status === "active").length,
                    sub: `${clientProjects.length} assigned projects`,
                  },
                  {
                    label: "Portfolio Items",
                    value: projects.length,
                    sub: "Public showcase",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={`rounded-3xl p-5 border ${
                      stat.accent
                        ? "bg-[#1d1d1f] text-white border-[#1d1d1f]"
                        : "bg-white text-[#1d1d1f] border-[#e8e8ed]"
                    }`}
                  >
                    <div
                      className={`text-xs font-medium ${
                        stat.accent ? "text-white/70" : "text-[#6e6e73]"
                      }`}
                    >
                      {stat.label}
                    </div>
                    <div className="mt-2 text-3xl font-bold tracking-tight">
                      {stat.value}
                    </div>
                    <div
                      className={`mt-1 text-[11px] ${
                        stat.accent ? "text-[#2997ff]" : "text-[#86868b]"
                      }`}
                    >
                      {stat.sub}
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent Enquiries + Quick Actions */}
              <div className="grid lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 rounded-3xl bg-white border border-[#e8e8ed] p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-[#1d1d1f]">
                      Recent Enquiries
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("enquiries")}
                      className="text-xs font-semibold text-[#0071e3] hover:underline cursor-pointer"
                    >
                      View All →
                    </button>
                  </div>

                  {enquiries.length === 0 ? (
                    <p className="text-xs text-[#6e6e73] py-6 text-center">
                      No enquiries yet. Submit the form on your landing page to test
                      live Firestore sync!
                    </p>
                  ) : (
                    <div className="divide-y divide-[#f0f0f2]">
                      {enquiries.slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#1d1d1f] truncate">
                              {item.name}{" "}
                              <span className="font-normal text-xs text-[#6e6e73]">
                                • {item.projectType}
                              </span>
                            </div>
                            <div className="text-xs text-[#6e6e73] truncate">
                              {item.message}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#f5f5f7] border border-[#e8e8ed] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1d1d1f]">
                            {item.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 rounded-3xl bg-white border border-[#e8e8ed] p-6 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1d1d1f]">
                    <Sparkles className="w-4 h-4 text-[#0071e3]" />
                    Quick Actions
                  </div>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("clients")}
                      className="w-full text-left rounded-2xl bg-[#1d1d1f] text-white hover:bg-[#333336] px-4 py-3 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      + Create Client &amp; Login Creds
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("enquiries")}
                      className="w-full text-left rounded-2xl bg-[#f5f5f7] hover:bg-[#e8e8ed] px-4 py-3 text-xs font-semibold text-[#1d1d1f] transition-colors cursor-pointer"
                    >
                      Open Enquiries CRM ({enquiries.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("projects")}
                      className="w-full text-left rounded-2xl bg-[#f5f5f7] hover:bg-[#e8e8ed] px-4 py-3 text-xs font-semibold text-[#1d1d1f] transition-colors cursor-pointer"
                    >
                      Manage Public Portfolio ({projects.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("settings")}
                      className="w-full text-left rounded-2xl bg-[#f5f5f7] hover:bg-[#e8e8ed] px-4 py-3 text-xs font-semibold text-[#1d1d1f] transition-colors cursor-pointer"
                    >
                      View Firestore Security Rules
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "enquiries" && (
            <EnquiriesPanel enquiries={enquiries} />
          )}

          {activeTab === "clients" && (
            <ClientsPanel clients={clients} clientProjects={clientProjects} />
          )}

          {activeTab === "projects" && <ProjectsPanel projects={projects} />}

          {activeTab === "settings" && (
            <div className="grid lg:grid-cols-2 gap-5">
              <div className="rounded-3xl bg-white border border-[#e8e8ed] p-6 space-y-4">
                <h2 className="text-sm font-bold text-[#1d1d1f]">
                  Connected Firebase Project
                </h2>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-[#f0f0f2]">
                    <span className="text-[#6e6e73]">Project ID</span>
                    <span className="font-mono font-semibold text-[#1d1d1f]">
                      {firebaseConfig.projectId || "Not set"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-[#f0f0f2]">
                    <span className="text-[#6e6e73]">Signed-In Admin</span>
                    <span className="font-semibold text-[#1d1d1f]">
                      {user.email}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#6e6e73]">Sync Status</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Live Firestore Listeners
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-white border border-[#e8e8ed] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#1d1d1f]">
                    Recommended Firestore Rules
                  </h2>
                  <button
                    type="button"
                    onClick={handleCopyRules}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e8e8ed] px-3 py-1 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7] cursor-pointer"
                  >
                    {copiedRules ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Rules
                      </>
                    )}
                  </button>
                </div>
                <pre className="rounded-2xl bg-[#1d1d1f] text-white/90 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed">
                  {RULES_SNIPPET}
                </pre>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

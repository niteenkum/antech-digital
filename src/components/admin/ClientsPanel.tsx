"use client";

import { useState, FormEvent } from "react";
import {
  collection,
  addDoc,
  setDoc,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  UserPlus,
  Plus,
  Search,
  KeyRound,
  Copy,
  Check,
  MessageCircle,
  Mail,
  MapPin,
  ExternalLink,
  Trash2,
  Pencil,
  X,
  Loader2,
  RefreshCw,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  FolderPlus,
  Calendar,
  Building2,
} from "lucide-react";
import {
  db,
  provisionClientAuthUser,
  sendClientPasswordReset,
} from "@/lib/firebase";
import type {
  ClientRecord,
  ClientStatus,
  ClientProject,
  ClientProjectStatus,
  ClientMilestone,
} from "@/types/admin";

const SERVICE_OPTIONS = [
  "Web Development",
  "App Development",
  "AI Automation",
  "WordPress Development",
];

const PROJECT_STATUS_META: Record<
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

const ALL_PROJECT_STATUSES: ClientProjectStatus[] = [
  "onboarding",
  "in-progress",
  "review",
  "completed",
  "on-hold",
];

function generateStrongPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const all = upper + lower + digits + symbols;
  const arr = new Uint32Array(12);
  crypto.getRandomValues(arr);
  const chars = [
    upper[arr[0] % upper.length],
    lower[arr[1] % lower.length],
    digits[arr[2] % digits.length],
    symbols[arr[3] % symbols.length],
  ];
  for (let i = 4; i < 12; i++) {
    chars.push(all[arr[i] % all.length]);
  }
  return chars.join("");
}

function getPortalUrl(): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/client`;
  }
  return "https://antech-kappa.vercel.app/client";
}

function formatCredentialsText(
  name: string,
  email: string,
  password: string
): string {
  return [
    `Hi ${name}, your Antech Digital Client Portal login is ready!`,
    ``,
    `Portal URL: ${getPortalUrl()}`,
    `Email: ${email}`,
    `Password: ${password}`,
    ``,
    `You can track live project progress, milestones, and links anytime.`,
  ].join("\n");
}

function buildWhatsAppLink(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(text)}`;
}

interface CreatedCreds {
  name: string;
  email: string;
  password: string;
  phone: string;
}

interface ProjectFormState {
  title: string;
  serviceType: string;
  status: ClientProjectStatus;
  progress: number;
  liveUrl: string;
  targetDate: string;
  summary: string;
  milestonesText: string;
}

const EMPTY_PROJECT_FORM: ProjectFormState = {
  title: "",
  serviceType: SERVICE_OPTIONS[0],
  status: "onboarding",
  progress: 10,
  liveUrl: "",
  targetDate: "",
  summary: "",
  milestonesText: "Discovery & Scope\nUI/UX Design\nDevelopment\nQA & Launch",
};

export function ClientsPanel({
  clients,
  clientProjects,
}: {
  clients: ClientRecord[];
  clientProjects: ClientProject[];
}) {
  const [search, setSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    clients[0]?.uid ?? null
  );

  // Create Client Modal
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [cName, setCName] = useState("");
  const [cCompany, setCCompany] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cCity, setCCity] = useState("");
  const [cPassword, setCPassword] = useState(() => generateStrongPassword());
  const [showPass, setShowPass] = useState(true);
  const [firstProjTitle, setFirstProjTitle] = useState("");
  const [firstProjService, setFirstProjService] = useState(SERVICE_OPTIONS[0]);
  const [creatingClient, setCreatingClient] = useState(false);
  const [clientError, setClientError] = useState("");

  // Shown once immediately after creating a client so admin can copy/send creds
  const [createdCreds, setCreatedCreds] = useState<CreatedCreds | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Password reset feedback
  const [resetMessage, setResetMessage] = useState("");
  const [resetting, setResetting] = useState(false);

  // Add/Edit Client Project Modal
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [pForm, setPForm] = useState<ProjectFormState>(EMPTY_PROJECT_FORM);
  const [savingProject, setSavingProject] = useState(false);
  const [projectError, setProjectError] = useState("");

  const filteredClients = clients.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.company.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  });

  const activeClient =
    filteredClients.find((c) => c.uid === selectedClientId) ??
    filteredClients[0] ??
    null;

  const activeProjects = activeClient
    ? clientProjects.filter((p) => p.clientUid === activeClient.uid)
    : [];

  function openNewClientModal() {
    setCName("");
    setCCompany("");
    setCEmail("");
    setCPhone("");
    setCCity("");
    setCPassword(generateStrongPassword());
    setShowPass(true);
    setFirstProjTitle("");
    setFirstProjService(SERVICE_OPTIONS[0]);
    setClientError("");
    setClientModalOpen(true);
  }

  async function handleCreateClient(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    if (cPassword.length < 6) {
      setClientError("Password must be at least 6 characters.");
      return;
    }

    setCreatingClient(true);
    setClientError("");
    try {
      const uid = await provisionClientAuthUser(cEmail, cPassword);

      await setDoc(doc(db, "clients", uid), {
        uid,
        name: cName.trim(),
        company: cCompany.trim(),
        email: cEmail.trim().toLowerCase(),
        phone: cPhone.trim(),
        city: cCity.trim(),
        status: "active" as ClientStatus,
        createdAt: serverTimestamp(),
      });

      if (firstProjTitle.trim()) {
        const defaultMilestones: ClientMilestone[] = [
          { id: "m1", title: "Discovery & Scope", done: false },
          { id: "m2", title: "UI/UX Design", done: false },
          { id: "m3", title: "Development", done: false },
          { id: "m4", title: "QA & Launch", done: false },
        ];
        await addDoc(collection(db, "clientProjects"), {
          clientUid: uid,
          clientName: cName.trim(),
          title: firstProjTitle.trim(),
          serviceType: firstProjService,
          status: "onboarding" as ClientProjectStatus,
          progress: 10,
          liveUrl: "",
          targetDate: "",
          summary: "",
          milestones: defaultMilestones,
          createdAt: serverTimestamp(),
        });
      }

      setCreatedCreds({
        name: cName.trim(),
        email: cEmail.trim().toLowerCase(),
        password: cPassword,
        phone: cPhone.trim(),
      });
      setSelectedClientId(uid);
      setClientModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not create client.";
      if (msg.includes("email-already-in-use")) {
        setClientError("A Firebase account with this email already exists.");
      } else if (msg.includes("invalid-email")) {
        setClientError("Please enter a valid email address.");
      } else if (msg.includes("weak-password")) {
        setClientError("Password is too weak. Use at least 6 characters.");
      } else {
        setClientError(msg);
      }
    } finally {
      setCreatingClient(false);
    }
  }

  async function handleClientStatus(uid: string, status: ClientStatus) {
    if (!db) return;
    await updateDoc(doc(db, "clients", uid), { status });
  }

  async function handleSendPasswordReset(email: string) {
    setResetting(true);
    setResetMessage("");
    try {
      await sendClientPasswordReset(email);
      setResetMessage(`Password reset link sent to ${email}.`);
    } catch (err) {
      setResetMessage(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    } finally {
      setResetting(false);
      setTimeout(() => setResetMessage(""), 5000);
    }
  }

  async function handleDeleteClient(client: ClientRecord) {
    if (!db) return;
    if (
      !window.confirm(
        `Remove ${client.name} and disconnect their portal profile? (You can also delete their Auth user from Firebase Console if needed.)`
      )
    ) {
      return;
    }
    await deleteDoc(doc(db, "clients", client.uid));
    if (selectedClientId === client.uid) setSelectedClientId(null);
  }

  function openAddProjectModal() {
    setEditingProjectId(null);
    setPForm(EMPTY_PROJECT_FORM);
    setProjectError("");
    setProjectModalOpen(true);
  }

  function openEditProjectModal(project: ClientProject) {
    setEditingProjectId(project.id);
    setPForm({
      title: project.title,
      serviceType: project.serviceType,
      status: project.status,
      progress: project.progress,
      liveUrl: project.liveUrl,
      targetDate: project.targetDate,
      summary: project.summary,
      milestonesText: project.milestones.map((m) => m.title).join("\n"),
    });
    setProjectError("");
    setProjectModalOpen(true);
  }

  async function handleSaveProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !activeClient) return;
    setSavingProject(true);
    setProjectError("");

    const existingProject = editingProjectId
      ? clientProjects.find((p) => p.id === editingProjectId)
      : null;

    const lines = pForm.milestonesText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const milestones: ClientMilestone[] = lines.map((title, idx) => {
      const prev = existingProject?.milestones.find(
        (m) => m.title.toLowerCase() === title.toLowerCase()
      );
      return {
        id: prev?.id ?? `m-${Date.now()}-${idx}`,
        title,
        done: prev?.done ?? false,
      };
    });

    const payload = {
      clientUid: activeClient.uid,
      clientName: activeClient.name,
      title: pForm.title.trim(),
      serviceType: pForm.serviceType,
      status: pForm.status,
      progress: Math.min(100, Math.max(0, Number(pForm.progress) || 0)),
      liveUrl: pForm.liveUrl.trim(),
      targetDate: pForm.targetDate.trim(),
      summary: pForm.summary.trim(),
      milestones,
    };

    try {
      if (editingProjectId) {
        await updateDoc(doc(db, "clientProjects", editingProjectId), payload);
      } else {
        await addDoc(collection(db, "clientProjects"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setProjectModalOpen(false);
    } catch (err) {
      setProjectError(
        err instanceof Error ? err.message : "Could not save project."
      );
    } finally {
      setSavingProject(false);
    }
  }

  async function handleToggleMilestone(
    project: ClientProject,
    milestoneId: string
  ) {
    if (!db) return;
    const updated = project.milestones.map((m) =>
      m.id === milestoneId ? { ...m, done: !m.done } : m
    );
    const doneCount = updated.filter((m) => m.done).length;
    const nextProgress =
      updated.length > 0
        ? Math.round((doneCount / updated.length) * 100)
        : project.progress;
    await updateDoc(doc(db, "clientProjects", project.id), {
      milestones: updated,
      progress: nextProgress,
    });
  }

  async function handleProjectProgress(projectId: string, progress: number) {
    if (!db) return;
    await updateDoc(doc(db, "clientProjects", projectId), { progress });
  }

  async function handleProjectStatus(
    projectId: string,
    status: ClientProjectStatus
  ) {
    if (!db) return;
    await updateDoc(doc(db, "clientProjects", projectId), { status });
  }

  async function handleDeleteProject(projectId: string) {
    if (!db) return;
    if (!window.confirm("Delete this client project?")) return;
    await deleteDoc(doc(db, "clientProjects", projectId));
  }

  function handleCopyCredentials() {
    if (!createdCreds) return;
    navigator.clipboard.writeText(
      formatCredentialsText(
        createdCreds.name,
        createdCreds.email,
        createdCreds.password
      )
    );
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2000);
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-[#86868b] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients, companies, cities..."
            className="w-full rounded-full border border-[#e8e8ed] bg-white pl-10 pr-4 py-2 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={openNewClientModal}
          className="btn-iris inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5" />
          New Client + Credentials
        </button>
      </div>

      {/* Main Split View */}
      {clients.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#e8e8ed] p-12 text-center">
          <UserPlus
            className="w-9 h-9 text-[#86868b] mx-auto"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-[#1d1d1f]">
            No clients yet
          </p>
          <p className="mt-1 text-xs text-[#6e6e73] max-w-md mx-auto">
            Create a client account with real login credentials for{" "}
            <code className="rounded bg-[#f5f5f7] px-1.5 py-0.5 text-[#1d1d1f]">
              /client
            </code>{" "}
            and assign their projects &amp; milestones right here.
          </p>
          <button
            type="button"
            onClick={openNewClientModal}
            className="btn-iris mt-5 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Client
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left Client List */}
          <div className="lg:col-span-4 space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
            {filteredClients.map((client) => {
              const count = clientProjects.filter(
                (p) => p.clientUid === client.uid
              ).length;
              const isSelected = activeClient?.uid === client.uid;
              return (
                <button
                  key={client.uid}
                  type="button"
                  onClick={() => {
                    setSelectedClientId(client.uid);
                    setResetMessage("");
                  }}
                  className={`w-full text-left rounded-2xl p-4 transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-white border-[#0071e3] shadow-sm"
                      : "bg-white/80 border-[#e8e8ed] hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#1d1d1f] truncate">
                        {client.name}
                      </div>
                      <div className="text-xs text-[#6e6e73] truncate">
                        {client.company || client.email}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#f5f5f7] border border-[#e8e8ed] px-2 py-0.5 text-[10px] font-bold text-[#1d1d1f]">
                      {count} {count === 1 ? "Project" : "Projects"}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#86868b]">
                    <span className="truncate">{client.email}</span>
                    {client.city && (
                      <span className="shrink-0 ml-2">{client.city}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Client Details & Assigned Projects */}
          {activeClient && (
            <div className="lg:col-span-8 space-y-5">
              {/* Client Info Card */}
              <div className="rounded-3xl bg-white border border-[#e8e8ed] p-6 space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-[#1d1d1f]">
                        {activeClient.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          activeClient.status === "active"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-[#e8e8ed] text-[#6e6e73]"
                        }`}
                      >
                        {activeClient.status}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#6e6e73]">
                      {activeClient.company && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          {activeClient.company}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {activeClient.email}
                      </span>
                      {activeClient.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#0071e3]" />
                          {activeClient.city}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Client status"
                      value={activeClient.status}
                      onChange={(e) =>
                        handleClientStatus(
                          activeClient.uid,
                          e.target.value as ClientStatus
                        )
                      }
                      className="rounded-full border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-1.5 text-xs font-semibold text-[#1d1d1f] cursor-pointer"
                    >
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="archived">Archived</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteClient(activeClient)}
                      aria-label="Delete client"
                      className="rounded-full p-2 border border-[#e8e8ed] text-[#6e6e73] hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#f0f0f2]">
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => handleSendPasswordReset(activeClient.email)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e8ed] bg-[#f5f5f7] hover:bg-[#e8e8ed] px-4 py-2 text-xs font-semibold text-[#1d1d1f] cursor-pointer disabled:opacity-60"
                  >
                    {resetting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5 text-[#0071e3]" />
                    )}
                    Send Password Reset Link
                  </button>

                  {activeClient.phone && (
                    <a
                      href={buildWhatsAppLink(
                        activeClient.phone,
                        `Hi ${activeClient.name}, you can track your project updates anytime at ${getPortalUrl()} using your registered email (${activeClient.email}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] hover:bg-[#333336] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                      WhatsApp Client
                    </a>
                  )}

                  <a
                    href="/client"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3] hover:underline ml-auto"
                  >
                    Open /client Portal
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {resetMessage && (
                  <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    {resetMessage}
                  </p>
                )}
              </div>

              {/* Assigned Projects Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#1d1d1f]">
                    Assigned Projects ({activeProjects.length})
                  </h4>
                  <button
                    type="button"
                    onClick={openAddProjectModal}
                    className="btn-iris inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    Add Project
                  </button>
                </div>

                {activeProjects.length === 0 ? (
                  <div className="rounded-3xl bg-white border border-[#e8e8ed] p-8 text-center">
                    <p className="text-xs text-[#6e6e73]">
                      No projects assigned to {activeClient.name} yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {activeProjects.map((project) => (
                      <div
                        key={project.id}
                        className="rounded-3xl bg-white border border-[#e8e8ed] p-5 space-y-4 shadow-2xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h5 className="text-base font-bold text-[#1d1d1f]">
                                {project.title}
                              </h5>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  PROJECT_STATUS_META[project.status]?.className
                                }`}
                              >
                                {PROJECT_STATUS_META[project.status]?.label}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#6e6e73]">
                              <span>{project.serviceType}</span>
                              {project.targetDate && (
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  Target: {project.targetDate}
                                </span>
                              )}
                              {project.liveUrl && (
                                <a
                                  href={project.liveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#0071e3] font-medium hover:underline"
                                >
                                  Live / Staging
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label="Project status"
                              value={project.status}
                              onChange={(e) =>
                                handleProjectStatus(
                                  project.id,
                                  e.target.value as ClientProjectStatus
                                )
                              }
                              className="rounded-full border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-1 text-[11px] font-semibold text-[#1d1d1f] cursor-pointer"
                            >
                              {ALL_PROJECT_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {PROJECT_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => openEditProjectModal(project)}
                              aria-label="Edit project"
                              className="rounded-full p-1.5 border border-[#e8e8ed] text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(project.id)}
                              aria-label="Delete project"
                              className="rounded-full p-1.5 border border-[#e8e8ed] text-[#6e6e73] hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {project.summary && (
                          <p className="text-xs text-[#424245] leading-relaxed">
                            {project.summary}
                          </p>
                        )}

                        {/* Progress Slider */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#6e6e73]">
                              Progress
                            </span>
                            <span className="font-bold text-[#1d1d1f]">
                              {project.progress}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={project.progress}
                            onChange={(e) =>
                              handleProjectProgress(
                                project.id,
                                Number(e.target.value)
                              )
                            }
                            className="w-full accent-[#0071e3] cursor-pointer"
                          />
                        </div>

                        {/* Milestones Checklist */}
                        {project.milestones.length > 0 && (
                          <div className="pt-2 border-t border-[#f0f0f2]">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[#86868b] mb-2">
                              Milestones
                            </div>
                            <div className="grid sm:grid-cols-2 gap-1.5">
                              {project.milestones.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() =>
                                    handleToggleMilestone(project, m.id)
                                  }
                                  className="flex items-center gap-2 rounded-xl bg-[#f5f5f7] hover:bg-[#e8e8ed] px-3 py-2 text-left text-xs transition-colors cursor-pointer"
                                >
                                  {m.done ? (
                                    <CheckSquare className="w-4 h-4 text-[#0071e3] shrink-0" />
                                  ) : (
                                    <Square className="w-4 h-4 text-[#86868b] shrink-0" />
                                  )}
                                  <span
                                    className={
                                      m.done
                                        ? "line-through text-[#6e6e73]"
                                        : "font-medium text-[#1d1d1f]"
                                    }
                                  >
                                    {m.title}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal 1: Create New Client + Login Credentials */}
      {clientModalOpen && (
        <div
          onClick={() => setClientModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs p-4 flex items-center justify-center overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[28px] bg-white border border-[#e8e8ed] p-6 shadow-2xl my-8"
          >
            <div className="flex items-center justify-between border-b border-[#f0f0f2] pb-3.5">
              <div>
                <h3 className="text-base font-bold text-[#1d1d1f]">
                  Create Client &amp; Login Credentials
                </h3>
                <p className="text-xs text-[#6e6e73]">
                  Provisions a real Firebase login for{" "}
                  <span className="font-mono">/client</span> without signing you out.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClientModalOpen(false)}
                className="rounded-full p-1.5 border border-[#e8e8ed] text-[#6e6e73] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="mt-4 space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Client Name *
                  </label>
                  <input
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Company / Brand
                  </label>
                  <input
                    value={cCompany}
                    onChange={(e) => setCCompany(e.target.value)}
                    placeholder="Apex Logistics"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    City
                  </label>
                  <input
                    value={cCity}
                    onChange={(e) => setCCity(e.target.value)}
                    placeholder="Nagpur, Pune..."
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
              </div>

              {/* Login Credentials Block */}
              <div className="rounded-2xl bg-[#f5f5f7] border border-[#e8e8ed] p-4 space-y-3">
                <div className="text-xs font-bold text-[#1d1d1f] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#0071e3]" />
                  Client Portal Login Credentials
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Login Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    placeholder="client@company.com"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-white px-3 py-2 text-sm text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Initial Password *
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        required
                        minLength={6}
                        type={showPass ? "text" : "password"}
                        value={cPassword}
                        onChange={(e) => setCPassword(e.target.value)}
                        className="w-full rounded-xl border border-[#e8e8ed] bg-white pl-3 pr-9 py-2 text-sm font-mono text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((p) => !p)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6e6e73] cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPass ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCPassword(generateStrongPassword())}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#e8e8ed] bg-white hover:bg-[#e8e8ed] px-3 py-2 text-xs font-semibold text-[#1d1d1f] cursor-pointer shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Generate
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional First Project */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    First Project Title (Optional)
                  </label>
                  <input
                    value={firstProjTitle}
                    onChange={(e) => setFirstProjTitle(e.target.value)}
                    placeholder="e.g. Custom CRM Dashboard"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Service Type
                  </label>
                  <select
                    value={firstProjService}
                    onChange={(e) => setFirstProjService(e.target.value)}
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  >
                    {SERVICE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {clientError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {clientError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#f0f0f2]">
                <button
                  type="button"
                  onClick={() => setClientModalOpen(false)}
                  className="rounded-full border border-[#e8e8ed] bg-white px-4 py-2 text-xs font-semibold text-[#6e6e73] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingClient}
                  className="btn-iris inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {creatingClient && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Create Client &amp; Creds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: One-Time Credentials Copy & Share Sheet */}
      {createdCreds && (
        <div
          onClick={() => setCreatedCreds(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] bg-white border border-[#e8e8ed] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 mb-2">
                  ● Account Created
                </span>
                <h3 className="text-base font-bold text-[#1d1d1f]">
                  Share Login With {createdCreds.name}
                </h3>
                <p className="text-xs text-[#6e6e73] mt-0.5">
                  Copy or send these credentials now — for security, passwords are
                  not stored in the database.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreatedCreds(null)}
                className="rounded-full p-1.5 border border-[#e8e8ed] text-[#6e6e73] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <pre className="rounded-2xl bg-[#1d1d1f] text-white/95 p-4 text-xs font-mono whitespace-pre-wrap leading-relaxed">
              {formatCredentialsText(
                createdCreds.name,
                createdCreds.email,
                createdCreds.password
              )}
            </pre>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="btn-iris flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-4 text-xs font-semibold text-white cursor-pointer"
              >
                {copiedCreds ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Credentials
                  </>
                )}
              </button>

              {createdCreds.phone && (
                <a
                  href={buildWhatsAppLink(
                    createdCreds.phone,
                    formatCredentialsText(
                      createdCreds.name,
                      createdCreds.email,
                      createdCreds.password
                    )
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1d1d1f] py-2.5 px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                  Send on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Add / Edit Client Project */}
      {projectModalOpen && activeClient && (
        <div
          onClick={() => setProjectModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs p-4 flex items-center justify-center overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[28px] bg-white border border-[#e8e8ed] p-6 shadow-2xl my-8"
          >
            <div className="flex items-center justify-between border-b border-[#f0f0f2] pb-3.5">
              <div>
                <h3 className="text-base font-bold text-[#1d1d1f]">
                  {editingProjectId ? "Edit Client Project" : "Assign New Project"}
                </h3>
                <p className="text-xs text-[#6e6e73]">
                  Client: {activeClient.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProjectModalOpen(false)}
                className="rounded-full p-1.5 border border-[#e8e8ed] text-[#6e6e73] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                  Project Title *
                </label>
                <input
                  required
                  value={pForm.title}
                  onChange={(e) => setPForm({ ...pForm, title: e.target.value })}
                  placeholder="E-commerce Web App & Admin"
                  className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Service Type
                  </label>
                  <select
                    value={pForm.serviceType}
                    onChange={(e) =>
                      setPForm({ ...pForm, serviceType: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  >
                    {SERVICE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Status
                  </label>
                  <select
                    value={pForm.status}
                    onChange={(e) =>
                      setPForm({
                        ...pForm,
                        status: e.target.value as ClientProjectStatus,
                      })
                    }
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  >
                    {ALL_PROJECT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {PROJECT_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Target Launch Date
                  </label>
                  <input
                    value={pForm.targetDate}
                    onChange={(e) =>
                      setPForm({ ...pForm, targetDate: e.target.value })
                    }
                    placeholder="e.g. 15 Jan 2027"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Staging / Live URL
                  </label>
                  <input
                    type="url"
                    value={pForm.liveUrl}
                    onChange={(e) =>
                      setPForm({ ...pForm, liveUrl: e.target.value })
                    }
                    placeholder="https://staging.example.com"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                  Summary / Notes for Client
                </label>
                <textarea
                  rows={2}
                  value={pForm.summary}
                  onChange={(e) =>
                    setPForm({ ...pForm, summary: e.target.value })
                  }
                  placeholder="Scope overview visible inside the client portal..."
                  className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                  Milestones (one per line)
                </label>
                <textarea
                  rows={4}
                  value={pForm.milestonesText}
                  onChange={(e) =>
                    setPForm({ ...pForm, milestonesText: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-xs font-mono text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none resize-none"
                />
              </div>

              {projectError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {projectError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#f0f0f2]">
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="rounded-full border border-[#e8e8ed] bg-white px-4 py-2 text-xs font-semibold text-[#6e6e73] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProject}
                  className="btn-iris inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {savingProject && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  {editingProjectId ? "Save Project" : "Assign Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

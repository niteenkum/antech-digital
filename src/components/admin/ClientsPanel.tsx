"use client";

import { useState, FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
  KeyRound,
  Copy,
  Check,
  MessageCircle,
  Mail,
  MapPin,
  ExternalLink,
  Trash2,
  Pencil,
  Loader2,
  RefreshCw,
  Eye,
  EyeOff,
  FolderPlus,
  Calendar,
  Building2,
  ChevronDown,
  Search,
  ArrowLeft,
  LayoutGrid,
  SlidersHorizontal,
  MessageSquare,
  FileText,
  Phone,
  Globe,
  CheckCircle2,
  Briefcase,
  ArrowUpRight,
  Receipt,
} from "lucide-react";
import { SideDrawer } from "./SideDrawer";
import { ProjectBoard } from "@/components/shared/ProjectBoard";
import { ProjectFilesPanel } from "@/components/shared/ProjectFilesPanel";
import { ProjectChatPanel } from "@/components/shared/ProjectChatPanel";
import { ClientLogoAvatar } from "@/components/shared/ClientLogoAvatar";
import { BillingPanel } from "./BillingPanel";
import { VaultPanel } from "./VaultPanel";
import {
  auth,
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
  LeadPrefillTrigger,
  VaultRecord,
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
    className: "bg-[#f3ede4] text-[#14110f] border border-[#e8e0d4]",
  },
  "in-progress": {
    label: "In Progress",
    className: "bg-[#ee4412] text-white",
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
    className: "bg-[#e8e0d4] text-[#6b635b]",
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
    return `${window.location.origin}/login`;
  }
  return "https://antech-kappa.vercel.app/login";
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
  selectedClientId: controlledClientId,
  onSelectClient,
  newClientTrigger = 0,
  prefillClientTrigger = null,
  listResetNonce = 0,
  unreadByProject = {},
  unreadByClient = {},
  openChatTrigger,
  openViewTrigger,
  vaultItems = [],
  vaultPermError = false,
  onOpenSettings,
  onViewStateChange,
}: {
  clients: ClientRecord[];
  clientProjects: ClientProject[];
  selectedClientId?: string | null;
  onSelectClient?: (uid: string | null) => void;
  newClientTrigger?: number;
  prefillClientTrigger?: LeadPrefillTrigger | null;
  listResetNonce?: number;
  unreadByProject?: Record<string, number>;
  unreadByClient?: Record<string, number>;
  openChatTrigger?: { nonce: number; clientUid: string; projectId: string } | null;
  openViewTrigger?: {
    nonce: number;
    clientUid: string;
    projectId?: string;
    view: "board" | "files" | "chat" | "billing" | "vault" | "details";
  } | null;
  vaultItems?: VaultRecord[];
  vaultPermError?: boolean;
  onOpenSettings?: () => void;
  onViewStateChange?: (state: {
    clientUid: string | null;
    projectId: string | null;
    view: "board" | "files" | "chat" | "billing" | "vault" | "details";
  }) => void;
}) {
  const [internalClientId, setInternalClientId] = useState<string | null>(null);
  const selectedClientId =
    controlledClientId !== undefined ? controlledClientId : internalClientId;

  const [panelMode, setPanelMode] = useState<"list" | "board" | "details">(
    selectedClientId ? "board" : "list"
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ClientStatus>("all");

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null
  );
  const [projectView, setProjectView] = useState<
    "board" | "files" | "chat" | "billing" | "vault" | "details"
  >("details");
  const [logoError, setLogoError] = useState("");
  const [taskCreateTrigger, setTaskCreateTrigger] = useState(0);

  // Create Client Modal
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [lastNewClientTrigger, setLastNewClientTrigger] =
    useState(newClientTrigger);
  const [lastPrefillNonce, setLastPrefillNonce] = useState(
    prefillClientTrigger?.nonce ?? 0
  );
  const [sourceEnquiryId, setSourceEnquiryId] = useState<string | null>(null);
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

  // Reset per-client transient state when parent switches selected client
  const [prevClientUid, setPrevClientUid] = useState<string | null>(
    selectedClientId
  );
  if (selectedClientId !== prevClientUid) {
    setPrevClientUid(selectedClientId);
    setSelectedProjectId(null);
    setResetMessage("");
  }

  // Open Create Client drawer when triggered from the sidebar
  if (newClientTrigger !== lastNewClientTrigger) {
    setLastNewClientTrigger(newClientTrigger);
    if (newClientTrigger > 0) {
      setSourceEnquiryId(null);
      setCName("");
      setCCompany("");
      setCEmail("");
      setCPhone("");
      setCCity("");
      setShowPass(true);
      setFirstProjTitle("");
      setFirstProjService(SERVICE_OPTIONS[0]);
      setClientError("");
      setClientModalOpen(true);
    }
  }

  // Open Create Client drawer pre-filled from a converted Lead
  if (
    prefillClientTrigger &&
    prefillClientTrigger.nonce !== lastPrefillNonce
  ) {
    setLastPrefillNonce(prefillClientTrigger.nonce);
    setSourceEnquiryId(prefillClientTrigger.enquiryId);
    setCName(prefillClientTrigger.name);
    setCCompany(prefillClientTrigger.company);
    setCEmail(prefillClientTrigger.email);
    setCPhone(prefillClientTrigger.phone);
    setCCity(prefillClientTrigger.city);
    setShowPass(true);
    setFirstProjTitle(prefillClientTrigger.projectTitle);
    setFirstProjService(
      SERVICE_OPTIONS.includes(prefillClientTrigger.serviceType)
        ? prefillClientTrigger.serviceType
        : SERVICE_OPTIONS[0]
    );
    setClientError("");
    setClientModalOpen(true);
  }

  // Reset to listing when parent clicks Clients in sidebar or breadcrumb
  const [lastListResetNonce, setLastListResetNonce] = useState(listResetNonce);
  if (listResetNonce !== lastListResetNonce) {
    setLastListResetNonce(listResetNonce);
    setPanelMode("list");
    setSelectedProjectId(null);
    setResetMessage("");
  }

  // Jump straight to a client project's Chat tab when triggered by notification toast
  const [lastChatNonce, setLastChatNonce] = useState(
    openChatTrigger?.nonce ?? 0
  );
  if (openChatTrigger && openChatTrigger.nonce !== lastChatNonce) {
    setLastChatNonce(openChatTrigger.nonce);
    if (openChatTrigger.projectId) {
      setSelectedProjectId(openChatTrigger.projectId);
    }
    setPanelMode("details");
    setProjectView("chat");
  }

  // Jump straight to a client's Board / Billing / Chat view from Overview Dashboard
  const [lastViewNonce, setLastViewNonce] = useState(
    openViewTrigger?.nonce ?? 0
  );
  if (openViewTrigger && openViewTrigger.nonce !== lastViewNonce) {
    setLastViewNonce(openViewTrigger.nonce);
    if (openViewTrigger.projectId) {
      setSelectedProjectId(openViewTrigger.projectId);
    }
    if (openViewTrigger.view === "board") {
      setPanelMode("board");
      setProjectView("board");
    } else {
      setPanelMode("details");
      setProjectView(openViewTrigger.view);
    }
  }

  const switchView = (
    next: "board" | "files" | "chat" | "billing" | "vault" | "details"
  ) => {
    setProjectView(next);
    const activeCli = selectedClientId
      ? clients.find((c) => c.uid === selectedClientId) ?? null
      : null;
    const activeProjs = activeCli
      ? clientProjects.filter((p) => p.clientUid === activeCli.uid)
      : [];
    const activeProj =
      activeProjs.find((p) => p.id === selectedProjectId) ??
      activeProjs[0] ??
      null;
    onViewStateChange?.({
      clientUid: activeCli?.uid ?? null,
      projectId: activeProj?.id ?? null,
      view: next,
    });
  };

  function openClientMode(clientUid: string, mode: "board" | "details") {
    selectClient(clientUid);
    setPanelMode(mode);
    const view = mode === "board" ? "board" : "details";
    setProjectView(view);
    const firstProj =
      clientProjects.find((p) => p.clientUid === clientUid) ?? null;
    onViewStateChange?.({
      clientUid,
      projectId: firstProj?.id ?? null,
      view,
    });
  }

  function backToClientsList() {
    selectClient(null);
    setPanelMode("list");
    onViewStateChange?.({
      clientUid: null,
      projectId: null,
      view: "board",
    });
  }

  // Edit Client Profile Drawer
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [epName, setEpName] = useState("");
  const [epCompany, setEpCompany] = useState("");
  const [epPhone, setEpPhone] = useState("");
  const [epCity, setEpCity] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  // Add/Edit Client Project Modal
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [pForm, setPForm] = useState<ProjectFormState>(EMPTY_PROJECT_FORM);
  const [savingProject, setSavingProject] = useState(false);
  const [projectError, setProjectError] = useState("");

  const activeClient = selectedClientId
    ? clients.find((c) => c.uid === selectedClientId) ?? null
    : null;

  const activeProjects = activeClient
    ? clientProjects.filter((p) => p.clientUid === activeClient.uid)
    : [];

  const filteredClients = clients.filter((c) => {
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.company.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  function selectClient(uid: string | null) {
    if (onSelectClient) {
      onSelectClient(uid);
    } else {
      setInternalClientId(uid);
    }
    setSelectedProjectId(null);
    setResetMessage("");
  }

  function openNewClientModal() {
    setSourceEnquiryId(null);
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

      if (sourceEnquiryId) {
        try {
          await updateDoc(doc(db, "enquiries", sourceEnquiryId), {
            status: "won",
            convertedClientUid: uid,
          });
        } catch {
          // Non-blocking: client creation already succeeded
        }
        setSourceEnquiryId(null);
      }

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
      setCPassword(generateStrongPassword());
      selectClient(uid);
      setPanelMode("details");
      setProjectView("details");
      setClientModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not create client.";
      if (msg.includes("email-already-in-use")) {
        setClientError("An account with this email already exists.");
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

  function openEditProfileDrawer(client: ClientRecord) {
    setEpName(client.name);
    setEpCompany(client.company);
    setEpPhone(client.phone);
    setEpCity(client.city);
    setProfileError("");
    setEditProfileOpen(true);
  }

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !activeClient) return;
    if (!epName.trim()) {
      setProfileError("Client name is required.");
      return;
    }
    setSavingProfile(true);
    setProfileError("");
    try {
      await updateDoc(doc(db, "clients", activeClient.uid), {
        name: epName.trim(),
        company: epCompany.trim(),
        phone: epPhone.trim(),
        city: epCity.trim(),
      });
      setEditProfileOpen(false);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Could not update profile."
      );
    } finally {
      setSavingProfile(false);
    }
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
    if (selectedClientId === client.uid) backToClientsList();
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
    <div className="space-y-4 min-w-0">
      {/* Empty State */}
      {clients.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
          <UserPlus
            className="w-9 h-9 text-[#9a9189] mx-auto"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-[#14110f]">
            No clients yet
          </p>
          <p className="mt-1 text-xs text-[#6b635b] max-w-md mx-auto">
            Create a client account with real login credentials for{" "}
            <code className="rounded bg-[#f3ede4] px-1.5 py-0.5 text-[#14110f]">
              /client
            </code>{" "}
            and manage their projects &amp; task board right here.
          </p>
          <button
            type="button"
            onClick={openNewClientModal}
            className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 mt-5 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Client
          </button>
        </div>
      ) : panelMode === "list" || !activeClient ? (
        /* ───────── MODE 1: CLIENTS LISTING ───────── */
        <div className="space-y-4">
          {/* Search + Status Filters + New Client */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
              <div className="relative w-full sm:w-72">
                <Search
                  className="w-4 h-4 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search clients, company, city..."
                  className="w-full rounded-full border border-[#e8e0d4] bg-white pl-10 pr-4 py-2 text-xs text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
                />
              </div>

              <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e8e0d4] p-1">
                {(["all", "active", "paused", "archived"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                        statusFilter === st
                          ? "bg-[#14110f] text-white"
                          : "text-[#6b635b] hover:text-[#14110f]"
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={openNewClientModal}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              New Client
            </button>
          </div>

          {/* Listing Rows */}
          {filteredClients.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#e8e0d4] p-10 text-center">
              <p className="text-sm font-semibold text-[#14110f]">
                No matching clients found
              </p>
              <p className="mt-1 text-xs text-[#6b635b]">
                Try a different search keyword or status filter.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredClients.map((client) => {
                const projs = clientProjects.filter(
                  (p) => p.clientUid === client.uid
                );
                const unread = unreadByClient[client.uid] || 0;

                return (
                  <div
                    key={client.uid}
                    className="rounded-2xl bg-white border border-[#e8e0d4] hover:border-[#c9bfb0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors shadow-2xs"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <ClientLogoAvatar
                        clientUid={client.uid}
                        name={client.name}
                        logoKey={client.logoKey}
                        logoUrl={client.logoUrl}
                        sizeClass="h-11 w-11"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#14110f] truncate">
                            {client.name}
                          </h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              client.status === "active"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-[#e8e0d4] text-[#6b635b]"
                            }`}
                          >
                            {client.status}
                          </span>
                          <span className="rounded-full bg-[#f3ede4] px-2 py-0.5 text-[10px] font-semibold text-[#6b635b]">
                            {projs.length}{" "}
                            {projs.length === 1 ? "Project" : "Projects"}
                          </span>
                          {unread > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const firstProj = projs[0];
                                openClientMode(client.uid, "details");
                                if (firstProj) setSelectedProjectId(firstProj.id);
                                setProjectView("chat");
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-[#ee4412] px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                            >
                              <MessageSquare className="w-2.5 h-2.5" />
                              {unread} new
                            </button>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#6b635b]">
                          {client.company && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="w-3 h-3" />
                              {client.company}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 truncate">
                            <Mail className="w-3 h-3" />
                            {client.email}
                          </span>
                          {client.city && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#ee4412]" />
                              {client.city}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Two Clear Primary Buttons per Row */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openClientMode(client.uid, "board")}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#14110f] hover:bg-[#ee4412] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                        View Board
                      </button>
                      <button
                        type="button"
                        onClick={() => openClientMode(client.uid, "details")}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-[#fbf8f3] hover:bg-[#f3ede4] px-4 py-2 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal
                          className="w-3.5 h-3.5 text-[#6b635b]"
                          aria-hidden="true"
                        />
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : panelMode === "board" ? (
        /* ───────── MODE 2: SIMPLE FULL-WIDTH BOARD VIEW ───────── */
        (() => {
          const activeProject =
            activeProjects.find((p) => p.id === selectedProjectId) ??
            activeProjects[0] ??
            null;

          return (
            <div className="space-y-3 min-w-0">
              {/* Minimal 1-Line Board Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={backToClientsList}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3 py-1.5 text-xs font-semibold text-[#14110f] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Clients
                  </button>

                  <div className="flex items-center gap-2 min-w-0">
                    <ClientLogoAvatar
                      clientUid={activeClient.uid}
                      name={activeClient.name}
                      logoKey={activeClient.logoKey}
                      logoUrl={activeClient.logoUrl}
                      sizeClass="h-7 w-7"
                    />
                    {activeProjects.length > 1 ? (
                      <div className="flex items-center gap-1 overflow-x-auto">
                        {activeProjects.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedProjectId(p.id);
                              onViewStateChange?.({
                                clientUid: activeClient.uid,
                                projectId: p.id,
                                view: "board",
                              });
                            }}
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                              p.id === activeProject?.id
                                ? "bg-[#14110f] text-white"
                                : "bg-white border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
                            }`}
                          >
                            {p.title}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-sm font-bold text-[#14110f] truncate">
                        {activeProject?.title || activeClient.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeProject && (
                    <div className="relative">
                      <select
                        aria-label="Project status"
                        value={activeProject.status}
                        onChange={(e) =>
                          handleProjectStatus(
                            activeProject.id,
                            e.target.value as ClientProjectStatus
                          )
                        }
                        className="appearance-none rounded-full border border-[#e8e0d4] bg-white pl-3 pr-7 py-1.5 text-[11px] font-semibold text-[#14110f] cursor-pointer focus:border-[#ee4412] focus:outline-none"
                      >
                        {ALL_PROJECT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {PROJECT_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none w-3 h-3 text-[#6b635b] absolute right-2 top-1/2 -translate-y-1/2" />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => openClientMode(activeClient.uid, "details")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3 py-1.5 text-xs font-semibold text-[#14110f] cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#6b635b]" />
                    Details
                    {(unreadByClient[activeClient.uid] || 0) > 0 && (
                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ee4412] px-1 text-[9.5px] font-bold text-white leading-none">
                        {unreadByClient[activeClient.uid]}
                      </span>
                    )}
                  </button>

                  {activeProject && (
                    <button
                      type="button"
                      onClick={() => setTaskCreateTrigger((n) => n + 1)}
                      className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-xs shadow-[#ee4412]/20 inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Task
                    </button>
                  )}
                </div>
              </div>

              {activeProject ? (
                <div className="rounded-3xl bg-white border border-[#e8e0d4] p-3 sm:p-4 shadow-2xs min-w-0">
                  <ProjectBoard
                    projectId={activeProject.id}
                    projectTitle={activeProject.title}
                    clientUid={activeClient.uid}
                    role="admin"
                    currentUserUid={auth?.currentUser?.uid || "admin"}
                    currentUserName={
                      auth?.currentUser?.displayName || "Antech Team"
                    }
                    compact
                    createTrigger={taskCreateTrigger}
                    columnHeightClass="min-h-[calc(100vh-175px)]"
                  />
                </div>
              ) : (
                <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
                  <p className="text-sm font-semibold text-[#14110f]">
                    No projects assigned to {activeClient.name} yet
                  </p>
                  <button
                    type="button"
                    onClick={openAddProjectModal}
                    className="bg-[#ee4412] hover:bg-[#d63a0b] mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    Assign First Project
                  </button>
                </div>
              )}
            </div>
          );
        })()
      ) : (
        /* ───────── MODE 3: 2-SECTION CLIENT DETAILS (Left: Company Profile | Right: Tabbed Workspace) ───────── */
        (() => {
          const activeProject =
            activeProjects.find((p) => p.id === selectedProjectId) ??
            activeProjects[0] ??
            null;
          const activeDetailTab =
            projectView === "board" ? "details" : projectView;

          const doneMilestones = activeProject
            ? activeProject.milestones.filter((m) => m.done).length
            : 0;
          const totalMilestones = activeProject
            ? activeProject.milestones.length
            : 0;

          const DETAIL_TABS = [
            {
              id: "details" as const,
              label: "Overview",
              icon: CheckCircle2,
              meta:
                totalMilestones > 0
                  ? `${doneMilestones}/${totalMilestones}`
                  : undefined,
            },
            {
              id: "files" as const,
              label: "Documents",
              icon: FileText,
            },
            {
              id: "chat" as const,
              label: "Chat",
              icon: MessageSquare,
              badge:
                activeProject && activeDetailTab !== "chat"
                  ? unreadByProject[activeProject.id] || 0
                  : 0,
            },
            {
              id: "billing" as const,
              label: "Invoices",
              icon: Receipt,
            },
            {
              id: "vault" as const,
              label: "Credentials",
              icon: KeyRound,
              meta:
                vaultItems.filter((v) => v.clientUid === activeClient.uid)
                  .length > 0
                  ? String(
                      vaultItems.filter((v) => v.clientUid === activeClient.uid)
                        .length
                    )
                  : undefined,
            },
          ];

          return (
            <div className="space-y-3.5 min-w-0">
              {/* Top Navigation Breadcrumb Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={backToClientsList}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3.5 py-1.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Clients
                </button>

                <button
                  type="button"
                  onClick={() => openClientMode(activeClient.uid, "board")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#14110f] hover:bg-[#ee4412] px-4 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer shadow-xs"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  View Task Board
                </button>
              </div>

              {resetMessage && (
                <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">
                  {resetMessage}
                </p>
              )}

              {logoError && (
                <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2">
                  {logoError}
                </p>
              )}

              {/* ───────── 2-SECTION SPLIT GRID ───────── */}
              <div className="grid lg:grid-cols-12 gap-4 items-start min-w-0">
                {/* LEFT SECTION: COMPANY PROFILE CARD */}
                <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 rounded-3xl bg-white border border-[#e8e0d4] overflow-hidden shadow-[0_14px_38px_-24px_rgba(20,17,15,0.22)]">
                  {/* Dark Studio Cover Header (Compact) */}
                  <div className="relative h-16 bg-[#14110f] overflow-hidden">
                    <div className="bg-grid-dark absolute inset-0 opacity-60" />
                    <div className="absolute -top-6 -right-6 h-20 w-20 rounded-full bg-[#ee4412]/40 blur-2xl" />

                    <div className="relative z-10 flex items-center justify-between px-3.5 pt-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase backdrop-blur-sm ${
                          activeClient.status === "active"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                            : "bg-white/15 text-white/80 border border-white/20"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            activeClient.status === "active"
                              ? "bg-emerald-400"
                              : "bg-white/60"
                          }`}
                        />
                        {activeClient.status}
                      </span>

                      <button
                        type="button"
                        onClick={() => openEditProfileDrawer(activeClient)}
                        title="Edit company profile"
                        aria-label="Edit company profile"
                        className="rounded-full bg-white/12 hover:bg-white/25 border border-white/15 p-1.5 text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Profile Body (Compact — All Actions Above Fold) */}
                  <div className="px-4 pb-4">
                    {/* Overlapping Editable Company Logo + Status Selector */}
                    <div className="flex items-end justify-between gap-2 -mt-7 relative z-10">
                      <div className="rounded-2xl ring-4 ring-white shadow-sm">
                        <ClientLogoAvatar
                          clientUid={activeClient.uid}
                          name={activeClient.company || activeClient.name}
                          logoKey={activeClient.logoKey}
                          logoUrl={activeClient.logoUrl}
                          sizeClass="h-14 w-14"
                          editable
                          onError={(msg) => {
                            setLogoError(msg);
                            setTimeout(() => setLogoError(""), 5000);
                          }}
                        />
                      </div>

                      <div className="relative mb-0.5">
                        <select
                          aria-label="Account status"
                          value={activeClient.status}
                          onChange={(e) =>
                            handleClientStatus(
                              activeClient.uid,
                              e.target.value as ClientStatus
                            )
                          }
                          className="appearance-none rounded-full border border-[#e8e0d4] bg-[#fbf8f3] pl-2.5 pr-6 py-1 text-[10.5px] font-semibold text-[#14110f] cursor-pointer focus:border-[#ee4412] focus:outline-none"
                        >
                          <option value="active">Active</option>
                          <option value="paused">Paused</option>
                          <option value="archived">Archived</option>
                        </select>
                        <ChevronDown className="pointer-events-none w-3 h-3 text-[#6b635b] absolute right-2 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <div className="mt-3">
                      <h3 className="text-lg font-extrabold tracking-tight text-[#14110f] leading-tight truncate">
                        {activeClient.company || activeClient.name}
                      </h3>
                      <p className="text-xs text-[#6b635b] mt-0.5">
                        {activeClient.company
                          ? activeClient.name
                          : "Primary Contact"}
                        {activeClient.city ? ` · ${activeClient.city}` : ""}
                      </p>
                    </div>

                    {/* Clean Compact Pill Stats */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f3ede4] px-2.5 py-1 text-[#14110f]">
                        <Briefcase className="w-3 h-3 text-[#6b635b]" />
                        {activeProjects.length}{" "}
                        {activeProjects.length === 1 ? "Project" : "Projects"}
                      </span>
                      {totalMilestones > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ffece4] px-2.5 py-1 text-[#c73509]">
                          <CheckCircle2 className="w-3 h-3" />
                          {doneMilestones}/{totalMilestones} Done
                        </span>
                      )}
                    </div>

                    {/* Contact Info Rows */}
                    <div className="mt-3.5 space-y-2 pt-3.5 border-t border-[#f0e9df] text-xs">
                      <a
                        href={`mailto:${activeClient.email}`}
                        className="flex items-center gap-2.5 text-[#3f3934] hover:text-[#ee4412] transition-colors min-w-0"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f3ede4] text-[#6b635b]">
                          <Mail className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate font-medium">
                          {activeClient.email}
                        </span>
                      </a>

                      {activeClient.phone && (
                        <a
                          href={`tel:${activeClient.phone}`}
                          className="flex items-center gap-2.5 text-[#3f3934] hover:text-[#ee4412] transition-colors"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f3ede4] text-[#6b635b]">
                            <Phone className="w-3.5 h-3.5" />
                          </span>
                          <span className="font-medium">
                            {activeClient.phone}
                          </span>
                        </a>
                      )}

                      {activeClient.city && (
                        <div className="flex items-center gap-2.5 text-[#3f3934]">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ffece4] text-[#ee4412]">
                            <MapPin className="w-3.5 h-3.5" />
                          </span>
                          <span className="font-medium">
                            {activeClient.city}
                          </span>
                        </div>
                      )}

                      <a
                        href="/client"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 text-[#3f3934] hover:text-[#ee4412] transition-colors"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f3ede4] text-[#6b635b]">
                          <Globe className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-medium inline-flex items-center gap-1">
                          Client Portal
                          <ExternalLink className="w-3 h-3 text-[#9a9189]" />
                        </span>
                      </a>
                    </div>

                    {/* Compact Action Buttons Grid (All Visible Above Fold) */}
                    <div className="mt-4 pt-3.5 border-t border-[#f0e9df] space-y-2">
                      <div
                        className={`grid gap-2 ${
                          activeClient.phone ? "grid-cols-2" : "grid-cols-1"
                        }`}
                      >
                        {activeClient.phone && (
                          <a
                            href={buildWhatsAppLink(
                              activeClient.phone,
                              `Hi ${activeClient.name}, you can track your project updates anytime at ${getPortalUrl()} using your registered email (${activeClient.email}).`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14110f] hover:bg-[#2a2420] py-2 text-[11.5px] font-semibold text-white transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                            WhatsApp
                          </a>
                        )}

                        <button
                          type="button"
                          disabled={resetting}
                          onClick={() =>
                            handleSendPasswordReset(activeClient.email)
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] hover:bg-[#f3ede4] py-2 text-[11.5px] font-semibold text-[#14110f] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {resetting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <KeyRound className="w-3.5 h-3.5 text-[#ee4412]" />
                          )}
                          Reset Pass
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteClient(activeClient)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-medium text-[#9a9189] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remove Client
                      </button>
                    </div>
                  </div>
                </aside>

                {/* RIGHT SECTION: TABBED PROJECT & DOCUMENTS WORKSPACE */}
                <section className="lg:col-span-8 xl:col-span-9 min-w-0">
                  {activeProjects.length === 0 ? (
                    <div className="rounded-3xl bg-white border border-[#e8e0d4] p-14 text-center shadow-2xs">
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffece4] text-[#ee4412]">
                        <FolderPlus className="w-6 h-6" />
                      </span>
                      <p className="mt-4 text-base font-bold text-[#14110f]">
                        No projects assigned yet
                      </p>
                      <p className="mt-1 text-xs text-[#6b635b] max-w-sm mx-auto">
                        Assign a project to unlock milestones, shared documents
                        vault, live chat, and the sprint board for{" "}
                        {activeClient.company || activeClient.name}.
                      </p>
                      <button
                        type="button"
                        onClick={openAddProjectModal}
                        className="bg-[#ee4412] hover:bg-[#d63a0b] mt-5 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white cursor-pointer shadow-sm shadow-[#ee4412]/20"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                        Assign First Project
                      </button>
                    </div>
                  ) : (
                    activeProject && (
                      <div className="rounded-3xl bg-white border border-[#e8e0d4] p-5 sm:p-6 space-y-5 min-w-0 shadow-[0_14px_38px_-24px_rgba(20,17,15,0.18)]">
                        {/* Project Title & Controls Row */}
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-2 min-w-0">
                            {activeProjects.length > 1 ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {activeProjects.map((p) => (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedProjectId(p.id);
                                      onViewStateChange?.({
                                        clientUid: activeClient.uid,
                                        projectId: p.id,
                                        view: activeDetailTab,
                                      });
                                    }}
                                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                      p.id === activeProject.id
                                        ? "bg-[#14110f] text-white"
                                        : "bg-[#f3ede4] text-[#6b635b] hover:text-[#14110f]"
                                    }`}
                                  >
                                    {p.title}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={openAddProjectModal}
                                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#d5cbc0] hover:border-[#ee4412] px-2.5 py-1 text-[11px] font-semibold text-[#6b635b] hover:text-[#ee4412] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  New
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2.5">
                                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#14110f]">
                                  {activeProject.title}
                                </h2>
                                <button
                                  type="button"
                                  onClick={openAddProjectModal}
                                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#d5cbc0] hover:border-[#ee4412] px-2.5 py-0.5 text-[11px] font-semibold text-[#6b635b] hover:text-[#ee4412] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  New Project
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="relative">
                              <select
                                aria-label="Project status"
                                value={activeProject.status}
                                onChange={(e) =>
                                  handleProjectStatus(
                                    activeProject.id,
                                    e.target.value as ClientProjectStatus
                                  )
                                }
                                className="appearance-none rounded-full border border-[#e8e0d4] bg-[#fbf8f3] pl-3.5 pr-8 py-1.5 text-xs font-semibold text-[#14110f] cursor-pointer focus:border-[#ee4412] focus:outline-none"
                              >
                                {ALL_PROJECT_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {PROJECT_STATUS_META[st].label}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-2.5 top-1/2 -translate-y-1/2" />
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                openEditProjectModal(activeProject)
                              }
                              aria-label="Edit project"
                              className="rounded-full p-2 border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f] hover:bg-[#f3ede4] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteProject(activeProject.id)
                              }
                              aria-label="Delete project"
                              className="rounded-full p-2 border border-[#e8e0d4] text-[#6b635b] hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Animated Tab Bar */}
                        <div className="border-b border-[#efe9df] pb-3.5">
                          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-[#f3ede4] p-1 border border-[#e8e0d4]">
                            {DETAIL_TABS.map((tab) => {
                              const Icon = tab.icon;
                              const isActive = activeDetailTab === tab.id;
                              const badge = "badge" in tab ? tab.badge ?? 0 : 0;
                              const meta = "meta" in tab ? tab.meta : undefined;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => switchView(tab.id)}
                                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                    isActive
                                      ? "text-white"
                                      : "text-[#6b635b] hover:text-[#14110f]"
                                  }`}
                                >
                                  {isActive && (
                                    <motion.span
                                      layoutId="clientDetailsTabPill"
                                      transition={{
                                        type: "spring",
                                        stiffness: 440,
                                        damping: 34,
                                      }}
                                      className="absolute inset-0 rounded-xl bg-[#14110f] shadow-xs"
                                    />
                                  )}
                                  <span className="relative z-10 inline-flex items-center gap-1.5">
                                    <Icon
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                    {tab.label}
                                    {meta && (
                                      <span
                                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                                          isActive
                                            ? "bg-white/18 text-white"
                                            : "bg-white text-[#6b635b]"
                                        }`}
                                      >
                                        {meta}
                                      </span>
                                    )}
                                    {badge > 0 && (
                                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ee4412] px-1 text-[9.5px] font-bold text-white leading-none">
                                        {badge > 9 ? "9+" : badge}
                                      </span>
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Animated Tab Content */}
                        <AnimatePresence mode="wait">
                          {activeDetailTab === "files" ? (
                            <motion.div
                              key={`detail-files-${activeProject.id}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                            >
                              <ProjectFilesPanel
                                projectId={activeProject.id}
                                clientUid={activeClient.uid}
                                role="admin"
                                currentUserUid={
                                  auth?.currentUser?.uid || "admin"
                                }
                                currentUserName={
                                  auth?.currentUser?.displayName ||
                                  "Antech Team"
                                }
                              />
                            </motion.div>
                          ) : activeDetailTab === "billing" ? (
                            <motion.div
                              key={`detail-billing-${activeProject.id}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                            >
                              <BillingPanel
                                client={activeClient}
                                project={activeProject}
                              />
                            </motion.div>
                          ) : activeDetailTab === "vault" ? (
                            <motion.div
                              key={`detail-vault-${activeClient.uid}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                            >
                              <VaultPanel
                                items={vaultItems}
                                clients={clients}
                                clientProjects={clientProjects}
                                scopedClient={activeClient}
                                scopedProject={activeProject}
                                permissionError={vaultPermError}
                                onOpenSettings={onOpenSettings}
                              />
                            </motion.div>
                          ) : activeDetailTab === "chat" ? (
                            <motion.div
                              key={`detail-chat-${activeProject.id}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                            >
                              <ProjectChatPanel
                                projectId={activeProject.id}
                                clientUid={activeClient.uid}
                                role="admin"
                                currentUserUid={
                                  auth?.currentUser?.uid || "admin"
                                }
                                currentUserName={
                                  auth?.currentUser?.displayName ||
                                  "Antech Team"
                                }
                                heightClass="h-[calc(100vh-300px)] min-h-[420px]"
                              />
                            </motion.div>
                          ) : (
                            <motion.div
                              key={`detail-overview-${activeProject.id}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                              className="space-y-5"
                            >
                              {/* Sleek 3-Column Bento Info Row */}
                              <div className="grid sm:grid-cols-3 gap-3">
                                <div className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] p-4 flex items-center gap-3">
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#e8e0d4] text-[#14110f]">
                                    <Briefcase className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a9189]">
                                      Service
                                    </div>
                                    <div className="text-sm font-bold text-[#14110f] truncate">
                                      {activeProject.serviceType}
                                    </div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    openEditProjectModal(activeProject)
                                  }
                                  className="text-left rounded-2xl bg-[#fbf8f3] hover:bg-[#f3ede4] border border-[#ece4d8] p-4 flex items-center gap-3 transition-colors cursor-pointer"
                                >
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#e8e0d4] text-[#ee4412]">
                                    <Calendar className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a9189]">
                                      Target Launch
                                    </div>
                                    <div
                                      className={`text-sm font-bold truncate ${
                                        activeProject.targetDate
                                          ? "text-[#14110f]"
                                          : "text-[#ee4412]"
                                      }`}
                                    >
                                      {activeProject.targetDate || "Set date →"}
                                    </div>
                                  </div>
                                </button>

                                {activeProject.liveUrl ? (
                                  <a
                                    href={activeProject.liveUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-2xl bg-[#fbf8f3] hover:bg-[#f3ede4] border border-[#ece4d8] p-4 flex items-center gap-3 transition-colors"
                                  >
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#e8e0d4] text-emerald-600">
                                      <Globe className="w-4 h-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a9189]">
                                        Staging / Live
                                      </div>
                                      <div className="text-sm font-bold text-[#ee4412] inline-flex items-center gap-1 truncate">
                                        Open Link
                                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                                      </div>
                                    </div>
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openEditProjectModal(activeProject)
                                    }
                                    className="text-left rounded-2xl bg-[#fbf8f3] hover:bg-[#f3ede4] border border-[#ece4d8] p-4 flex items-center gap-3 transition-colors cursor-pointer"
                                  >
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#e8e0d4] text-[#6b635b]">
                                      <Globe className="w-4 h-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a9189]">
                                        Staging / Live
                                      </div>
                                      <div className="text-sm font-bold text-[#ee4412]">
                                        Add link →
                                      </div>
                                    </div>
                                  </button>
                                )}
                              </div>

                              {/* Scope Summary */}
                              {activeProject.summary && (
                                <div className="rounded-2xl border border-[#ece4d8] bg-[#fbf8f3]/50 px-4 py-3.5">
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a9189] mb-1">
                                    Scope Summary
                                  </div>
                                  <p className="text-sm text-[#3f3934] leading-relaxed">
                                    {activeProject.summary}
                                  </p>
                                </div>
                              )}

                              {/* Sleek Numbered Milestones Grid */}
                              {activeProject.milestones.length > 0 && (
                                <div>
                                  <div className="flex items-center justify-between mb-2.5">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189]">
                                      Project Milestones
                                    </span>
                                    <span className="text-xs font-semibold text-[#6b635b]">
                                      {doneMilestones} / {totalMilestones}{" "}
                                      completed
                                    </span>
                                  </div>
                                  <div className="grid sm:grid-cols-2 gap-2.5">
                                    {activeProject.milestones.map((m, idx) => (
                                      <button
                                        key={m.id}
                                        type="button"
                                        onClick={() =>
                                          handleToggleMilestone(
                                            activeProject,
                                            m.id
                                          )
                                        }
                                        className={`group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all cursor-pointer ${
                                          m.done
                                            ? "bg-emerald-50/75 border-emerald-200 text-emerald-900"
                                            : "bg-white border-[#e8e0d4] hover:border-[#ee4412]/50 hover:shadow-[0_8px_20px_-14px_rgba(238,68,18,0.35)] text-[#14110f]"
                                        }`}
                                      >
                                        <span className="flex items-center gap-3 min-w-0">
                                          <span
                                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold transition-colors ${
                                              m.done
                                                ? "bg-emerald-600 text-white"
                                                : "bg-[#f3ede4] text-[#6b635b] group-hover:bg-[#ffece4] group-hover:text-[#ee4412]"
                                            }`}
                                          >
                                            {m.done ? (
                                              <Check className="w-3.5 h-3.5" />
                                            ) : (
                                              String(idx + 1).padStart(2, "0")
                                            )}
                                          </span>
                                          <span
                                            className={`text-[13px] font-bold truncate ${
                                              m.done
                                                ? "line-through opacity-75"
                                                : ""
                                            }`}
                                          >
                                            {m.title}
                                          </span>
                                        </span>

                                        <span
                                          className={`text-[10.5px] font-semibold shrink-0 ${
                                            m.done
                                              ? "text-emerald-700"
                                              : "text-[#9a9189] group-hover:text-[#ee4412]"
                                          }`}
                                        >
                                          {m.done ? "Done" : "Mark done"}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Quick Workspace Shortcuts */}
                              <div className="grid sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#f0e9df]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openClientMode(activeClient.uid, "board")
                                  }
                                  className="group rounded-2xl bg-[#14110f] hover:bg-[#ee4412] text-white px-4 py-3 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                                >
                                  <span className="flex items-center gap-2 text-xs font-semibold">
                                    <LayoutGrid className="w-4 h-4 text-[#d4ff3a] group-hover:text-white" />
                                    Task Board
                                  </span>
                                  <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:opacity-100" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => switchView("files")}
                                  className="group rounded-2xl bg-[#fbf8f3] hover:bg-[#f3ede4] border border-[#e8e0d4] text-[#14110f] px-4 py-3 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                                >
                                  <span className="flex items-center gap-2 text-xs font-semibold">
                                    <FileText className="w-4 h-4 text-[#ee4412]" />
                                    Documents Vault
                                  </span>
                                  <ArrowUpRight className="w-4 h-4 text-[#9a9189] group-hover:text-[#14110f]" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => switchView("chat")}
                                  className="group rounded-2xl bg-[#fbf8f3] hover:bg-[#f3ede4] border border-[#e8e0d4] text-[#14110f] px-4 py-3 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                                >
                                  <span className="flex items-center gap-2 text-xs font-semibold">
                                    <MessageSquare className="w-4 h-4 text-[#ee4412]" />
                                    Project Chat
                                    {(unreadByProject[activeProject.id] || 0) >
                                      0 && (
                                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ee4412] px-1 text-[9.5px] font-bold text-white leading-none">
                                        {unreadByProject[activeProject.id]}
                                      </span>
                                    )}
                                  </span>
                                  <ArrowUpRight className="w-4 h-4 text-[#9a9189] group-hover:text-[#14110f]" />
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  )}
                </section>
              </div>
            </div>
          );
        })()
      )}

      {/* Drawer 1: Create New Client + Login Credentials */}
      <SideDrawer
        open={clientModalOpen}
        onClose={() => {
          setClientModalOpen(false);
          setSourceEnquiryId(null);
        }}
        title={
          sourceEnquiryId
            ? "Convert Lead to Client"
            : "Create Client & Login Credentials"
        }
        subtitle="Provisions a live client portal login without signing you out."
        badge={
          sourceEnquiryId ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
              <CheckCircle2 className="w-3 h-3" /> Converting from Leads CRM
            </span>
          ) : undefined
        }
        widthClass="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setClientModalOpen(false);
                setSourceEnquiryId(null);
              }}
              className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-5 py-2.5 text-xs font-semibold text-[#6b635b] hover:text-[#14110f] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-client-form"
              disabled={creatingClient}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {creatingClient && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              )}
              Create Client &amp; Creds
            </button>
          </div>
        }
      >
        <form
          id="create-client-form"
          onSubmit={handleCreateClient}
          className="space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Client Name *
              </label>
              <input
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Rahul Sharma"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Company / Brand
              </label>
              <input
                value={cCompany}
                onChange={(e) => setCCompany(e.target.value)}
                placeholder="Apex Logistics"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Phone / WhatsApp
              </label>
              <input
                type="tel"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                City
              </label>
              <input
                value={cCity}
                onChange={(e) => setCCity(e.target.value)}
                placeholder="Nagpur, Pune..."
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
          </div>

          {/* Login Credentials Block */}
          <div className="rounded-2xl bg-[#fbf8f3] border border-[#e8e0d4] p-4 space-y-3.5">
            <div className="text-xs font-bold text-[#14110f] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#ee4412]" />
              Client Portal Login Credentials
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Login Email *
              </label>
              <input
                required
                type="email"
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
                placeholder="client@company.com"
                className="w-full rounded-xl border border-[#e8e0d4] bg-white px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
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
                    className="w-full rounded-xl border border-[#e8e0d4] bg-white pl-3.5 pr-9 py-2.5 text-sm font-mono text-[#14110f] focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b635b] hover:text-[#14110f] cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3.5 py-2.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Generate
                </button>
              </div>
            </div>
          </div>

          {/* Optional First Project */}
          <div className="pt-1 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189]">
              Optional First Project
            </div>
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Project Title
                </label>
                <input
                  value={firstProjTitle}
                  onChange={(e) => setFirstProjTitle(e.target.value)}
                  placeholder="e.g. Custom CRM Dashboard"
                  className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Service Type
                </label>
                <div className="relative">
                  <select
                    value={firstProjService}
                    onChange={(e) => setFirstProjService(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-3.5 pr-9 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors cursor-pointer"
                  >
                    {SERVICE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none w-4 h-4 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>

          {clientError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {clientError}
            </div>
          )}
        </form>
      </SideDrawer>

      {/* Drawer 2: One-Time Credentials Copy & Share Sheet */}
      <SideDrawer
        open={Boolean(createdCreds)}
        onClose={() => setCreatedCreds(null)}
        title={createdCreds ? `Share Login With ${createdCreds.name}` : "Share Login"}
        subtitle="Copy or send these credentials now — for security, passwords are never stored in plain text."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
            ● Account Created
          </span>
        }
        widthClass="max-w-md"
        footer={
          createdCreds ? (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-4 text-xs font-semibold text-white cursor-pointer"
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
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#14110f] hover:bg-[#2a2420] py-2.5 px-4 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                  Send on WhatsApp
                </a>
              )}
            </div>
          ) : undefined
        }
      >
        {createdCreds && (
          <pre className="rounded-2xl bg-[#14110f] text-white/95 p-5 text-xs font-mono whitespace-pre-wrap leading-relaxed">
            {formatCredentialsText(
              createdCreds.name,
              createdCreds.email,
              createdCreds.password
            )}
          </pre>
        )}
      </SideDrawer>

      {/* Drawer 3: Add / Edit Client Project */}
      <SideDrawer
        open={Boolean(projectModalOpen && activeClient)}
        onClose={() => setProjectModalOpen(false)}
        title={editingProjectId ? "Edit Client Project" : "Assign New Project"}
        subtitle={activeClient ? `Client: ${activeClient.name}` : undefined}
        widthClass="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setProjectModalOpen(false)}
              className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-5 py-2.5 text-xs font-semibold text-[#6b635b] hover:text-[#14110f] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="client-project-form"
              disabled={savingProject}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {savingProject && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              )}
              {editingProjectId ? "Save Project" : "Assign Project"}
            </button>
          </div>
        }
      >
        <form
          id="client-project-form"
          onSubmit={handleSaveProject}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Project Title *
            </label>
            <input
              required
              value={pForm.title}
              onChange={(e) => setPForm({ ...pForm, title: e.target.value })}
              placeholder="E-commerce Web App & Admin"
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Service Type
              </label>
              <div className="relative">
                <select
                  value={pForm.serviceType}
                  onChange={(e) =>
                    setPForm({ ...pForm, serviceType: e.target.value })
                  }
                  className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-3.5 pr-9 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors cursor-pointer"
                >
                  {SERVICE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none w-4 h-4 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Status
              </label>
              <div className="relative">
                <select
                  value={pForm.status}
                  onChange={(e) =>
                    setPForm({
                      ...pForm,
                      status: e.target.value as ClientProjectStatus,
                    })
                  }
                  className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-3.5 pr-9 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors cursor-pointer"
                >
                  {ALL_PROJECT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {PROJECT_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none w-4 h-4 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Target Launch Date
              </label>
              <input
                value={pForm.targetDate}
                onChange={(e) =>
                  setPForm({ ...pForm, targetDate: e.target.value })
                }
                placeholder="e.g. 15 Jan 2027"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Staging / Live URL
              </label>
              <input
                type="url"
                value={pForm.liveUrl}
                onChange={(e) =>
                  setPForm({ ...pForm, liveUrl: e.target.value })
                }
                placeholder="https://staging.example.com"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Summary / Notes for Client
            </label>
            <textarea
              rows={3}
              value={pForm.summary}
              onChange={(e) => setPForm({ ...pForm, summary: e.target.value })}
              placeholder="Scope overview visible inside the client portal..."
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Milestones (one per line)
            </label>
            <textarea
              rows={5}
              value={pForm.milestonesText}
              onChange={(e) =>
                setPForm({ ...pForm, milestonesText: e.target.value })
              }
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-xs font-mono text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors resize-none"
            />
          </div>

          {projectError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {projectError}
            </div>
          )}
        </form>
      </SideDrawer>

      {/* Drawer 4: Edit Company / Client Profile */}
      <SideDrawer
        open={Boolean(editProfileOpen && activeClient)}
        onClose={() => setEditProfileOpen(false)}
        title="Edit Company Profile"
        subtitle={activeClient ? activeClient.email : undefined}
        widthClass="max-w-md"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setEditProfileOpen(false)}
              className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-5 py-2.5 text-xs font-semibold text-[#6b635b] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-client-profile-form"
              disabled={savingProfile}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {savingProfile && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              )}
              Save Profile
            </button>
          </div>
        }
      >
        <form
          id="edit-client-profile-form"
          onSubmit={handleSaveProfile}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Company / Brand Name
            </label>
            <input
              value={epCompany}
              onChange={(e) => setEpCompany(e.target.value)}
              placeholder="Freshbunch"
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Primary Contact Name *
            </label>
            <input
              required
              value={epName}
              onChange={(e) => setEpName(e.target.value)}
              placeholder="Harshit"
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Phone / WhatsApp
            </label>
            <input
              type="tel"
              value={epPhone}
              onChange={(e) => setEpPhone(e.target.value)}
              placeholder="+91 98XXX XXXXX"
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              City
            </label>
            <input
              value={epCity}
              onChange={(e) => setEpCity(e.target.value)}
              placeholder="Nagpur"
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15"
            />
          </div>

          {profileError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {profileError}
            </div>
          )}
        </form>
      </SideDrawer>
    </div>
  );
}

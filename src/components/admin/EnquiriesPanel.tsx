"use client";

import { useState, type FormEvent } from "react";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Search,
  Mail,
  MessageCircle,
  Phone,
  Trash2,
  MapPin,
  Clock,
  Save,
  Check,
  Inbox,
  Plus,
  Pencil,
  Building2,
  UserRound,
  Calendar,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ChevronDown,
  Globe,
  Store,
  Users,
  PhoneCall,
} from "lucide-react";
import { SideDrawer } from "./SideDrawer";
import { db } from "@/lib/firebase";
import type {
  EnquiryRecord,
  EnquiryStatus,
  EnquirySource,
} from "@/types/admin";

const STATUS_META: Record<
  EnquiryStatus,
  { label: string; pillClass: string }
> = {
  new: {
    label: "New",
    pillClass: "bg-[#ee4412] text-white",
  },
  contacted: {
    label: "Contacted",
    pillClass: "bg-[#14110f] text-white",
  },
  proposal: {
    label: "Proposal Sent",
    pillClass: "bg-amber-100 text-amber-900 border border-amber-200",
  },
  won: {
    label: "Won",
    pillClass: "bg-emerald-100 text-emerald-900 border border-emerald-200",
  },
  closed: {
    label: "Closed",
    pillClass: "bg-[#e8e0d4] text-[#6b635b]",
  },
};

const ALL_STATUSES: EnquiryStatus[] = [
  "new",
  "contacted",
  "proposal",
  "won",
  "closed",
];

const SOURCE_META: Record<
  EnquirySource,
  { label: string; icon: typeof Globe; className: string }
> = {
  website: {
    label: "Website",
    icon: Globe,
    className: "bg-[#f3ede4] text-[#3f3934] border border-[#e8e0d4]",
  },
  offline: {
    label: "Offline",
    icon: Store,
    className: "bg-orange-50 text-[#c9380d] border border-orange-200",
  },
  referral: {
    label: "Referral",
    icon: Users,
    className: "bg-indigo-50 text-indigo-800 border border-indigo-200",
  },
  whatsapp: {
    label: "WhatsApp",
    icon: MessageCircle,
    className: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  },
  call: {
    label: "Call",
    icon: PhoneCall,
    className: "bg-sky-50 text-sky-800 border border-sky-200",
  },
};

const ALL_SOURCES: EnquirySource[] = [
  "offline",
  "referral",
  "whatsapp",
  "call",
  "website",
];

const PROJECT_TYPE_OPTIONS = [
  "Web Development",
  "App Development",
  "AI Automation",
  "WordPress Development",
  "TuitionOS Subscription",
  "Other",
];

type SourceFilter = "all" | "website" | "offline";

interface LeadFormState {
  company: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  source: EnquirySource;
  projectType: string;
  status: EnquiryStatus;
  followUpDate: string;
  notes: string;
  message: string;
}

const EMPTY_LEAD_FORM: LeadFormState = {
  company: "",
  name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  source: "offline",
  projectType: PROJECT_TYPE_OPTIONS[0],
  status: "new",
  followUpDate: "",
  notes: "",
  message: "",
};

function formatRelativeDate(date: Date | null): string {
  if (!date) return "Just now";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFollowUpLabel(dateStr?: string): {
  label: string;
  tone: "overdue" | "today" | "upcoming";
} | null {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round(
    (parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  const formatted = parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
  if (diffDays < 0) return { label: `Overdue · ${formatted}`, tone: "overdue" };
  if (diffDays === 0) return { label: "Follow-up today", tone: "today" };
  return { label: `Follow-up · ${formatted}`, tone: "upcoming" };
}

function buildWhatsAppUrl(
  phone: string,
  name: string,
  service: string,
  company?: string
): string {
  const digits = phone.replace(/[^\d]/g, "");
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  const regarding = company
    ? `${service} for ${company}`
    : service;
  const text = encodeURIComponent(
    `Hi ${name}, this is Antech Digital regarding ${regarding}. When is a good time for a quick call?`
  );
  return `https://wa.me/${formatted}?text=${text}`;
}

function buildTelUrl(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

export function EnquiriesPanel({
  enquiries,
  onConvertToClient,
}: {
  enquiries: EnquiryRecord[];
  onConvertToClient?: (lead: EnquiryRecord) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | "all">("all");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    enquiries[0]?.id ?? null
  );
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [followUpDraft, setFollowUpDraft] = useState<Record<string, string>>(
    {}
  );
  const [savedId, setSavedId] = useState<string | null>(null);

  // Add / Edit Lead Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [form, setForm] = useState<LeadFormState>(EMPTY_LEAD_FORM);
  const [savingLead, setSavingLead] = useState(false);
  const [leadError, setLeadError] = useState("");

  const websiteCount = enquiries.filter(
    (e) => (e.source ?? "website") === "website"
  ).length;
  const offlineCount = enquiries.length - websiteCount;

  const filtered = enquiries.filter((item) => {
    const src = item.source ?? "website";
    const matchesSource =
      sourceFilter === "all" ||
      (sourceFilter === "website" ? src === "website" : src !== "website");
    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (item.company ?? "").toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      (item.address ?? "").toLowerCase().includes(q) ||
      item.phone.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q) ||
      item.projectType.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q) ||
      item.notes.toLowerCase().includes(q);
    return matchesSource && matchesStatus && matchesSearch;
  });

  const activeItem =
    filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  function openAddLeadDrawer() {
    setEditingLeadId(null);
    setForm(EMPTY_LEAD_FORM);
    setLeadError("");
    setDrawerOpen(true);
  }

  function openEditLeadDrawer(lead: EnquiryRecord) {
    setEditingLeadId(lead.id);
    setForm({
      company: lead.company ?? "",
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      address: lead.address ?? "",
      city: lead.city,
      source: lead.source ?? "website",
      projectType: lead.projectType || PROJECT_TYPE_OPTIONS[0],
      status: lead.status,
      followUpDate: lead.followUpDate ?? "",
      notes: lead.notes,
      message: lead.message,
    });
    setLeadError("");
    setDrawerOpen(true);
  }

  async function handleSaveLead(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    if (!form.name.trim()) {
      setLeadError("Owner / Contact name is required.");
      return;
    }

    setSavingLead(true);
    setLeadError("");

    const payload = {
      company: form.company.trim(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      // Always persist email & message as strings to satisfy live security rules
      email: form.email.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      source: form.source,
      projectType: form.projectType.trim() || PROJECT_TYPE_OPTIONS[0],
      status: form.status,
      followUpDate: form.followUpDate.trim(),
      notes: form.notes.trim(),
      message: form.message.trim(),
    };

    try {
      if (editingLeadId) {
        await updateDoc(doc(db, "enquiries", editingLeadId), payload);
        setNotesDraft((prev) => {
          const next = { ...prev };
          delete next[editingLeadId];
          return next;
        });
        setFollowUpDraft((prev) => {
          const next = { ...prev };
          delete next[editingLeadId];
          return next;
        });
      } else {
        const ref = await addDoc(collection(db, "enquiries"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setSelectedId(ref.id);
      }
      setDrawerOpen(false);
    } catch (err) {
      setLeadError(
        err instanceof Error ? err.message : "Could not save lead."
      );
    } finally {
      setSavingLead(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: EnquiryStatus) {
    if (!db) return;
    await updateDoc(doc(db, "enquiries", id), { status: nextStatus });
  }

  async function handleSaveNotes(item: EnquiryRecord) {
    if (!db) return;
    const nextNotes = notesDraft[item.id] ?? item.notes;
    const nextFollowUp = followUpDraft[item.id] ?? item.followUpDate ?? "";
    await updateDoc(doc(db, "enquiries", item.id), {
      notes: nextNotes,
      followUpDate: nextFollowUp,
    });
    setSavedId(item.id);
    setTimeout(() => setSavedId(null), 1800);
  }

  async function handleDelete(id: string) {
    if (!db) return;
    if (!window.confirm("Delete this lead permanently?")) return;
    await deleteDoc(doc(db, "enquiries", id));
    if (selectedId === id) setSelectedId(null);
  }

  const fieldClass =
    "w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors";

  return (
    <div className="space-y-4">
      {/* Top Action Bar: Search + Source Filter + Add Lead */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="w-4 h-4 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search business, owner, phone, address..."
              className="w-full rounded-full border border-[#e8e0d4] bg-white pl-10 pr-4 py-2 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
            />
          </div>

          {/* Source Filter Pills */}
          <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e8e0d4] p-1">
            {(
              [
                { id: "all", label: `All (${enquiries.length})` },
                { id: "website", label: `Website (${websiteCount})` },
                { id: "offline", label: `Offline / Manual (${offlineCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceFilter(opt.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  sourceFilter === opt.id
                    ? "bg-[#14110f] text-white"
                    : "text-[#6b635b] hover:text-[#14110f]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openAddLeadDrawer}
          className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Lead
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            statusFilter === "all"
              ? "bg-[#14110f] text-white"
              : "bg-white border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
          }`}
        >
          All Statuses ({enquiries.length})
        </button>
        {ALL_STATUSES.map((st) => {
          const count = enquiries.filter((e) => e.status === st).length;
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#ee4412] text-white"
                  : "bg-white border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
              }`}
            >
              {STATUS_META[st].label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
          <Inbox className="w-9 h-9 text-[#9a9189] mx-auto" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#14110f]">
            No leads found
          </p>
          <p className="mt-1 text-xs text-[#6b635b]">
            Website enquiries appear here live, or add offline coaching &amp; referral prospects manually.
          </p>
          <button
            type="button"
            onClick={openAddLeadDrawer}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#ee4412] hover:bg-[#d63a0b] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add First Lead
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left Lead List */}
          <div className="lg:col-span-5 space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
            {filtered.map((item) => {
              const isSelected = activeItem?.id === item.id;
              const srcMeta = SOURCE_META[item.source ?? "website"];
              const SrcIcon = srcMeta.icon;
              const followUp = formatFollowUpLabel(item.followUpDate);
              const primaryTitle = item.company?.trim() || item.name;
              const previewText = item.notes?.trim() || item.message?.trim();

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left rounded-2xl p-4 transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-white border-[#ee4412] shadow-sm"
                      : "bg-white/80 border-[#e8e0d4] hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#14110f] truncate">
                        {primaryTitle}
                      </div>
                      <div className="text-xs text-[#6b635b] truncate mt-0.5">
                        {item.company?.trim() ? `${item.name} • ` : ""}
                        {item.projectType}
                        {item.city ? ` • ${item.city}` : ""}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        STATUS_META[item.status]?.pillClass ??
                        STATUS_META.new.pillClass
                      }`}
                    >
                      {STATUS_META[item.status]?.label ?? "New"}
                    </span>
                  </div>

                  {/* Badges Row */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${srcMeta.className}`}
                    >
                      <SrcIcon className="w-2.5 h-2.5" aria-hidden="true" />
                      {srcMeta.label}
                    </span>

                    {item.convertedClientUid && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                        <CheckCircle2 className="w-2.5 h-2.5" aria-hidden="true" />
                        Converted
                      </span>
                    )}

                    {followUp && !item.convertedClientUid && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          followUp.tone === "overdue"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : followUp.tone === "today"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-[#f3ede4] text-[#6b635b]"
                        }`}
                      >
                        <Calendar className="w-2.5 h-2.5" aria-hidden="true" />
                        {followUp.label}
                      </span>
                    )}
                  </div>

                  {previewText && (
                    <p className="mt-2 text-xs text-[#3f3934] line-clamp-2 leading-relaxed">
                      {previewText}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#9a9189]">
                    <span className="truncate">
                      {item.phone || item.email || item.address || "No contact info"}
                    </span>
                    <span className="shrink-0">
                      {formatRelativeDate(item.createdAt)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detail View */}
          {activeItem && (() => {
            const srcMeta = SOURCE_META[activeItem.source ?? "website"];
            const SrcIcon = srcMeta.icon;
            const followUp = formatFollowUpLabel(activeItem.followUpDate);
            const primaryTitle = activeItem.company?.trim() || activeItem.name;

            return (
              <div className="lg:col-span-7 rounded-3xl bg-white border border-[#e8e0d4] p-6 space-y-5 shadow-2xs">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#efe9df] pb-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-[#14110f]">
                        {primaryTitle}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${srcMeta.className}`}
                      >
                        <SrcIcon className="w-3 h-3" aria-hidden="true" />
                        {srcMeta.label}
                      </span>
                      <span className="rounded-full bg-[#f3ede4] border border-[#e8e0d4] px-2.5 py-0.5 text-[11px] font-semibold text-[#14110f]">
                        {activeItem.projectType}
                      </span>
                      {activeItem.convertedClientUid && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Converted
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[#6b635b]">
                      {activeItem.company?.trim() && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#14110f]">
                          <UserRound className="w-3 h-3 text-[#ee4412]" />
                          {activeItem.name}
                        </span>
                      )}
                      {activeItem.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-[#9a9189]" />
                          {activeItem.phone}
                        </span>
                      )}
                      {activeItem.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-[#9a9189]" />
                          {activeItem.email}
                        </span>
                      )}
                      {activeItem.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#ee4412]" />
                          {activeItem.city}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRelativeDate(activeItem.createdAt)}
                      </span>
                    </div>

                    {followUp && !activeItem.convertedClientUid && (
                      <div className="mt-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            followUp.tone === "overdue"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : followUp.tone === "today"
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-[#f3ede4] text-[#3f3934]"
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                          {followUp.label}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="relative">
                      <select
                        aria-label="Update lead status"
                        value={activeItem.status}
                        onChange={(e) =>
                          handleStatusChange(
                            activeItem.id,
                            e.target.value as EnquiryStatus
                          )
                        }
                        className="appearance-none rounded-full border border-[#e8e0d4] bg-[#f3ede4] pl-3.5 pr-8 py-1.5 text-xs font-semibold text-[#14110f] focus:border-[#ee4412] focus:outline-none cursor-pointer"
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-2.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditLeadDrawer(activeItem)}
                      aria-label="Edit lead"
                      title="Edit lead details"
                      className="rounded-full p-2 border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f] hover:bg-[#f3ede4] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(activeItem.id)}
                      aria-label="Delete lead"
                      title="Delete lead"
                      className="rounded-full p-2 border border-[#e8e0d4] text-[#6b635b] hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Quick Actions + 1-Click Convert to Client */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {activeItem.convertedClientUid ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 px-4 py-2 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Converted to Client
                    </span>
                  ) : (
                    onConvertToClient && (
                      <button
                        type="button"
                        onClick={() => onConvertToClient(activeItem)}
                        className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        Convert to Client
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}

                  {activeItem.phone && (
                    <a
                      href={buildTelUrl(activeItem.phone)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-[#fbf8f3] hover:bg-[#f3ede4] px-4 py-2 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#ee4412]" />
                      Call
                    </a>
                  )}

                  {activeItem.phone && (
                    <a
                      href={buildWhatsAppUrl(
                        activeItem.phone,
                        activeItem.name,
                        activeItem.projectType,
                        activeItem.company
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#14110f] hover:bg-[#2a2420] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                      WhatsApp
                    </a>
                  )}

                  {activeItem.email && (
                    <a
                      href={`mailto:${activeItem.email}?subject=${encodeURIComponent(
                        `Re: Your ${activeItem.projectType} Enquiry — Antech Digital`
                      )}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-4 py-2 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#6b635b]" />
                      Email
                    </a>
                  )}
                </div>

                {/* Address Block (if provided) */}
                {activeItem.address && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189] mb-1.5">
                      Business Address / Area
                    </div>
                    <div className="rounded-2xl bg-[#fbf8f3] border border-[#e8e0d4] px-4 py-3 text-sm text-[#14110f] flex items-start gap-2.5">
                      <Building2 className="w-4 h-4 text-[#ee4412] mt-0.5 shrink-0" />
                      <span>
                        {activeItem.address}
                        {activeItem.city &&
                        !activeItem.address
                          .toLowerCase()
                          .includes(activeItem.city.toLowerCase())
                          ? `, ${activeItem.city}`
                          : ""}
                      </span>
                    </div>
                  </div>
                )}

                {/* Project Brief / Requirements */}
                {activeItem.message && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189] mb-1.5">
                      Requirements / Project Brief
                    </div>
                    <div className="rounded-2xl bg-[#f3ede4] p-4 text-sm text-[#14110f] leading-relaxed whitespace-pre-wrap">
                      {activeItem.message}
                    </div>
                  </div>
                )}

                {/* Follow-Up Note & Next Follow-Up Date */}
                <div className="pt-3 border-t border-[#efe9df] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="admin-notes"
                      className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189]"
                    >
                      Follow-Up / Meeting Notes
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSaveNotes(activeItem)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#fbf8f3] border border-[#e8e0d4] hover:border-[#ee4412] px-3 py-1 text-xs font-semibold text-[#ee4412] transition-colors cursor-pointer"
                    >
                      {savedId === activeItem.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Saved
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" /> Save Follow-Up
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <textarea
                        id="admin-notes"
                        rows={3}
                        value={notesDraft[activeItem.id] ?? activeItem.notes}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({
                            ...prev,
                            [activeItem.id]: e.target.value,
                          }))
                        }
                        placeholder="e.g. Meeting pending, visited academy, demo requested..."
                        className="w-full rounded-2xl border border-[#e8e0d4] bg-[#f3ede4] px-4 py-3 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none resize-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="admin-followup-date"
                        className="block text-[11px] font-medium text-[#6b635b] mb-1.5"
                      >
                        Next Follow-Up Date
                      </label>
                      <input
                        id="admin-followup-date"
                        type="date"
                        value={
                          followUpDraft[activeItem.id] ??
                          activeItem.followUpDate ??
                          ""
                        }
                        onChange={(e) =>
                          setFollowUpDraft((prev) => ({
                            ...prev,
                            [activeItem.id]: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3 py-2.5 text-xs font-medium text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
                      />
                      <p className="mt-1.5 text-[10.5px] text-[#9a9189] leading-relaxed">
                        Highlights automatically if overdue or due today.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Add / Edit Lead SideDrawer */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingLeadId ? "Edit Lead Details" : "Add New Lead"}
        subtitle={
          editingLeadId
            ? "Update prospect info, address, status, or follow-up note."
            : "Log an offline coaching class, referral, WhatsApp, or call prospect."
        }
        widthClass="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-5 py-2.5 text-xs font-semibold text-[#6b635b] hover:text-[#14110f] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="lead-crm-form"
              disabled={savingLead}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {savingLead && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingLeadId ? "Save Changes" : "Add Lead"}
            </button>
          </div>
        }
      >
        <form
          id="lead-crm-form"
          onSubmit={handleSaveLead}
          className="space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Business / Academy Name
              </label>
              <input
                value={form.company}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, company: e.target.value }))
                }
                placeholder="e.g. Apex Science Classes"
                className={fieldClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Owner / Contact Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. Rajesh Verma"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Mobile / WhatsApp
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="+91 98XXX XXXXX"
                className={fieldClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Email <span className="text-[#9a9189]">(optional)</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="owner@academy.com"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Address / Area
              </label>
              <input
                value={form.address}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="e.g. Manish Nagar, Near Square"
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                City
              </label>
              <input
                value={form.city}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, city: e.target.value }))
                }
                placeholder="Nagpur"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Lead Source
              </label>
              <div className="relative">
                <select
                  value={form.source}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      source: e.target.value as EnquirySource,
                    }))
                  }
                  className={`${fieldClass} appearance-none pr-9 cursor-pointer`}
                >
                  {ALL_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {SOURCE_META[src].label}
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
                Project Type / Plan
              </label>
              <div className="relative">
                <select
                  value={
                    PROJECT_TYPE_OPTIONS.includes(form.projectType)
                      ? form.projectType
                      : "Other"
                  }
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      projectType: e.target.value,
                    }))
                  }
                  className={`${fieldClass} appearance-none pr-9 cursor-pointer`}
                >
                  {PROJECT_TYPE_OPTIONS.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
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
                Status
              </label>
              <div className="relative">
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      status: e.target.value as EnquiryStatus,
                    }))
                  }
                  className={`${fieldClass} appearance-none pr-9 cursor-pointer`}
                >
                  {ALL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {STATUS_META[st].label}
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
                Next Follow-Up Date
              </label>
              <input
                type="date"
                value={form.followUpDate}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    followUpDate: e.target.value,
                  }))
                }
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Follow-Up / Meeting Note
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="e.g. Meeting pending, ask for brochure next Tuesday"
              className={`${fieldClass} resize-none`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Requirement / Message{" "}
              <span className="text-[#9a9189]">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, message: e.target.value }))
              }
              placeholder="Notes about what the prospect wants built..."
              className={`${fieldClass} resize-none`}
            />
          </div>

          {leadError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {leadError}
            </div>
          )}
        </form>
      </SideDrawer>
    </div>
  );
}

"use client";

import { useState } from "react";
import { doc, updateDoc, deleteDoc } from "firebase/firestore";
import {
  Search,
  Mail,
  MessageCircle,
  Trash2,
  MapPin,
  Clock,
  Save,
  Check,
  Inbox,
} from "lucide-react";
import { db } from "@/lib/firebase";
import type { EnquiryRecord, EnquiryStatus } from "@/types/admin";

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

function formatRelativeDate(date: Date | null): string {
  if (!date) return "Just now";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildWhatsAppUrl(phone: string, name: string, service: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(
    `Hi ${name}, thanks for reaching out to Antech Digital regarding ${service}. When is a good time for a quick call?`
  );
  return `https://wa.me/${formatted}?text=${text}`;
}

export function EnquiriesPanel({ enquiries }: { enquiries: EnquiryRecord[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    enquiries[0]?.id ?? null
  );
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  const filtered = enquiries.filter((item) => {
    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q) ||
      item.projectType.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const activeItem =
    filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  async function handleStatusChange(id: string, nextStatus: EnquiryStatus) {
    if (!db) return;
    await updateDoc(doc(db, "enquiries", id), { status: nextStatus });
  }

  async function handleSaveNotes(item: EnquiryRecord) {
    if (!db) return;
    const nextNotes = notesDraft[item.id] ?? item.notes;
    await updateDoc(doc(db, "enquiries", item.id), { notes: nextNotes });
    setSavedId(item.id);
    setTimeout(() => setSavedId(null), 1800);
  }

  async function handleDelete(id: string) {
    if (!db) return;
    if (!window.confirm("Delete this enquiry permanently?")) return;
    await deleteDoc(doc(db, "enquiries", id));
    if (selectedId === id) setSelectedId(null);
  }

  return (
    <div className="space-y-5">
      {/* Search + Status Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, city, service..."
            className="w-full rounded-full border border-[#e8e0d4] bg-white pl-10 pr-4 py-2 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
          />
        </div>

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
            All ({enquiries.length})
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
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
          <Inbox className="w-9 h-9 text-[#9a9189] mx-auto" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#14110f]">
            No enquiries found
          </p>
          <p className="mt-1 text-xs text-[#6b635b]">
            New leads submitted on your landing page will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left List */}
          <div className="lg:col-span-5 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
            {filtered.map((item) => {
              const isSelected = activeItem?.id === item.id;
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
                        {item.name}
                      </div>
                      <div className="text-xs text-[#6b635b] truncate">
                        {item.projectType}
                        {item.city ? ` • ${item.city}` : ""}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        STATUS_META[item.status]?.pillClass ?? STATUS_META.new.pillClass
                      }`}
                    >
                      {STATUS_META[item.status]?.label ?? "New"}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#3f3934] line-clamp-2 leading-relaxed">
                    {item.message}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#9a9189]">
                    <span className="truncate">{item.email}</span>
                    <span className="shrink-0">
                      {formatRelativeDate(item.createdAt)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detail View */}
          {activeItem && (
            <div className="lg:col-span-7 rounded-3xl bg-white border border-[#e8e0d4] p-6 space-y-5 shadow-2xs">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#efe9df] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-[#14110f]">
                      {activeItem.name}
                    </h3>
                    <span className="rounded-full bg-[#f3ede4] border border-[#e8e0d4] px-2.5 py-0.5 text-[11px] font-semibold text-[#14110f]">
                      {activeItem.projectType}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#6b635b]">
                    <span>{activeItem.email}</span>
                    {activeItem.phone && <span>• {activeItem.phone}</span>}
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
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Update enquiry status"
                    value={activeItem.status}
                    onChange={(e) =>
                      handleStatusChange(
                        activeItem.id,
                        e.target.value as EnquiryStatus
                      )
                    }
                    className="rounded-full border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-1.5 text-xs font-semibold text-[#14110f] focus:border-[#ee4412] focus:outline-none cursor-pointer"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_META[st].label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleDelete(activeItem.id)}
                    aria-label="Delete enquiry"
                    className="rounded-full p-2 border border-[#e8e0d4] text-[#6b635b] hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Project Brief */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189] mb-2">
                  Project Brief
                </div>
                <div className="rounded-2xl bg-[#f3ede4] p-4 text-sm text-[#14110f] leading-relaxed whitespace-pre-wrap">
                  {activeItem.message}
                </div>
              </div>

              {/* Quick Reply Buttons */}
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={`mailto:${activeItem.email}?subject=${encodeURIComponent(
                    `Re: Your ${activeItem.projectType} Enquiry — Antech Digital`
                  )}`}
                  className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Reply via Email
                </a>

                {activeItem.phone && (
                  <a
                    href={buildWhatsAppUrl(
                      activeItem.phone,
                      activeItem.name,
                      activeItem.projectType
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#14110f] hover:bg-[#2a2420] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                    WhatsApp Lead
                  </a>
                )}
              </div>

              {/* Private Admin Notes */}
              <div className="pt-2 border-t border-[#efe9df]">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="admin-notes"
                    className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189]"
                  >
                    Internal Team Notes
                  </label>
                  <button
                    type="button"
                    onClick={() => handleSaveNotes(activeItem)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#ee4412] hover:underline cursor-pointer"
                  >
                    {savedId === activeItem.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Saved
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" /> Save Notes
                      </>
                    )}
                  </button>
                </div>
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
                  placeholder="Add call notes, quote sent, follow-up date..."
                  className="w-full rounded-2xl border border-[#e8e0d4] bg-[#f3ede4] px-4 py-3 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none resize-none"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

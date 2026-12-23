"use client";

import { useState, useMemo, type FormEvent } from "react";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Plus,
  Search,
  Globe,
  KeyRound,
  Mail,
  Users,
  Server,
  Copy,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  Pencil,
  Trash2,
  Calendar,
  AlertTriangle,
  ShieldAlert,
  Loader2,
  ChevronDown,
  Lock,
  Building2,
} from "lucide-react";
import { SideDrawer } from "./SideDrawer";
import { formatDisplayDate, formatMoney } from "@/lib/invoice-utils";
import { db } from "@/lib/firebase";
import type {
  ClientProject,
  ClientRecord,
  VaultItemType,
  VaultRecord,
} from "@/types/admin";

const VAULT_TYPE_META: Record<
  VaultItemType,
  {
    label: string;
    shortLabel: string;
    icon: typeof Globe;
    pillClass: string;
    placeholderLabel: string;
  }
> = {
  url: {
    label: "Link / URL",
    shortLabel: "URLs",
    icon: Globe,
    pillClass: "bg-blue-50 text-blue-800 border border-blue-200",
    placeholderLabel: "e.g. Admin Panel, Staging, GitHub Repo",
  },
  login: {
    label: "Login / Credentials",
    shortLabel: "Logins",
    icon: KeyRound,
    pillClass: "bg-[#ffece4] text-[#c73509] border border-[#f8c9b8]",
    placeholderLabel: "e.g. WordPress Admin, Firebase, Vercel",
  },
  email: {
    label: "Business Email (Zoho)",
    shortLabel: "Emails",
    icon: Mail,
    pillClass: "bg-indigo-50 text-indigo-800 border border-indigo-200",
    placeholderLabel: "e.g. info@clientdomain.com (Zoho)",
  },
  tester: {
    label: "Play Store Testers",
    shortLabel: "Testers",
    icon: Users,
    pillClass: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    placeholderLabel: "e.g. Android Closed Testing Group",
  },
  domain: {
    label: "Domain / Hosting Expiry",
    shortLabel: "Domains",
    icon: Server,
    pillClass: "bg-amber-50 text-amber-900 border border-amber-200",
    placeholderLabel: "e.g. antechdigital.com / VPS Hosting",
  },
};

const ALL_TYPES: VaultItemType[] = [
  "url",
  "login",
  "email",
  "domain",
  "tester",
];

function getExpiryMeta(expiryDate: string, nowMs: number): {
  status: "expired" | "soon" | "ok";
  daysLeft: number;
  label: string;
  pillClass: string;
} | null {
  if (!expiryDate) return null;
  const parsed = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date(nowMs);
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const daysLeft = Math.round(
    (parsed.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (daysLeft < 0) {
    const ago = Math.abs(daysLeft);
    return {
      status: "expired",
      daysLeft,
      label: `Expired ${ago}d ago`,
      pillClass: "bg-rose-50 text-rose-700 border border-rose-200",
    };
  }
  if (daysLeft === 0) {
    return {
      status: "soon",
      daysLeft: 0,
      label: "Expires today",
      pillClass: "bg-rose-50 text-rose-700 border border-rose-200",
    };
  }
  if (daysLeft <= 30) {
    return {
      status: "soon",
      daysLeft,
      label: `Expires in ${daysLeft}d`,
      pillClass: "bg-amber-50 text-amber-900 border border-amber-200",
    };
  }
  return {
    status: "ok",
    daysLeft,
    label: `Valid · ${formatDisplayDate(expiryDate)}`,
    pillClass: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  };
}

function parseTesterEmails(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

interface VaultFormState {
  clientUid: string;
  projectId: string;
  type: VaultItemType;
  label: string;
  url: string;
  username: string;
  secret: string;
  testers: string;
  provider: string;
  expiryDate: string;
  renewalCost: string;
  notes: string;
}

export function VaultPanel({
  items,
  clients,
  clientProjects,
  scopedClient,
  scopedProject,
  scopedProduct,
  permissionError = false,
  onOpenSettings,
}: {
  items: VaultRecord[];
  clients: ClientRecord[];
  clientProjects: ClientProject[];
  scopedClient?: ClientRecord | null;
  scopedProject?: ClientProject | null;
  scopedProduct?: { id: string; name: string } | null;
  permissionError?: boolean;
  onOpenSettings?: () => void;
}) {
  const productScopeKey = scopedProduct ? `product:${scopedProduct.id}` : null;
  const isScoped = Boolean(scopedClient || scopedProduct);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<VaultItemType | "all">("all");
  const [clientFilter, setClientFilter] = useState<string>("all"); // "all" | "internal" | clientUid
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [nowMs] = useState(() => Date.now());

  // Add / Edit Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showFormSecret, setShowFormSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState<VaultFormState>({
    clientUid: scopedClient?.uid ?? "",
    projectId: scopedProject?.id ?? "",
    type: "url",
    label: "",
    url: "",
    username: "",
    secret: "",
    testers: "",
    provider: "",
    expiryDate: "",
    renewalCost: "",
    notes: "",
  });

  const scopedItems = useMemo(() => {
    if (scopedClient) {
      return items.filter((it) => it.clientUid === scopedClient.uid);
    }
    if (productScopeKey) {
      return items.filter((it) => it.clientUid === productScopeKey);
    }
    return items;
  }, [items, scopedClient, productScopeKey]);

  const expiringSoonCount = useMemo(
    () =>
      scopedItems.filter((it) => {
        const meta = getExpiryMeta(it.expiryDate, nowMs);
        return meta && (meta.status === "expired" || meta.status === "soon");
      }).length,
    [scopedItems, nowMs]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedItems
      .filter((it) => {
        if (!isScoped && clientFilter !== "all") {
          if (clientFilter === "internal" && it.clientUid !== "") return false;
          if (clientFilter !== "internal" && it.clientUid !== clientFilter) {
            return false;
          }
        }
        if (typeFilter !== "all" && it.type !== typeFilter) return false;
        if (!q) return true;
        return (
          it.label.toLowerCase().includes(q) ||
          it.clientName.toLowerCase().includes(q) ||
          (it.projectTitle ?? "").toLowerCase().includes(q) ||
          it.url.toLowerCase().includes(q) ||
          it.username.toLowerCase().includes(q) ||
          it.provider.toLowerCase().includes(q) ||
          it.testers.toLowerCase().includes(q) ||
          it.notes.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Surface expiring / expired domains first
        const aExp = getExpiryMeta(a.expiryDate, nowMs);
        const bExp = getExpiryMeta(b.expiryDate, nowMs);
        const aUrg = aExp?.status === "expired" ? 0 : aExp?.status === "soon" ? 1 : 2;
        const bUrg = bExp?.status === "expired" ? 0 : bExp?.status === "soon" ? 1 : 2;
        if (aUrg !== bUrg) return aUrg - bUrg;
        return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
      });
  }, [scopedItems, isScoped, clientFilter, typeFilter, search, nowMs]);

  const formClientProjects = useMemo(() => {
    const uid = scopedClient?.uid ?? form.clientUid;
    return uid ? clientProjects.filter((p) => p.clientUid === uid) : [];
  }, [scopedClient, form.clientUid, clientProjects]);

  function handleCopy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  }

  function openAddDrawer(defaultType: VaultItemType = "url") {
    setEditingId(null);
    setShowFormSecret(false);
    setFormError("");
    setForm({
      clientUid: scopedClient?.uid ?? productScopeKey ?? "",
      projectId: scopedProject?.id ?? "",
      type: defaultType,
      label: "",
      url: "",
      username: "",
      secret: "",
      testers: "",
      provider: "",
      expiryDate: "",
      renewalCost: "",
      notes: "",
    });
    setDrawerOpen(true);
  }

  function openEditDrawer(item: VaultRecord) {
    setEditingId(item.id);
    setShowFormSecret(false);
    setFormError("");
    setForm({
      clientUid: item.clientUid,
      projectId: item.projectId ?? "",
      type: item.type,
      label: item.label,
      url: item.url,
      username: item.username,
      secret: item.secret,
      testers: item.testers,
      provider: item.provider,
      expiryDate: item.expiryDate,
      renewalCost:
        item.renewalCost && item.renewalCost > 0
          ? String(item.renewalCost)
          : "",
      notes: item.notes,
    });
    setDrawerOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    if (!form.label.trim()) {
      setFormError("Please enter a title / label for this item.");
      return;
    }

    setSaving(true);
    setFormError("");

    const resolvedUid = scopedClient?.uid ?? productScopeKey ?? form.clientUid;
    const matchedClient = clients.find((c) => c.uid === resolvedUid) ?? null;
    const matchedProject =
      clientProjects.find((p) => p.id === form.projectId) ?? null;

    const costNum = Number(form.renewalCost);
    const payload = {
      clientUid: resolvedUid || "",
      clientName: scopedProduct
        ? scopedProduct.name
        : matchedClient
        ? matchedClient.company || matchedClient.name
        : "ANtech Digital (Internal)",
      projectId: matchedProject ? matchedProject.id : "",
      projectTitle: matchedProject ? matchedProject.title : "",
      type: form.type,
      label: form.label.trim(),
      url: form.url.trim(),
      username: form.username.trim(),
      secret: form.secret,
      testers: form.testers.trim(),
      provider: form.provider.trim(),
      expiryDate: form.expiryDate.trim(),
      renewalCost: Number.isFinite(costNum) && costNum > 0 ? costNum : 0,
      notes: form.notes.trim(),
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, "vaultItems", editingId), payload);
      } else {
        await addDoc(collection(db, "vaultItems"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setDrawerOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save item.";
      if (msg.toLowerCase().includes("permission")) {
        setFormError(
          "Publish the updated security rules from Admin → Settings to enable Credentials Vault."
        );
      } else {
        setFormError(msg);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: VaultRecord) {
    if (!db) return;
    if (!window.confirm(`Delete "${item.label}" from Credentials Vault?`)) {
      return;
    }
    try {
      await deleteDoc(doc(db, "vaultItems", item.id));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not delete item.";
      alert(
        msg.toLowerCase().includes("permission")
          ? "Publish the updated security rules from Admin → Settings to enable Credentials Vault."
          : msg
      );
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors";

  return (
    <div className={isScoped ? "space-y-4 min-w-0" : "space-y-5 min-w-0"}>
      {/* Permission Banner */}
      {permissionError && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold">Security rules update required.</strong>{" "}
              Publish the updated security rules from Admin → Settings to enable
              the Credentials &amp; Links Vault.
            </div>
          </div>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-full bg-amber-900 text-white hover:bg-amber-950 px-3.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Open Settings →
            </button>
          )}
        </div>
      )}

      {/* Global Mode KPI Row */}
      {!isScoped && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="relative overflow-hidden rounded-3xl bg-[#14110f] text-white p-5 border border-[#14110f]">
            <div className="bg-grid-dark absolute inset-0 opacity-45" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white/65">
                  Saved Entries
                </span>
                <Lock className="w-3.5 h-3.5 text-[#ff7a1a]" />
              </div>
              <div className="mt-2 text-3xl font-extrabold tracking-tight">
                {scopedItems.length}
              </div>
              <div className="mt-1 text-[11px] text-white/55">
                Admin-only encrypted access
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-5 border border-[#e8e0d4]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6b635b]">
                Expiring / Expired
              </span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                  expiringSoonCount > 0
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div
              className={`mt-2 text-3xl font-extrabold tracking-tight ${
                expiringSoonCount > 0 ? "text-rose-700" : "text-[#14110f]"
              }`}
            >
              {expiringSoonCount}
            </div>
            <div className="mt-1 text-[11px] text-[#6b635b]">
              Within 30 days or past due
            </div>
          </div>

          <div className="rounded-3xl bg-white p-5 border border-[#e8e0d4]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6b635b]">
                Links &amp; Logins
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Globe className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2 text-3xl font-extrabold tracking-tight text-[#14110f]">
              {
                scopedItems.filter(
                  (i) => i.type === "url" || i.type === "login" || i.type === "email"
                ).length
              }
            </div>
            <div className="mt-1 text-[11px] text-[#6b635b]">
              URLs, admins &amp; Zoho mails
            </div>
          </div>

          <div className="rounded-3xl bg-white p-5 border border-[#e8e0d4]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6b635b]">
                Play Store Testers
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Users className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2 text-3xl font-extrabold tracking-tight text-[#14110f]">
              {scopedItems
                .filter((i) => i.type === "tester")
                .reduce((s, i) => s + parseTesterEmails(i.testers).length, 0)}
            </div>
            <div className="mt-1 text-[11px] text-[#6b635b]">
              Emails saved across lists
            </div>
          </div>
        </div>
      )}

      {/* Search + Client Filter + Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search
              className="w-3.5 h-3.5 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search URL, login, provider..."
              className="w-full rounded-full border border-[#e8e0d4] bg-white pl-9 pr-3.5 py-2 text-xs text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
            />
          </div>

          {!isScoped && (
            <div className="relative">
              <select
                aria-label="Filter vault by client"
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                className="appearance-none rounded-full border border-[#e8e0d4] bg-white pl-3.5 pr-8 py-2 text-xs font-semibold text-[#14110f] focus:border-[#ee4412] focus:outline-none cursor-pointer"
              >
                <option value="all">All Clients &amp; Internal</option>
                <option value="internal">ANtech Digital (Internal)</option>
                {clients.map((c) => (
                  <option key={c.uid} value={c.uid}>
                    {c.company || c.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            openAddDrawer(typeFilter === "all" ? "login" : typeFilter)
          }
          className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Credential / Link
        </button>
      </div>

      {/* Type Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setTypeFilter("all")}
          className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            typeFilter === "all"
              ? "bg-[#14110f] text-white"
              : "bg-white border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
          }`}
        >
          All ({scopedItems.length})
        </button>
        {ALL_TYPES.map((t) => {
          const count = scopedItems.filter((i) => i.type === t).length;
          const active = typeFilter === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#ee4412] text-white"
                  : "bg-white border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
              }`}
            >
              {VAULT_TYPE_META[t].shortLabel} ({count})
            </button>
          );
        })}
      </div>

      {/* Expiring Alert inside Scoped Client View */}
      {isScoped && expiringSoonCount > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>{expiringSoonCount}</strong> domain/hosting{" "}
            {expiringSoonCount === 1 ? "item is" : "items are"} expired or
            expiring within 30 days.
          </span>
        </div>
      )}

      {/* Items List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#dfd5c6] bg-[#fbf8f3]/70 p-10 text-center">
          <KeyRound className="w-8 h-8 text-[#9a9189] mx-auto" />
          <p className="mt-2.5 text-sm font-bold text-[#14110f]">
            No saved links or credentials yet
          </p>
          <p className="mt-1 text-xs text-[#6b635b] max-w-sm mx-auto">
            Store admin/staging URLs, GitHub repos, Zoho emails, Play Store
            tester lists, and domain/hosting expiry dates — strictly admin-only.
          </p>
          <button
            type="button"
            onClick={() => openAddDrawer("login")}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#14110f] hover:bg-[#ee4412] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add First Entry
          </button>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredItems.map((item) => {
            const meta = VAULT_TYPE_META[item.type];
            const Icon = meta.icon;
            const expiry = getExpiryMeta(item.expiryDate, nowMs);
            const isRevealed = Boolean(revealedIds[item.id]);
            const testerEmails =
              item.type === "tester" ? parseTesterEmails(item.testers) : [];
            const href = normalizeUrl(item.url);

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-[#e8e0d4] p-4 space-y-3 hover:border-[#c9bfb0] transition-colors shadow-2xs"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.pillClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-[#14110f] truncate">
                        {item.label}
                      </h4>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#6b635b]">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${meta.pillClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                        {!isScoped && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#f3ede4] px-2 py-0.5 font-semibold text-[#3f3934]">
                            <Building2 className="w-2.5 h-2.5 text-[#ee4412]" />
                            {item.clientName}
                          </span>
                        )}
                        {item.provider && <span>· {item.provider}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(item)}
                      aria-label="Edit entry"
                      className="rounded-full p-1.5 text-[#6b635b] hover:text-[#14110f] hover:bg-[#f3ede4] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      aria-label="Delete entry"
                      className="rounded-full p-1.5 text-[#6b635b] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expiry Badge */}
                {expiry && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${expiry.pillClass}`}
                    >
                      <Calendar className="w-3 h-3" />
                      {expiry.label}
                    </span>
                    {item.renewalCost && item.renewalCost > 0 ? (
                      <span className="text-[11px] font-semibold text-[#6b635b]">
                        Renewal:{" "}
                        <strong className="text-[#14110f]">
                          {formatMoney(item.renewalCost, "INR")}
                        </strong>
                      </span>
                    ) : null}
                  </div>
                )}

                {/* Fields */}
                <div className="space-y-2 text-xs">
                  {href && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#fbf8f3] border border-[#ece4d8] px-3 py-2">
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#ee4412] hover:underline font-medium truncate inline-flex items-center gap-1"
                      >
                        <span className="truncate">{item.url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(href, `url-${item.id}`)}
                        className="shrink-0 text-[#6b635b] hover:text-[#14110f] cursor-pointer"
                        title="Copy URL"
                      >
                        {copiedKey === `url-${item.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}

                  {item.username && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#fbf8f3] border border-[#ece4d8] px-3 py-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#9a9189] mr-2">
                          ID
                        </span>
                        <span className="font-mono text-[#14110f] break-all">
                          {item.username}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(item.username, `usr-${item.id}`)
                        }
                        className="shrink-0 text-[#6b635b] hover:text-[#14110f] cursor-pointer"
                        title="Copy username / email"
                      >
                        {copiedKey === `usr-${item.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}

                  {item.secret && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#14110f] text-white px-3 py-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 mr-2">
                          Key
                        </span>
                        <span className="font-mono break-all">
                          {isRevealed ? item.secret : "••••••••••••"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          aria-label={isRevealed ? "Hide secret" : "Reveal secret"}
                          className="text-white/65 hover:text-white cursor-pointer"
                        >
                          {isRevealed ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(item.secret, `sec-${item.id}`)
                          }
                          title="Copy password / key"
                          className="text-white/65 hover:text-white cursor-pointer"
                        >
                          {copiedKey === `sec-${item.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {item.type === "tester" && testerEmails.length > 0 && (
                    <div className="rounded-xl bg-[#fbf8f3] border border-[#ece4d8] p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-bold text-[#3f3934]">
                          {testerEmails.length} Tester{" "}
                          {testerEmails.length === 1 ? "Email" : "Emails"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              testerEmails.join(", "),
                              `tst-${item.id}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-[#14110f] hover:bg-[#ee4412] text-white px-2.5 py-1 text-[10px] font-bold transition-colors cursor-pointer"
                        >
                          {copiedKey === `tst-${item.id}` ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-emerald-400" />
                              Copied All
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5" />
                              Copy All
                            </>
                          )}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {testerEmails.slice(0, 6).map((email) => (
                          <span
                            key={email}
                            className="rounded-md bg-white border border-[#e8e0d4] px-2 py-0.5 text-[10.5px] font-mono text-[#3f3934]"
                          >
                            {email}
                          </span>
                        ))}
                        {testerEmails.length > 6 && (
                          <span className="rounded-md bg-[#e8e0d4] px-2 py-0.5 text-[10.5px] font-semibold text-[#3f3934]">
                            +{testerEmails.length - 6} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {item.notes && (
                    <p className="text-[11.5px] text-[#6b635b] leading-relaxed whitespace-pre-wrap">
                      {item.notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Vault Item SideDrawer */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={
          editingId ? "Edit Credential / Link" : "Add to Credentials Vault"
        }
        subtitle="Strictly admin-only — clients never see items stored here."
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
              form="vault-item-form"
              disabled={saving}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingId ? "Save Changes" : "Save Entry"}
            </button>
          </div>
        }
      >
        <form id="vault-item-form" onSubmit={handleSave} className="space-y-4">
          {/* Type Picker Pills */}
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Entry Type
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_TYPES.map((t) => {
                const active = form.type === t;
                const Icon = VAULT_TYPE_META[t].icon;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, type: t }))}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#14110f] text-white"
                        : "bg-[#f3ede4] border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {VAULT_TYPE_META[t].shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {!isScoped && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Client / Account
                </label>
                <div className="relative">
                  <select
                    value={form.clientUid}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        clientUid: e.target.value,
                        projectId: "",
                      }))
                    }
                    className={`${fieldClass} appearance-none pr-8 cursor-pointer`}
                  >
                    <option value="">ANtech Digital (Internal)</option>
                    {clients.map((c) => (
                      <option key={c.uid} value={c.uid}>
                        {c.company || c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Project <span className="text-[#9a9189]">(optional)</span>
                </label>
                <div className="relative">
                  <select
                    disabled={
                      !form.clientUid || formClientProjects.length === 0
                    }
                    value={form.projectId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        projectId: e.target.value,
                      }))
                    }
                    className={`${fieldClass} appearance-none pr-8 disabled:opacity-50 cursor-pointer`}
                  >
                    <option value="">General / All Projects</option>
                    {formClientProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Title / Label *
              </label>
              <input
                required
                value={form.label}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, label: e.target.value }))
                }
                placeholder={VAULT_TYPE_META[form.type].placeholderLabel}
                className={fieldClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Provider / Platform
              </label>
              <input
                value={form.provider}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, provider: e.target.value }))
                }
                placeholder="e.g. Hostinger, Zoho, GitHub, Play"
                className={fieldClass}
              />
            </div>
          </div>

          {form.type !== "tester" && (
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                URL / Link <span className="text-[#9a9189]">(optional)</span>
              </label>
              <input
                value={form.url}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, url: e.target.value }))
                }
                placeholder="https://admin.example.com"
                className={fieldClass}
              />
            </div>
          )}

          {form.type !== "tester" && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Email / Username / ID
                </label>
                <input
                  value={form.username}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, username: e.target.value }))
                  }
                  placeholder="admin@domain.com"
                  className={`${fieldClass} font-mono`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Password / Key / Secret
                </label>
                <div className="relative">
                  <input
                    type={showFormSecret ? "text" : "password"}
                    value={form.secret}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, secret: e.target.value }))
                    }
                    placeholder="Optional"
                    className={`${fieldClass} font-mono pr-9`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormSecret((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b635b] hover:text-[#14110f] cursor-pointer"
                    aria-label="Toggle secret visibility"
                  >
                    {showFormSecret ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {form.type === "tester" && (
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Tester Emails (one per line or comma-separated)
              </label>
              <textarea
                rows={5}
                value={form.testers}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, testers: e.target.value }))
                }
                placeholder={"tester1@gmail.com\ntester2@gmail.com\ntester3@gmail.com"}
                className={`${fieldClass} font-mono resize-none`}
              />
            </div>
          )}

          {(form.type === "domain" || form.type === "email" || form.type === "login") && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Expiry / Renewal Date
                </label>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, expiryDate: e.target.value }))
                  }
                  className={fieldClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Renewal Cost (₹){" "}
                  <span className="text-[#9a9189]">(optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.renewalCost}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      renewalCost: e.target.value,
                    }))
                  }
                  placeholder="e.g. 1200"
                  className={fieldClass}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Notes <span className="text-[#9a9189]">(optional)</span>
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="2FA info, DNS notes, Play Console track, recovery email..."
              className={`${fieldClass} resize-none`}
            />
          </div>

          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}
        </form>
      </SideDrawer>
    </div>
  );
}

"use client";

import { useState, useMemo, type FormEvent } from "react";
import { motion } from "framer-motion";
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
  Pencil,
  Trash2,
  Wallet,
  Calendar,
  UserRound,
  Users,
  Server,
  Megaphone,
  Laptop,
  Car,
  Building2,
  Tag,
  Receipt,
  ChevronDown,
  Loader2,
  ShieldAlert,
  Briefcase,
  X,
  TrendingDown,
} from "lucide-react";
import { SideDrawer } from "./SideDrawer";
import { formatDisplayDate, formatMoney, todayIso } from "@/lib/invoice-utils";
import { db } from "@/lib/firebase";
import type {
  ClientProject,
  ClientRecord,
  ExpenseCategory,
  ExpensePaymentMode,
  ExpenseRecord,
} from "@/types/admin";

const EASE = [0.22, 1, 0.36, 1] as const;

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  {
    label: string;
    shortLabel: string;
    icon: typeof Wallet;
    dotClass: string;
    barClass: string;
    pillClass: string;
  }
> = {
  payout: {
    label: "Salary / Payout",
    shortLabel: "Payout",
    icon: Users,
    dotClass: "bg-[#ee4412]",
    barClass: "bg-[#ee4412]",
    pillClass: "bg-[#ffece4] text-[#c73509] border border-[#f8c9b8]",
  },
  hosting: {
    label: "Domain & Hosting",
    shortLabel: "Hosting",
    icon: Server,
    dotClass: "bg-blue-600",
    barClass: "bg-blue-600",
    pillClass: "bg-blue-50 text-blue-800 border border-blue-200",
  },
  marketing: {
    label: "Marketing & Ads",
    shortLabel: "Marketing",
    icon: Megaphone,
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
    pillClass: "bg-amber-50 text-amber-900 border border-amber-200",
  },
  software: {
    label: "Software & Tools",
    shortLabel: "Software",
    icon: Laptop,
    dotClass: "bg-indigo-600",
    barClass: "bg-indigo-600",
    pillClass: "bg-indigo-50 text-indigo-800 border border-indigo-200",
  },
  travel: {
    label: "Travel & Meeting",
    shortLabel: "Travel",
    icon: Car,
    dotClass: "bg-emerald-600",
    barClass: "bg-emerald-600",
    pillClass: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  },
  office: {
    label: "Office / Misc",
    shortLabel: "Office",
    icon: Building2,
    dotClass: "bg-[#6b635b]",
    barClass: "bg-[#6b635b]",
    pillClass: "bg-[#f3ede4] text-[#3f3934] border border-[#e8e0d4]",
  },
  other: {
    label: "Other Expense",
    shortLabel: "Other",
    icon: Tag,
    dotClass: "bg-[#14110f]",
    barClass: "bg-[#14110f]",
    pillClass: "bg-[#e8e0d4] text-[#14110f] border border-[#d6ccbc]",
  },
};

const ALL_CATEGORIES: ExpenseCategory[] = [
  "payout",
  "hosting",
  "marketing",
  "software",
  "travel",
  "office",
  "other",
];

const PAYMENT_MODES: ExpensePaymentMode[] = [
  "UPI",
  "IMPS",
  "NEFT",
  "Cash",
  "Card",
  "Bank Transfer",
];

const DEFAULT_PAID_BY_SUGGESTIONS = ["Company", "Aniket", "Niteen"];

interface ExpenseFormState {
  title: string;
  category: ExpenseCategory;
  amount: string;
  paidTo: string;
  paidBy: string;
  paymentMode: ExpensePaymentMode;
  date: string;
  clientUid: string;
  projectId: string;
  reference: string;
  notes: string;
}

function getEmptyForm(): ExpenseFormState {
  return {
    title: "",
    category: "payout",
    amount: "",
    paidTo: "",
    paidBy: "Company",
    paymentMode: "UPI",
    date: todayIso(),
    clientUid: "",
    projectId: "",
    reference: "",
    notes: "",
  };
}

function getMonthKey(dateStr: string): string {
  if (!dateStr || dateStr.length < 7) return "";
  return dateStr.slice(0, 7);
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
}

export function ExpensesPanel({
  expenses,
  clients,
  clientProjects,
  permissionError = false,
  addExpenseTrigger = 0,
  onOpenSettings,
}: {
  expenses: ExpenseRecord[];
  clients: ClientRecord[];
  clientProjects: ClientProject[];
  permissionError?: boolean;
  addExpenseTrigger?: number;
  onOpenSettings?: () => void;
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">(
    "all"
  );
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [paidToFilter, setPaidToFilter] = useState<string>("all");

  // Add / Edit Expense Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ExpenseFormState>(() => getEmptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [lastAddTrigger, setLastAddTrigger] = useState(addExpenseTrigger);

  // Open Add Expense drawer when triggered from Dashboard
  if (addExpenseTrigger !== lastAddTrigger) {
    setLastAddTrigger(addExpenseTrigger);
    if (addExpenseTrigger > 0) {
      setEditingId(null);
      setForm(getEmptyForm());
      setFormError("");
      setDrawerOpen(true);
    }
  }

  const currentMonthKey = todayIso().slice(0, 7);

  // Available months for dropdown
  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonthKey]);
    for (const exp of expenses) {
      const mk = getMonthKey(exp.date);
      if (mk) set.add(mk);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses, currentMonthKey]);

  // Autocomplete suggestions for Paid To / Paid By
  const paidToSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const exp of expenses) {
      if (exp.paidTo.trim()) set.add(exp.paidTo.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [expenses]);

  const paidBySuggestions = useMemo(() => {
    const set = new Set<string>(DEFAULT_PAID_BY_SUGGESTIONS);
    for (const exp of expenses) {
      if (exp.paidBy.trim()) set.add(exp.paidBy.trim());
    }
    return Array.from(set);
  }, [expenses]);

  // Filter by month first for stats breakdown, then category/paidTo/search
  const monthScoped = useMemo(() => {
    if (monthFilter === "all") return expenses;
    return expenses.filter((e) => getMonthKey(e.date) === monthFilter);
  }, [expenses, monthFilter]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthScoped
      .filter((e) => {
        if (categoryFilter !== "all" && e.category !== categoryFilter) {
          return false;
        }
        if (
          paidToFilter !== "all" &&
          e.paidTo.trim().toLowerCase() !== paidToFilter.toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.paidTo.toLowerCase().includes(q) ||
          e.paidBy.toLowerCase().includes(q) ||
          e.notes.toLowerCase().includes(q) ||
          (e.reference ?? "").toLowerCase().includes(q) ||
          (e.clientName ?? "").toLowerCase().includes(q) ||
          (e.projectTitle ?? "").toLowerCase().includes(q) ||
          EXPENSE_CATEGORY_META[e.category].label.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
      });
  }, [monthScoped, categoryFilter, paidToFilter, search]);

  // Stats calculations
  const totalScoped = useMemo(
    () => monthScoped.reduce((s, e) => s + e.amount, 0),
    [monthScoped]
  );

  const thisMonthTotal = useMemo(
    () =>
      expenses
        .filter((e) => getMonthKey(e.date) === currentMonthKey)
        .reduce((s, e) => s + e.amount, 0),
    [expenses, currentMonthKey]
  );

  const thisMonthCount = useMemo(
    () =>
      expenses.filter((e) => getMonthKey(e.date) === currentMonthKey).length,
    [expenses, currentMonthKey]
  );

  // Paid To breakdown (Kisko kitna rupay diya)
  const paidToBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { name: string; total: number; count: number }
    >();
    for (const exp of monthScoped) {
      const name = exp.paidTo.trim() || "Unspecified";
      const key = name.toLowerCase();
      const prev = map.get(key);
      if (prev) {
        prev.total += exp.amount;
        prev.count += 1;
      } else {
        map.set(key, { name, total: exp.amount, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [monthScoped]);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<ExpenseCategory, { total: number; count: number }>();
    for (const exp of monthScoped) {
      const prev = map.get(exp.category);
      if (prev) {
        prev.total += exp.amount;
        prev.count += 1;
      } else {
        map.set(exp.category, { total: exp.amount, count: 1 });
      }
    }
    return ALL_CATEGORIES.map((cat) => ({
      category: cat,
      total: map.get(cat)?.total ?? 0,
      count: map.get(cat)?.count ?? 0,
    }))
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [monthScoped]);

  const topPaidTo = paidToBreakdown[0] ?? null;
  const topCategory = categoryBreakdown[0] ?? null;
  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((s, e) => s + e.amount, 0),
    [filteredExpenses]
  );

  const selectedClientProjects = useMemo(
    () =>
      form.clientUid
        ? clientProjects.filter((p) => p.clientUid === form.clientUid)
        : [],
    [clientProjects, form.clientUid]
  );

  function openAddDrawer() {
    setEditingId(null);
    setForm(getEmptyForm());
    setFormError("");
    setDrawerOpen(true);
  }

  function openEditDrawer(exp: ExpenseRecord) {
    setEditingId(exp.id);
    setForm({
      title: exp.title,
      category: exp.category,
      amount: String(exp.amount),
      paidTo: exp.paidTo,
      paidBy: exp.paidBy,
      paymentMode: exp.paymentMode,
      date: exp.date || todayIso(),
      clientUid: exp.clientUid ?? "",
      projectId: exp.projectId ?? "",
      reference: exp.reference ?? "",
      notes: exp.notes,
    });
    setFormError("");
    setDrawerOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;

    const amt = Number(form.amount);
    if (!form.title.trim()) {
      setFormError("Please enter an expense title / description.");
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError("Please enter a valid amount greater than ₹0.");
      return;
    }
    if (!form.paidTo.trim()) {
      setFormError("Please enter who you paid (Paid To).");
      return;
    }

    setSaving(true);
    setFormError("");

    const linkedClient = clients.find((c) => c.uid === form.clientUid) ?? null;
    const linkedProject =
      clientProjects.find((p) => p.id === form.projectId) ?? null;

    const payload = {
      title: form.title.trim(),
      category: form.category,
      amount: Math.round(amt * 100) / 100,
      paidTo: form.paidTo.trim(),
      paidBy: form.paidBy.trim() || "Company",
      paymentMode: form.paymentMode,
      date: form.date || todayIso(),
      clientUid: linkedClient ? linkedClient.uid : "",
      clientName: linkedClient
        ? linkedClient.company || linkedClient.name
        : "",
      projectId: linkedProject ? linkedProject.id : "",
      projectTitle: linkedProject ? linkedProject.title : "",
      reference: form.reference.trim(),
      notes: form.notes.trim(),
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, "expenses", editingId), payload);
      } else {
        await addDoc(collection(db, "expenses"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setDrawerOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save expense.";
      if (msg.toLowerCase().includes("permission")) {
        setFormError(
          "Publish the updated security rules from Admin → Settings to enable Expenses."
        );
      } else {
        setFormError(msg);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(exp: ExpenseRecord) {
    if (!db) return;
    if (
      !window.confirm(
        `Delete expense "${exp.title}" (${formatMoney(exp.amount, "INR")})?`
      )
    ) {
      return;
    }
    try {
      await deleteDoc(doc(db, "expenses", exp.id));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not delete expense.";
      alert(
        msg.toLowerCase().includes("permission")
          ? "Publish the updated security rules from Admin → Settings to enable Expenses."
          : msg
      );
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors";

  const hasActiveFilters =
    categoryFilter !== "all" ||
    paidToFilter !== "all" ||
    monthFilter !== "all" ||
    Boolean(search.trim());

  return (
    <div className="space-y-5 min-w-0">
      {/* Permission Alert (if rules not yet published) */}
      {permissionError && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold">Security rules update required.</strong>{" "}
              Publish the updated security rules from Admin → Settings to enable
              Expenses tracking.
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

      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search
              className="w-4 h-4 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, paid to, UTR, note..."
              className="w-full rounded-full border border-[#e8e0d4] bg-white pl-10 pr-4 py-2 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter expenses by month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="appearance-none rounded-full border border-[#e8e0d4] bg-white pl-3.5 pr-8 py-2 text-xs font-semibold text-[#14110f] focus:border-[#ee4412] focus:outline-none cursor-pointer"
            >
              <option value="all">All Time</option>
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)}
                  {mk === currentMonthKey ? " (This month)" : ""}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={openAddDrawer}
          className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/25 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Expense
        </button>
      </div>

      {/* Top 4 Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="relative overflow-hidden rounded-3xl bg-[#14110f] text-white p-5 border border-[#14110f] shadow-[0_18px_40px_-20px_rgba(20,17,15,0.45)]"
        >
          <div className="bg-grid-dark absolute inset-0 opacity-45" />
          <div className="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-[#ee4412]/35 blur-2xl" />
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-white/65">
                {monthFilter === "all"
                  ? "Total Expenses"
                  : formatMonthLabel(monthFilter)}
              </span>
              <TrendingDown className="w-4 h-4 text-[#ff7a1a]" />
            </div>
            <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
              {formatMoney(totalScoped, "INR")}
            </div>
            <div className="mt-1.5 text-[11px] text-white/60">
              {monthScoped.length}{" "}
              {monthScoped.length === 1 ? "entry" : "entries"} recorded
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.04, ease: EASE }}
          className="rounded-3xl bg-white p-5 border border-[#e8e0d4] shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6b635b]">
              This Month
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#ffece4] text-[#ee4412]">
              <Calendar className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14110f]">
            {formatMoney(thisMonthTotal, "INR")}
          </div>
          <div className="mt-1.5 text-[11px] text-[#6b635b]">
            {thisMonthCount} {thisMonthCount === 1 ? "payout" : "payouts"} in{" "}
            {formatMonthLabel(currentMonthKey)}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08, ease: EASE }}
          className="rounded-3xl bg-white p-5 border border-[#e8e0d4] shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6b635b]">
              Top Paid To
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#f3ede4] text-[#14110f]">
              <UserRound className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#14110f] truncate">
            {topPaidTo ? topPaidTo.name : "—"}
          </div>
          <div className="mt-1.5 text-[11px] text-[#6b635b]">
            {topPaidTo
              ? `${formatMoney(topPaidTo.total, "INR")} · ${topPaidTo.count}x paid`
              : "No payouts yet"}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12, ease: EASE }}
          className="rounded-3xl bg-white p-5 border border-[#e8e0d4] shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6b635b]">
              Top Category
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Wallet className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#14110f] truncate">
            {topCategory
              ? EXPENSE_CATEGORY_META[topCategory.category].shortLabel
              : "—"}
          </div>
          <div className="mt-1.5 text-[11px] text-[#6b635b]">
            {topCategory
              ? `${formatMoney(topCategory.total, "INR")} (${Math.round(
                  (topCategory.total / Math.max(1, totalScoped)) * 100
                )}%)`
              : "Add an expense to track"}
          </div>
        </motion.div>
      </div>

      {/* Paid-To & Category Breakdown Row */}
      {monthScoped.length > 0 && (
        <div className="grid lg:grid-cols-12 gap-4">
          {/* Paid To Breakdown (Kisko Kitna Diya) */}
          <div className="lg:col-span-7 rounded-3xl bg-white border border-[#e8e0d4] p-5 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#14110f]">
                  Paid To Breakdown
                </h3>
                <p className="text-[11px] text-[#6b635b]">
                  Who received how much — click any person to filter entries
                </p>
              </div>
              {paidToFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setPaidToFilter("all")}
                  className="inline-flex items-center gap-1 rounded-full bg-[#ffece4] px-2.5 py-1 text-[10.5px] font-bold text-[#c73509] cursor-pointer"
                >
                  {paidToFilter}
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {paidToBreakdown.slice(0, 6).map((person) => {
                const pct = Math.round(
                  (person.total / Math.max(1, totalScoped)) * 100
                );
                const active =
                  paidToFilter.toLowerCase() === person.name.toLowerCase();
                return (
                  <button
                    key={person.name}
                    type="button"
                    onClick={() =>
                      setPaidToFilter(active ? "all" : person.name)
                    }
                    className={`w-full text-left rounded-2xl px-3.5 py-2.5 border transition-all cursor-pointer ${
                      active
                        ? "bg-[#ffece4]/50 border-[#ee4412]"
                        : "bg-[#fbf8f3] border-[#ece4d8] hover:border-[#c9bfb0]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#14110f] text-[10px] font-bold text-white">
                          {person.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="font-bold text-[#14110f] truncate">
                          {person.name}
                        </span>
                        <span className="text-[10.5px] text-[#6b635b] shrink-0">
                          {person.count} {person.count === 1 ? "txn" : "txns"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-extrabold text-[#14110f]">
                          {formatMoney(person.total, "INR")}
                        </span>
                        <span className="text-[10.5px] font-semibold text-[#6b635b] w-8 text-right">
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-[#e8e0d4] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(4, pct)}%` }}
                        className="h-full rounded-full bg-[#ee4412] transition-all"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Split */}
          <div className="lg:col-span-5 rounded-3xl bg-white border border-[#e8e0d4] p-5 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#14110f]">
                  Spend by Category
                </h3>
                <p className="text-[11px] text-[#6b635b]">
                  Where the money went across expense types
                </p>
              </div>
              {categoryFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setCategoryFilter("all")}
                  className="inline-flex items-center gap-1 rounded-full bg-[#f3ede4] px-2.5 py-1 text-[10.5px] font-bold text-[#14110f] cursor-pointer"
                >
                  Clear <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="space-y-3">
              {categoryBreakdown.map(({ category, total, count }) => {
                const meta = EXPENSE_CATEGORY_META[category];
                const Icon = meta.icon;
                const pct = Math.round(
                  (total / Math.max(1, totalScoped)) * 100
                );
                const active = categoryFilter === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() =>
                      setCategoryFilter(active ? "all" : category)
                    }
                    className={`w-full text-left rounded-2xl p-2.5 transition-colors cursor-pointer border ${
                      active
                        ? "bg-[#fbf8f3] border-[#ee4412]"
                        : "border-transparent hover:bg-[#fbf8f3]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-[#14110f] min-w-0">
                        <Icon className="w-3.5 h-3.5 text-[#6b635b] shrink-0" />
                        <span className="truncate">{meta.label}</span>
                        <span className="text-[10.5px] text-[#9a9189]">
                          ({count})
                        </span>
                      </span>
                      <span className="font-extrabold text-[#14110f] shrink-0">
                        {formatMoney(total, "INR")}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#efe9df] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(4, pct)}%` }}
                        className={`h-full rounded-full ${meta.barClass} transition-all`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              categoryFilter === "all"
                ? "bg-[#14110f] text-white"
                : "bg-white border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
            }`}
          >
            All ({monthScoped.length})
          </button>
          {ALL_CATEGORIES.map((cat) => {
            const count = monthScoped.filter((e) => e.category === cat).length;
            if (count === 0 && categoryFilter !== cat) return null;
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#ee4412] text-white"
                    : "bg-white border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
                }`}
              >
                {EXPENSE_CATEGORY_META[cat].shortLabel} ({count})
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <div className="flex items-center gap-2 text-xs text-[#6b635b]">
            <span>
              Showing{" "}
              <strong className="text-[#14110f]">
                {filteredExpenses.length}
              </strong>{" "}
              ·{" "}
              <strong className="text-[#14110f]">
                {formatMoney(filteredTotal, "INR")}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("all");
                setPaidToFilter("all");
                setMonthFilter("all");
              }}
              className="font-semibold text-[#ee4412] hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Expense Ledger List */}
      {filteredExpenses.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
          <Wallet className="w-9 h-9 text-[#9a9189] mx-auto" />
          <p className="mt-3 text-sm font-bold text-[#14110f]">
            {expenses.length === 0
              ? "No expenses logged yet"
              : "No matching expenses"}
          </p>
          <p className="mt-1 text-xs text-[#6b635b] max-w-sm mx-auto">
            {expenses.length === 0
              ? "Track team payouts, hosting renewals, ads, software tools, and meetings — all in one clean place."
              : "Try clearing your search or switching month/category filters."}
          </p>
          <button
            type="button"
            onClick={openAddDrawer}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#ee4412] hover:bg-[#d63a0b] px-5 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add First Expense
          </button>
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-[#e8e0d4] overflow-hidden shadow-2xs">
          <div className="divide-y divide-[#f0e9df]">
            {filteredExpenses.map((exp) => {
              const meta = EXPENSE_CATEGORY_META[exp.category];
              const Icon = meta.icon;
              return (
                <div
                  key={exp.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-[#fbf8f3]/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${meta.pillClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-[#14110f] truncate">
                          {exp.title}
                        </h4>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.pillClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                        {exp.clientName && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#f3ede4] border border-[#e8e0d4] px-2 py-0.5 text-[10px] font-semibold text-[#3f3934]">
                            <Briefcase className="w-2.5 h-2.5 text-[#ee4412]" />
                            {exp.clientName}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#6b635b]">
                        <span>
                          Paid to{" "}
                          <strong className="text-[#14110f]">
                            {exp.paidTo}
                          </strong>
                        </span>
                        {exp.paidBy && (
                          <span>
                            · By{" "}
                            <strong className="text-[#3f3934]">
                              {exp.paidBy}
                            </strong>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#9a9189]" />
                          {formatDisplayDate(exp.date)}
                        </span>
                        <span className="rounded-md bg-[#f3ede4] px-1.5 py-0.5 text-[10px] font-bold text-[#3f3934]">
                          {exp.paymentMode}
                        </span>
                        {exp.reference && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#9a9189]">
                            <Receipt className="w-2.5 h-2.5" />
                            {exp.reference}
                          </span>
                        )}
                      </div>

                      {exp.notes && (
                        <p className="text-xs text-[#6b635b] leading-relaxed line-clamp-2">
                          {exp.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-13 sm:pl-0">
                    <span className="text-base font-extrabold tracking-tight text-[#14110f]">
                      −{formatMoney(exp.amount, "INR")}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(exp)}
                        aria-label="Edit expense"
                        className="rounded-full p-2 border border-[#e8e0d4] bg-white text-[#6b635b] hover:text-[#14110f] hover:bg-[#f3ede4] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(exp)}
                        aria-label="Delete expense"
                        className="rounded-full p-2 border border-[#e8e0d4] bg-white text-[#6b635b] hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add / Edit Expense SideDrawer */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? "Edit Expense" : "Add Expense"}
        subtitle="Record who was paid, category, amount, payment mode, and description."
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
              form="expense-form"
              disabled={saving}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingId ? "Save Changes" : "Add Expense"}
            </button>
          </div>
        }
      >
        <form id="expense-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Expense Title / Description *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g. Domain renewal, Meta Ads, Developer payout"
              className={fieldClass}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Amount (₹) *
              </label>
              <input
                required
                type="number"
                min="1"
                step="any"
                value={form.amount}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, amount: e.target.value }))
                }
                placeholder="e.g. 2500"
                className={`${fieldClass} font-bold`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Date *
              </label>
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, date: e.target.value }))
                }
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Expense Type / Category
            </label>
            <div className="relative">
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    category: e.target.value as ExpenseCategory,
                  }))
                }
                className={`${fieldClass} appearance-none pr-9 cursor-pointer`}
              >
                {ALL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {EXPENSE_CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none w-4 h-4 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Paid To (Kisko diya) *
              </label>
              <input
                required
                list="paid-to-list"
                value={form.paidTo}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, paidTo: e.target.value }))
                }
                placeholder="e.g. Aniket, Hostinger, Meta"
                className={fieldClass}
              />
              <datalist id="paid-to-list">
                {paidToSuggestions.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Paid By (Kisne pay kiya)
              </label>
              <input
                list="paid-by-list"
                value={form.paidBy}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, paidBy: e.target.value }))
                }
                placeholder="Company / Aniket / Niteen"
                className={fieldClass}
              />
              <datalist id="paid-by-list">
                {paidBySuggestions.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Payment Mode Toggle Pills */}
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Payment Mode
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_MODES.map((mode) => {
                const active = form.paymentMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, paymentMode: mode }))
                    }
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#14110f] text-white"
                        : "bg-[#f3ede4] border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f]"
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Client / Project Link */}
          <div className="rounded-2xl bg-[#fbf8f3] border border-[#e8e0d4] p-4 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189]">
              Optional: Tag Client / Project
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="relative">
                <select
                  aria-label="Tag client"
                  value={form.clientUid}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      clientUid: e.target.value,
                      projectId: "",
                    }))
                  }
                  className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-white pl-3.5 pr-8 py-2 text-xs text-[#14110f] focus:border-[#ee4412] focus:outline-none cursor-pointer"
                >
                  <option value="">General / Company Expense</option>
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

              <div className="relative">
                <select
                  aria-label="Tag project"
                  disabled={!form.clientUid || selectedClientProjects.length === 0}
                  value={form.projectId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, projectId: e.target.value }))
                  }
                  className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-white pl-3.5 pr-8 py-2 text-xs text-[#14110f] focus:border-[#ee4412] focus:outline-none disabled:opacity-50 cursor-pointer"
                >
                  <option value="">No specific project</option>
                  {selectedClientProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              UTR / Bill / Reference No.{" "}
              <span className="text-[#9a9189]">(optional)</span>
            </label>
            <input
              value={form.reference}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, reference: e.target.value }))
              }
              placeholder="e.g. UTR 412398..., Invoice #992"
              className={`${fieldClass} font-mono`}
            />
          </div>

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
              placeholder="Any extra context about this payment..."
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

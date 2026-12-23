"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  IndianRupee,
  AlertTriangle,
  MessageSquare,
  Users,
  Inbox,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  MessageCircle,
  LayoutGrid,
  Receipt,
  Sparkles,
  UserPlus,
  Flame,
  Calendar,
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Package,
} from "lucide-react";
import { formatDisplayDate, formatMoney, todayIso } from "@/lib/invoice-utils";
import { EXPENSE_CATEGORY_META } from "./ExpensesPanel";
import type {
  AdminTab,
  ClientProject,
  ClientRecord,
  EnquiryRecord,
  ExpenseRecord,
  FirestoreProject,
  InvoiceRecord,
  ProductRecord,
  ProductSubscriber,
  ProjectTask,
} from "@/types/admin";

const EASE = [0.22, 1, 0.36, 1] as const;

interface OverviewDashboardProps {
  adminName: string;
  enquiries: EnquiryRecord[];
  clients: ClientRecord[];
  clientProjects: ClientProject[];
  portfolioProjects: FirestoreProject[];
  invoices: InvoiceRecord[];
  expenses: ExpenseRecord[];
  products?: ProductRecord[];
  productSubscribers?: ProductSubscriber[];
  tasks: ProjectTask[];
  unreadByClient: Record<string, number>;
  totalUnreadChat: number;
  onNavigateTab: (tab: AdminTab) => void;
  onOpenNewClient: () => void;
  onOpenAddExpense: () => void;
  onOpenClientBoard: (clientUid: string, projectId?: string) => void;
  onOpenClientBilling: (clientUid: string, projectId?: string) => void;
  onOpenClientChat: (clientUid: string, projectId: string) => void;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function daysBetween(fromIso: string, nowMs: number): number {
  if (!fromIso) return 0;
  const dt = new Date(`${fromIso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return 0;
  return Math.floor((nowMs - dt.getTime()) / MS_PER_DAY);
}

function getDueMeta(inv: InvoiceRecord, nowMs: number) {
  if (inv.dueDate) {
    const delta = daysBetween(inv.dueDate, nowMs);
    if (delta > 0) {
      return {
        bucket: "overdue" as const,
        days: delta,
        label: `${delta} ${delta === 1 ? "day" : "days"} overdue`,
        pillClass: "bg-rose-50 text-rose-700 border border-rose-200",
        ageDays: Math.max(0, daysBetween(inv.issueDate, nowMs)),
      };
    }
    const daysLeft = Math.abs(delta);
    if (daysLeft <= 7) {
      return {
        bucket: "soon" as const,
        days: daysLeft,
        label: daysLeft === 0 ? "Due today" : `Due in ${daysLeft}d`,
        pillClass: "bg-amber-50 text-amber-800 border border-amber-200",
        ageDays: Math.max(0, daysBetween(inv.issueDate, nowMs)),
      };
    }
    return {
      bucket: "ontrack" as const,
      days: daysLeft,
      label: `Due in ${daysLeft}d`,
      pillClass: "bg-[#f3ede4] text-[#6b635b] border border-[#e8e0d4]",
      ageDays: Math.max(0, daysBetween(inv.issueDate, nowMs)),
    };
  }

  const age = Math.max(0, daysBetween(inv.issueDate, nowMs));
  return {
    bucket: age >= 15 ? ("overdue" as const) : age >= 7 ? ("soon" as const) : ("ontrack" as const),
    days: age,
    label: age === 0 ? "Issued today" : `Due ${age}d ago`,
    pillClass:
      age >= 15
        ? "bg-rose-50 text-rose-700 border border-rose-200"
        : age >= 7
        ? "bg-amber-50 text-amber-800 border border-amber-200"
        : "bg-[#ffece4] text-[#c73509] border border-[#f8c9b8]",
    ageDays: age,
  };
}

function buildPaymentReminderLink(
  phone: string,
  inv: InvoiceRecord,
  remaining: number,
  dueLabel: string
): string {
  const digits = phone.replace(/[^\d]/g, "");
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hi ${inv.billedToName}, gentle reminder regarding Invoice ${inv.invoiceNo} (${inv.projectTitle || "ANtech Digital"}) — balance payable is ${formatMoney(remaining, inv.currency)} (${dueLabel}). Please let us know once done. Thank you! — ANtech Digital`;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(text)}`;
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function OverviewDashboard({
  adminName,
  enquiries,
  clients,
  clientProjects,
  portfolioProjects,
  invoices,
  expenses,
  products = [],
  productSubscribers = [],
  tasks,
  unreadByClient,
  totalUnreadChat,
  onNavigateTab,
  onOpenNewClient,
  onOpenAddExpense,
  onOpenClientBoard,
  onOpenClientBilling,
  onOpenClientChat,
}: OverviewDashboardProps) {
  const [dueFilter, setDueFilter] = useState<"all" | "overdue" | "soon">("all");
  const [nowMs] = useState(() => Date.now());

  // Revenue, Expense, Net Profit & Pending Payment calculations (INR primary)
  const totalCollected = invoices.reduce((s, i) => s + i.amountPaid, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const currentMonthKey = todayIso().slice(0, 7);
  const thisMonthExpenses = expenses
    .filter((e) => e.date?.startsWith(currentMonthKey))
    .reduce((s, e) => s + e.amount, 0);
  const netProfit = totalCollected - totalExpenses;
  const profitMarginPct =
    totalCollected > 0 ? Math.round((netProfit / totalCollected) * 100) : 0;

  // Paid To summary for Dashboard snapshot
  const paidToMap = new Map<string, { name: string; total: number; count: number }>();
  for (const exp of expenses) {
    const label = exp.paidTo.trim() || "Unspecified";
    const key = label.toLowerCase();
    const prev = paidToMap.get(key);
    if (prev) {
      prev.total += exp.amount;
      prev.count += 1;
    } else {
      paidToMap.set(key, { name: label, total: exp.amount, count: 1 });
    }
  }
  const topPaidPeople = Array.from(paidToMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 4);
  const unpaidInvoices = invoices
    .map((inv) => {
      const remaining = Math.max(0, inv.total - inv.amountPaid);
      return {
        inv,
        remaining,
        meta: getDueMeta(inv, nowMs),
        client: clients.find((c) => c.uid === inv.clientUid) ?? null,
      };
    })
    .filter((x) => x.remaining > 0 && x.inv.status !== "paid")
    .sort((a, b) => {
      const rank = { overdue: 0, soon: 1, ontrack: 2 };
      if (rank[a.meta.bucket] !== rank[b.meta.bucket]) {
        return rank[a.meta.bucket] - rank[b.meta.bucket];
      }
      return b.meta.ageDays - a.meta.ageDays;
    });

  const totalPending = unpaidInvoices.reduce((s, x) => s + x.remaining, 0);
  const overdueItems = unpaidInvoices.filter(
    (x) => x.meta.bucket === "overdue"
  );
  const soonItems = unpaidInvoices.filter((x) => x.meta.bucket === "soon");

  // Aging buckets based on days since issue
  const aging0to7 = unpaidInvoices
    .filter((x) => x.meta.ageDays <= 7)
    .reduce((s, x) => s + x.remaining, 0);
  const aging8to30 = unpaidInvoices
    .filter((x) => x.meta.ageDays >= 8 && x.meta.ageDays <= 30)
    .reduce((s, x) => s + x.remaining, 0);
  const aging30Plus = unpaidInvoices
    .filter((x) => x.meta.ageDays > 30)
    .reduce((s, x) => s + x.remaining, 0);
  const agingSum = Math.max(1, aging0to7 + aging8to30 + aging30Plus);

  const visibleDue =
    dueFilter === "overdue"
      ? overdueItems
      : dueFilter === "soon"
      ? soonItems
      : unpaidInvoices;

  // Leads, Clients & Tasks metrics
  const newLeads = enquiries.filter((e) => e.status === "new");
  const activeClientsCount = clients.filter((c) => c.status === "active").length;
  const raisedTasks = tasks.filter((t) => t.status === "raised-by-client");
  const inProgressTasks = tasks.filter((t) => t.status === "in-progress").length;

  // Unread clients list for quick reply
  const unreadClientsList = clients
    .filter((c) => (unreadByClient[c.uid] || 0) > 0)
    .map((c) => ({
      client: c,
      count: unreadByClient[c.uid] || 0,
      firstProject: clientProjects.find((p) => p.clientUid === c.uid) ?? null,
    }));

  // Project status pipeline counts
  const PIPELINE_STATUSES = [
    { id: "onboarding", label: "Onboarding", color: "bg-[#ee4412]" },
    { id: "in-progress", label: "In Progress", color: "bg-blue-600" },
    { id: "review", label: "In Review", color: "bg-amber-500" },
    { id: "completed", label: "Completed", color: "bg-emerald-600" },
    { id: "on-hold", label: "On Hold", color: "bg-[#9a9189]" },
  ] as const;

  const totalActionsNeeded =
    overdueItems.length +
    totalUnreadChat +
    raisedTasks.length +
    newLeads.length;

  const firstName = (adminName || "Admin").split(" ")[0];
  const todayFormatted = new Date(nowMs).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-5 min-w-0">
      {/* Greeting & Quick Command Strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#14110f]">
            {getGreeting()}, {firstName}
          </h2>
          <p className="text-xs text-[#6b635b] mt-0.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3 text-[#ee4412]" />
              {todayFormatted}
            </span>
            <span>·</span>
            <span>
              {totalActionsNeeded > 0
                ? `${totalActionsNeeded} item${totalActionsNeeded > 1 ? "s" : ""} need attention`
                : "Everything is running smoothly"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddExpense}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3.5 py-2 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#ee4412]" />
            Add Expense
          </button>
          <button
            type="button"
            onClick={onOpenNewClient}
            className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-xs shadow-[#ee4412]/25 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            New Client
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("enquiries")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3.5 py-2 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
          >
            <Inbox className="w-3.5 h-3.5 text-[#ee4412]" />
            Enquiries
            {newLeads.length > 0 && (
              <span className="rounded-full bg-[#ee4412] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                {newLeads.length}
              </span>
            )}
          </button>
        </div>
      </motion.div>

      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* KPI 1: Pending Payments (Ink Hero Card) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.04, ease: EASE }}
          className="relative overflow-hidden rounded-3xl bg-[#14110f] text-white p-5 border border-[#14110f] shadow-[0_18px_40px_-20px_rgba(20,17,15,0.45)]"
        >
          <div className="bg-grid-dark absolute inset-0 opacity-45" />
          <div className="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-[#ee4412]/35 blur-2xl" />
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-white/65">
                Pending Payments
              </span>
              {overdueItems.length > 0 && (
                <span className="rounded-full bg-[#ee4412] px-2 py-0.5 text-[9.5px] font-bold text-white">
                  {overdueItems.length} overdue
                </span>
              )}
            </div>
            <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
              {formatMoney(totalPending, "INR")}
            </div>
            <div className="mt-1.5 text-[11px] text-[#ffb52e] font-medium">
              {unpaidInvoices.length} unpaid{" "}
              {unpaidInvoices.length === 1 ? "invoice" : "invoices"}
            </div>
          </div>
        </motion.div>

        {/* KPI 2: Revenue Collected */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: EASE }}
          className="rounded-3xl bg-white p-5 border border-[#e8e0d4] shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6b635b]">
              Collected Revenue
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <IndianRupee className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14110f]">
            {formatMoney(totalCollected, "INR")}
          </div>
          <div className="mt-1.5 text-[11px] text-emerald-700 font-medium">
            {invoices.filter((i) => i.status === "paid").length} paid in full
          </div>
        </motion.div>

        {/* KPI 3: Total Expenses */}
        <motion.button
          type="button"
          onClick={() => onNavigateTab("expenses")}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.12, ease: EASE }}
          className="text-left rounded-3xl bg-white hover:border-[#ee4412]/50 p-5 border border-[#e8e0d4] shadow-2xs transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6b635b]">
              Total Expenses
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#ffece4] text-[#ee4412]">
              <TrendingDown className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14110f]">
            {formatMoney(totalExpenses, "INR")}
          </div>
          <div className="mt-1.5 text-[11px] text-[#6b635b]">
            {formatMoney(thisMonthExpenses, "INR")} this month · {expenses.length} entries
          </div>
        </motion.button>

        {/* KPI 4: Net Profit */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.16, ease: EASE }}
          className="rounded-3xl bg-white p-5 border border-[#e8e0d4] shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6b635b]">
              Net Profit
            </span>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                netProfit >= 0
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-rose-50 text-rose-600"
              }`}
            >
              {netProfit >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
            </span>
          </div>
          <div
            className={`mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight ${
              netProfit >= 0 ? "text-[#14110f]" : "text-rose-700"
            }`}
          >
            {netProfit < 0 ? "−" : ""}
            {formatMoney(Math.abs(netProfit), "INR")}
          </div>
          <div
            className={`mt-1.5 text-[11px] font-medium ${
              netProfit >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {totalCollected > 0
              ? `${profitMarginPct}% margin on collected`
              : "Rev − Expenses"}
          </div>
        </motion.div>
      </div>

      {/* Compact Operations Pulse Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigateTab("clients")}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-[#e8e0d4] hover:border-[#14110f] px-3.5 py-1.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
        >
          <Users className="w-3.5 h-3.5 text-[#6b635b]" />
          <span>{activeClientsCount} active clients</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab("products")}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-[#e8e0d4] hover:border-[#ee4412] px-3.5 py-1.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
        >
          <Package className="w-3.5 h-3.5 text-[#ee4412]" />
          <span>
            {products.length} products ·{" "}
            {productSubscribers.filter((s) => s.status === "active").length}{" "}
            subscribers
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab("enquiries")}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-[#e8e0d4] hover:border-[#ee4412] px-3.5 py-1.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
        >
          <Inbox className="w-3.5 h-3.5 text-[#ee4412]" />
          <span>{newLeads.length} new leads</span>
        </button>
        <div className="inline-flex items-center gap-2 rounded-full bg-white border border-[#e8e0d4] px-3.5 py-1.5 text-xs font-semibold text-[#14110f]">
          <Flame className="w-3.5 h-3.5 text-[#ee4412]" />
          <span>
            {raisedTasks.length} client points · {totalUnreadChat} unread msgs
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab("projects")}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-[#e8e0d4] hover:border-[#14110f] px-3.5 py-1.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>{portfolioProjects.length} showcase live</span>
        </button>
      </div>

      {/* Expenses & Paid-To Snapshot Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.17, ease: EASE }}
        className="rounded-3xl bg-white border border-[#e8e0d4] p-5 shadow-2xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14110f] text-white">
              <Wallet className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#14110f]">
                Expense &amp; Payout Snapshot
              </h3>
              <p className="text-[11px] text-[#6b635b]">
                Track who received payments &amp; where cash is going
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="inline-flex items-center gap-1 rounded-full bg-[#ee4412] hover:bg-[#d63a0b] px-3.5 py-1.5 text-[11px] font-semibold text-white transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Add Expense
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("expenses")}
              className="text-xs font-semibold text-[#14110f] hover:text-[#ee4412] transition-colors cursor-pointer"
            >
              View Ledger →
            </button>
          </div>
        </div>

        {expenses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dfd5c6] bg-[#fbf8f3]/70 py-6 px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-[#6b635b] text-center sm:text-left">
              No expenses recorded yet. Log payouts, hosting renewals, ads, or
              software costs to see live Net Profit &amp; person-wise spend.
            </div>
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="shrink-0 rounded-full bg-[#14110f] hover:bg-[#2a2420] text-white px-4 py-1.5 text-[11px] font-semibold cursor-pointer"
            >
              + Log First Expense
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-4 items-start">
            {/* Paid-To Bars */}
            <div className="lg:col-span-6 space-y-2.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#9a9189]">
                Paid To (Kisko Kitna Diya)
              </div>
              {topPaidPeople.map((person) => {
                const pct = Math.round(
                  (person.total / Math.max(1, totalExpenses)) * 100
                );
                return (
                  <div
                    key={person.name}
                    className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] px-3.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#14110f] truncate">
                        {person.name}
                        <span className="ml-1.5 text-[10.5px] font-normal text-[#6b635b]">
                          {person.count}x
                        </span>
                      </span>
                      <span className="font-extrabold text-[#14110f] shrink-0">
                        {formatMoney(person.total, "INR")}
                        <span className="ml-1.5 text-[10px] font-semibold text-[#6b635b]">
                          {pct}%
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#e8e0d4] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(4, pct)}%` }}
                        className="h-full rounded-full bg-[#ee4412]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Latest 3 Expenses */}
            <div className="lg:col-span-6 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#9a9189]">
                Recent Expenses
              </div>
              <div className="divide-y divide-[#f0e9df] rounded-2xl border border-[#ece4d8] bg-[#fbf8f3]/60 px-3.5">
                {expenses.slice(0, 4).map((exp) => {
                  const meta = EXPENSE_CATEGORY_META[exp.category];
                  return (
                    <div
                      key={exp.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${meta.dotClass}`}
                          />
                          <span className="text-xs font-bold text-[#14110f] truncate">
                            {exp.title}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-[#6b635b] truncate pl-4">
                          {exp.paidTo} · {formatDisplayDate(exp.date)} ·{" "}
                          {exp.paymentMode}
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-[#14110f] shrink-0">
                        −{formatMoney(exp.amount, "INR")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </motion.section>

      {/* Main Middle Bento: Payment Aging Tracker (Left) + Action Center (Right) */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: Payment Due & Aging Tracker */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.18, ease: EASE }}
          className="lg:col-span-8 rounded-3xl bg-white border border-[#e8e0d4] p-5 space-y-4 shadow-2xs min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ffece4] text-[#ee4412]">
                <Receipt className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#14110f]">
                  Payment Due &amp; Aging Tracker
                </h3>
                <p className="text-[11px] text-[#6b635b]">
                  See which invoices are overdue and send a WhatsApp reminder in 1
                  click
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-full bg-[#f3ede4] p-0.5 border border-[#e8e0d4]">
              {(
                [
                  { id: "all", label: `All (${unpaidInvoices.length})` },
                  { id: "overdue", label: `Overdue (${overdueItems.length})` },
                  { id: "soon", label: `Soon (${soonItems.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDueFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    dueFilter === tab.id
                      ? "bg-white text-[#14110f] shadow-2xs"
                      : "text-[#6b635b] hover:text-[#14110f]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Aging Distribution Bar */}
          {unpaidInvoices.length > 0 && (
            <div className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] p-3.5 space-y-2.5">
              <div className="h-2.5 w-full rounded-full bg-[#e8e0d4] overflow-hidden flex">
                {aging0to7 > 0 && (
                  <div
                    style={{ width: `${(aging0to7 / agingSum) * 100}%` }}
                    className="bg-emerald-500 transition-all"
                  />
                )}
                {aging8to30 > 0 && (
                  <div
                    style={{ width: `${(aging8to30 / agingSum) * 100}%` }}
                    className="bg-amber-500 transition-all"
                  />
                )}
                {aging30Plus > 0 && (
                  <div
                    style={{ width: `${(aging30Plus / agingSum) * 100}%` }}
                    className="bg-rose-600 transition-all"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#3f3934]">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  0–7 days:{" "}
                  <strong className="text-[#14110f]">
                    {formatMoney(aging0to7, "INR")}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#3f3934]">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  8–30 days:{" "}
                  <strong className="text-[#14110f]">
                    {formatMoney(aging8to30, "INR")}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#3f3934]">
                  <span className="h-2 w-2 rounded-full bg-rose-600" />
                  30+ days:{" "}
                  <strong className="text-rose-700">
                    {formatMoney(aging30Plus, "INR")}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* Unpaid Invoice Rows */}
          {visibleDue.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dfd5c6] bg-[#fbf8f3]/60 py-10 px-4 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="mt-2.5 text-xs font-bold text-[#14110f]">
                {unpaidInvoices.length === 0
                  ? "All payments settled — zero pending dues!"
                  : "No invoices match this filter."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#f0e9df]">
              {visibleDue.map(({ inv, remaining, meta, client }) => {
                const phone = inv.billedToPhone || client?.phone || "";
                return (
                  <div
                    key={inv.id}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#ee4412]">
                          {inv.invoiceNo}
                        </span>
                        <span className="text-sm font-bold text-[#14110f] truncate">
                          {inv.billedToName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.pillClass}`}
                        >
                          <Clock className="w-2.5 h-2.5" />
                          {meta.label}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#6b635b] truncate">
                        {inv.projectTitle || "Project"} · Issued{" "}
                        {formatDisplayDate(inv.issueDate)}
                        {inv.amountPaid > 0
                          ? ` · Paid ${formatMoney(inv.amountPaid, inv.currency)}`
                          : ""}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-extrabold text-[#14110f] mr-1">
                        {formatMoney(remaining, inv.currency)}
                      </span>

                      {phone && (
                        <a
                          href={buildPaymentReminderLink(
                            phone,
                            inv,
                            remaining,
                            meta.label
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Send WhatsApp payment reminder"
                          className="inline-flex items-center gap-1 rounded-full bg-[#14110f] hover:bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors"
                        >
                          <MessageCircle className="w-3 h-3 text-emerald-400" />
                          Remind
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          onOpenClientBilling(inv.clientUid, inv.projectId)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[#e8e0d4] bg-[#fbf8f3] hover:bg-[#f3ede4] px-3 py-1.5 text-[11px] font-semibold text-[#14110f] cursor-pointer"
                      >
                        Open
                        <ArrowUpRight className="w-3 h-3 text-[#ee4412]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* RIGHT: Attention Center ("Needs Action Today") */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.22, ease: EASE }}
          className="lg:col-span-4 rounded-3xl bg-white border border-[#e8e0d4] p-5 space-y-4 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#14110f]">
              <Sparkles className="w-4 h-4 text-[#ee4412]" />
              Action Needed
            </div>
            {totalActionsNeeded > 0 && (
              <span className="rounded-full bg-[#ffece4] px-2.5 py-0.5 text-[10px] font-bold text-[#c73509]">
                {totalActionsNeeded} pending
              </span>
            )}
          </div>

          {totalActionsNeeded === 0 ? (
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-6 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
              <p className="mt-2 text-xs font-bold text-emerald-900">
                All caught up!
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700">
                No overdue bills, unread chats, or pending points.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Unread Chats */}
              {unreadClientsList.slice(0, 3).map(({ client, count, firstProject }) => (
                <button
                  key={`chat-${client.uid}`}
                  type="button"
                  onClick={() =>
                    firstProject
                      ? onOpenClientChat(client.uid, firstProject.id)
                      : onOpenClientBoard(client.uid)
                  }
                  className="w-full text-left rounded-2xl bg-[#fbf8f3] hover:bg-[#ffece4]/60 border border-[#ece4d8] hover:border-[#f8c9b8] px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ee4412] text-white">
                      <MessageSquare className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#14110f] truncate">
                        {client.company || client.name}
                      </div>
                      <div className="text-[10.5px] text-[#6b635b]">
                        {count} unread message{count > 1 ? "s" : ""}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#ee4412] shrink-0">
                    Reply →
                  </span>
                </button>
              ))}

              {/* Client-Raised Board Points */}
              {raisedTasks.slice(0, 3).map((t) => (
                <button
                  key={`task-${t.id}`}
                  type="button"
                  onClick={() => onOpenClientBoard(t.clientUid, t.projectId)}
                  className="w-full text-left rounded-2xl bg-[#fbf8f3] hover:bg-[#f3ede4] border border-[#ece4d8] px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#14110f] truncate">
                        {t.title}
                      </div>
                      <div className="text-[10.5px] text-[#6b635b] truncate">
                        Raised by {t.createdByName || "Client"}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#14110f] shrink-0">
                    Board →
                  </span>
                </button>
              ))}

              {/* New Unread Leads */}
              {newLeads.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab("enquiries")}
                  className="w-full text-left rounded-2xl bg-[#14110f] hover:bg-[#2a2420] text-white px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/12 text-[#d4ff3a]">
                      <Inbox className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {newLeads.length} new website{" "}
                        {newLeads.length === 1 ? "enquiry" : "enquiries"}
                      </div>
                      <div className="text-[10.5px] text-white/60">
                        Waiting for first response
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#d4ff3a] shrink-0">
                    View →
                  </span>
                </button>
              )}
            </div>
          )}
        </motion.section>
      </div>

      {/* Bottom Bento: Project Pipeline + Recent Enquiries */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* Project Pipeline */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.25, ease: EASE }}
          className="lg:col-span-7 rounded-3xl bg-white border border-[#e8e0d4] p-5 space-y-4 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#14110f]">
                Project Pipeline
              </h3>
              <p className="text-[11px] text-[#6b635b]">
                {clientProjects.length} active client builds · {inProgressTasks}{" "}
                tasks in progress
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("clients")}
              className="text-xs font-semibold text-[#ee4412] hover:underline cursor-pointer"
            >
              All Clients →
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {PIPELINE_STATUSES.map((st) => {
              const count = clientProjects.filter(
                (p) => p.status === st.id
              ).length;
              return (
                <div
                  key={st.id}
                  className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] px-3 py-2.5"
                >
                  <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#6b635b]">
                    <span className={`h-2 w-2 rounded-full ${st.color}`} />
                    <span className="truncate">{st.label}</span>
                  </div>
                  <div className="mt-1 text-xl font-extrabold text-[#14110f]">
                    {count}
                  </div>
                </div>
              );
            })}
          </div>

          {clientProjects.length > 0 && (
            <div className="divide-y divide-[#f0e9df] pt-1">
              {clientProjects.slice(0, 4).map((proj) => {
                const doneM = proj.milestones.filter((m) => m.done).length;
                const totalM = proj.milestones.length;
                return (
                  <div
                    key={proj.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#14110f] truncate">
                        {proj.title}
                      </div>
                      <div className="text-[11px] text-[#6b635b] truncate">
                        {proj.clientName} · {proj.serviceType}
                        {totalM > 0 ? ` · ${doneM}/${totalM} milestones` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenClientBoard(proj.clientUid, proj.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#14110f] hover:bg-[#ee4412] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors shrink-0 cursor-pointer"
                    >
                      <LayoutGrid className="w-3 h-3" />
                      Board
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* Recent Enquiries */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28, ease: EASE }}
          className="lg:col-span-5 rounded-3xl bg-white border border-[#e8e0d4] p-5 space-y-3 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#14110f]">
              Recent Enquiries
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("enquiries")}
              className="text-xs font-semibold text-[#ee4412] hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>

          {enquiries.length === 0 ? (
            <p className="text-xs text-[#6b635b] py-8 text-center">
              No enquiries yet — incoming website leads will appear live here.
            </p>
          ) : (
            <div className="divide-y divide-[#f0e9df]">
              {enquiries.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[#14110f] truncate">
                      {item.company?.trim() || item.name}
                    </div>
                    <div className="text-[11px] text-[#6b635b] truncate">
                      {item.projectType}
                      {item.city ? ` · ${item.city}` : ""}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      item.status === "new"
                        ? "bg-[#ffece4] text-[#c73509] border border-[#f8c9b8]"
                        : "bg-[#f3ede4] text-[#6b635b]"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}

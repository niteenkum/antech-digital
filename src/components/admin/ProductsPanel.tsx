"use client";

import { useState, useMemo, type FormEvent, type ChangeEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Package,
  Plus,
  ArrowLeft,
  ArrowUpRight,
  Users,
  LayoutGrid,
  Table2,
  ClipboardCheck,
  KeyRound,
  Search,
  Pencil,
  Trash2,
  MessageCircle,
  Phone,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Bug,
  Sparkles,
  Wrench,
  Palette,
  Monitor,
  Smartphone,
  Layers,
  ImagePlus,
  ExternalLink,
  ShieldAlert,
  Loader2,
  ChevronDown,
  IndianRupee,
  History,
  X,
} from "lucide-react";
import { SideDrawer } from "./SideDrawer";
import { VaultPanel } from "./VaultPanel";
import { formatDisplayDate, formatMoney, todayIso } from "@/lib/invoice-utils";
import {
  uploadFileToR2,
  getR2DownloadUrl,
  deleteFileFromR2,
} from "@/lib/r2-client";
import { db } from "@/lib/firebase";
import type {
  ClientProject,
  ClientRecord,
  ExpensePaymentMode,
  ProductBillingCycle,
  ProductCategory,
  ProductIssue,
  ProductIssueStatus,
  ProductIssueType,
  ProductPayment,
  ProductPlatform,
  ProductRecord,
  ProductStatus,
  ProductSubscriber,
  ProductSubscriberStatus,
  ProductTestCase,
  ProductTestStatus,
  TaskPriority,
  VaultRecord,
} from "@/types/admin";

const EASE = [0.22, 1, 0.36, 1] as const;

const PRODUCT_CATEGORIES: ProductCategory[] = [
  "SaaS",
  "Web App",
  "Mobile App",
  "Internal Tool",
];

const PRODUCT_STATUS_META: Record<
  ProductStatus,
  { label: string; pillClass: string }
> = {
  active: {
    label: "Active",
    pillClass: "bg-emerald-100 text-emerald-900 border border-emerald-200",
  },
  beta: {
    label: "Beta",
    pillClass: "bg-amber-100 text-amber-900 border border-amber-200",
  },
  paused: {
    label: "Paused",
    pillClass: "bg-[#e8e0d4] text-[#6b635b]",
  },
};

const BILLING_CYCLE_LABEL: Record<ProductBillingCycle, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

const BILLING_CYCLE_SHORT: Record<ProductBillingCycle, string> = {
  monthly: "/mo",
  quarterly: "/qtr",
  yearly: "/yr",
};

const SUB_STATUS_META: Record<
  ProductSubscriberStatus,
  { label: string; pillClass: string }
> = {
  active: {
    label: "Active",
    pillClass: "bg-emerald-100 text-emerald-900 border border-emerald-200",
  },
  trial: {
    label: "Trial",
    pillClass: "bg-blue-50 text-blue-800 border border-blue-200",
  },
  paused: {
    label: "Paused",
    pillClass: "bg-[#e8e0d4] text-[#6b635b]",
  },
  churned: {
    label: "Churned",
    pillClass: "bg-rose-50 text-rose-700 border border-rose-200",
  },
};

const ISSUE_COLUMNS: { id: ProductIssueStatus; label: string; dot: string }[] =
  [
    { id: "reported", label: "Reported", dot: "bg-[#ee4412]" },
    { id: "todo", label: "To Do", dot: "bg-[#6b635b]" },
    { id: "in-progress", label: "In Progress", dot: "bg-blue-600" },
    { id: "retest", label: "Retest", dot: "bg-amber-500" },
    { id: "done", label: "Done", dot: "bg-emerald-600" },
  ];

const ISSUE_TYPE_META: Record<
  ProductIssueType,
  { label: string; icon: typeof Bug; pillClass: string }
> = {
  bug: {
    label: "Bug",
    icon: Bug,
    pillClass: "bg-rose-50 text-rose-700 border border-rose-200",
  },
  feature: {
    label: "Feature",
    icon: Sparkles,
    pillClass: "bg-indigo-50 text-indigo-800 border border-indigo-200",
  },
  improvement: {
    label: "Improvement",
    icon: Wrench,
    pillClass: "bg-amber-50 text-amber-900 border border-amber-200",
  },
  ui: {
    label: "UI / UX",
    icon: Palette,
    pillClass: "bg-[#ffece4] text-[#c73509] border border-[#f8c9b8]",
  },
};

const PLATFORM_META: Record<
  ProductPlatform,
  { label: string; icon: typeof Monitor; pillClass: string }
> = {
  web: {
    label: "Web",
    icon: Monitor,
    pillClass: "bg-sky-50 text-sky-800 border border-sky-200",
  },
  mobile: {
    label: "Mobile",
    icon: Smartphone,
    pillClass: "bg-purple-50 text-purple-800 border border-purple-200",
  },
  both: {
    label: "Web + Mobile",
    icon: Layers,
    pillClass: "bg-[#f3ede4] text-[#3f3934] border border-[#e8e0d4]",
  },
};

const PRIORITY_DOT: Record<TaskPriority, string> = {
  high: "bg-rose-600",
  medium: "bg-amber-500",
  low: "bg-[#9a9189]",
};

const TEST_STATUS_META: Record<
  ProductTestStatus,
  { label: string; pillClass: string; activeClass: string; icon: typeof Clock }
> = {
  pending: {
    label: "Pending",
    pillClass: "bg-[#f3ede4] text-[#6b635b] border border-[#e8e0d4]",
    activeClass: "bg-[#14110f] text-white",
    icon: Clock,
  },
  pass: {
    label: "Pass",
    pillClass: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    activeClass: "bg-emerald-600 text-white",
    icon: CheckCircle2,
  },
  fail: {
    label: "Fail",
    pillClass: "bg-rose-50 text-rose-700 border border-rose-200",
    activeClass: "bg-rose-600 text-white",
    icon: XCircle,
  },
  blocked: {
    label: "Blocked",
    pillClass: "bg-amber-50 text-amber-900 border border-amber-200",
    activeClass: "bg-amber-500 text-white",
    icon: AlertTriangle,
  },
};

const PAYMENT_MODES: ExpensePaymentMode[] = [
  "UPI",
  "IMPS",
  "NEFT",
  "Cash",
  "Card",
  "Bank Transfer",
];

function computeMonthlyEquivalent(fee: number, cycle: ProductBillingCycle): number {
  if (!Number.isFinite(fee) || fee <= 0) return 0;
  if (cycle === "yearly") return fee / 12;
  if (cycle === "quarterly") return fee / 3;
  return fee;
}

function advanceRenewalDate(baseIso: string, cycle: ProductBillingCycle): string {
  const base = baseIso ? new Date(`${baseIso}T00:00:00`) : new Date();
  const safe = Number.isNaN(base.getTime()) ? new Date() : base;
  const next = new Date(safe.getFullYear(), safe.getMonth(), safe.getDate());
  if (cycle === "yearly") next.setFullYear(next.getFullYear() + 1);
  else if (cycle === "quarterly") next.setMonth(next.getMonth() + 3);
  else next.setMonth(next.getMonth() + 1);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, "0");
  const d = String(next.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getRenewalMeta(
  nextRenewalDate: string,
  status: ProductSubscriberStatus,
  nowMs: number
): {
  bucket: "overdue" | "soon" | "ok";
  label: string;
  pillClass: string;
} | null {
  if (!nextRenewalDate || status === "paused" || status === "churned") {
    return null;
  }
  const dt = new Date(`${nextRenewalDate}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return null;
  const today = new Date(nowMs);
  const startToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const diff = Math.round(
    (dt.getTime() - startToday.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diff < 0) {
    return {
      bucket: "overdue",
      label: `Overdue ${Math.abs(diff)}d`,
      pillClass: "bg-rose-50 text-rose-700 border border-rose-200",
    };
  }
  if (diff === 0) {
    return {
      bucket: "soon",
      label: "Renews today",
      pillClass: "bg-amber-50 text-amber-900 border border-amber-200",
    };
  }
  if (diff <= 7) {
    return {
      bucket: "soon",
      label: `Due in ${diff}d`,
      pillClass: "bg-amber-50 text-amber-900 border border-amber-200",
    };
  }
  return {
    bucket: "ok",
    label: `Renews ${formatDisplayDate(nextRenewalDate)}`,
    pillClass: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  };
}

function buildRenewalWhatsAppUrl(
  sub: ProductSubscriber,
  productName: string,
  renewalLabel: string
): string {
  const digits = sub.phone.replace(/[^\d]/g, "");
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hi ${sub.ownerName || sub.businessName}, gentle reminder for your ${productName} (${sub.planName || "Subscription"}) renewal — ${formatMoney(sub.fee, "INR")} (${renewalLabel}). Please confirm once paid. Thank you! — ANtech Digital`;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(text)}`;
}

type ProductWorkspaceTab = "customers" | "board" | "testcases" | "credentials";

const fieldClass =
  "w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors";

export function ProductsPanel({
  products,
  subscribers,
  issues,
  testCases,
  vaultItems,
  clients,
  clientProjects,
  permissionError = false,
  vaultPermError = false,
  onOpenSettings,
}: {
  products: ProductRecord[];
  subscribers: ProductSubscriber[];
  issues: ProductIssue[];
  testCases: ProductTestCase[];
  vaultItems: VaultRecord[];
  clients: ClientRecord[];
  clientProjects: ClientProject[];
  permissionError?: boolean;
  vaultPermError?: boolean;
  onOpenSettings?: () => void;
}) {
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<ProductWorkspaceTab>("customers");
  const [nowMs] = useState(() => Date.now());

  // ── Product Create/Edit Drawer ──
  const [prodDrawerOpen, setProdDrawerOpen] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [savingProd, setSavingProd] = useState(false);
  const [prodError, setProdError] = useState("");
  const [prodForm, setProdForm] = useState({
    name: "",
    tagline: "",
    category: "SaaS" as ProductCategory,
    status: "active" as ProductStatus,
    liveUrl: "",
    defaultMonthlyFee: "",
    defaultYearlyFee: "",
  });

  // ── Customers Tab State ──
  const [subSearch, setSubSearch] = useState("");
  const [subFilter, setSubFilter] = useState<
    "all" | "active" | "trial" | "overdue" | "paused"
  >("all");
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);
  const [subDrawerOpen, setSubDrawerOpen] = useState(false);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [savingSub, setSavingSub] = useState(false);
  const [subError, setSubError] = useState("");
  const [subForm, setSubForm] = useState({
    businessName: "",
    ownerName: "",
    phone: "",
    email: "",
    city: "",
    address: "",
    planName: "Standard",
    billingCycle: "monthly" as ProductBillingCycle,
    fee: "",
    status: "active" as ProductSubscriberStatus,
    startDate: todayIso(),
    nextRenewalDate: advanceRenewalDate(todayIso(), "monthly"),
    notes: "",
  });

  // Mark Paid Drawer
  const [payingSub, setPayingSub] = useState<ProductSubscriber | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayIso());
  const [payMode, setPayMode] = useState<ExpensePaymentMode>("UPI");
  const [payNote, setPayNote] = useState("");
  const [savingPay, setSavingPay] = useState(false);

  // ── Board Tab State ──
  const [issueViewMode, setIssueViewMode] = useState<"board" | "table">("board");
  const [issueSearch, setIssueSearch] = useState("");
  const [issuePlatformFilter, setIssuePlatformFilter] = useState<
    "all" | ProductPlatform
  >("all");
  const [issueDrawerOpen, setIssueDrawerOpen] = useState(false);
  const [editingIssueId, setEditingIssueId] = useState<string | null>(null);
  const [savingIssue, setSavingIssue] = useState(false);
  const [issueError, setIssueError] = useState("");
  const [uploadingShot, setUploadingShot] = useState(false);
  const [shotPreviewUrl, setShotPreviewUrl] = useState<string | null>(null);
  const [issueForm, setIssueForm] = useState({
    title: "",
    description: "",
    type: "bug" as ProductIssueType,
    platform: "web" as ProductPlatform,
    priority: "medium" as TaskPriority,
    status: "reported" as ProductIssueStatus,
    module: "",
    reportedBy: "",
    subscriberName: "",
    screenshotKey: "",
    screenshotName: "",
  });
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // ── Test Cases Tab State ──
  const [tcSearch, setTcSearch] = useState("");
  const [tcModuleFilter, setTcModuleFilter] = useState("all");
  const [tcPlatformFilter, setTcPlatformFilter] = useState<
    "all" | ProductPlatform
  >("all");
  const [tcStatusFilter, setTcStatusFilter] = useState<
    "all" | ProductTestStatus
  >("all");
  const [tcDrawerOpen, setTcDrawerOpen] = useState(false);
  const [editingTcId, setEditingTcId] = useState<string | null>(null);
  const [savingTc, setSavingTc] = useState(false);
  const [tcError, setTcError] = useState("");
  const [tcForm, setTcForm] = useState({
    module: "General",
    title: "",
    steps: "",
    expectedResult: "",
    actualResult: "",
    platform: "web" as ProductPlatform,
    status: "pending" as ProductTestStatus,
    testedBy: "",
  });

  const activeProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  // Aggregate Hub Metrics
  const hubStats = useMemo(() => {
    const activeSubs = subscribers.filter((s) => s.status === "active");
    const mrr = activeSubs.reduce(
      (sum, s) => sum + computeMonthlyEquivalent(s.fee, s.billingCycle),
      0
    );
    const dueSoonOrOverdue = subscribers.filter((s) => {
      const m = getRenewalMeta(s.nextRenewalDate, s.status, nowMs);
      return m && (m.bucket === "overdue" || m.bucket === "soon");
    }).length;
    return {
      totalProducts: products.length,
      activeSubscribers: activeSubs.length,
      mrr: Math.round(mrr),
      dueSoonOrOverdue,
    };
  }, [products, subscribers, nowMs]);

  // Scoped datasets for activeProduct
  const pSubs = useMemo(
    () =>
      activeProduct
        ? subscribers.filter((s) => s.productId === activeProduct.id)
        : [],
    [subscribers, activeProduct]
  );

  const pIssues = useMemo(
    () =>
      activeProduct
        ? issues.filter((i) => i.productId === activeProduct.id)
        : [],
    [issues, activeProduct]
  );

  const pTestCases = useMemo(
    () =>
      activeProduct
        ? testCases.filter((t) => t.productId === activeProduct.id)
        : [],
    [testCases, activeProduct]
  );

  const pModules = useMemo(() => {
    const set = new Set<string>();
    for (const tc of pTestCases) {
      if (tc.module.trim()) set.add(tc.module.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [pTestCases]);

  // Filtered Subscribers
  const filteredSubs = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return pSubs
      .filter((s) => {
        if (subFilter === "overdue") {
          const rm = getRenewalMeta(s.nextRenewalDate, s.status, nowMs);
          if (!rm || rm.bucket !== "overdue") return false;
        } else if (subFilter !== "all" && s.status !== subFilter) {
          return false;
        }
        if (!q) return true;
        return (
          s.businessName.toLowerCase().includes(q) ||
          s.ownerName.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.planName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const ra = getRenewalMeta(a.nextRenewalDate, a.status, nowMs);
        const rb = getRenewalMeta(b.nextRenewalDate, b.status, nowMs);
        const rank = { overdue: 0, soon: 1, ok: 2 };
        const av = ra ? rank[ra.bucket] : 3;
        const bv = rb ? rank[rb.bucket] : 3;
        if (av !== bv) return av - bv;
        return a.businessName.localeCompare(b.businessName);
      });
  }, [pSubs, subFilter, subSearch, nowMs]);

  // Filtered Issues
  const filteredIssues = useMemo(() => {
    const q = issueSearch.trim().toLowerCase();
    return pIssues.filter((i) => {
      if (issuePlatformFilter !== "all" && i.platform !== issuePlatformFilter) {
        return false;
      }
      if (!q) return true;
      return (
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.module.toLowerCase().includes(q) ||
        i.reportedBy.toLowerCase().includes(q) ||
        i.subscriberName.toLowerCase().includes(q)
      );
    });
  }, [pIssues, issuePlatformFilter, issueSearch]);

  // Filtered Test Cases grouped by module
  const filteredTestCases = useMemo(() => {
    const q = tcSearch.trim().toLowerCase();
    return pTestCases.filter((tc) => {
      if (tcModuleFilter !== "all" && tc.module !== tcModuleFilter) return false;
      if (tcPlatformFilter !== "all" && tc.platform !== tcPlatformFilter) {
        return false;
      }
      if (tcStatusFilter !== "all" && tc.status !== tcStatusFilter) return false;
      if (!q) return true;
      return (
        tc.title.toLowerCase().includes(q) ||
        tc.module.toLowerCase().includes(q) ||
        tc.expectedResult.toLowerCase().includes(q) ||
        tc.actualResult.toLowerCase().includes(q) ||
        tc.testedBy.toLowerCase().includes(q)
      );
    });
  }, [pTestCases, tcModuleFilter, tcPlatformFilter, tcStatusFilter, tcSearch]);

  const groupedTestCases = useMemo(() => {
    const map = new Map<string, ProductTestCase[]>();
    for (const tc of filteredTestCases) {
      const mod = tc.module.trim() || "General";
      const list = map.get(mod) ?? [];
      list.push(tc);
      map.set(mod, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredTestCases]);

  const tcCounts = useMemo(() => {
    const pass = pTestCases.filter((t) => t.status === "pass").length;
    const fail = pTestCases.filter((t) => t.status === "fail").length;
    const blocked = pTestCases.filter((t) => t.status === "blocked").length;
    const pending = pTestCases.filter((t) => t.status === "pending").length;
    const total = pTestCases.length;
    const passRate = total > 0 ? Math.round((pass / total) * 100) : 0;
    return { pass, fail, blocked, pending, total, passRate };
  }, [pTestCases]);

  // ── Handlers: Products ──
  function openAddProduct() {
    setEditingProdId(null);
    setProdForm({
      name: "",
      tagline: "",
      category: "SaaS",
      status: "active",
      liveUrl: "",
      defaultMonthlyFee: "",
      defaultYearlyFee: "",
    });
    setProdError("");
    setProdDrawerOpen(true);
  }

  function openEditProduct(p: ProductRecord) {
    setEditingProdId(p.id);
    setProdForm({
      name: p.name,
      tagline: p.tagline,
      category: p.category,
      status: p.status,
      liveUrl: p.liveUrl,
      defaultMonthlyFee: p.defaultMonthlyFee ? String(p.defaultMonthlyFee) : "",
      defaultYearlyFee: p.defaultYearlyFee ? String(p.defaultYearlyFee) : "",
    });
    setProdError("");
    setProdDrawerOpen(true);
  }

  async function handleSaveProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    if (!prodForm.name.trim()) {
      setProdError("Product name is required.");
      return;
    }
    setSavingProd(true);
    setProdError("");
    const payload = {
      name: prodForm.name.trim(),
      tagline: prodForm.tagline.trim(),
      category: prodForm.category,
      status: prodForm.status,
      liveUrl: prodForm.liveUrl.trim(),
      defaultMonthlyFee: Math.max(0, Number(prodForm.defaultMonthlyFee) || 0),
      defaultYearlyFee: Math.max(0, Number(prodForm.defaultYearlyFee) || 0),
    };
    try {
      if (editingProdId) {
        await updateDoc(doc(db, "products", editingProdId), payload);
      } else {
        const ref = await addDoc(collection(db, "products"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setSelectedProductId(ref.id);
        setActiveTab("customers");
      }
      setProdDrawerOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save product.";
      setProdError(
        msg.toLowerCase().includes("permission")
          ? "Publish the updated security rules from Admin → Settings to enable Products."
          : msg
      );
    } finally {
      setSavingProd(false);
    }
  }

  async function handleDeleteProduct(p: ProductRecord) {
    if (!db) return;
    if (!window.confirm(`Delete product "${p.name}"?`)) return;
    await deleteDoc(doc(db, "products", p.id));
    if (selectedProductId === p.id) setSelectedProductId(null);
  }

  // ── Handlers: Subscribers ──
  function openAddSubscriber() {
    if (!activeProduct) return;
    const today = todayIso();
    setEditingSubId(null);
    setSubForm({
      businessName: "",
      ownerName: "",
      phone: "",
      email: "",
      city: "",
      address: "",
      planName: "Standard",
      billingCycle: "monthly",
      fee: activeProduct.defaultMonthlyFee
        ? String(activeProduct.defaultMonthlyFee)
        : "",
      status: "active",
      startDate: today,
      nextRenewalDate: advanceRenewalDate(today, "monthly"),
      notes: "",
    });
    setSubError("");
    setSubDrawerOpen(true);
  }

  function openEditSubscriber(sub: ProductSubscriber) {
    setEditingSubId(sub.id);
    setSubForm({
      businessName: sub.businessName,
      ownerName: sub.ownerName,
      phone: sub.phone,
      email: sub.email,
      city: sub.city,
      address: sub.address,
      planName: sub.planName,
      billingCycle: sub.billingCycle,
      fee: sub.fee ? String(sub.fee) : "",
      status: sub.status,
      startDate: sub.startDate || todayIso(),
      nextRenewalDate: sub.nextRenewalDate || "",
      notes: sub.notes,
    });
    setSubError("");
    setSubDrawerOpen(true);
  }

  async function handleSaveSubscriber(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !activeProduct) return;
    if (!subForm.businessName.trim()) {
      setSubError("Business / Academy name is required.");
      return;
    }
    setSavingSub(true);
    setSubError("");
    const payload = {
      productId: activeProduct.id,
      businessName: subForm.businessName.trim(),
      ownerName: subForm.ownerName.trim(),
      phone: subForm.phone.trim(),
      email: subForm.email.trim(),
      city: subForm.city.trim(),
      address: subForm.address.trim(),
      planName: subForm.planName.trim() || "Standard",
      billingCycle: subForm.billingCycle,
      fee: Math.max(0, Number(subForm.fee) || 0),
      status: subForm.status,
      startDate: subForm.startDate,
      nextRenewalDate: subForm.nextRenewalDate,
      notes: subForm.notes.trim(),
    };
    try {
      if (editingSubId) {
        await updateDoc(doc(db, "productSubscribers", editingSubId), payload);
      } else {
        await addDoc(collection(db, "productSubscribers"), {
          ...payload,
          payments: [],
          createdAt: serverTimestamp(),
        });
      }
      setSubDrawerOpen(false);
    } catch (err) {
      setSubError(
        err instanceof Error ? err.message : "Could not save customer."
      );
    } finally {
      setSavingSub(false);
    }
  }

  async function handleDeleteSubscriber(sub: ProductSubscriber) {
    if (!db) return;
    if (!window.confirm(`Remove "${sub.businessName}" from subscribers?`)) {
      return;
    }
    await deleteDoc(doc(db, "productSubscribers", sub.id));
  }

  function openMarkPaid(sub: ProductSubscriber) {
    setPayingSub(sub);
    setPayAmount(String(sub.fee || 0));
    setPayDate(todayIso());
    setPayMode("UPI");
    setPayNote("");
  }

  async function handleConfirmPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !payingSub) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;

    setSavingPay(true);
    const periodLabel = new Date(`${payDate}T00:00:00`).toLocaleDateString(
      "en-IN",
      { month: "short", year: "numeric" }
    );
    const payment: ProductPayment = {
      id: `pay-${Date.now()}`,
      amount: amt,
      paidAt: payDate,
      mode: payMode,
      periodLabel,
      note: payNote.trim(),
    };
    const nextRenewal = advanceRenewalDate(
      payingSub.nextRenewalDate || payDate,
      payingSub.billingCycle
    );
    try {
      await updateDoc(doc(db, "productSubscribers", payingSub.id), {
        payments: [...(payingSub.payments ?? []), payment],
        nextRenewalDate: nextRenewal,
        status: "active" as ProductSubscriberStatus,
      });
      setPayingSub(null);
    } finally {
      setSavingPay(false);
    }
  }

  // ── Handlers: Board Issues ──
  function openAddIssue(defaultStatus: ProductIssueStatus = "reported") {
    setEditingIssueId(null);
    setShotPreviewUrl(null);
    setIssueForm({
      title: "",
      description: "",
      type: "bug",
      platform: "web",
      priority: "medium",
      status: defaultStatus,
      module: "",
      reportedBy: "",
      subscriberName: "",
      screenshotKey: "",
      screenshotName: "",
    });
    setIssueError("");
    setIssueDrawerOpen(true);
  }

  async function openEditIssue(issue: ProductIssue) {
    setEditingIssueId(issue.id);
    setShotPreviewUrl(null);
    setIssueForm({
      title: issue.title,
      description: issue.description,
      type: issue.type,
      platform: issue.platform,
      priority: issue.priority,
      status: issue.status,
      module: issue.module,
      reportedBy: issue.reportedBy,
      subscriberName: issue.subscriberName,
      screenshotKey: issue.screenshotKey ?? "",
      screenshotName: issue.screenshotName ?? "",
    });
    setIssueError("");
    setIssueDrawerOpen(true);
    if (issue.screenshotKey) {
      try {
        const url = await getR2DownloadUrl(issue.screenshotKey);
        setShotPreviewUrl(url);
      } catch {
        // Ignore preview fetch failure
      }
    }
  }

  async function handleScreenshotPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeProduct) return;
    setUploadingShot(true);
    setIssueError("");
    try {
      const uploaded = await uploadFileToR2({
        file,
        category: "document",
        clientUid: `product_${activeProduct.id}`,
        projectId: "issues",
      });
      setIssueForm((prev) => ({
        ...prev,
        screenshotKey: uploaded.key,
        screenshotName: uploaded.name,
      }));
      const url = await getR2DownloadUrl(uploaded.key);
      setShotPreviewUrl(url);
    } catch (err) {
      setIssueError(
        err instanceof Error ? err.message : "Could not upload screenshot."
      );
    } finally {
      setUploadingShot(false);
      e.target.value = "";
    }
  }

  async function handleRemoveScreenshot() {
    const key = issueForm.screenshotKey;
    setIssueForm((prev) => ({
      ...prev,
      screenshotKey: "",
      screenshotName: "",
    }));
    setShotPreviewUrl(null);
    if (key) {
      try {
        await deleteFileFromR2(key);
      } catch {
        // Non-blocking cleanup
      }
    }
  }

  async function handleSaveIssue(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !activeProduct) return;
    if (!issueForm.title.trim()) {
      setIssueError("Title is required.");
      return;
    }
    setSavingIssue(true);
    setIssueError("");
    const payload = {
      productId: activeProduct.id,
      title: issueForm.title.trim(),
      description: issueForm.description.trim(),
      type: issueForm.type,
      platform: issueForm.platform,
      priority: issueForm.priority,
      status: issueForm.status,
      module: issueForm.module.trim(),
      reportedBy: issueForm.reportedBy.trim(),
      subscriberName: issueForm.subscriberName.trim(),
      screenshotKey: issueForm.screenshotKey,
      screenshotName: issueForm.screenshotName,
      updatedAt: serverTimestamp(),
    };
    try {
      if (editingIssueId) {
        await updateDoc(doc(db, "productIssues", editingIssueId), payload);
      } else {
        await addDoc(collection(db, "productIssues"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setIssueDrawerOpen(false);
    } catch (err) {
      setIssueError(
        err instanceof Error ? err.message : "Could not save item."
      );
    } finally {
      setSavingIssue(false);
    }
  }

  async function handleMoveIssue(issueId: string, nextStatus: ProductIssueStatus) {
    if (!db) return;
    await updateDoc(doc(db, "productIssues", issueId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  }

  async function handleDeleteIssue(issue: ProductIssue) {
    if (!db) return;
    if (!window.confirm(`Delete "${issue.title}"?`)) return;
    await deleteDoc(doc(db, "productIssues", issue.id));
    if (issue.screenshotKey) {
      try {
        await deleteFileFromR2(issue.screenshotKey);
      } catch {
        // ignore
      }
    }
  }

  async function openLightbox(key: string) {
    try {
      const url = await getR2DownloadUrl(key);
      setLightboxUrl(url);
    } catch {
      alert("Could not load screenshot preview.");
    }
  }

  // ── Handlers: Test Cases ──
  function openAddTestCase() {
    setEditingTcId(null);
    setTcForm({
      module: pModules[0] || "General",
      title: "",
      steps: "",
      expectedResult: "",
      actualResult: "",
      platform: "web",
      status: "pending",
      testedBy: "",
    });
    setTcError("");
    setTcDrawerOpen(true);
  }

  function openEditTestCase(tc: ProductTestCase) {
    setEditingTcId(tc.id);
    setTcForm({
      module: tc.module || "General",
      title: tc.title,
      steps: tc.steps,
      expectedResult: tc.expectedResult,
      actualResult: tc.actualResult,
      platform: tc.platform,
      status: tc.status,
      testedBy: tc.testedBy,
    });
    setTcError("");
    setTcDrawerOpen(true);
  }

  async function handleSaveTestCase(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !activeProduct) return;
    if (!tcForm.title.trim()) {
      setTcError("Test case title is required.");
      return;
    }
    setSavingTc(true);
    setTcError("");
    const payload = {
      productId: activeProduct.id,
      module: tcForm.module.trim() || "General",
      title: tcForm.title.trim(),
      steps: tcForm.steps.trim(),
      expectedResult: tcForm.expectedResult.trim(),
      actualResult: tcForm.actualResult.trim(),
      platform: tcForm.platform,
      status: tcForm.status,
      testedBy: tcForm.testedBy.trim(),
      lastTestedAt: tcForm.status !== "pending" ? todayIso() : "",
    };
    try {
      if (editingTcId) {
        await updateDoc(doc(db, "productTestCases", editingTcId), payload);
      } else {
        await addDoc(collection(db, "productTestCases"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setTcDrawerOpen(false);
    } catch (err) {
      setTcError(
        err instanceof Error ? err.message : "Could not save test case."
      );
    } finally {
      setSavingTc(false);
    }
  }

  async function handleQuickTestStatus(
    tc: ProductTestCase,
    nextStatus: ProductTestStatus
  ) {
    if (!db) return;
    await updateDoc(doc(db, "productTestCases", tc.id), {
      status: nextStatus,
      lastTestedAt: nextStatus !== "pending" ? todayIso() : tc.lastTestedAt,
    });
  }

  async function handleRaiseBugFromTestCase(tc: ProductTestCase) {
    if (!db || !activeProduct) return;
    const descLines = [
      tc.steps ? `Steps:\n${tc.steps}` : "",
      tc.expectedResult ? `Expected: ${tc.expectedResult}` : "",
      tc.actualResult ? `Actual: ${tc.actualResult}` : "",
    ].filter(Boolean);

    const ref = await addDoc(collection(db, "productIssues"), {
      productId: activeProduct.id,
      title: `[QA Fail] ${tc.title}`,
      description: descLines.join("\n\n"),
      type: "bug" as ProductIssueType,
      platform: tc.platform,
      priority: "high" as TaskPriority,
      status: "reported" as ProductIssueStatus,
      module: tc.module,
      reportedBy: tc.testedBy || "QA",
      subscriberName: "",
      screenshotKey: "",
      screenshotName: "",
      linkedTestCaseId: tc.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, "productTestCases", tc.id), {
      linkedIssueId: ref.id,
    });
  }

  async function handleDeleteTestCase(tc: ProductTestCase) {
    if (!db) return;
    if (!window.confirm(`Delete test case "${tc.title}"?`)) return;
    await deleteDoc(doc(db, "productTestCases", tc.id));
  }

  const WORKSPACE_TABS: {
    id: ProductWorkspaceTab;
    label: string;
    icon: typeof Users;
    badge?: string;
  }[] = [
    {
      id: "customers",
      label: "Customers",
      icon: Users,
      badge: pSubs.length > 0 ? String(pSubs.length) : undefined,
    },
    {
      id: "board",
      label: "Board",
      icon: LayoutGrid,
      badge:
        pIssues.filter((i) => i.status !== "done").length > 0
          ? String(pIssues.filter((i) => i.status !== "done").length)
          : undefined,
    },
    {
      id: "testcases",
      label: "Test Cases",
      icon: ClipboardCheck,
      badge:
        tcCounts.total > 0
          ? `${tcCounts.pass}/${tcCounts.total}`
          : undefined,
    },
    {
      id: "credentials",
      label: "Credentials",
      icon: KeyRound,
      badge: activeProduct
        ? vaultItems.filter((v) => v.clientUid === `product:${activeProduct.id}`)
            .length > 0
          ? String(
              vaultItems.filter(
                (v) => v.clientUid === `product:${activeProduct.id}`
              ).length
            )
          : undefined
        : undefined,
    },
  ];

  return (
    <div className="space-y-5 min-w-0">
      {/* Permission Alert */}
      {permissionError && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold">Security rules update required.</strong>{" "}
              Publish the updated security rules from Admin → Settings to enable
              the Products Hub.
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

      {/* ───────── MODE 1: PRODUCTS HUB GRID ───────── */}
      {!activeProduct ? (
        <div className="space-y-5">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#14110f]">
                Own Products Hub
              </h2>
              <p className="text-xs text-[#6b635b] mt-0.5">
                Manage TuitionSuite, Gym Management, or any SaaS — subscribers,
                renewals, QA test cases &amp; bugs (no client portal logins).
              </p>
            </div>
            <button
              type="button"
              onClick={openAddProduct}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          </div>

          {/* Hub Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="relative overflow-hidden rounded-3xl bg-[#14110f] text-white p-5 border border-[#14110f]">
              <div className="bg-grid-dark absolute inset-0 opacity-45" />
              <div className="relative z-10">
                <span className="text-[11px] font-semibold text-white/65">
                  Estimated MRR
                </span>
                <div className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {formatMoney(hubStats.mrr, "INR")}
                </div>
                <div className="mt-1 text-[11px] text-[#ffb52e]">
                  From {hubStats.activeSubscribers} active subscribers
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-5 border border-[#e8e0d4]">
              <span className="text-[11px] font-semibold text-[#6b635b]">
                Products
              </span>
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#14110f]">
                {hubStats.totalProducts}
              </div>
              <div className="mt-1 text-[11px] text-[#9a9189]">
                In-house SaaS &amp; apps
              </div>
            </div>

            <div className="rounded-3xl bg-white p-5 border border-[#e8e0d4]">
              <span className="text-[11px] font-semibold text-[#6b635b]">
                Active Subscribers
              </span>
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#14110f]">
                {hubStats.activeSubscribers}
              </div>
              <div className="mt-1 text-[11px] text-[#9a9189]">
                {subscribers.length} total tracked
              </div>
            </div>

            <div className="rounded-3xl bg-white p-5 border border-[#e8e0d4]">
              <span className="text-[11px] font-semibold text-[#6b635b]">
                Renewals Due / Overdue
              </span>
              <div
                className={`mt-2 text-2xl sm:text-3xl font-extrabold ${
                  hubStats.dueSoonOrOverdue > 0
                    ? "text-rose-700"
                    : "text-[#14110f]"
                }`}
              >
                {hubStats.dueSoonOrOverdue}
              </div>
              <div className="mt-1 text-[11px] text-[#9a9189]">
                Within 7 days or past due
              </div>
            </div>
          </div>

          {/* Product Cards Grid */}
          {products.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
              <Package className="w-10 h-10 text-[#9a9189] mx-auto" />
              <h3 className="mt-3 text-sm font-bold text-[#14110f]">
                No products added yet
              </h3>
              <p className="mt-1 text-xs text-[#6b635b] max-w-md mx-auto">
                Add your first product like <strong>TuitionSuite</strong> or{" "}
                <strong>Gym Management</strong> to manage subscribers, renewals,
                Web/Mobile bugs, and QA test cases.
              </p>
              <button
                type="button"
                onClick={openAddProduct}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#ee4412] hover:bg-[#d63a0b] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Product
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {products.map((prod) => {
                const prodSubs = subscribers.filter(
                  (s) => s.productId === prod.id
                );
                const prodActive = prodSubs.filter((s) => s.status === "active");
                const prodMrr = Math.round(
                  prodActive.reduce(
                    (s, x) =>
                      s + computeMonthlyEquivalent(x.fee, x.billingCycle),
                    0
                  )
                );
                const prodIssuesOpen = issues.filter(
                  (i) => i.productId === prod.id && i.status !== "done"
                ).length;
                const prodCases = testCases.filter(
                  (t) => t.productId === prod.id
                );
                const prodPassed = prodCases.filter(
                  (t) => t.status === "pass"
                ).length;
                const prodPassPct =
                  prodCases.length > 0
                    ? Math.round((prodPassed / prodCases.length) * 100)
                    : 0;
                const prodDueCount = prodSubs.filter((s) => {
                  const rm = getRenewalMeta(s.nextRenewalDate, s.status, nowMs);
                  return rm && (rm.bucket === "overdue" || rm.bucket === "soon");
                }).length;

                return (
                  <motion.div
                    key={prod.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className="rounded-3xl bg-white border border-[#e8e0d4] hover:border-[#ee4412]/50 p-5 flex flex-col justify-between gap-4 shadow-2xs transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#14110f] text-white font-extrabold text-sm">
                            {prod.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold text-[#14110f] truncate">
                              {prod.name}
                            </h3>
                            <p className="text-[11px] text-[#6b635b] truncate">
                              {prod.tagline || prod.category}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            PRODUCT_STATUS_META[prod.status].pillClass
                          }`}
                        >
                          {PRODUCT_STATUS_META[prod.status].label}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] p-2.5">
                          <div className="text-[10px] text-[#6b635b] font-semibold">
                            Customers
                          </div>
                          <div className="text-base font-extrabold text-[#14110f]">
                            {prodSubs.length}
                          </div>
                        </div>
                        <div className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] p-2.5">
                          <div className="text-[10px] text-[#6b635b] font-semibold">
                            MRR
                          </div>
                          <div className="text-sm font-extrabold text-[#14110f] truncate">
                            {formatMoney(prodMrr, "INR")}
                          </div>
                        </div>
                        <div className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] p-2.5">
                          <div className="text-[10px] text-[#6b635b] font-semibold">
                            Open Bugs
                          </div>
                          <div
                            className={`text-base font-extrabold ${
                              prodIssuesOpen > 0
                                ? "text-[#ee4412]"
                                : "text-[#14110f]"
                            }`}
                          >
                            {prodIssuesOpen}
                          </div>
                        </div>
                      </div>

                      {prodCases.length > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[#6b635b] font-semibold">
                              QA Test Pass Rate
                            </span>
                            <span className="font-bold text-[#14110f]">
                              {prodPassed}/{prodCases.length} ({prodPassPct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#efe9df] overflow-hidden">
                            <div
                              style={{ width: `${prodPassPct}%` }}
                              className="h-full rounded-full bg-emerald-600"
                            />
                          </div>
                        </div>
                      )}

                      {prodDueCount > 0 && (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[10.5px] font-bold text-rose-700">
                          <Clock className="w-3 h-3" />
                          {prodDueCount} renewal{prodDueCount > 1 ? "s" : ""} due
                          / overdue
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#efe9df]">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditProduct(prod)}
                          aria-label="Edit product"
                          className="rounded-full p-2 border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f] hover:bg-[#f3ede4] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod)}
                          aria-label="Delete product"
                          className="rounded-full p-2 border border-[#e8e0d4] text-[#6b635b] hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProductId(prod.id);
                          setActiveTab("customers");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#14110f] hover:bg-[#ee4412] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        Open Workspace
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ───────── MODE 2: SELECTED PRODUCT WORKSPACE ───────── */
        <div className="space-y-4 min-w-0">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedProductId(null)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3.5 py-1.5 text-xs font-semibold text-[#14110f] cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                All Products
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[#14110f] truncate">
                    {activeProduct.name}
                  </h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      PRODUCT_STATUS_META[activeProduct.status].pillClass
                    }`}
                  >
                    {PRODUCT_STATUS_META[activeProduct.status].label}
                  </span>
                </div>
                {activeProduct.tagline && (
                  <p className="text-[11.5px] text-[#6b635b] truncate">
                    {activeProduct.tagline}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeProduct.liveUrl && (
                <a
                  href={activeProduct.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3.5 py-1.5 text-xs font-semibold text-[#14110f]"
                >
                  Live App
                  <ExternalLink className="w-3 h-3 text-[#ee4412]" />
                </a>
              )}
              <button
                type="button"
                onClick={() => openEditProduct(activeProduct)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3.5 py-1.5 text-xs font-semibold text-[#14110f] cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                Edit Product
              </button>
            </div>
          </div>

          {/* 4-Tab Bar */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-white border border-[#e8e0d4] p-1">
            {WORKSPACE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "text-white"
                      : "text-[#6b635b] hover:text-[#14110f]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="productWorkspaceTabPill"
                      transition={{
                        type: "spring",
                        stiffness: 440,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-xl bg-[#14110f]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                    {tab.badge && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-[#f3ede4] text-[#6b635b]"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <AnimatePresence mode="wait">
            {/* ──────── TAB 1: CUSTOMERS / SUBSCRIBERS ──────── */}
            {activeTab === "customers" && (
              <motion.div
                key="tab-customers"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {/* Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={subSearch}
                        onChange={(e) => setSubSearch(e.target.value)}
                        placeholder="Search academy, owner, city..."
                        className="w-full rounded-full border border-[#e8e0d4] bg-white pl-9 pr-3.5 py-2 text-xs text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
                      />
                    </div>

                    <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white border border-[#e8e0d4] p-1">
                      {(
                        ["all", "active", "trial", "overdue", "paused"] as const
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setSubFilter(st)}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize cursor-pointer ${
                            subFilter === st
                              ? "bg-[#14110f] text-white"
                              : "text-[#6b635b] hover:text-[#14110f]"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={openAddSubscriber}
                    className="bg-[#ee4412] hover:bg-[#d63a0b] inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Customer
                  </button>
                </div>

                {filteredSubs.length === 0 ? (
                  <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
                    <Users className="w-8 h-8 text-[#9a9189] mx-auto" />
                    <p className="mt-2.5 text-sm font-bold text-[#14110f]">
                      No customers added to {activeProduct.name} yet
                    </p>
                    <p className="mt-1 text-xs text-[#6b635b]">
                      Track every coaching class / gym subscriber, their plan,
                      fee, and renewal date — no portal logins needed.
                    </p>
                    <button
                      type="button"
                      onClick={openAddSubscriber}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#ee4412] hover:bg-[#d63a0b] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add First Customer
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredSubs.map((sub) => {
                      const rm = getRenewalMeta(
                        sub.nextRenewalDate,
                        sub.status,
                        nowMs
                      );
                      const isExpanded = expandedSubId === sub.id;
                      const totalPaid = (sub.payments ?? []).reduce(
                        (s, p) => s + p.amount,
                        0
                      );

                      return (
                        <div
                          key={sub.id}
                          className="rounded-2xl bg-white border border-[#e8e0d4] p-4 space-y-3 shadow-2xs"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-bold text-[#14110f]">
                                  {sub.businessName}
                                </h4>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    SUB_STATUS_META[sub.status].pillClass
                                  }`}
                                >
                                  {SUB_STATUS_META[sub.status].label}
                                </span>
                                <span className="rounded-full bg-[#f3ede4] px-2 py-0.5 text-[10px] font-semibold text-[#3f3934]">
                                  {sub.planName} ·{" "}
                                  {formatMoney(sub.fee, "INR")}
                                  {BILLING_CYCLE_SHORT[sub.billingCycle]}
                                </span>
                                {rm && (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${rm.pillClass}`}
                                  >
                                    <Calendar className="w-2.5 h-2.5" />
                                    {rm.label}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-[#6b635b]">
                                {sub.ownerName && <span>{sub.ownerName}</span>}
                                {sub.phone && <span>· {sub.phone}</span>}
                                {sub.city && <span>· {sub.city}</span>}
                                {totalPaid > 0 && (
                                  <span className="text-emerald-700 font-semibold">
                                    · {formatMoney(totalPaid, "INR")} collected
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openMarkPaid(sub)}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                              >
                                <IndianRupee className="w-3 h-3" />
                                Mark Paid
                              </button>

                              {sub.phone && (
                                <a
                                  href={`tel:${sub.phone.replace(/[^\d+]/g, "")}`}
                                  className="inline-flex items-center gap-1 rounded-full border border-[#e8e0d4] bg-[#fbf8f3] hover:bg-[#f3ede4] px-2.5 py-1.5 text-[11px] font-semibold text-[#14110f]"
                                >
                                  <Phone className="w-3 h-3 text-[#ee4412]" />
                                  Call
                                </a>
                              )}

                              {sub.phone && (
                                <a
                                  href={buildRenewalWhatsAppUrl(
                                    sub,
                                    activeProduct.name,
                                    rm?.label ||
                                      formatDisplayDate(sub.nextRenewalDate)
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full bg-[#14110f] hover:bg-emerald-700 text-white px-3 py-1.5 text-[11px] font-semibold"
                                >
                                  <MessageCircle className="w-3 h-3 text-emerald-400" />
                                  Remind
                                </a>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSubId(isExpanded ? null : sub.id)
                                }
                                title="Payment history & notes"
                                className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f] hover:bg-[#f3ede4] cursor-pointer"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditSubscriber(sub)}
                                aria-label="Edit customer"
                                className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f] hover:bg-[#f3ede4] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSubscriber(sub)}
                                aria-label="Delete customer"
                                className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="pt-3 border-t border-[#efe9df] space-y-2.5 text-xs">
                              {(sub.address || sub.notes) && (
                                <div className="rounded-xl bg-[#fbf8f3] border border-[#ece4d8] p-3 text-[#3f3934] space-y-1">
                                  {sub.address && (
                                    <div>
                                      <strong>Address:</strong> {sub.address}
                                    </div>
                                  )}
                                  {sub.notes && (
                                    <div>
                                      <strong>Note:</strong> {sub.notes}
                                    </div>
                                  )}
                                </div>
                              )}

                              <div>
                                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#9a9189] mb-1.5">
                                  Payment History ({sub.payments?.length ?? 0})
                                </div>
                                {!sub.payments || sub.payments.length === 0 ? (
                                  <p className="text-[#6b635b] text-[11px]">
                                    No renewals recorded yet.
                                  </p>
                                ) : (
                                  <div className="divide-y divide-[#f0e9df] rounded-xl border border-[#ece4d8] bg-[#fbf8f3]/50 px-3">
                                    {[...sub.payments].reverse().map((p) => (
                                      <div
                                        key={p.id}
                                        className="py-2 flex items-center justify-between gap-2"
                                      >
                                        <div>
                                          <strong className="text-[#14110f]">
                                            {p.periodLabel}
                                          </strong>{" "}
                                          <span className="text-[#6b635b]">
                                            · {formatDisplayDate(p.paidAt)} ·{" "}
                                            {p.mode}
                                            {p.note ? ` · ${p.note}` : ""}
                                          </span>
                                        </div>
                                        <span className="font-bold text-emerald-700">
                                          {formatMoney(p.amount, "INR")}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {/* ──────── TAB 2: PRODUCT BOARD (BUGS / FEATURES / POINTS) ──────── */}
            {activeTab === "board" && (
              <motion.div
                key="tab-board"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {/* Board Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                    <div className="relative w-full sm:w-56">
                      <Search className="w-3.5 h-3.5 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={issueSearch}
                        onChange={(e) => setIssueSearch(e.target.value)}
                        placeholder="Search bugs, modules..."
                        className="w-full rounded-full border border-[#e8e0d4] bg-white pl-9 pr-3.5 py-2 text-xs text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
                      />
                    </div>

                    <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e8e0d4] p-1">
                      {(["all", "web", "mobile", "both"] as const).map((pl) => (
                        <button
                          key={pl}
                          type="button"
                          onClick={() => setIssuePlatformFilter(pl)}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                            issuePlatformFilter === pl
                              ? "bg-[#14110f] text-white"
                              : "text-[#6b635b] hover:text-[#14110f]"
                          }`}
                        >
                          {pl === "all"
                            ? "All"
                            : pl === "both"
                            ? "Both"
                            : pl.charAt(0).toUpperCase() + pl.slice(1)}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e8e0d4] p-1">
                      <button
                        type="button"
                        onClick={() => setIssueViewMode("board")}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                          issueViewMode === "board"
                            ? "bg-[#f3ede4] text-[#14110f]"
                            : "text-[#6b635b]"
                        }`}
                      >
                        <LayoutGrid className="w-3 h-3" />
                        Board
                      </button>
                      <button
                        type="button"
                        onClick={() => setIssueViewMode("table")}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                          issueViewMode === "table"
                            ? "bg-[#f3ede4] text-[#14110f]"
                            : "text-[#6b635b]"
                        }`}
                      >
                        <Table2 className="w-3 h-3" />
                        Table
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddIssue("reported")}
                    className="bg-[#ee4412] hover:bg-[#d63a0b] inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Bug / Point
                  </button>
                </div>

                {issueViewMode === "board" ? (
                  <div className="overflow-x-auto pb-2">
                    <div className="grid grid-cols-5 gap-3 min-w-[980px]">
                      {ISSUE_COLUMNS.map((col) => {
                        const colItems = filteredIssues.filter(
                          (i) => i.status === col.id
                        );
                        return (
                          <div
                            key={col.id}
                            className="rounded-2xl bg-[#fbf8f3] border border-[#e8e0d4] p-3 flex flex-col gap-2.5 min-h-[340px]"
                          >
                            <div className="flex items-center justify-between px-1">
                              <div className="flex items-center gap-2 text-xs font-bold text-[#14110f]">
                                <span
                                  className={`h-2 w-2 rounded-full ${col.dot}`}
                                />
                                {col.label}
                                <span className="rounded-full bg-white border border-[#e8e0d4] px-1.5 py-0.5 text-[10px] font-bold text-[#6b635b]">
                                  {colItems.length}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => openAddIssue(col.id)}
                                aria-label={`Add point to ${col.label}`}
                                className="rounded-full p-1 text-[#6b635b] hover:bg-white hover:text-[#14110f] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {colItems.map((issue) => {
                              const tMeta = ISSUE_TYPE_META[issue.type];
                              const pMeta = PLATFORM_META[issue.platform];
                              const PIcon = pMeta.icon;
                              return (
                                <div
                                  key={issue.id}
                                  className="rounded-xl bg-white border border-[#e8e0d4] p-3 space-y-2 shadow-2xs hover:border-[#c9bfb0] transition-colors"
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${tMeta.pillClass}`}
                                    >
                                      {tMeta.label}
                                    </span>
                                    <span
                                      className={`h-2 w-2 rounded-full ${
                                        PRIORITY_DOT[issue.priority]
                                      }`}
                                      title={`${issue.priority} priority`}
                                    />
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => openEditIssue(issue)}
                                    className="text-left text-xs font-bold text-[#14110f] hover:text-[#ee4412] leading-snug block w-full cursor-pointer"
                                  >
                                    {issue.title}
                                  </button>

                                  <div className="flex flex-wrap items-center gap-1">
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold ${pMeta.pillClass}`}
                                    >
                                      <PIcon className="w-2.5 h-2.5" />
                                      {pMeta.label}
                                    </span>
                                    {issue.module && (
                                      <span className="rounded-md bg-[#f3ede4] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#6b635b]">
                                        {issue.module}
                                      </span>
                                    )}
                                    {issue.screenshotKey && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openLightbox(issue.screenshotKey!)
                                        }
                                        className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-800 cursor-pointer"
                                      >
                                        <ImagePlus className="w-2.5 h-2.5" />
                                        Img
                                      </button>
                                    )}
                                  </div>

                                  {(issue.reportedBy ||
                                    issue.subscriberName) && (
                                    <div className="text-[10px] text-[#9a9189] truncate">
                                      {issue.reportedBy
                                        ? `By ${issue.reportedBy}`
                                        : ""}
                                      {issue.reportedBy && issue.subscriberName
                                        ? " · "
                                        : ""}
                                      {issue.subscriberName}
                                    </div>
                                  )}

                                  <div className="pt-1 border-t border-[#f0e9df] flex items-center justify-between gap-1">
                                    <select
                                      aria-label="Move issue status"
                                      value={issue.status}
                                      onChange={(e) =>
                                        handleMoveIssue(
                                          issue.id,
                                          e.target.value as ProductIssueStatus
                                        )
                                      }
                                      className="rounded-lg bg-[#f3ede4] px-2 py-1 text-[10px] font-semibold text-[#14110f] focus:outline-none cursor-pointer"
                                    >
                                      {ISSUE_COLUMNS.map((c) => (
                                        <option key={c.id} value={c.id}>
                                          {c.label}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteIssue(issue)}
                                      aria-label="Delete point"
                                      className="p-1 text-[#9a9189] hover:text-rose-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}

                            {colItems.length === 0 && (
                              <button
                                type="button"
                                onClick={() => openAddIssue(col.id)}
                                className="rounded-xl border border-dashed border-[#dfd5c6] hover:border-[#ee4412] py-6 text-[11px] font-semibold text-[#9a9189] hover:text-[#ee4412] transition-colors cursor-pointer"
                              >
                                + Add item
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* Table View */
                  <div className="rounded-3xl bg-white border border-[#e8e0d4] overflow-x-auto shadow-2xs">
                    <table className="w-full text-left border-collapse min-w-[720px]">
                      <thead>
                        <tr className="border-b border-[#efe9df] text-[10.5px] font-bold uppercase tracking-wider text-[#9a9189] bg-[#fbf8f3]">
                          <th className="px-4 py-3">Issue / Point</th>
                          <th className="px-3 py-3">Type</th>
                          <th className="px-3 py-3">Platform</th>
                          <th className="px-3 py-3">Module</th>
                          <th className="px-3 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0e9df] text-xs">
                        {filteredIssues.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-4 py-10 text-center text-[#6b635b]"
                            >
                              No bugs or feature points yet.
                            </td>
                          </tr>
                        ) : (
                          filteredIssues.map((issue) => {
                            const tMeta = ISSUE_TYPE_META[issue.type];
                            const pMeta = PLATFORM_META[issue.platform];
                            return (
                              <tr
                                key={issue.id}
                                className="hover:bg-[#fbf8f3]/70"
                              >
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    onClick={() => openEditIssue(issue)}
                                    className="font-bold text-[#14110f] hover:text-[#ee4412] text-left cursor-pointer"
                                  >
                                    {issue.title}
                                  </button>
                                  {issue.reportedBy && (
                                    <div className="text-[10.5px] text-[#9a9189]">
                                      By {issue.reportedBy}
                                      {issue.subscriberName
                                        ? ` · ${issue.subscriberName}`
                                        : ""}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3 py-3">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tMeta.pillClass}`}
                                  >
                                    {tMeta.label}
                                  </span>
                                </td>
                                <td className="px-3 py-3">
                                  <span
                                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${pMeta.pillClass}`}
                                  >
                                    {pMeta.label}
                                  </span>
                                </td>
                                <td className="px-3 py-3 text-[#6b635b]">
                                  {issue.module || "—"}
                                </td>
                                <td className="px-3 py-3">
                                  <select
                                    aria-label="Issue status"
                                    value={issue.status}
                                    onChange={(e) =>
                                      handleMoveIssue(
                                        issue.id,
                                        e.target.value as ProductIssueStatus
                                      )
                                    }
                                    className="rounded-lg bg-[#f3ede4] px-2.5 py-1 text-[11px] font-semibold text-[#14110f] cursor-pointer"
                                  >
                                    {ISSUE_COLUMNS.map((c) => (
                                      <option key={c.id} value={c.id}>
                                        {c.label}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    {issue.screenshotKey && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openLightbox(issue.screenshotKey!)
                                        }
                                        className="rounded-full p-1.5 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                                        title="View screenshot"
                                      >
                                        <ImagePlus className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => openEditIssue(issue)}
                                      className="rounded-full p-1.5 text-[#6b635b] hover:bg-[#f3ede4] cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteIssue(issue)}
                                      className="rounded-full p-1.5 text-[#6b635b] hover:text-rose-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {/* ──────── TAB 3: TEST CASES / QA SCENARIOS ──────── */}
            {activeTab === "testcases" && (
              <motion.div
                key="tab-testcases"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {/* QA Pass Rate Summary Bar */}
                <div className="rounded-3xl bg-white border border-[#e8e0d4] p-5 space-y-3 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#14110f]">
                        QA Test Cases &amp; Scenarios
                      </h3>
                      <p className="text-[11px] text-[#6b635b]">
                        Mark scenarios Pass / Fail — any failed case can be
                        raised straight to the Board in 1 click.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openAddTestCase}
                      className="bg-[#ee4412] hover:bg-[#d63a0b] inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Test Case
                    </button>
                  </div>

                  {tcCounts.total > 0 && (
                    <>
                      <div className="h-2.5 w-full rounded-full bg-[#efe9df] overflow-hidden flex">
                        <div
                          style={{
                            width: `${(tcCounts.pass / tcCounts.total) * 100}%`,
                          }}
                          className="bg-emerald-600 transition-all"
                        />
                        <div
                          style={{
                            width: `${(tcCounts.fail / tcCounts.total) * 100}%`,
                          }}
                          className="bg-rose-600 transition-all"
                        />
                        <div
                          style={{
                            width: `${(tcCounts.blocked / tcCounts.total) * 100}%`,
                          }}
                          className="bg-amber-500 transition-all"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold">
                        <span className="text-emerald-700">
                          {tcCounts.pass} Passed ({tcCounts.passRate}%)
                        </span>
                        <span className="text-rose-700">
                          {tcCounts.fail} Failed
                        </span>
                        <span className="text-amber-700">
                          {tcCounts.blocked} Blocked
                        </span>
                        <span className="text-[#6b635b]">
                          {tcCounts.pending} Pending
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-[#9a9189] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={tcSearch}
                      onChange={(e) => setTcSearch(e.target.value)}
                      placeholder="Search test cases..."
                      className="w-full rounded-full border border-[#e8e0d4] bg-white pl-9 pr-3.5 py-2 text-xs text-[#14110f] placeholder:text-[#9a9189] focus:border-[#ee4412] focus:outline-none"
                    />
                  </div>

                  {pModules.length > 0 && (
                    <div className="relative">
                      <select
                        aria-label="Filter by module"
                        value={tcModuleFilter}
                        onChange={(e) => setTcModuleFilter(e.target.value)}
                        className="appearance-none rounded-full border border-[#e8e0d4] bg-white pl-3.5 pr-8 py-2 text-xs font-semibold text-[#14110f] cursor-pointer"
                      >
                        <option value="all">All Modules</option>
                        {pModules.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                  )}

                  <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e8e0d4] p-1">
                    {(["all", "web", "mobile", "both"] as const).map((pl) => (
                      <button
                        key={pl}
                        type="button"
                        onClick={() => setTcPlatformFilter(pl)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                          tcPlatformFilter === pl
                            ? "bg-[#14110f] text-white"
                            : "text-[#6b635b]"
                        }`}
                      >
                        {pl === "all" ? "All" : pl === "both" ? "Both" : pl}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white border border-[#e8e0d4] p-1">
                    {(
                      ["all", "pending", "pass", "fail", "blocked"] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTcStatusFilter(st)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize cursor-pointer ${
                          tcStatusFilter === st
                            ? "bg-[#ee4412] text-white"
                            : "text-[#6b635b]"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grouped Modules */}
                {groupedTestCases.length === 0 ? (
                  <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
                    <ClipboardCheck className="w-8 h-8 text-[#9a9189] mx-auto" />
                    <p className="mt-2.5 text-sm font-bold text-[#14110f]">
                      No test cases added yet
                    </p>
                    <p className="mt-1 text-xs text-[#6b635b] max-w-sm mx-auto">
                      Add QA scenarios grouped by module (Auth, Fees,
                      Attendance, Exams, Reports) so you never ship a broken
                      build.
                    </p>
                    <button
                      type="button"
                      onClick={openAddTestCase}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#ee4412] hover:bg-[#d63a0b] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add First Test Case
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {groupedTestCases.map(([modName, list]) => {
                      const modPass = list.filter(
                        (t) => t.status === "pass"
                      ).length;
                      return (
                        <div
                          key={modName}
                          className="rounded-3xl bg-white border border-[#e8e0d4] overflow-hidden shadow-2xs"
                        >
                          <div className="px-5 py-3 bg-[#fbf8f3] border-b border-[#efe9df] flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#14110f]">
                                {modName}
                              </h4>
                              <span className="rounded-full bg-white border border-[#e8e0d4] px-2 py-0.5 text-[10px] font-bold text-[#6b635b]">
                                {modPass}/{list.length} passed
                              </span>
                            </div>
                          </div>

                          <div className="divide-y divide-[#f0e9df]">
                            {list.map((tc) => {
                              const pMeta = PLATFORM_META[tc.platform];
                              const linkedIssue = tc.linkedIssueId
                                ? pIssues.find((i) => i.id === tc.linkedIssueId)
                                : null;
                              return (
                                <div
                                  key={tc.id}
                                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                                >
                                  <div className="min-w-0 space-y-1 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-sm font-bold text-[#14110f]">
                                        {tc.title}
                                      </span>
                                      <span
                                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${pMeta.pillClass}`}
                                      >
                                        {pMeta.label}
                                      </span>
                                      {linkedIssue && (
                                        <button
                                          type="button"
                                          onClick={() => setActiveTab("board")}
                                          className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700 cursor-pointer"
                                        >
                                          <Bug className="w-2.5 h-2.5" />
                                          On Board ({linkedIssue.status})
                                        </button>
                                      )}
                                    </div>
                                    {tc.expectedResult && (
                                      <p className="text-xs text-[#6b635b]">
                                        <strong>Expected:</strong>{" "}
                                        {tc.expectedResult}
                                      </p>
                                    )}
                                    {tc.actualResult && (
                                      <p className="text-xs text-[#3f3934]">
                                        <strong>Actual:</strong>{" "}
                                        {tc.actualResult}
                                      </p>
                                    )}
                                    {(tc.testedBy || tc.lastTestedAt) && (
                                      <div className="text-[10.5px] text-[#9a9189]">
                                        {tc.testedBy
                                          ? `Tested by ${tc.testedBy}`
                                          : ""}
                                        {tc.testedBy && tc.lastTestedAt
                                          ? " · "
                                          : ""}
                                        {tc.lastTestedAt
                                          ? formatDisplayDate(tc.lastTestedAt)
                                          : ""}
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                    {(
                                      [
                                        "pass",
                                        "fail",
                                        "blocked",
                                        "pending",
                                      ] as const
                                    ).map((st) => {
                                      const active = tc.status === st;
                                      return (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() =>
                                            handleQuickTestStatus(tc, st)
                                          }
                                          className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold capitalize transition-colors cursor-pointer ${
                                            active
                                              ? TEST_STATUS_META[st].activeClass
                                              : "bg-[#f3ede4] text-[#6b635b] hover:text-[#14110f]"
                                          }`}
                                        >
                                          {st}
                                        </button>
                                      );
                                    })}

                                    {tc.status === "fail" && !linkedIssue && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRaiseBugFromTestCase(tc)
                                        }
                                        className="inline-flex items-center gap-1 rounded-full bg-[#ee4412] hover:bg-[#d63a0b] text-white px-3 py-1 text-[10.5px] font-bold cursor-pointer"
                                      >
                                        <Bug className="w-3 h-3" />
                                        Raise Bug →
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => openEditTestCase(tc)}
                                      aria-label="Edit test case"
                                      className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:bg-[#f3ede4] cursor-pointer"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTestCase(tc)}
                                      aria-label="Delete test case"
                                      className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:text-rose-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {/* ──────── TAB 4: PRODUCT CREDENTIALS (REUSES VAULT PANEL) ──────── */}
            {activeTab === "credentials" && (
              <motion.div
                key={`tab-creds-${activeProduct.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                <VaultPanel
                  items={vaultItems}
                  clients={clients}
                  clientProjects={clientProjects}
                  scopedProduct={{
                    id: activeProduct.id,
                    name: activeProduct.name,
                  }}
                  permissionError={vaultPermError}
                  onOpenSettings={onOpenSettings}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ──────── DRAWER: ADD / EDIT PRODUCT ──────── */}
      <SideDrawer
        open={prodDrawerOpen}
        onClose={() => setProdDrawerOpen(false)}
        title={editingProdId ? "Edit Product" : "Add Own Product"}
        subtitle="Add TuitionSuite, Gym Management, or any in-house SaaS / app."
        widthClass="max-w-md"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setProdDrawerOpen(false)}
              className="rounded-full border border-[#e8e0d4] bg-white px-5 py-2 text-xs font-semibold text-[#6b635b] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-form"
              disabled={savingProd}
              className="bg-[#ee4412] hover:bg-[#d63a0b] inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {savingProd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingProdId ? "Save Changes" : "Create Product"}
            </button>
          </div>
        }
      >
        <form id="product-form" onSubmit={handleSaveProduct} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Product Name *
            </label>
            <input
              required
              value={prodForm.name}
              onChange={(e) =>
                setProdForm((p) => ({ ...p, name: e.target.value }))
              }
              placeholder="e.g. TuitionSuite"
              className={fieldClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Short Tagline
            </label>
            <input
              value={prodForm.tagline}
              onChange={(e) =>
                setProdForm((p) => ({ ...p, tagline: e.target.value }))
              }
              placeholder="Coaching & Academy Management SaaS"
              className={fieldClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Category
              </label>
              <select
                value={prodForm.category}
                onChange={(e) =>
                  setProdForm((p) => ({
                    ...p,
                    category: e.target.value as ProductCategory,
                  }))
                }
                className={fieldClass}
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Status
              </label>
              <select
                value={prodForm.status}
                onChange={(e) =>
                  setProdForm((p) => ({
                    ...p,
                    status: e.target.value as ProductStatus,
                  }))
                }
                className={fieldClass}
              >
                <option value="active">Active</option>
                <option value="beta">Beta</option>
                <option value="paused">Paused</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Live URL <span className="text-[#9a9189]">(optional)</span>
            </label>
            <input
              value={prodForm.liveUrl}
              onChange={(e) =>
                setProdForm((p) => ({ ...p, liveUrl: e.target.value }))
              }
              placeholder="https://tuitionsuite.in"
              className={fieldClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Default Monthly (₹)
              </label>
              <input
                type="number"
                min="0"
                value={prodForm.defaultMonthlyFee}
                onChange={(e) =>
                  setProdForm((p) => ({
                    ...p,
                    defaultMonthlyFee: e.target.value,
                  }))
                }
                placeholder="999"
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Default Yearly (₹)
              </label>
              <input
                type="number"
                min="0"
                value={prodForm.defaultYearlyFee}
                onChange={(e) =>
                  setProdForm((p) => ({
                    ...p,
                    defaultYearlyFee: e.target.value,
                  }))
                }
                placeholder="9999"
                className={fieldClass}
              />
            </div>
          </div>
          {prodError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs text-rose-700">
              {prodError}
            </div>
          )}
        </form>
      </SideDrawer>

      {/* ──────── DRAWER: ADD / EDIT SUBSCRIBER ──────── */}
      <SideDrawer
        open={subDrawerOpen}
        onClose={() => setSubDrawerOpen(false)}
        title={editingSubId ? "Edit Customer" : "Add Product Customer"}
        subtitle={`Lightweight subscriber record for ${activeProduct?.name ?? "product"} (no login credentials created).`}
        widthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSubDrawerOpen(false)}
              className="rounded-full border border-[#e8e0d4] bg-white px-5 py-2 text-xs font-semibold text-[#6b635b] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="subscriber-form"
              disabled={savingSub}
              className="bg-[#ee4412] hover:bg-[#d63a0b] inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {savingSub && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingSubId ? "Save Changes" : "Add Customer"}
            </button>
          </div>
        }
      >
        <form
          id="subscriber-form"
          onSubmit={handleSaveSubscriber}
          className="space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Business / Academy Name *
              </label>
              <input
                required
                value={subForm.businessName}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, businessName: e.target.value }))
                }
                placeholder="e.g. Apex Science Classes"
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Owner / Contact Name
              </label>
              <input
                value={subForm.ownerName}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, ownerName: e.target.value }))
                }
                placeholder="Rajesh Verma"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Phone / WhatsApp
              </label>
              <input
                type="tel"
                value={subForm.phone}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="+91 98XXX XXXXX"
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                City
              </label>
              <input
                value={subForm.city}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, city: e.target.value }))
                }
                placeholder="Nagpur"
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Address / Area
            </label>
            <input
              value={subForm.address}
              onChange={(e) =>
                setSubForm((p) => ({ ...p, address: e.target.value }))
              }
              placeholder="Manish Nagar, Nagpur"
              className={fieldClass}
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Plan Name
              </label>
              <input
                value={subForm.planName}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, planName: e.target.value }))
                }
                placeholder="Standard"
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Billing Cycle
              </label>
              <select
                value={subForm.billingCycle}
                onChange={(e) => {
                  const nextCycle = e.target.value as ProductBillingCycle;
                  setSubForm((p) => ({
                    ...p,
                    billingCycle: nextCycle,
                    nextRenewalDate: advanceRenewalDate(p.startDate, nextCycle),
                  }));
                }}
                className={fieldClass}
              >
                {(["monthly", "quarterly", "yearly"] as const).map((c) => (
                  <option key={c} value={c}>
                    {BILLING_CYCLE_LABEL[c]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                value={subForm.fee}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, fee: e.target.value }))
                }
                placeholder="999"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Status
              </label>
              <select
                value={subForm.status}
                onChange={(e) =>
                  setSubForm((p) => ({
                    ...p,
                    status: e.target.value as ProductSubscriberStatus,
                  }))
                }
                className={fieldClass}
              >
                <option value="trial">Trial</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="churned">Churned</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                value={subForm.startDate}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, startDate: e.target.value }))
                }
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Next Renewal
              </label>
              <input
                type="date"
                value={subForm.nextRenewalDate}
                onChange={(e) =>
                  setSubForm((p) => ({ ...p, nextRenewalDate: e.target.value }))
                }
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Notes
            </label>
            <textarea
              rows={2}
              value={subForm.notes}
              onChange={(e) =>
                setSubForm((p) => ({ ...p, notes: e.target.value }))
              }
              placeholder="Student limit, branch count, discount terms..."
              className={`${fieldClass} resize-none`}
            />
          </div>

          {subError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs text-rose-700">
              {subError}
            </div>
          )}
        </form>
      </SideDrawer>

      {/* ──────── DRAWER: MARK RENEWAL PAID ──────── */}
      <SideDrawer
        open={Boolean(payingSub)}
        onClose={() => setPayingSub(null)}
        title="Record Renewal Payment"
        subtitle={
          payingSub
            ? `Saves payment for ${payingSub.businessName} and advances the next renewal date automatically.`
            : ""
        }
        widthClass="max-w-md"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPayingSub(null)}
              className="rounded-full border border-[#e8e0d4] bg-white px-5 py-2 text-xs font-semibold text-[#6b635b] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="renewal-pay-form"
              disabled={savingPay}
              className="bg-emerald-600 hover:bg-emerald-700 inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {savingPay && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Confirm Payment
            </button>
          </div>
        }
      >
        {payingSub && (
          <form
            id="renewal-pay-form"
            onSubmit={handleConfirmPayment}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Amount Received (₹) *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  step="any"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className={`${fieldClass} font-bold`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                  Payment Date *
                </label>
                <input
                  required
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Payment Mode
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMode(m)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      payMode === m
                        ? "bg-[#14110f] text-white"
                        : "bg-[#f3ede4] text-[#6b635b]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Note / UTR <span className="text-[#9a9189]">(optional)</span>
              </label>
              <input
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="UTR / Reference note"
                className={fieldClass}
              />
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
              Next renewal will automatically shift to{" "}
              <strong>
                {formatDisplayDate(
                  advanceRenewalDate(
                    payingSub.nextRenewalDate || payDate,
                    payingSub.billingCycle
                  )
                )}
              </strong>
              .
            </div>
          </form>
        )}
      </SideDrawer>

      {/* ──────── DRAWER: ADD / EDIT ISSUE (BUG / FEATURE) ──────── */}
      <SideDrawer
        open={issueDrawerOpen}
        onClose={() => setIssueDrawerOpen(false)}
        title={editingIssueId ? "Edit Bug / Point" : "Add Bug / Feature Point"}
        subtitle={`For ${activeProduct?.name ?? "product"} — attach Web or Mobile screenshots cleanly.`}
        widthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIssueDrawerOpen(false)}
              className="rounded-full border border-[#e8e0d4] bg-white px-5 py-2 text-xs font-semibold text-[#6b635b] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-issue-form"
              disabled={savingIssue || uploadingShot}
              className="bg-[#ee4412] hover:bg-[#d63a0b] inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {savingIssue && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingIssueId ? "Save Changes" : "Add Point"}
            </button>
          </div>
        }
      >
        <form
          id="product-issue-form"
          onSubmit={handleSaveIssue}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Title *
            </label>
            <input
              required
              value={issueForm.title}
              onChange={(e) =>
                setIssueForm((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="e.g. Fee receipt PDF cuts off on mobile"
              className={fieldClass}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[#6b635b] mb-1">
                Type
              </label>
              <select
                value={issueForm.type}
                onChange={(e) =>
                  setIssueForm((p) => ({
                    ...p,
                    type: e.target.value as ProductIssueType,
                  }))
                }
                className={fieldClass}
              >
                <option value="bug">Bug</option>
                <option value="feature">Feature</option>
                <option value="improvement">Improvement</option>
                <option value="ui">UI / UX</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6b635b] mb-1">
                Platform
              </label>
              <select
                value={issueForm.platform}
                onChange={(e) =>
                  setIssueForm((p) => ({
                    ...p,
                    platform: e.target.value as ProductPlatform,
                  }))
                }
                className={fieldClass}
              >
                <option value="web">Web</option>
                <option value="mobile">Mobile</option>
                <option value="both">Both</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6b635b] mb-1">
                Priority
              </label>
              <select
                value={issueForm.priority}
                onChange={(e) =>
                  setIssueForm((p) => ({
                    ...p,
                    priority: e.target.value as TaskPriority,
                  }))
                }
                className={fieldClass}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6b635b] mb-1">
                Status
              </label>
              <select
                value={issueForm.status}
                onChange={(e) =>
                  setIssueForm((p) => ({
                    ...p,
                    status: e.target.value as ProductIssueStatus,
                  }))
                }
                className={fieldClass}
              >
                {ISSUE_COLUMNS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Module
              </label>
              <input
                value={issueForm.module}
                onChange={(e) =>
                  setIssueForm((p) => ({ ...p, module: e.target.value }))
                }
                placeholder="e.g. Fees, Login"
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Reported By
              </label>
              <input
                value={issueForm.reportedBy}
                onChange={(e) =>
                  setIssueForm((p) => ({ ...p, reportedBy: e.target.value }))
                }
                placeholder="Tester / Partner"
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Customer Tag
              </label>
              <input
                list="product-sub-list"
                value={issueForm.subscriberName}
                onChange={(e) =>
                  setIssueForm((p) => ({
                    ...p,
                    subscriberName: e.target.value,
                  }))
                }
                placeholder="Optional"
                className={fieldClass}
              />
              <datalist id="product-sub-list">
                {pSubs.map((s) => (
                  <option key={s.id} value={s.businessName} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Description / Steps to Reproduce
            </label>
            <textarea
              rows={3}
              value={issueForm.description}
              onChange={(e) =>
                setIssueForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Explain what happened and expected behavior..."
              className={`${fieldClass} resize-none`}
            />
          </div>

          {/* Screenshot Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#6b635b]">
              Screenshot <span className="text-[#9a9189]">(optional)</span>
            </label>
            {issueForm.screenshotKey ? (
              <div className="rounded-2xl border border-[#e8e0d4] bg-[#fbf8f3] p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {shotPreviewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={shotPreviewUrl}
                      alt="Screenshot preview"
                      className="h-12 w-12 rounded-xl object-cover border border-[#e8e0d4] shrink-0"
                    />
                  )}
                  <span className="text-xs font-semibold text-[#14110f] truncate">
                    {issueForm.screenshotName || "Screenshot attached"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveScreenshot}
                  className="rounded-full p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-[#d6ccbc] hover:border-[#ee4412] bg-[#fbf8f3] py-4 text-xs font-semibold text-[#6b635b] hover:text-[#ee4412] transition-colors cursor-pointer">
                {uploadingShot ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Uploading...
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-4 h-4" /> Upload Screenshot
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleScreenshotPick}
                  className="hidden"
                  disabled={uploadingShot}
                />
              </label>
            )}
          </div>

          {issueError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs text-rose-700">
              {issueError}
            </div>
          )}
        </form>
      </SideDrawer>

      {/* ──────── DRAWER: ADD / EDIT TEST CASE ──────── */}
      <SideDrawer
        open={tcDrawerOpen}
        onClose={() => setTcDrawerOpen(false)}
        title={editingTcId ? "Edit Test Case" : "Add QA Test Case"}
        subtitle="Define scenario, steps, and expected result for manual QA."
        widthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTcDrawerOpen(false)}
              className="rounded-full border border-[#e8e0d4] bg-white px-5 py-2 text-xs font-semibold text-[#6b635b] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="tc-form"
              disabled={savingTc}
              className="bg-[#ee4412] hover:bg-[#d63a0b] inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {savingTc && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingTcId ? "Save Changes" : "Add Test Case"}
            </button>
          </div>
        }
      >
        <form id="tc-form" onSubmit={handleSaveTestCase} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Module *
              </label>
              <input
                required
                list="tc-modules-list"
                value={tcForm.module}
                onChange={(e) =>
                  setTcForm((p) => ({ ...p, module: e.target.value }))
                }
                placeholder="e.g. Admissions, Fees, Auth"
                className={fieldClass}
              />
              <datalist id="tc-modules-list">
                {pModules.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Platform
              </label>
              <select
                value={tcForm.platform}
                onChange={(e) =>
                  setTcForm((p) => ({
                    ...p,
                    platform: e.target.value as ProductPlatform,
                  }))
                }
                className={fieldClass}
              >
                <option value="web">Web</option>
                <option value="mobile">Mobile</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Scenario / Title *
            </label>
            <input
              required
              value={tcForm.title}
              onChange={(e) =>
                setTcForm((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="e.g. Collect partial fee and verify remaining balance"
              className={fieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Steps <span className="text-[#9a9189]">(optional)</span>
            </label>
            <textarea
              rows={2}
              value={tcForm.steps}
              onChange={(e) =>
                setTcForm((p) => ({ ...p, steps: e.target.value }))
              }
              placeholder="1. Open Fees tab 2. Pay ₹2000 out of ₹5000..."
              className={`${fieldClass} resize-none`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Expected Result
            </label>
            <input
              value={tcForm.expectedResult}
              onChange={(e) =>
                setTcForm((p) => ({ ...p, expectedResult: e.target.value }))
              }
              placeholder="Balance updates to ₹3000 & receipt generates"
              className={fieldClass}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Status
              </label>
              <select
                value={tcForm.status}
                onChange={(e) =>
                  setTcForm((p) => ({
                    ...p,
                    status: e.target.value as ProductTestStatus,
                  }))
                }
                className={fieldClass}
              >
                <option value="pending">Pending</option>
                <option value="pass">Pass</option>
                <option value="fail">Fail</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Tested By
              </label>
              <input
                value={tcForm.testedBy}
                onChange={(e) =>
                  setTcForm((p) => ({ ...p, testedBy: e.target.value }))
                }
                placeholder="Name"
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Actual Result / Note{" "}
              <span className="text-[#9a9189]">(optional)</span>
            </label>
            <textarea
              rows={2}
              value={tcForm.actualResult}
              onChange={(e) =>
                setTcForm((p) => ({ ...p, actualResult: e.target.value }))
              }
              placeholder="Leave blank if passed as expected"
              className={`${fieldClass} resize-none`}
            />
          </div>

          {tcError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs text-rose-700">
              {tcError}
            </div>
          )}
        </form>
      </SideDrawer>

      {/* Lightbox for Issue Screenshot */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close preview"
            className="absolute top-4 right-4 rounded-full bg-white/15 hover:bg-white/25 p-2 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Issue screenshot"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}

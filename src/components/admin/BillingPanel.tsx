"use client";

import { useEffect, useState, FormEvent } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  Timestamp,
} from "firebase/firestore";
import {
  Plus,
  Receipt,
  FileText,
  Printer,
  Trash2,
  Pencil,
  CheckCircle2,
  Loader2,
  Eye,
  X,
  IndianRupee,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { getR2DownloadUrl } from "@/lib/r2-client";
import { SideDrawer } from "./SideDrawer";
import { InvoiceDocument } from "./InvoiceDocument";
import {
  formatDisplayDate,
  formatMoney,
  generateNextNumber,
  numberToWords,
  printInvoiceOrReceipt,
  todayIso,
} from "@/lib/invoice-utils";
import type {
  ClientProject,
  ClientRecord,
  InvoiceLineItem,
  InvoiceRecord,
  InvoiceStatus,
  PaymentReceipt,
} from "@/types/admin";

interface BillingPanelProps {
  client: ClientRecord;
  project: ClientProject;
}

const DEFAULT_FROM = {
  proprietorName: "Aniket Satpute",
  fromCompany: "ANtech Digital",
  fromServices: "Web Design, Full-Stack Development & Cloud Hosting Services",
  fromLocation: "Maharashtra, India",
  beneficiaryName: "Aniket Satpute",
  acceptedModes: "UPI / IMPS / NEFT / Cash",
};

const PAYMENT_MODES = [
  "UPI",
  "IMPS",
  "NEFT",
  "Cash",
  "Card",
  "Bank Transfer",
];

const STATUS_BADGE: Record<
  InvoiceStatus,
  { label: string; className: string }
> = {
  due: {
    label: "Payment Due",
    className: "bg-[#ffece4] text-[#c73509] border border-[#f8c9b8]",
  },
  partial: {
    label: "Partial Paid",
    className: "bg-blue-50 text-blue-700 border border-blue-200",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
};

function makeEmptyItem(idx = 1): InvoiceLineItem {
  return {
    id: `item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    title: "",
    description: "",
    qty: 1,
    amount: 0,
  };
}

export function BillingPanel({ client, project }: BillingPanelProps) {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Create / Edit Invoice Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [invoiceNo, setInvoiceNo] = useState("");
  const [issueDate, setIssueDate] = useState(() => todayIso());
  const [dueDate, setDueDate] = useState("");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [billedToName, setBilledToName] = useState("");
  const [billedToBrand, setBilledToBrand] = useState("");
  const [billedToAddress, setBilledToAddress] = useState("");
  const [billedToPhone, setBilledToPhone] = useState("");
  const [billedToEmail, setBilledToEmail] = useState("");
  const [proprietorName, setProprietorName] = useState(
    DEFAULT_FROM.proprietorName
  );
  const [acceptedModes, setAcceptedModes] = useState(
    DEFAULT_FROM.acceptedModes
  );
  const [items, setItems] = useState<InvoiceLineItem[]>([makeEmptyItem(1)]);
  const [discount, setDiscount] = useState("0");
  const [taxPercent, setTaxPercent] = useState("0");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Record Payment / Receipt Drawer
  const [payInvoice, setPayInvoice] = useState<InvoiceRecord | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(() => todayIso());
  const [payMode, setPayMode] = useState(PAYMENT_MODES[0]);
  const [payRef, setPayRef] = useState("");
  const [payNote, setPayNote] = useState("");
  const [recordingPay, setRecordingPay] = useState(false);

  // Full Editorial Preview Modal
  const [previewState, setPreviewState] = useState<{
    invoice: InvoiceRecord;
    mode: "invoice" | "receipt";
    receipt?: PaymentReceipt;
  } | null>(null);

  const subKey = `${client.uid}:${project.id}`;
  const loading = Boolean(db && loadedKey !== subKey);

  useEffect(() => {
    if (!db || !client.uid || !project.id) return;

    const q = query(
      collection(db, "invoices"),
      where("clientUid", "==", client.uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: InvoiceRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            const ts = data.createdAt as Timestamp | undefined;
            const rawItems = Array.isArray(data.items) ? data.items : [];
            const rawReceipts = Array.isArray(data.receipts)
              ? data.receipts
              : [];
            return {
              id: d.id,
              clientUid: String(data.clientUid ?? ""),
              projectId: String(data.projectId ?? ""),
              projectTitle: String(data.projectTitle ?? ""),
              invoiceNo: String(data.invoiceNo ?? ""),
              issueDate: String(data.issueDate ?? todayIso()),
              dueDate: String(data.dueDate ?? ""),
              currency: (data.currency === "USD" ? "USD" : "INR") as
                | "INR"
                | "USD",
              status: (data.status as InvoiceStatus) || "due",
              proprietorName: String(
                data.proprietorName ?? DEFAULT_FROM.proprietorName
              ),
              fromCompany: String(data.fromCompany ?? DEFAULT_FROM.fromCompany),
              fromServices: String(
                data.fromServices ?? DEFAULT_FROM.fromServices
              ),
              fromLocation: String(
                data.fromLocation ?? DEFAULT_FROM.fromLocation
              ),
              beneficiaryName: String(
                data.beneficiaryName ?? DEFAULT_FROM.beneficiaryName
              ),
              acceptedModes: String(
                data.acceptedModes ?? DEFAULT_FROM.acceptedModes
              ),
              billedToName: String(data.billedToName ?? ""),
              billedToBrand: String(data.billedToBrand ?? ""),
              billedToAddress: String(data.billedToAddress ?? ""),
              billedToPhone: String(data.billedToPhone ?? ""),
              billedToEmail: String(data.billedToEmail ?? ""),
              items: rawItems.map((it, idx) => ({
                id: String((it as InvoiceLineItem).id ?? `i-${idx}`),
                title: String((it as InvoiceLineItem).title ?? ""),
                description: String((it as InvoiceLineItem).description ?? ""),
                qty: Number((it as InvoiceLineItem).qty ?? 1),
                amount: Number((it as InvoiceLineItem).amount ?? 0),
              })),
              subtotal: Number(data.subtotal ?? 0),
              discount: Number(data.discount ?? 0),
              taxPercent: Number(data.taxPercent ?? 0),
              taxAmount: Number(data.taxAmount ?? 0),
              total: Number(data.total ?? 0),
              notes: String(data.notes ?? ""),
              receipts: rawReceipts.map((r, idx) => ({
                id: String((r as PaymentReceipt).id ?? `r-${idx}`),
                receiptNo: String((r as PaymentReceipt).receiptNo ?? ""),
                amount: Number((r as PaymentReceipt).amount ?? 0),
                paidAt: String((r as PaymentReceipt).paidAt ?? todayIso()),
                mode: String((r as PaymentReceipt).mode ?? "UPI"),
                reference: String((r as PaymentReceipt).reference ?? ""),
                note: String((r as PaymentReceipt).note ?? ""),
              })),
              amountPaid: Number(data.amountPaid ?? 0),
              createdAt: ts?.toDate ? ts.toDate() : null,
            };
          })
          .filter((inv) => !inv.projectId || inv.projectId === project.id);

        rows.sort(
          (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
        );
        setInvoices(rows);
        setError("");
        setLoadedKey(subKey);
      },
      (err) => {
        const msg = err.message || "";
        if (msg.toLowerCase().includes("permission")) {
          setError(
            "Publish the updated security rules from Admin → Settings to enable Invoices & Receipts."
          );
        } else {
          setError("Could not load invoices right now.");
        }
        setLoadedKey(subKey);
      }
    );

    return () => unsub();
  }, [client.uid, project.id, subKey]);

  const subtotal = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
  const discountVal = Math.max(0, Number(discount) || 0);
  const taxPctVal = Math.max(0, Number(taxPercent) || 0);
  const taxable = Math.max(0, subtotal - discountVal);
  const taxAmount = Math.round(((taxable * taxPctVal) / 100) * 100) / 100;
  const grandTotal = Math.max(0, taxable + taxAmount);

  function openNewInvoiceDrawer() {
    setEditingId(null);
    setInvoiceNo(
      generateNextNumber(
        "ANT",
        invoices.map((i) => i.invoiceNo)
      )
    );
    setIssueDate(todayIso());
    setDueDate("");
    setCurrency("INR");
    setBilledToName(client.company || client.name);
    setBilledToBrand(client.company ? client.name : "");
    setBilledToAddress(client.city || "");
    setBilledToPhone(client.phone || "");
    setBilledToEmail(client.email || "");
    setProprietorName(DEFAULT_FROM.proprietorName);
    setAcceptedModes(DEFAULT_FROM.acceptedModes);
    setItems([
      {
        id: `item-${Date.now()}-1`,
        title: project.title,
        description: `${project.serviceType} deliverables, development, testing, and deployment.`,
        qty: 1,
        amount: 0,
      },
    ]);
    setDiscount("0");
    setTaxPercent("0");
    setNotes(
      `All deliverables listed above have been custom developed, tested, and delivered for ${
        client.company || client.name
      }.`
    );
    setFormError("");
    setDrawerOpen(true);
  }

  function openEditInvoiceDrawer(inv: InvoiceRecord) {
    setEditingId(inv.id);
    setInvoiceNo(inv.invoiceNo);
    setIssueDate(inv.issueDate);
    setDueDate(inv.dueDate);
    setCurrency(inv.currency);
    setBilledToName(inv.billedToName);
    setBilledToBrand(inv.billedToBrand);
    setBilledToAddress(inv.billedToAddress);
    setBilledToPhone(inv.billedToPhone);
    setBilledToEmail(inv.billedToEmail);
    setProprietorName(inv.proprietorName || DEFAULT_FROM.proprietorName);
    setAcceptedModes(inv.acceptedModes || DEFAULT_FROM.acceptedModes);
    setItems(inv.items.length > 0 ? inv.items : [makeEmptyItem(1)]);
    setDiscount(String(inv.discount || 0));
    setTaxPercent(String(inv.taxPercent || 0));
    setNotes(inv.notes || "");
    setFormError("");
    setDrawerOpen(true);
  }

  async function handleSaveInvoice(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;

    const cleanItems = items.filter(
      (it) => it.title.trim() && Number(it.amount) >= 0
    );
    if (cleanItems.length === 0) {
      setFormError("Add at least one deliverable line item.");
      return;
    }

    setSaving(true);
    setFormError("");

    const existing = editingId
      ? invoices.find((i) => i.id === editingId)
      : undefined;
    const paid = existing?.amountPaid ?? 0;
    const nextStatus: InvoiceStatus =
      paid >= grandTotal && grandTotal > 0
        ? "paid"
        : paid > 0
        ? "partial"
        : "due";

    const payload = {
      clientUid: client.uid,
      projectId: project.id,
      projectTitle: project.title,
      invoiceNo: invoiceNo.trim(),
      issueDate,
      dueDate,
      currency,
      status: nextStatus,
      proprietorName: proprietorName.trim() || DEFAULT_FROM.proprietorName,
      fromCompany: DEFAULT_FROM.fromCompany,
      fromServices: DEFAULT_FROM.fromServices,
      fromLocation: DEFAULT_FROM.fromLocation,
      beneficiaryName: proprietorName.trim() || DEFAULT_FROM.beneficiaryName,
      acceptedModes: acceptedModes.trim() || DEFAULT_FROM.acceptedModes,
      billedToName: billedToName.trim() || client.name,
      billedToBrand: billedToBrand.trim(),
      billedToAddress: billedToAddress.trim(),
      billedToPhone: billedToPhone.trim(),
      billedToEmail: billedToEmail.trim(),
      items: cleanItems.map((it) => ({
        ...it,
        title: it.title.trim(),
        description: it.description.trim(),
        qty: Math.max(1, Number(it.qty) || 1),
        amount: Math.max(0, Number(it.amount) || 0),
      })),
      subtotal,
      discount: discountVal,
      taxPercent: taxPctVal,
      taxAmount,
      total: grandTotal,
      notes: notes.trim(),
      receipts: existing?.receipts ?? [],
      amountPaid: paid,
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, "invoices", editingId), payload);
      } else {
        await addDoc(collection(db, "invoices"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setDrawerOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save invoice."
      );
    } finally {
      setSaving(false);
    }
  }

  function openRecordPaymentDrawer(inv: InvoiceRecord) {
    const remaining = Math.max(0, inv.total - inv.amountPaid);
    setPayInvoice(inv);
    setPayAmount(String(remaining));
    setPayDate(todayIso());
    setPayMode(PAYMENT_MODES[0]);
    setPayRef("");
    setPayNote("");
  }

  async function handleRecordPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !payInvoice) return;
    const amt = Math.max(0, Number(payAmount) || 0);
    if (amt <= 0) return;

    setRecordingPay(true);
    const allReceiptNos = invoices.flatMap((i) =>
      i.receipts.map((r) => r.receiptNo)
    );
    const newReceipt: PaymentReceipt = {
      id: `rcp-${Date.now()}`,
      receiptNo: generateNextNumber("RCP", allReceiptNos),
      amount: amt,
      paidAt: payDate || todayIso(),
      mode: payMode,
      reference: payRef.trim(),
      note: payNote.trim(),
    };

    const nextReceipts = [...payInvoice.receipts, newReceipt];
    const nextPaid = nextReceipts.reduce((s, r) => s + r.amount, 0);
    const nextStatus: InvoiceStatus =
      nextPaid >= payInvoice.total ? "paid" : "partial";

    try {
      await updateDoc(doc(db, "invoices", payInvoice.id), {
        receipts: nextReceipts,
        amountPaid: nextPaid,
        status: nextStatus,
      });

      const updatedInv: InvoiceRecord = {
        ...payInvoice,
        receipts: nextReceipts,
        amountPaid: nextPaid,
        status: nextStatus,
      };
      setPayInvoice(null);
      // Immediately open the freshly generated Receipt preview!
      setPreviewState({
        invoice: updatedInv,
        mode: "receipt",
        receipt: newReceipt,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not record payment."
      );
    } finally {
      setRecordingPay(false);
    }
  }

  async function handleDeleteInvoice(inv: InvoiceRecord) {
    if (!db) return;
    if (!window.confirm(`Delete invoice ${inv.invoiceNo}?`)) return;
    await deleteDoc(doc(db, "invoices", inv.id));
  }

  async function handlePrintWithLogo(
    inv: InvoiceRecord,
    mode: "invoice" | "receipt",
    receipt?: PaymentReceipt
  ) {
    let logoUrl = client.logoUrl || undefined;
    if (!logoUrl && client.logoKey) {
      try {
        logoUrl = await getR2DownloadUrl(client.logoKey);
      } catch {
        logoUrl = undefined;
      }
    }
    printInvoiceOrReceipt(inv, mode, receipt, logoUrl);
  }

  const totalBilled = invoices.reduce((s, i) => s + i.total, 0);
  const totalReceived = invoices.reduce((s, i) => s + i.amountPaid, 0);
  const totalPending = Math.max(0, totalBilled - totalReceived);

  return (
    <div className="space-y-4">
      {/* Top KPI + Create Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] px-3.5 py-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#9a9189]">
              Total Billed
            </div>
            <div className="text-sm font-extrabold text-[#14110f]">
              {formatMoney(totalBilled, "INR")}
            </div>
          </div>

          <div className="rounded-2xl bg-emerald-50/75 border border-emerald-200 px-3.5 py-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-700">
              Received
            </div>
            <div className="text-sm font-extrabold text-emerald-800">
              {formatMoney(totalReceived, "INR")}
            </div>
          </div>

          <div className="rounded-2xl bg-[#ffece4]/70 border border-[#f8c9b8] px-3.5 py-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#ee4412]">
              Pending
            </div>
            <div className="text-sm font-extrabold text-[#14110f]">
              {formatMoney(totalPending, "INR")}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openNewInvoiceDrawer}
          className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-xs shadow-[#ee4412]/25 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Invoice
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Invoices List */}
      {loading ? (
        <div className="py-12 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#ee4412]" />
        </div>
      ) : invoices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dfd5c6] bg-[#fbf8f3]/70 py-12 px-4 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ffece4] border border-[#f8c9b8] text-[#ee4412]">
            <Receipt className="w-5 h-5" />
          </span>
          <p className="mt-3 text-sm font-bold text-[#14110f]">
            No invoices created yet
          </p>
          <p className="mt-1 text-xs text-[#6b635b] max-w-sm mx-auto">
            Generate branded editorial invoices matching ANtech Digital&apos;s
            style, export clean PDFs, and issue payment receipts in one click.
          </p>
          <button
            type="button"
            onClick={openNewInvoiceDrawer}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#14110f] hover:bg-[#ee4412] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Invoice
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => {
            const remaining = Math.max(0, inv.total - inv.amountPaid);
            return (
              <div
                key={inv.id}
                className="rounded-2xl border border-[#e8e0d4] bg-white p-4 space-y-3 hover:border-[#ff7a1a] transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#ee4412]">
                        {inv.invoiceNo}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          STATUS_BADGE[inv.status]?.className
                        }`}
                      >
                        {STATUS_BADGE[inv.status]?.label}
                      </span>
                      <span className="text-[11px] text-[#9a9189]">
                        {formatDisplayDate(inv.issueDate)}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-bold text-[#14110f] truncate">
                      {inv.billedToName} ·{" "}
                      <span className="font-medium text-[#6b635b]">
                        {inv.items.length}{" "}
                        {inv.items.length === 1 ? "item" : "items"}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-lg font-extrabold tracking-tight text-[#14110f]">
                      {formatMoney(inv.total, inv.currency)}
                    </div>
                    {inv.amountPaid > 0 && remaining > 0 && (
                      <div className="text-[10.5px] font-semibold text-[#ee4412]">
                        Balance: {formatMoney(remaining, inv.currency)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#f3ede4]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewState({ invoice: inv, mode: "invoice" })
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[#f3ede4] hover:bg-[#e8e0d4] px-3 py-1.5 text-[11px] font-semibold text-[#14110f] cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintWithLogo(inv, "invoice")}
                      className="inline-flex items-center gap-1 rounded-full border border-[#e8e0d4] hover:bg-[#f3ede4] px-3 py-1.5 text-[11px] font-semibold text-[#14110f] cursor-pointer"
                    >
                      <Printer className="w-3 h-3" />
                      PDF / Print
                    </button>
                    {remaining > 0 && (
                      <button
                        type="button"
                        onClick={() => openRecordPaymentDrawer(inv)}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Record Payment / Receipt
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditInvoiceDrawer(inv)}
                      aria-label="Edit invoice"
                      className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteInvoice(inv)}
                      aria-label="Delete invoice"
                      className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Issued Receipts Nested List */}
                {inv.receipts.length > 0 && (
                  <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 px-1">
                      Issued Payment Receipts ({inv.receipts.length})
                    </div>
                    {inv.receipts.map((rcp) => (
                      <div
                        key={rcp.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white border border-emerald-200/70 px-3 py-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <Receipt className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="font-mono font-bold text-[#14110f]">
                            {rcp.receiptNo}
                          </span>
                          <span className="font-bold text-emerald-700">
                            {formatMoney(rcp.amount, inv.currency)}
                          </span>
                          <span className="text-[11px] text-[#6b635b]">
                            {rcp.mode} · {formatDisplayDate(rcp.paidAt)}
                          </span>
                          {rcp.reference && (
                            <span className="text-[10.5px] font-mono text-[#9a9189]">
                              Ref: {rcp.reference}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewState({
                                invoice: inv,
                                mode: "receipt",
                                receipt: rcp,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-800 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handlePrintWithLogo(inv, "receipt", rcp)
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 hover:bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-800 cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            PDF
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Drawer 1: Create / Edit Invoice */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? "Edit Invoice" : "Create ANtech Invoice"}
        subtitle={`Client: ${client.company || client.name} · ${project.title}`}
        widthClass="max-w-xl"
        footer={
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#ee4412]">
                Total Payable
              </div>
              <div className="text-lg font-extrabold text-[#14110f]">
                {formatMoney(grandTotal, currency)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-4 py-2 text-xs font-semibold text-[#6b635b] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="antech-invoice-form"
                disabled={saving}
                className="bg-[#14110f] hover:bg-[#ee4412] transition-colors inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {editingId ? "Save Invoice" : "Generate Invoice"}
              </button>
            </div>
          </div>
        }
      >
        <form
          id="antech-invoice-form"
          onSubmit={handleSaveInvoice}
          className="space-y-4"
        >
          {/* Meta */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#6b635b] mb-1">
                Invoice No. *
              </label>
              <input
                required
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3 py-2 text-xs font-mono font-bold text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6b635b] mb-1">
                Issue Date
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3 py-2 text-xs text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-medium text-[#6b635b] mb-1">
                Currency
              </label>
              <div className="relative">
                <select
                  value={currency}
                  onChange={(e) =>
                    setCurrency(e.target.value === "USD" ? "USD" : "INR")
                  }
                  className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] pl-3 pr-8 py-2 text-xs font-semibold text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none cursor-pointer"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
                <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>

          {/* Billed To */}
          <div className="rounded-2xl bg-[#fbf8f3] border border-[#ece4d8] p-3.5 space-y-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#ee4412]">
              Billed To
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                required
                value={billedToName}
                onChange={(e) => setBilledToName(e.target.value)}
                placeholder="Company / Legal Name *"
                className="w-full rounded-xl border border-[#e8e0d4] bg-white px-3 py-2 text-xs text-[#14110f] focus:border-[#ee4412] focus:outline-none"
              />
              <input
                value={billedToBrand}
                onChange={(e) => setBilledToBrand(e.target.value)}
                placeholder="Brand / Subtitle (Optional)"
                className="w-full rounded-xl border border-[#e8e0d4] bg-white px-3 py-2 text-xs text-[#14110f] focus:border-[#ee4412] focus:outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={billedToAddress}
              onChange={(e) => setBilledToAddress(e.target.value)}
              placeholder="Street address, City, Pincode, State"
              className="w-full rounded-xl border border-[#e8e0d4] bg-white px-3 py-2 text-xs text-[#14110f] focus:border-[#ee4412] focus:outline-none resize-none"
            />
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                value={billedToPhone}
                onChange={(e) => setBilledToPhone(e.target.value)}
                placeholder="Phone(s)"
                className="w-full rounded-xl border border-[#e8e0d4] bg-white px-3 py-2 text-xs text-[#14110f] focus:border-[#ee4412] focus:outline-none"
              />
              <input
                value={billedToEmail}
                onChange={(e) => setBilledToEmail(e.target.value)}
                placeholder="Client Email"
                className="w-full rounded-xl border border-[#e8e0d4] bg-white px-3 py-2 text-xs text-[#14110f] focus:border-[#ee4412] focus:outline-none"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#ee4412]">
                Deliverables &amp; Scope
              </span>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [...prev, makeEmptyItem(prev.length + 1)])
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#ffece4] border border-[#f8c9b8] px-2.5 py-1 text-[11px] font-bold text-[#ee4412] hover:bg-[#ffd9c8] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Add Item
              </button>
            </div>

            {items.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#e8e0d4] bg-white p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold text-[#ee4412]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <input
                    required
                    value={item.title}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row) =>
                          row.id === item.id
                            ? { ...row, title: e.target.value }
                            : row
                        )
                      )
                    }
                    placeholder="Deliverable title *"
                    className="flex-1 rounded-lg border border-[#e8e0d4] bg-[#fbf8f3] px-2.5 py-1.5 text-xs font-semibold text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
                  />
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((r) => r.id !== item.id))
                      }
                      aria-label="Remove item"
                      className="p-1 text-[#9a9189] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <textarea
                  rows={2}
                  value={item.description}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row) =>
                        row.id === item.id
                          ? { ...row, description: e.target.value }
                          : row
                      )
                    )
                  }
                  placeholder="Scope description (shown below title)..."
                  className="w-full rounded-lg border border-[#e8e0d4] bg-[#fbf8f3] px-2.5 py-1.5 text-[11px] text-[#3f3934] focus:bg-white focus:border-[#ee4412] focus:outline-none resize-none"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] text-[#9a9189] mb-0.5">
                      Qty
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row) =>
                            row.id === item.id
                              ? { ...row, qty: Number(e.target.value) || 1 }
                              : row
                          )
                        )
                      }
                      className="w-full rounded-lg border border-[#e8e0d4] bg-[#fbf8f3] px-2.5 py-1.5 text-xs text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9a9189] mb-0.5">
                      Amount ({currency === "INR" ? "₹" : "$"})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.amount}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row) =>
                            row.id === item.id
                              ? { ...row, amount: Number(e.target.value) || 0 }
                              : row
                          )
                        )
                      }
                      className="w-full rounded-lg border border-[#e8e0d4] bg-[#fbf8f3] px-2.5 py-1.5 text-xs font-bold text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Discount, Tax, Due Date */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10.5px] text-[#6b635b] mb-1">
                Discount
              </label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3 py-2 text-xs text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10.5px] text-[#6b635b] mb-1">
                Tax / GST (%)
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={taxPercent}
                onChange={(e) => setTaxPercent(e.target.value)}
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3 py-2 text-xs text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10.5px] text-[#6b635b] mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3 py-2 text-xs text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
              />
            </div>
          </div>

          {/* Words Preview */}
          <div className="rounded-xl bg-[#ffece4] border border-[#f8c9b8] px-3.5 py-2 text-[11px] text-[#5b534b]">
            <strong className="text-[#ee4412] uppercase tracking-wider text-[9px] block">
              Amount in Words
            </strong>
            <span className="font-semibold text-[#14110f]">
              {numberToWords(grandTotal, currency)}
            </span>
          </div>

          {/* Proprietor & Accepted Payment Modes */}
          <div className="space-y-3">
            <div>
              <label className="block text-[10.5px] text-[#6b635b] mb-1">
                Proprietor / Beneficiary
              </label>
              <input
                value={proprietorName}
                onChange={(e) => setProprietorName(e.target.value)}
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3 py-2 text-xs text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[10.5px] text-[#6b635b]">
                  Accepted Payment Modes
                </label>
                <span className="text-[10px] font-medium text-[#ee4412]">
                  {acceptedModes || "Select modes"}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_MODES.map((mode) => {
                  const selectedList = acceptedModes
                    .split("/")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const isSelected = selectedList.some(
                    (s) => s.toLowerCase() === mode.toLowerCase()
                  );
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        const next = isSelected
                          ? selectedList.filter(
                              (s) => s.toLowerCase() !== mode.toLowerCase()
                            )
                          : [...selectedList, mode];
                        setAcceptedModes(next.join(" / "));
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#14110f] text-white border-[#14110f]"
                          : "bg-[#fbf8f3] text-[#6b635b] border-[#e8e0d4] hover:border-[#ee4412] hover:text-[#14110f]"
                      }`}
                    >
                      {isSelected && (
                        <CheckCircle2 className="w-3 h-3 text-[#ff7a1a]" />
                      )}
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[10.5px] text-[#6b635b] mb-1">
              Footer Note
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3 py-2 text-xs text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none resize-none"
            />
          </div>

          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
              {formError}
            </div>
          )}
        </form>
      </SideDrawer>

      {/* Drawer 2: Record Payment & Generate Receipt */}
      <SideDrawer
        open={Boolean(payInvoice)}
        onClose={() => setPayInvoice(null)}
        title="Record Payment & Generate Receipt"
        subtitle={
          payInvoice
            ? `Invoice ${payInvoice.invoiceNo} · Total ${formatMoney(
                payInvoice.total,
                payInvoice.currency
              )}`
            : undefined
        }
        widthClass="max-w-md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPayInvoice(null)}
              className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-4 py-2 text-xs font-semibold text-[#6b635b] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="record-payment-form"
              disabled={recordingPay}
              className="bg-emerald-600 hover:bg-emerald-700 transition-colors inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {recordingPay && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              )}
              <Receipt className="w-3.5 h-3.5" />
              Generate Receipt
            </button>
          </div>
        }
      >
        {payInvoice && (
          <form
            id="record-payment-form"
            onSubmit={handleRecordPayment}
            className="space-y-4"
          >
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between text-xs">
              <span className="text-emerald-800 font-semibold">
                Remaining Balance
              </span>
              <span className="text-base font-extrabold text-emerald-900">
                {formatMoney(
                  Math.max(0, payInvoice.total - payInvoice.amountPaid),
                  payInvoice.currency
                )}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1">
                Amount Received *
              </label>
              <div className="relative">
                <IndianRupee className="w-3.5 h-3.5 text-[#9a9189] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="number"
                  min={1}
                  step="any"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] pl-8 pr-3.5 py-2.5 text-sm font-bold text-[#14110f] focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3 py-2 text-xs text-[#14110f] focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6b635b] mb-1">
                  Payment Mode
                </label>
                <div className="relative">
                  <select
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] pl-3 pr-8 py-2 text-xs font-semibold text-[#14110f] focus:bg-white focus:border-emerald-600 focus:outline-none cursor-pointer"
                  >
                    {PAYMENT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#6b635b] absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1">
                Transaction / UTR / Reference ID (Optional)
              </label>
              <input
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="e.g. 432198765432"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3.5 py-2 text-xs font-mono text-[#14110f] focus:bg-white focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1">
                Note (Optional)
              </label>
              <input
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="e.g. Advance milestone payment"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#fbf8f3] px-3.5 py-2 text-xs text-[#14110f] focus:bg-white focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </form>
        )}
      </SideDrawer>

      {/* Full Editorial A4 Preview Modal (Invoice & Receipt) */}
      {previewState && (
        <div
          onClick={() => setPreviewState(null)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto flex justify-center items-start"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl my-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#14110f] text-white px-4 py-2.5 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-bold">
                {previewState.mode === "receipt" ? (
                  <Receipt className="w-4 h-4 text-emerald-400" />
                ) : (
                  <FileText className="w-4 h-4 text-[#ff7a1a]" />
                )}
                <span>
                  {previewState.mode === "receipt" && previewState.receipt
                    ? `Receipt ${previewState.receipt.receiptNo}`
                    : `Invoice ${previewState.invoice.invoiceNo}`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handlePrintWithLogo(
                      previewState.invoice,
                      previewState.mode,
                      previewState.receipt
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#14110f] hover:bg-[#f3ede4] px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewState(null)}
                  aria-label="Close preview"
                  className="rounded-full p-1.5 bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <InvoiceDocument
              invoice={previewState.invoice}
              mode={previewState.mode}
              receipt={previewState.receipt}
              clientLogoKey={client.logoKey}
              clientLogoUrl={client.logoUrl}
            />
          </div>
        </div>
      )}
    </div>
  );
}

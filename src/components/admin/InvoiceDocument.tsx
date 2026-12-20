"use client";

import { Logo } from "@/components/Logo";
import { ClientLogoAvatar } from "@/components/shared/ClientLogoAvatar";
import {
  formatDisplayDate,
  formatMoney,
  numberToWords,
} from "@/lib/invoice-utils";
import type { InvoiceRecord, PaymentReceipt } from "@/types/admin";

interface InvoiceDocumentProps {
  invoice: InvoiceRecord;
  mode: "invoice" | "receipt";
  receipt?: PaymentReceipt;
  clientLogoKey?: string;
  clientLogoUrl?: string;
}

/**
 * Live editorial A4 preview matching the official ANtech Digital theme
 * (Cream · Ink · Vermilion) with both ANtech and client brand logos.
 */
export function InvoiceDocument({
  invoice,
  mode,
  receipt,
  clientLogoKey,
  clientLogoUrl,
}: InvoiceDocumentProps) {
  const isReceipt = mode === "receipt" && Boolean(receipt);
  const titleText = isReceipt ? "RECEIPT" : "INVOICE";
  const statusLabel = isReceipt
    ? "PAYMENT RECEIVED"
    : invoice.status === "paid"
    ? "PAID IN FULL"
    : invoice.status === "partial"
    ? "PARTIALLY PAID"
    : "PAYMENT DUE";
  const statusColor =
    isReceipt || invoice.status === "paid"
      ? "text-emerald-600"
      : invoice.status === "partial"
      ? "text-blue-600"
      : "text-[#ee4412]";

  const amountVal = isReceipt && receipt ? receipt.amount : invoice.total;
  const amountWords = numberToWords(amountVal, invoice.currency);
  const balanceDue = Math.max(0, invoice.total - invoice.amountPaid);

  const metaRows: Array<[string, string]> =
    isReceipt && receipt
      ? [
          ["RECEIPT NO.", receipt.receiptNo],
          ["INVOICE REF.", invoice.invoiceNo],
          ["PAYMENT DATE", formatDisplayDate(receipt.paidAt)],
          ["PAYMENT MODE", receipt.mode || "UPI"],
          ...(receipt.reference
            ? ([["REF / UTR NO.", receipt.reference]] as [string, string][])
            : []),
        ]
      : [
          ["INVOICE NO.", invoice.invoiceNo],
          ["ISSUE DATE", formatDisplayDate(invoice.issueDate)],
          ...(invoice.dueDate
            ? ([["DUE DATE", formatDisplayDate(invoice.dueDate)]] as [
                string,
                string,
              ][])
            : []),
          ["CURRENCY", invoice.currency === "INR" ? "INR (₹)" : "USD ($)"],
        ];

  return (
    <div className="bg-white text-[#14110f] rounded-2xl border border-[#e8e0d4] shadow-[0_24px_60px_-24px_rgba(20,17,15,0.25)] overflow-hidden">
      {/* Signature ANtech Vermilion → Amber → Ink Top Accent Bar */}
      <div
        className="h-[5px]"
        style={{
          background:
            "linear-gradient(90deg, #e0300a 0%, #ee4412 45%, #ff7a1a 75%, #14110f 100%)",
        }}
      />

      <div className="p-6 sm:p-10 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-[#e8e0d4]">
          <div>
            <Logo tagline />

            <div className="mt-5">
              <div className="text-[9px] font-bold tracking-[0.16em] text-[#ee4412] uppercase">
                Proprietor
              </div>
              <div className="mt-0.5 text-[13px] font-bold text-[#14110f]">
                {invoice.proprietorName || "Aniket Satpute"}
              </div>
            </div>
          </div>

          <div className="sm:text-right">
            <h2 className="text-3xl sm:text-[34px] font-light tracking-[0.2em] leading-none text-[#14110f]">
              {titleText}
            </h2>
            <div
              className={`mt-2.5 text-[10px] font-bold tracking-[0.14em] uppercase ${statusColor}`}
            >
              ● {statusLabel}
            </div>
            <table className="mt-2.5 sm:ml-auto border-collapse text-[11px]">
              <tbody>
                {metaRows.map(([k, v]) => (
                  <tr key={k}>
                    <td className="pr-4 py-0.5 text-[9.5px] font-semibold tracking-[0.08em] text-[#9a9189] sm:text-right">
                      {k}
                    </td>
                    <td className="py-0.5 font-bold text-[#14110f] sm:text-right">
                      {v}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Billed To (with Client Logo) & From */}
        <div className="grid sm:grid-cols-12 gap-6 py-1">
          <div className="sm:col-span-7">
            <div className="text-[9px] font-bold tracking-[0.16em] text-[#ee4412] uppercase">
              {isReceipt ? "Received From" : "Billed To"}
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              <ClientLogoAvatar
                clientUid={invoice.clientUid}
                name={invoice.billedToName}
                logoKey={clientLogoKey}
                logoUrl={clientLogoUrl}
                sizeClass="h-11 w-11"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#14110f] truncate">
                  {invoice.billedToName}
                </div>
                {invoice.billedToBrand && (
                  <div className="mt-0.5 text-[11.5px] font-semibold text-[#6b635b] truncate">
                    {invoice.billedToBrand}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-2.5 text-[11px] leading-relaxed text-[#6b635b] whitespace-pre-line">
              {invoice.billedToAddress}
              {invoice.billedToPhone ? `\n${invoice.billedToPhone}` : ""}
              {invoice.billedToEmail ? `\n${invoice.billedToEmail}` : ""}
            </div>
          </div>

          <div className="sm:col-span-5 sm:pl-6 sm:border-l sm:border-[#e8e0d4]">
            <div className="text-[9px] font-bold tracking-[0.16em] text-[#ee4412] uppercase">
              {isReceipt ? "Received By" : "From"}
            </div>
            <div className="mt-2 text-sm font-bold text-[#14110f]">
              {invoice.fromCompany || "ANtech Digital"}
            </div>
            <div className="mt-0.5 text-[11.5px] font-semibold text-[#6b635b]">
              {invoice.proprietorName || "Aniket Satpute"} — Proprietor
            </div>
            <div className="mt-2 text-[11px] leading-relaxed text-[#6b635b]">
              {invoice.fromServices ||
                "Web Design, Full-Stack Development & Cloud Hosting Services"}
              <br />
              {invoice.fromLocation || "Maharashtra, India"}
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-t-[1.5px] border-b-[1.5px] border-[#14110f] text-[9.5px] font-bold tracking-[0.14em] text-[#6b635b] uppercase">
                <th className="py-2.5 pr-3 text-left w-10">No.</th>
                <th className="py-2.5 text-left">
                  {isReceipt ? "Payment Description" : "Deliverable & Scope"}
                </th>
                <th className="py-2.5 text-center w-14">Qty</th>
                <th className="py-2.5 text-right w-28">Amount</th>
              </tr>
            </thead>
            <tbody>
              {isReceipt && receipt ? (
                <tr className="border-b border-[#e8e0d4]">
                  <td className="py-4 pr-3 text-[11px] font-bold text-[#ee4412] align-top">
                    01
                  </td>
                  <td className="py-4 align-top">
                    <div className="text-[12.5px] font-bold text-[#14110f]">
                      Payment received toward Invoice {invoice.invoiceNo}
                    </div>
                    <div className="mt-1 text-[11px] text-[#6b635b] leading-relaxed">
                      {invoice.projectTitle || "Project deliverables & services"}
                      {receipt.note ? ` — ${receipt.note}` : ""}
                    </div>
                  </td>
                  <td className="py-4 text-center text-[11.5px] text-[#3f3934] align-top">
                    1
                  </td>
                  <td className="py-4 text-right text-[13px] font-bold text-[#14110f] align-top whitespace-nowrap">
                    {formatMoney(receipt.amount, invoice.currency)}
                  </td>
                </tr>
              ) : (
                invoice.items.map((item, idx) => (
                  <tr key={item.id || idx} className="border-b border-[#e8e0d4]">
                    <td className="py-4 pr-3 text-[11px] font-bold text-[#ee4412] align-top">
                      {String(idx + 1).padStart(2, "0")}
                    </td>
                    <td className="py-4 align-top">
                      <div className="text-[12.5px] font-bold text-[#14110f]">
                        {item.title}
                      </div>
                      {item.description && (
                        <div className="mt-1 text-[10.5px] text-[#6b635b] leading-relaxed max-w-[95%]">
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="py-4 text-center text-[11.5px] text-[#3f3934] align-top">
                      {item.qty || 1}
                    </td>
                    <td className="py-4 text-right text-[13px] font-bold text-[#14110f] align-top whitespace-nowrap">
                      {formatMoney(item.amount, invoice.currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Summary */}
        <div className="grid sm:grid-cols-12 gap-6 pt-2 items-start">
          <div className="sm:col-span-7">
            <div className="text-[9px] font-bold tracking-[0.16em] text-[#ee4412] uppercase">
              Amount in Words
            </div>
            <div className="mt-1 text-xs font-bold text-[#14110f]">
              {amountWords}
            </div>
            <p className="mt-2.5 text-[10.5px] text-[#6b635b] leading-relaxed">
              {isReceipt
                ? `This confirms receipt of ${formatMoney(
                    amountVal,
                    invoice.currency
                  )} against Invoice ${invoice.invoiceNo}. ${
                    balanceDue > 0
                      ? `Remaining balance: ${formatMoney(
                          balanceDue,
                          invoice.currency
                        )}.`
                      : "Account settled in full."
                  }`
                : invoice.notes ||
                  `All deliverables listed above have been custom developed, tested, and delivered for ${
                    invoice.billedToBrand || invoice.billedToName
                  }.`}
            </p>
          </div>

          <div className="sm:col-span-5 space-y-1.5 text-[11.5px]">
            {isReceipt ? (
              <>
                <div className="flex justify-between text-[#6b635b]">
                  <span>Invoice Total</span>
                  <strong className="text-[#14110f]">
                    {formatMoney(invoice.total, invoice.currency, 2)}
                  </strong>
                </div>
                <div className="flex justify-between text-[#6b635b]">
                  <span>Total Paid (to date)</span>
                  <strong className="text-[#14110f]">
                    {formatMoney(invoice.amountPaid, invoice.currency, 2)}
                  </strong>
                </div>
                {balanceDue > 0 && (
                  <div className="flex justify-between text-[#6b635b]">
                    <span>Balance Remaining</span>
                    <strong className="text-[#14110f]">
                      {formatMoney(balanceDue, invoice.currency, 2)}
                    </strong>
                  </div>
                )}
                <div className="mt-2 pt-2.5 border-t-[1.5px] border-[#14110f] flex items-baseline justify-between gap-2">
                  <span className="text-[10px] font-bold tracking-[0.14em] text-emerald-600 uppercase">
                    Amount Received
                  </span>
                  <span className="text-2xl font-extrabold tracking-tight text-[#14110f]">
                    {formatMoney(amountVal, invoice.currency)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between text-[#6b635b]">
                  <span>Subtotal</span>
                  <strong className="text-[#14110f]">
                    {formatMoney(invoice.subtotal, invoice.currency, 2)}
                  </strong>
                </div>
                {invoice.discount > 0 && (
                  <div className="flex justify-between text-[#6b635b]">
                    <span>Discount</span>
                    <strong className="text-[#14110f]">
                      − {formatMoney(invoice.discount, invoice.currency, 2)}
                    </strong>
                  </div>
                )}
                {invoice.taxAmount > 0 && (
                  <div className="flex justify-between text-[#6b635b]">
                    <span>Tax ({invoice.taxPercent}%)</span>
                    <strong className="text-[#14110f]">
                      {formatMoney(invoice.taxAmount, invoice.currency, 2)}
                    </strong>
                  </div>
                )}
                {invoice.amountPaid > 0 && balanceDue > 0 && (
                  <div className="flex justify-between text-[#6b635b]">
                    <span>Paid So Far</span>
                    <strong className="text-[#14110f]">
                      − {formatMoney(invoice.amountPaid, invoice.currency, 2)}
                    </strong>
                  </div>
                )}
                <div className="mt-2 pt-2.5 border-t-[1.5px] border-[#14110f] flex items-baseline justify-between gap-2">
                  <span className="text-[10px] font-bold tracking-[0.14em] text-[#ee4412] uppercase">
                    {balanceDue === 0 && invoice.status === "paid"
                      ? "Total Paid"
                      : "Total Payable"}
                  </span>
                  <span className="text-2xl font-extrabold tracking-tight text-[#14110f]">
                    {formatMoney(
                      invoice.amountPaid > 0 && balanceDue > 0
                        ? balanceDue
                        : invoice.total,
                      invoice.currency
                    )}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Payment Info & Signature */}
        <div className="pt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-[9px] font-bold tracking-[0.16em] text-[#ee4412] uppercase">
              Payment Information
            </div>
            <div className="mt-1 text-[11px] text-[#6b635b] leading-relaxed">
              Beneficiary:{" "}
              <strong className="text-[#14110f]">
                {invoice.beneficiaryName ||
                  invoice.proprietorName ||
                  "Aniket Satpute"}
              </strong>
              <br />
              {isReceipt && receipt ? (
                <>
                  Paid via:{" "}
                  <strong className="text-[#14110f]">{receipt.mode}</strong>
                  {receipt.reference && (
                    <>
                      {" "}
                      · Ref:{" "}
                      <strong className="text-[#14110f]">
                        {receipt.reference}
                      </strong>
                    </>
                  )}
                </>
              ) : (
                <>
                  Accepted Modes:{" "}
                  <strong className="text-[#14110f]">
                    {invoice.acceptedModes || "UPI / IMPS / NEFT / Cash"}
                  </strong>
                </>
              )}
            </div>
          </div>

          <div className="sm:text-right text-[11px] text-[#6b635b]">
            <strong className="block text-[#14110f] text-xs">
              {invoice.fromCompany || "ANtech Digital"}
            </strong>
            Issued digitally by {invoice.proprietorName || "Aniket Satpute"}{" "}
            (Proprietor)
          </div>
        </div>
      </div>

      {/* Bottom Legal / Brand Bar */}
      <div className="px-6 sm:px-10 py-3.5 bg-[#fbf8f3] border-t border-[#e8e0d4] flex flex-wrap items-center justify-between gap-2 text-[9px] tracking-[0.12em] text-[#6b635b]">
        <span className="font-bold uppercase">
          <span className="text-[#ee4412]">AN</span>TECH DIGITAL · INNOVATE ·
          BUILD · GROW
        </span>
        <span>
          Digitally generated {isReceipt ? "payment receipt" : "invoice"} · No
          signature required
        </span>
      </div>
    </div>
  );
}

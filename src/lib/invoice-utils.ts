import type { InvoiceRecord, PaymentReceipt } from "@/types/admin";

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ""}`;
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h && rest) return `${ONES[h]} Hundred ${twoDigitsToWords(rest)}`;
  if (h) return `${ONES[h]} Hundred`;
  return twoDigitsToWords(rest);
}

/**
 * Converts a numeric amount to Indian numbering system words (Crore, Lakh, Thousand).
 */
export function numberToWords(
  amount: number,
  currency: "INR" | "USD" = "INR"
): string {
  const rounded = Math.round(Math.max(0, Number(amount) || 0));
  const prefix = currency === "INR" ? "Rupees" : "US Dollars";
  if (rounded === 0) return `${prefix} Zero Only`;

  const crore = Math.floor(rounded / 10000000);
  const lakh = Math.floor((rounded % 10000000) / 100000);
  const thousand = Math.floor((rounded % 100000) / 1000);
  const rest = rounded % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigitsToWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest) parts.push(threeDigitsToWords(rest));

  return `${prefix} ${parts.join(" ")} Only`;
}

export function formatMoney(
  amount: number,
  currency: "INR" | "USD" = "INR",
  decimals = 0
): string {
  const val = Number.isFinite(amount) ? amount : 0;
  const formatted = val.toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${currency === "INR" ? "₹" : "$"}${formatted}`;
}

export function formatDisplayDate(iso: string): string {
  if (!iso) return "—";
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function generateNextNumber(
  prefix: "ANT" | "RCP",
  existingNumbers: string[]
): string {
  const year = new Date().getFullYear();
  const base = `${prefix}-${year}-`;
  let maxSeq = 0;
  for (const num of existingNumbers) {
    if (num.startsWith(base)) {
      const seq = Number(num.slice(base.length));
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return `${base}${String(maxSeq + 1).padStart(3, "0")}`;
}

function escapeHtml(input: string): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Opens a clean standalone A4 print/Save-as-PDF window matching the ANtech Digital
 * editorial Invoice / Payment Receipt layout with zero app chrome.
 */
export function printInvoiceOrReceipt(
  invoice: InvoiceRecord,
  mode: "invoice" | "receipt",
  receipt?: PaymentReceipt,
  clientLogoUrl?: string
): void {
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
      ? "#059669"
      : invoice.status === "partial"
      ? "#2563eb"
      : "#ee4412";

  const amountVal = isReceipt && receipt ? receipt.amount : invoice.total;
  const amountWords = numberToWords(amountVal, invoice.currency);
  const balanceDue = Math.max(0, invoice.total - invoice.amountPaid);

  const metaRows = isReceipt && receipt
    ? [
        ["RECEIPT NO.", receipt.receiptNo],
        ["INVOICE REF.", invoice.invoiceNo],
        ["PAYMENT DATE", formatDisplayDate(receipt.paidAt)],
        ["PAYMENT MODE", receipt.mode || "UPI"],
        ...(receipt.reference ? [["REF / UTR NO.", receipt.reference]] : []),
      ]
    : [
        ["INVOICE NO.", invoice.invoiceNo],
        ["ISSUE DATE", formatDisplayDate(invoice.issueDate)],
        ...(invoice.dueDate ? [["DUE DATE", formatDisplayDate(invoice.dueDate)]] : []),
        ["CURRENCY", invoice.currency === "INR" ? "INR (₹)" : "USD ($)"],
      ];

  const itemsHtml = isReceipt && receipt
    ? `
      <tr class="item-row">
        <td class="col-no">01</td>
        <td class="col-desc">
          <div class="item-title">Payment received toward Invoice ${escapeHtml(invoice.invoiceNo)}</div>
          <div class="item-sub">
            ${escapeHtml(invoice.projectTitle || "Project deliverables & services")}
            ${receipt.note ? ` — ${escapeHtml(receipt.note)}` : ""}
          </div>
        </td>
        <td class="col-qty">1</td>
        <td class="col-amt">${escapeHtml(formatMoney(receipt.amount, invoice.currency))}</td>
      </tr>
    `
    : invoice.items
        .map(
          (item, i) => `
      <tr class="item-row">
        <td class="col-no">${String(i + 1).padStart(2, "0")}</td>
        <td class="col-desc">
          <div class="item-title">${escapeHtml(item.title)}</div>
          ${item.description ? `<div class="item-sub">${escapeHtml(item.description).replace(/\n/g, "<br/>")}</div>` : ""}
        </td>
        <td class="col-qty">${escapeHtml(String(item.qty || 1))}</td>
        <td class="col-amt">${escapeHtml(formatMoney(item.amount, invoice.currency))}</td>
      </tr>
    `
        )
        .join("");

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(isReceipt && receipt ? receipt.receiptNo : invoice.invoiceNo)} — ANtech Digital ${escapeHtml(titleText)}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #14110f;
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      background: #ffffff;
    }
    .top-bar {
      height: 5px;
      background: linear-gradient(90deg, #e0300a 0%, #ee4412 45%, #ff7a1a 75%, #14110f 100%);
    }
    .content {
      padding: 46px 52px 34px;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      padding-bottom: 28px;
      border-bottom: 1px solid #e7e1d6;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-title {
      font-size: 21px;
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 1;
    }
    .brand-title .accent { color: #ee4412; }
    .brand-tag {
      margin-top: 5px;
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 0.28em;
      color: #7c746a;
      text-transform: uppercase;
    }
    .proprietor {
      margin-top: 22px;
    }
    .eyebrow {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: #ee4412;
      text-transform: uppercase;
    }
    .proprietor-name {
      margin-top: 4px;
      font-size: 13.5px;
      font-weight: 700;
      color: #14110f;
    }
    .doc-right { text-align: right; }
    .doc-title {
      font-size: 38px;
      font-weight: 300;
      letter-spacing: 0.2em;
      line-height: 1;
      color: #14110f;
      margin: 0;
    }
    .status {
      margin-top: 12px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: ${statusColor};
      text-transform: uppercase;
    }
    .meta-table {
      margin-top: 12px;
      margin-left: auto;
      border-collapse: collapse;
      font-size: 11px;
    }
    .meta-table td {
      padding: 2.5px 0;
    }
    .meta-table .m-key {
      color: #8f877d;
      letter-spacing: 0.08em;
      font-weight: 600;
      padding-right: 18px;
      text-align: right;
      font-size: 9.5px;
    }
    .meta-table .m-val {
      color: #14110f;
      font-weight: 700;
      text-align: right;
    }
    .parties {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 32px;
      padding: 28px 0;
    }
    .party-right {
      padding-left: 28px;
      border-left: 1px solid #ece6dc;
    }
    .client-head {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 10px;
    }
    .client-logo {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      object-fit: cover;
      border: 1px solid #e8e0d4;
      background: #f3ede4;
      flex-shrink: 0;
    }
    .client-initials {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      border: 1px solid #e8e0d4;
      background: #f3ede4;
      color: #14110f;
      font-size: 14px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .party-name {
      margin-top: 0;
      font-size: 14px;
      font-weight: 700;
      color: #14110f;
    }
    .party-brand {
      margin-top: 2px;
      font-size: 11.5px;
      font-weight: 600;
      color: #5b534b;
    }
    .party-lines {
      margin-top: 10px;
      font-size: 11px;
      line-height: 1.6;
      color: #6b635b;
      white-space: pre-line;
    }
    table.items {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
    }
    table.items thead th {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #5b534b;
      text-transform: uppercase;
      padding: 12px 0;
      border-top: 1.5px solid #14110f;
      border-bottom: 1.5px solid #14110f;
      text-align: left;
    }
    table.items thead th.col-qty { text-align: center; width: 64px; }
    table.items thead th.col-amt { text-align: right; width: 130px; }
    table.items thead th.col-no { width: 42px; }
    tr.item-row td {
      padding: 18px 0;
      border-bottom: 1px solid #ece6dc;
      vertical-align: top;
    }
    td.col-no {
      font-size: 11px;
      font-weight: 700;
      color: #ee4412;
      padding-right: 10px;
    }
    .item-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #14110f;
    }
    .item-sub {
      margin-top: 5px;
      font-size: 10.5px;
      line-height: 1.55;
      color: #6b635b;
      max-width: 95%;
    }
    td.col-qty {
      text-align: center;
      font-size: 11.5px;
      color: #3f3934;
    }
    td.col-amt {
      text-align: right;
      font-size: 13px;
      font-weight: 700;
      color: #14110f;
      white-space: nowrap;
    }
    .summary {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 36px;
      padding-top: 26px;
      align-items: start;
    }
    .words-val {
      margin-top: 6px;
      font-size: 12px;
      font-weight: 700;
      color: #14110f;
    }
    .note-text {
      margin-top: 12px;
      font-size: 10.5px;
      line-height: 1.55;
      color: #6b635b;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      color: #5b534b;
      padding: 4px 0;
    }
    .totals-row strong { color: #14110f; }
    .total-final {
      margin-top: 10px;
      padding-top: 12px;
      border-top: 1.5px solid #14110f;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .total-final .lbl {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: ${isReceipt ? "#059669" : "#ee4412"};
      text-transform: uppercase;
    }
    .total-final .val {
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #14110f;
    }
    .payment-info {
      margin-top: auto;
      padding-top: 32px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 24px;
    }
    .pay-line {
      margin-top: 6px;
      font-size: 11px;
      color: #5b534b;
      line-height: 1.6;
    }
    .pay-line strong { color: #14110f; }
    .sign {
      text-align: right;
      font-size: 11px;
      color: #6b635b;
    }
    .sign strong {
      display: block;
      color: #14110f;
      font-size: 12px;
      margin-bottom: 2px;
    }
    .footer-bar {
      padding: 16px 52px 22px;
      background: #fbf8f3;
      border-top: 1px solid #e8e0d4;
      display: flex;
      justify-content: space-between;
      font-size: 9px;
      letter-spacing: 0.12em;
      color: #6b635b;
    }
    .footer-bar .left { font-weight: 700; text-transform: uppercase; }
    @media screen {
      body { background: #f3ede4; padding: 24px 0; }
      .page { box-shadow: 0 24px 60px -20px rgba(20,17,15,0.22); }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="top-bar"></div>
    <div class="content">
      <div class="header">
        <div>
          <div class="brand">
            <svg viewBox="-2 0 106 100" width="44" height="42" aria-hidden="true">
              <defs>
                <linearGradient id="antech-inv-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100">
                  <stop offset="0" stop-color="#ff7a1a" />
                  <stop offset="1" stop-color="#e0300a" />
                </linearGradient>
                <clipPath id="antech-inv-clip">
                  <rect x="-10" y="8" width="130" height="84" />
                </clipPath>
              </defs>
              <g clip-path="url(#antech-inv-clip)" fill="none" stroke-width="13" stroke-linejoin="miter" stroke-linecap="butt">
                <path d="M6 96 L34 4 L62 96" stroke="url(#antech-inv-grad)" />
                <path d="M68 0 V100" stroke="url(#antech-inv-grad)" />
                <path d="M68 4 L98 96" stroke="#14110f" />
                <path d="M98 0 V100" stroke="#14110f" />
              </g>
            </svg>
            <div>
              <div class="brand-title"><span class="accent">AN</span>tech <span style="font-weight:400;">Digital</span></div>
              <div class="brand-tag">INNOVATE · BUILD · GROW</div>
            </div>
          </div>
          <div class="proprietor">
            <div class="eyebrow">Proprietor</div>
            <div class="proprietor-name">${escapeHtml(invoice.proprietorName || "Aniket Satpute")}</div>
          </div>
        </div>

        <div class="doc-right">
          <h1 class="doc-title">${escapeHtml(titleText)}</h1>
          <div class="status">● ${escapeHtml(statusLabel)}</div>
          <table class="meta-table">
            ${metaRows
              .map(
                ([k, v]) =>
                  `<tr><td class="m-key">${escapeHtml(k)}</td><td class="m-val">${escapeHtml(v)}</td></tr>`
              )
              .join("")}
          </table>
        </div>
      </div>

      <div class="parties">
        <div>
          <div class="eyebrow">${isReceipt ? "Received From" : "Billed To"}</div>
          <div class="client-head">
            ${
              clientLogoUrl
                ? `<img class="client-logo" src="${escapeHtml(clientLogoUrl)}" alt="${escapeHtml(invoice.billedToName)} logo" />`
                : `<div class="client-initials">${escapeHtml(
                    (invoice.billedToName || "C")
                      .split(" ")
                      .map((s) => s[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  )}</div>`
            }
            <div>
              <div class="party-name">${escapeHtml(invoice.billedToName)}</div>
              ${invoice.billedToBrand ? `<div class="party-brand">${escapeHtml(invoice.billedToBrand)}</div>` : ""}
            </div>
          </div>
          <div class="party-lines">${escapeHtml(invoice.billedToAddress || "")}${invoice.billedToPhone ? `\n${escapeHtml(invoice.billedToPhone)}` : ""}${invoice.billedToEmail ? `\n${escapeHtml(invoice.billedToEmail)}` : ""}</div>
        </div>

        <div class="party-right">
          <div class="eyebrow">${isReceipt ? "Received By" : "From"}</div>
          <div class="party-name" style="margin-top:8px;">${escapeHtml(invoice.fromCompany || "ANtech Digital")}</div>
          <div class="party-brand">${escapeHtml(invoice.proprietorName || "Aniket Satpute")} — Proprietor</div>
          <div class="party-lines">${escapeHtml(invoice.fromServices || "Web Design, Full-Stack Development & Cloud Hosting Services")}\n${escapeHtml(invoice.fromLocation || "Maharashtra, India")}</div>
        </div>
      </div>

      <table class="items">
        <thead>
          <tr>
            <th class="col-no">No.</th>
            <th>${isReceipt ? "Payment Description" : "Deliverable & Scope"}</th>
            <th class="col-qty">Qty</th>
            <th class="col-amt">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div class="summary">
        <div>
          <div class="eyebrow">Amount in Words</div>
          <div class="words-val">${escapeHtml(amountWords)}</div>
          <div class="note-text">${escapeHtml(
            isReceipt
              ? `This confirms receipt of ${formatMoney(amountVal, invoice.currency)} against Invoice ${invoice.invoiceNo}. ${balanceDue > 0 ? `Remaining balance: ${formatMoney(balanceDue, invoice.currency)}.` : "Account settled in full."}`
              : invoice.notes || `All deliverables listed above have been custom developed, tested, and delivered for ${invoice.billedToBrand || invoice.billedToName}.`
          )}</div>
        </div>

        <div>
          ${
            isReceipt
              ? `
            <div class="totals-row"><span>Invoice Total</span><strong>${escapeHtml(formatMoney(invoice.total, invoice.currency, 2))}</strong></div>
            <div class="totals-row"><span>Total Paid (to date)</span><strong>${escapeHtml(formatMoney(invoice.amountPaid, invoice.currency, 2))}</strong></div>
            ${balanceDue > 0 ? `<div class="totals-row"><span>Balance Remaining</span><strong>${escapeHtml(formatMoney(balanceDue, invoice.currency, 2))}</strong></div>` : ""}
            <div class="total-final">
              <span class="lbl">Amount Received</span>
              <span class="val">${escapeHtml(formatMoney(amountVal, invoice.currency))}</span>
            </div>
          `
              : `
            <div class="totals-row"><span>Subtotal</span><strong>${escapeHtml(formatMoney(invoice.subtotal, invoice.currency, 2))}</strong></div>
            ${invoice.discount > 0 ? `<div class="totals-row"><span>Discount</span><strong>− ${escapeHtml(formatMoney(invoice.discount, invoice.currency, 2))}</strong></div>` : ""}
            ${invoice.taxAmount > 0 ? `<div class="totals-row"><span>Tax (${invoice.taxPercent}%)</span><strong>${escapeHtml(formatMoney(invoice.taxAmount, invoice.currency, 2))}</strong></div>` : ""}
            ${invoice.amountPaid > 0 && balanceDue > 0 ? `<div class="totals-row"><span>Paid So Far</span><strong>− ${escapeHtml(formatMoney(invoice.amountPaid, invoice.currency, 2))}</strong></div>` : ""}
            <div class="total-final">
              <span class="lbl">${balanceDue === 0 && invoice.status === "paid" ? "Total Paid" : "Total Payable"}</span>
              <span class="val">${escapeHtml(formatMoney(invoice.amountPaid > 0 && balanceDue > 0 ? balanceDue : invoice.total, invoice.currency))}</span>
            </div>
          `
          }
        </div>
      </div>

      <div class="payment-info">
        <div>
          <div class="eyebrow">Payment Information</div>
          <div class="pay-line">
            Beneficiary: <strong>${escapeHtml(invoice.beneficiaryName || invoice.proprietorName || "Aniket Satpute")}</strong><br/>
            ${
              isReceipt && receipt
                ? `Paid via: <strong>${escapeHtml(receipt.mode)}</strong>${receipt.reference ? ` · Ref: <strong>${escapeHtml(receipt.reference)}</strong>` : ""}`
                : `Accepted Modes: <strong>${escapeHtml(invoice.acceptedModes || "UPI / IMPS / NEFT / Cash")}</strong>`
            }
          </div>
        </div>

        <div class="sign">
          <strong>${escapeHtml(invoice.fromCompany || "ANtech Digital")}</strong>
          Issued digitally by ${escapeHtml(invoice.proprietorName || "Aniket Satpute")} (Proprietor)
        </div>
      </div>
    </div>

    <div class="footer-bar">
      <span class="left"><span style="color:#ee4412;">AN</span>TECH DIGITAL · INNOVATE · BUILD · GROW</span>
      <span>Digitally generated ${isReceipt ? "payment receipt" : "invoice"} · No signature required</span>
    </div>
  </div>
  <script>
    window.addEventListener('load', () => {
      setTimeout(() => { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=900,height=1000");
  if (!win) {
    alert("Popup blocked! Please allow popups to print or save as PDF.");
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

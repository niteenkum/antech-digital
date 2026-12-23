import type { ProjectCategory } from "@/data/antech";

export type EnquiryStatus =
  | "new"
  | "contacted"
  | "proposal"
  | "won"
  | "closed";

export type EnquirySource =
  | "website"
  | "offline"
  | "referral"
  | "whatsapp"
  | "call";

export interface EnquiryRecord {
  id: string;
  name: string;
  company?: string;
  email: string;
  phone: string;
  address?: string;
  city: string;
  source?: EnquirySource;
  projectType: string;
  message: string;
  status: EnquiryStatus;
  notes: string;
  followUpDate?: string;
  convertedClientUid?: string;
  createdAt: Date | null;
}

export interface LeadPrefillTrigger {
  nonce: number;
  enquiryId: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  projectTitle: string;
  serviceType: string;
}

export interface FirestoreProject {
  id: string;
  title: string;
  domain: string;
  liveUrl: string;
  category: ProjectCategory;
  categoryLabel: string;
  city: string;
  region: string;
  industry: string;
  summary: string;
  techStack: string[];
  imageSrc: string;
  featured: boolean;
  order: number;
}

export type ClientStatus = "active" | "paused" | "archived";

export interface ClientRecord {
  id: string; // matches Firebase Auth UID
  uid: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  status: ClientStatus;
  logoKey?: string;
  logoUrl?: string;
  createdAt: Date | null;
}

export type ClientProjectStatus =
  | "onboarding"
  | "in-progress"
  | "review"
  | "completed"
  | "on-hold";

export interface ClientMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface ClientProject {
  id: string;
  clientUid: string;
  clientName: string;
  title: string;
  serviceType: string;
  status: ClientProjectStatus;
  progress: number;
  liveUrl: string;
  targetDate: string;
  summary: string;
  milestones: ClientMilestone[];
  createdAt: Date | null;
}

export type TaskStatus =
  | "raised-by-client"
  | "todo"
  | "in-progress"
  | "in-review"
  | "done";

export type TaskPriority = "low" | "medium" | "high";

export type TaskTag =
  | "Feature"
  | "Bug"
  | "Design"
  | "Content"
  | "Update"
  | "General";

export interface ProjectTask {
  id: string;
  projectId: string;
  clientUid: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  tag: TaskTag;
  createdByRole: "client" | "admin";
  createdByName: string;
  createdByUid: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  clientUid: string;
  name: string;
  key: string;
  size: number;
  contentType: string;
  uploadedByRole: "admin" | "client";
  uploadedByName: string;
  uploadedByUid: string;
  note?: string;
  createdAt: Date | null;
}

export interface ChatAttachment {
  name: string;
  key: string;
  size: number;
  contentType: string;
}

export interface ProjectMessage {
  id: string;
  projectId: string;
  clientUid: string;
  text: string;
  attachments: ChatAttachment[];
  senderRole: "admin" | "client";
  senderName: string;
  senderUid: string;
  createdAt: Date | null;
}

export type InvoiceStatus = "due" | "partial" | "paid";

export interface InvoiceLineItem {
  id: string;
  title: string;
  description: string;
  qty: number;
  amount: number; // line total in currency units
}

export interface PaymentReceipt {
  id: string;
  receiptNo: string;
  amount: number;
  paidAt: string; // YYYY-MM-DD
  mode: string; // UPI / IMPS / NEFT / Cash / Card
  reference: string; // UTR / Txn ID
  note: string;
}

export interface InvoiceRecord {
  id: string;
  clientUid: string;
  projectId: string;
  projectTitle: string;
  invoiceNo: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // optional YYYY-MM-DD
  currency: "INR" | "USD";
  status: InvoiceStatus;
  // Seller / From
  proprietorName: string;
  fromCompany: string;
  fromServices: string;
  fromLocation: string;
  beneficiaryName: string;
  acceptedModes: string;
  // Buyer / Billed To
  billedToName: string;
  billedToBrand: string;
  billedToAddress: string;
  billedToPhone: string;
  billedToEmail: string;
  // Items & Totals
  items: InvoiceLineItem[];
  subtotal: number;
  discount: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  notes: string;
  // Receipts / Payments
  receipts: PaymentReceipt[];
  amountPaid: number;
  createdAt: Date | null;
}

export type ExpenseCategory =
  | "payout"
  | "hosting"
  | "marketing"
  | "software"
  | "travel"
  | "office"
  | "other";

export type ExpensePaymentMode =
  | "UPI"
  | "IMPS"
  | "NEFT"
  | "Cash"
  | "Card"
  | "Bank Transfer";

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  paidTo: string;
  paidBy: string;
  paymentMode: ExpensePaymentMode;
  date: string; // YYYY-MM-DD
  clientUid?: string;
  clientName?: string;
  projectId?: string;
  projectTitle?: string;
  reference?: string;
  notes: string;
  createdAt: Date | null;
}

export type VaultItemType = "url" | "login" | "email" | "tester" | "domain";

export interface VaultRecord {
  id: string;
  clientUid: string; // "" for ANtech internal / company items
  clientName: string;
  projectId?: string;
  projectTitle?: string;
  type: VaultItemType;
  label: string;
  url: string;
  username: string;
  secret: string;
  testers: string; // newline/comma separated tester emails
  provider: string;
  expiryDate: string; // YYYY-MM-DD
  renewalCost?: number;
  notes: string;
  createdAt: Date | null;
}

export type ProductCategory = "SaaS" | "Mobile App" | "Web App" | "Internal Tool";
export type ProductStatus = "active" | "beta" | "paused";

export interface ProductRecord {
  id: string;
  name: string;
  tagline: string;
  category: ProductCategory;
  status: ProductStatus;
  liveUrl: string;
  defaultMonthlyFee: number;
  defaultYearlyFee: number;
  createdAt: Date | null;
}

export type ProductBillingCycle = "monthly" | "quarterly" | "yearly";
export type ProductSubscriberStatus = "trial" | "active" | "paused" | "churned";

export interface ProductPayment {
  id: string;
  amount: number;
  paidAt: string; // YYYY-MM-DD
  mode: ExpensePaymentMode;
  periodLabel: string; // e.g. "Dec 2026"
  note: string;
}

export interface ProductSubscriber {
  id: string;
  productId: string;
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  planName: string;
  billingCycle: ProductBillingCycle;
  fee: number;
  status: ProductSubscriberStatus;
  startDate: string; // YYYY-MM-DD
  nextRenewalDate: string; // YYYY-MM-DD
  notes: string;
  payments: ProductPayment[];
  createdAt: Date | null;
}

export type ProductPlatform = "web" | "mobile" | "both";
export type ProductIssueType = "bug" | "feature" | "improvement" | "ui";
export type ProductIssueStatus =
  | "reported"
  | "todo"
  | "in-progress"
  | "retest"
  | "done";

export interface ProductIssue {
  id: string;
  productId: string;
  title: string;
  description: string;
  type: ProductIssueType;
  platform: ProductPlatform;
  priority: TaskPriority;
  status: ProductIssueStatus;
  module: string;
  reportedBy: string;
  subscriberName: string;
  screenshotKey?: string;
  screenshotName?: string;
  linkedTestCaseId?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type ProductTestStatus = "pending" | "pass" | "fail" | "blocked";

export interface ProductTestCase {
  id: string;
  productId: string;
  module: string;
  title: string;
  steps: string;
  expectedResult: string;
  actualResult: string;
  platform: ProductPlatform;
  status: ProductTestStatus;
  testedBy: string;
  lastTestedAt: string; // YYYY-MM-DD
  linkedIssueId?: string;
  createdAt: Date | null;
}

export type AdminTab =
  | "overview"
  | "enquiries"
  | "clients"
  | "products"
  | "expenses"
  | "vault"
  | "projects"
  | "settings";

import type { ProjectCategory } from "@/data/antech";

export type EnquiryStatus =
  | "new"
  | "contacted"
  | "proposal"
  | "won"
  | "closed";

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  projectType: string;
  message: string;
  status: EnquiryStatus;
  notes: string;
  createdAt: Date | null;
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

export type AdminTab =
  | "overview"
  | "enquiries"
  | "clients"
  | "projects"
  | "settings";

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

export type AdminTab =
  | "overview"
  | "enquiries"
  | "clients"
  | "projects"
  | "settings";

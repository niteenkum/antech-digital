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

export type AdminTab = "overview" | "enquiries" | "projects" | "settings";

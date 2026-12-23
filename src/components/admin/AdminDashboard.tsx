"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { signOut, type User } from "firebase/auth";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import {
  LayoutDashboard,
  Inbox,
  Users,
  FolderKanban,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  CheckCircle2,
  Copy,
  Check,
  MessageSquare,
  Wallet,
  KeyRound,
  Package,
} from "lucide-react";
import { auth, db, firebaseConfig } from "@/lib/firebase";
import {
  getChatLastSeen,
  playMessageChime,
  subscribeChatSeenChanges,
} from "@/lib/chat-unread";
import type {
  AdminTab,
  EnquiryRecord,
  EnquiryStatus,
  EnquirySource,
  LeadPrefillTrigger,
  FirestoreProject,
  ClientRecord,
  ClientStatus,
  ClientProject,
  ClientProjectStatus,
  ClientMilestone,
  ExpenseCategory,
  ExpensePaymentMode,
  ExpenseRecord,
  InvoiceRecord,
  InvoiceStatus,
  ProjectTask,
  TaskPriority,
  TaskStatus,
  TaskTag,
  VaultItemType,
  VaultRecord,
  ProductCategory,
  ProductStatus,
  ProductRecord,
  ProductBillingCycle,
  ProductSubscriberStatus,
  ProductSubscriber,
  ProductPlatform,
  ProductIssueType,
  ProductIssueStatus,
  ProductIssue,
  ProductTestStatus,
  ProductTestCase,
} from "@/types/admin";
import { EnquiriesPanel } from "./EnquiriesPanel";
import { ClientsPanel } from "./ClientsPanel";
import { ProjectsPanel } from "./ProjectsPanel";
import { ExpensesPanel } from "./ExpensesPanel";
import { VaultPanel } from "./VaultPanel";
import { ProductsPanel } from "./ProductsPanel";
import { OverviewDashboard } from "./OverviewDashboard";

const RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email in [
          'niteendrive@gmail.com',
          'gancooservices@gmail.com'
        ];
    }
    match /enquiries/{docId} {
      allow create: if request.resource.data.name is string
                    && request.resource.data.email is string
                    && request.resource.data.message is string;
      allow read, update, delete: if isAdmin();
    }
    match /projects/{docId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }
    match /clients/{uid} {
      allow read: if isAdmin() || (request.auth != null && request.auth.uid == uid);
      allow create, delete: if isAdmin();
      allow update: if isAdmin() || (
        request.auth != null
        && request.auth.uid == uid
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['logoKey', 'logoUrl'])
      );
    }
    match /clientProjects/{projectId} {
      allow read: if isAdmin() || (request.auth != null && resource.data.clientUid == request.auth.uid);
      allow create, update, delete: if isAdmin();
    }
    match /projectTasks/{taskId} {
      allow read: if isAdmin() || (request.auth != null && resource.data.clientUid == request.auth.uid);
      allow create: if isAdmin() || (
        request.auth != null
        && request.resource.data.clientUid == request.auth.uid
        && request.resource.data.createdByUid == request.auth.uid
        && request.resource.data.createdByRole == 'client'
        && request.resource.data.status == 'raised-by-client'
        && request.resource.data.title is string
        && request.resource.data.title.size() > 0
      );
      allow update: if isAdmin() || (
        request.auth != null
        && resource.data.clientUid == request.auth.uid
        && resource.data.createdByRole == 'client'
        && resource.data.status == 'raised-by-client'
        && request.resource.data.clientUid == resource.data.clientUid
        && request.resource.data.createdByRole == 'client'
        && request.resource.data.createdByUid == resource.data.createdByUid
        && request.resource.data.status == 'raised-by-client'
        && request.resource.data.projectId == resource.data.projectId
      );
      allow delete: if isAdmin() || (
        request.auth != null
        && resource.data.clientUid == request.auth.uid
        && resource.data.createdByRole == 'client'
        && resource.data.status == 'raised-by-client'
      );
    }
    match /projectFiles/{fileId} {
      allow read: if isAdmin() || (
        request.auth != null && resource.data.clientUid == request.auth.uid
      );
      allow create: if isAdmin() || (
        request.auth != null
        && request.resource.data.clientUid == request.auth.uid
        && request.resource.data.uploadedByUid == request.auth.uid
        && request.resource.data.uploadedByRole == 'client'
        && request.resource.data.key is string
        && request.resource.data.name is string
      );
      allow update: if isAdmin();
      allow delete: if isAdmin() || (
        request.auth != null
        && resource.data.clientUid == request.auth.uid
        && resource.data.uploadedByUid == request.auth.uid
        && resource.data.uploadedByRole == 'client'
      );
    }
    match /projectMessages/{messageId} {
      allow read: if isAdmin() || (
        request.auth != null && resource.data.clientUid == request.auth.uid
      );
      allow create: if isAdmin() || (
        request.auth != null
        && request.resource.data.clientUid == request.auth.uid
        && request.resource.data.senderUid == request.auth.uid
        && request.resource.data.senderRole == 'client'
      );
      allow update: if isAdmin();
      allow delete: if isAdmin() || (
        request.auth != null
        && resource.data.clientUid == request.auth.uid
        && resource.data.senderUid == request.auth.uid
        && resource.data.senderRole == 'client'
      );
    }
    match /invoices/{invoiceId} {
      allow read: if isAdmin() || (
        request.auth != null && resource.data.clientUid == request.auth.uid
      );
      allow create, update, delete: if isAdmin();
    }
    match /expenses/{expenseId} {
      allow read, create, update, delete: if isAdmin();
    }
    match /vaultItems/{itemId} {
      allow read, create, update, delete: if isAdmin();
    }
    match /products/{productId} {
      allow read, create, update, delete: if isAdmin();
    }
    match /productSubscribers/{subId} {
      allow read, create, update, delete: if isAdmin();
    }
    match /productIssues/{issueId} {
      allow read, create, update, delete: if isAdmin();
    }
    match /productTestCases/{caseId} {
      allow read, create, update, delete: if isAdmin();
    }
  }
}`;

export function AdminDashboard({ user }: { user: User }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedClientUid, setSelectedClientUid] = useState<string | null>(
    null
  );
  const [newClientTrigger, setNewClientTrigger] = useState(0);
  const [listResetNonce, setListResetNonce] = useState(0);
  const [prefillClientTrigger, setPrefillClientTrigger] =
    useState<LeadPrefillTrigger | null>(null);
  const [addExpenseTrigger, setAddExpenseTrigger] = useState(0);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [clientProjects, setClientProjects] = useState<ClientProject[]>([]);
  const [projects, setProjects] = useState<FirestoreProject[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [expensesPermError, setExpensesPermError] = useState(false);
  const [vaultItems, setVaultItems] = useState<VaultRecord[]>([]);
  const [vaultPermError, setVaultPermError] = useState(false);
  const [productsList, setProductsList] = useState<ProductRecord[]>([]);
  const [productSubs, setProductSubs] = useState<ProductSubscriber[]>([]);
  const [productIssues, setProductIssues] = useState<ProductIssue[]>([]);
  const [productTestCases, setProductTestCases] = useState<ProductTestCase[]>([]);
  const [productsPermError, setProductsPermError] = useState(false);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [copiedRules, setCopiedRules] = useState(false);

  // Real-time chat unread tracking & toast notification
  const [chatMsgIndex, setChatMsgIndex] = useState<
    Array<{
      projectId: string;
      clientUid: string;
      createdAtMs: number;
    }>
  >([]);
  const [seenTick, setSeenTick] = useState(0);
  const [chatToast, setChatToast] = useState<{
    id: string;
    clientUid: string;
    projectId: string;
    senderName: string;
    text: string;
  } | null>(null);
  const [openChatTrigger, setOpenChatTrigger] = useState<{
    nonce: number;
    clientUid: string;
    projectId: string;
  } | null>(null);
  const [openViewTrigger, setOpenViewTrigger] = useState<{
    nonce: number;
    clientUid: string;
    projectId?: string;
    view: "board" | "files" | "chat" | "billing" | "details";
  } | null>(null);
  const msgListenerReadyRef = useRef(false);
  const activeTabRef = useRef<AdminTab>("overview");
  const activeClientViewRef = useRef<{
    clientUid: string | null;
    projectId: string | null;
    view: "board" | "files" | "chat" | "billing" | "vault" | "details";
  }>({ clientUid: null, projectId: null, view: "board" });

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    return subscribeChatSeenChanges(() => setSeenTick((n) => n + 1));
  }, []);

  // Real-time Firestore listeners
  useEffect(() => {
    if (!db) return;

    const enquiriesQ = query(
      collection(db, "enquiries"),
      orderBy("createdAt", "desc")
    );
    const unsubEnquiries = onSnapshot(enquiriesQ, (snap) => {
      const rows: EnquiryRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        const rawSource = String(data.source ?? "website");
        const source: EnquirySource =
          rawSource === "offline" ||
          rawSource === "referral" ||
          rawSource === "whatsapp" ||
          rawSource === "call"
            ? rawSource
            : "website";
        return {
          id: d.id,
          name: String(data.name ?? ""),
          company: data.company ? String(data.company) : "",
          email: String(data.email ?? ""),
          phone: String(data.phone ?? ""),
          address: data.address ? String(data.address) : "",
          city: String(data.city ?? ""),
          source,
          projectType: String(data.projectType ?? "Web Development"),
          message: String(data.message ?? ""),
          status: (data.status as EnquiryStatus) || "new",
          notes: String(data.notes ?? ""),
          followUpDate: data.followUpDate ? String(data.followUpDate) : "",
          convertedClientUid: data.convertedClientUid
            ? String(data.convertedClientUid)
            : undefined,
          createdAt: ts?.toDate ? ts.toDate() : null,
        };
      });
      setEnquiries(rows);
    });

    const projectsQ = query(
      collection(db, "projects"),
      orderBy("order", "asc")
    );
    const unsubProjects = onSnapshot(projectsQ, (snap) => {
      const rows: FirestoreProject[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ""),
          domain: String(data.domain ?? ""),
          liveUrl: String(data.liveUrl ?? ""),
          category: data.category === "platform" ? "platform" : "saas",
          categoryLabel: String(data.categoryLabel ?? "Web Platform"),
          city: String(data.city ?? ""),
          region: String(data.region ?? ""),
          industry: String(data.industry ?? ""),
          summary: String(data.summary ?? ""),
          techStack: Array.isArray(data.techStack)
            ? data.techStack.map(String)
            : [],
          imageSrc: String(data.imageSrc ?? ""),
          featured: Boolean(data.featured),
          order: typeof data.order === "number" ? data.order : 0,
        };
      });
      setProjects(rows);
    });

    const clientsQ = query(
      collection(db, "clients"),
      orderBy("createdAt", "desc")
    );
    const unsubClients = onSnapshot(clientsQ, (snap) => {
      const rows: ClientRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          uid: String(data.uid ?? d.id),
          name: String(data.name ?? ""),
          company: String(data.company ?? ""),
          email: String(data.email ?? ""),
          phone: String(data.phone ?? ""),
          city: String(data.city ?? ""),
          status: (data.status as ClientStatus) || "active",
          logoKey: data.logoKey ? String(data.logoKey) : undefined,
          logoUrl: data.logoUrl ? String(data.logoUrl) : undefined,
          createdAt: ts?.toDate ? ts.toDate() : null,
        };
      });
      setClients(rows);
    });

    const clientProjectsQ = query(
      collection(db, "clientProjects"),
      orderBy("createdAt", "desc")
    );
    const unsubClientProjects = onSnapshot(clientProjectsQ, (snap) => {
      const rows: ClientProject[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        const rawMilestones = Array.isArray(data.milestones)
          ? data.milestones
          : [];
        return {
          id: d.id,
          clientUid: String(data.clientUid ?? ""),
          clientName: String(data.clientName ?? ""),
          title: String(data.title ?? ""),
          serviceType: String(data.serviceType ?? "Web Development"),
          status: (data.status as ClientProjectStatus) || "onboarding",
          progress: typeof data.progress === "number" ? data.progress : 0,
          liveUrl: String(data.liveUrl ?? ""),
          targetDate: String(data.targetDate ?? ""),
          summary: String(data.summary ?? ""),
          milestones: rawMilestones.map((m, idx) => ({
            id: String((m as ClientMilestone).id ?? `m-${idx}`),
            title: String((m as ClientMilestone).title ?? ""),
            done: Boolean((m as ClientMilestone).done),
          })),
          createdAt: ts?.toDate ? ts.toDate() : null,
        };
      });
      setClientProjects(rows);
    });

    const messagesQ = query(collection(db, "projectMessages"));
    const unsubMessages = onSnapshot(messagesQ, (snap) => {
      const nextIndex: Array<{
        projectId: string;
        clientUid: string;
        createdAtMs: number;
      }> = [];

      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.senderRole !== "client") return;
        const ts = data.createdAt as Timestamp | undefined;
        nextIndex.push({
          projectId: String(data.projectId ?? ""),
          clientUid: String(data.clientUid ?? ""),
          createdAtMs: ts?.toDate ? ts.toDate().getTime() : 0,
        });
      });

      if (msgListenerReadyRef.current) {
        snap.docChanges().forEach((change) => {
          if (change.type !== "added") return;
          const data = change.doc.data();
          if (data.senderRole !== "client") return;

          const pid = String(data.projectId ?? "");
          const cuid = String(data.clientUid ?? "");
          const isCurrentlyViewing =
            activeTabRef.current === "clients" &&
            activeClientViewRef.current.view === "chat" &&
            activeClientViewRef.current.projectId === pid;

          if (!isCurrentlyViewing) {
            playMessageChime();
            const attCount = Array.isArray(data.attachments)
              ? data.attachments.length
              : 0;
            const preview = String(data.text ?? "").trim() ||
              (attCount > 0 ? `Sent ${attCount} attachment${attCount > 1 ? "s" : ""}` : "New message");

            setChatToast({
              id: change.doc.id,
              clientUid: cuid,
              projectId: pid,
              senderName: String(data.senderName ?? "Client"),
              text: preview,
            });
          }
        });
      } else {
        msgListenerReadyRef.current = true;
      }

      setChatMsgIndex(nextIndex);
    });

    const invoicesQ = query(collection(db, "invoices"));
    const unsubInvoices = onSnapshot(
      invoicesQ,
      (snap) => {
        const rows: InvoiceRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          return {
            id: d.id,
            clientUid: String(data.clientUid ?? ""),
            projectId: String(data.projectId ?? ""),
            projectTitle: String(data.projectTitle ?? ""),
            invoiceNo: String(data.invoiceNo ?? ""),
            issueDate: String(data.issueDate ?? ""),
            dueDate: String(data.dueDate ?? ""),
            currency: (data.currency === "USD" ? "USD" : "INR") as "INR" | "USD",
            status: (data.status as InvoiceStatus) || "due",
            proprietorName: String(data.proprietorName ?? ""),
            fromCompany: String(data.fromCompany ?? ""),
            fromServices: String(data.fromServices ?? ""),
            fromLocation: String(data.fromLocation ?? ""),
            beneficiaryName: String(data.beneficiaryName ?? ""),
            acceptedModes: String(data.acceptedModes ?? ""),
            billedToName: String(data.billedToName ?? ""),
            billedToBrand: String(data.billedToBrand ?? ""),
            billedToAddress: String(data.billedToAddress ?? ""),
            billedToPhone: String(data.billedToPhone ?? ""),
            billedToEmail: String(data.billedToEmail ?? ""),
            items: Array.isArray(data.items) ? data.items : [],
            subtotal: Number(data.subtotal ?? 0),
            discount: Number(data.discount ?? 0),
            taxPercent: Number(data.taxPercent ?? 0),
            taxAmount: Number(data.taxAmount ?? 0),
            total: Number(data.total ?? 0),
            notes: String(data.notes ?? ""),
            receipts: Array.isArray(data.receipts) ? data.receipts : [],
            amountPaid: Number(data.amountPaid ?? 0),
            createdAt: ts?.toDate ? ts.toDate() : null,
          };
        });
        setInvoices(rows);
      },
      () => {
        // Keep dashboard resilient if rules not published
      }
    );

    const expensesQ = query(
      collection(db, "expenses"),
      orderBy("date", "desc")
    );
    const unsubExpenses = onSnapshot(
      expensesQ,
      (snap) => {
        setExpensesPermError(false);
        const rows: ExpenseRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const rawCat = String(data.category ?? "other");
          const category: ExpenseCategory =
            rawCat === "payout" ||
            rawCat === "hosting" ||
            rawCat === "marketing" ||
            rawCat === "software" ||
            rawCat === "travel" ||
            rawCat === "office"
              ? rawCat
              : "other";
          const rawMode = String(data.paymentMode ?? "UPI");
          const paymentMode: ExpensePaymentMode =
            rawMode === "IMPS" ||
            rawMode === "NEFT" ||
            rawMode === "Cash" ||
            rawMode === "Card" ||
            rawMode === "Bank Transfer"
              ? rawMode
              : "UPI";
          return {
            id: d.id,
            title: String(data.title ?? ""),
            category,
            amount: Number(data.amount ?? 0),
            paidTo: String(data.paidTo ?? ""),
            paidBy: String(data.paidBy ?? ""),
            paymentMode,
            date: String(data.date ?? ""),
            clientUid: data.clientUid ? String(data.clientUid) : undefined,
            clientName: data.clientName ? String(data.clientName) : undefined,
            projectId: data.projectId ? String(data.projectId) : undefined,
            projectTitle: data.projectTitle ? String(data.projectTitle) : undefined,
            reference: data.reference ? String(data.reference) : undefined,
            notes: String(data.notes ?? ""),
            createdAt: ts?.toDate ? ts.toDate() : null,
          };
        });
        setExpenses(rows);
      },
      (err) => {
        if (err.code === "permission-denied") {
          setExpensesPermError(true);
        }
      }
    );

    const tasksQ = query(collection(db, "projectTasks"));
    const unsubTasks = onSnapshot(
      tasksQ,
      (snap) => {
        const rows: ProjectTask[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const upd = data.updatedAt as Timestamp | undefined;
          return {
            id: d.id,
            projectId: String(data.projectId ?? ""),
            clientUid: String(data.clientUid ?? ""),
            title: String(data.title ?? ""),
            description: String(data.description ?? ""),
            status: (data.status as TaskStatus) || "todo",
            priority: (data.priority as TaskPriority) || "medium",
            tag: (data.tag as TaskTag) || "General",
            createdByRole: data.createdByRole === "client" ? "client" : "admin",
            createdByName: String(data.createdByName ?? ""),
            createdByUid: String(data.createdByUid ?? ""),
            createdAt: ts?.toDate ? ts.toDate() : null,
            updatedAt: upd?.toDate ? upd.toDate() : null,
          };
        });
        setTasks(rows);
      },
      () => {
        // Keep dashboard resilient if rules not published
      }
    );

    const vaultQ = query(collection(db, "vaultItems"));
    const unsubVault = onSnapshot(
      vaultQ,
      (snap) => {
        setVaultPermError(false);
        const rows: VaultRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const rawType = String(data.type ?? "url");
          const type: VaultItemType =
            rawType === "login" ||
            rawType === "email" ||
            rawType === "tester" ||
            rawType === "domain"
              ? rawType
              : "url";
          return {
            id: d.id,
            clientUid: String(data.clientUid ?? ""),
            clientName: String(data.clientName ?? "ANtech Digital (Internal)"),
            projectId: data.projectId ? String(data.projectId) : undefined,
            projectTitle: data.projectTitle
              ? String(data.projectTitle)
              : undefined,
            type,
            label: String(data.label ?? ""),
            url: String(data.url ?? ""),
            username: String(data.username ?? ""),
            secret: String(data.secret ?? ""),
            testers: String(data.testers ?? ""),
            provider: String(data.provider ?? ""),
            expiryDate: String(data.expiryDate ?? ""),
            renewalCost:
              typeof data.renewalCost === "number" ? data.renewalCost : 0,
            notes: String(data.notes ?? ""),
            createdAt: ts?.toDate ? ts.toDate() : null,
          };
        });
        setVaultItems(rows);
      },
      (err) => {
        if (err.code === "permission-denied") {
          setVaultPermError(true);
        }
      }
    );

    const unsubProductsList = onSnapshot(
      query(collection(db, "products")),
      (snap) => {
        setProductsPermError(false);
        const rows: ProductRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const rawCat = String(data.category ?? "SaaS");
          const category: ProductCategory =
            rawCat === "Web App" ||
            rawCat === "Mobile App" ||
            rawCat === "Internal Tool"
              ? rawCat
              : "SaaS";
          const rawSt = String(data.status ?? "active");
          const status: ProductStatus =
            rawSt === "beta" || rawSt === "paused" ? rawSt : "active";
          return {
            id: d.id,
            name: String(data.name ?? ""),
            tagline: String(data.tagline ?? ""),
            category,
            status,
            liveUrl: String(data.liveUrl ?? ""),
            defaultMonthlyFee: Number(data.defaultMonthlyFee ?? 0),
            defaultYearlyFee: Number(data.defaultYearlyFee ?? 0),
            createdAt: ts?.toDate ? ts.toDate() : null,
          };
        });
        setProductsList(rows);
      },
      (err) => {
        if (err.code === "permission-denied") setProductsPermError(true);
      }
    );

    const unsubProductSubs = onSnapshot(
      query(collection(db, "productSubscribers")),
      (snap) => {
        const rows: ProductSubscriber[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const rawCycle = String(data.billingCycle ?? "monthly");
          const billingCycle: ProductBillingCycle =
            rawCycle === "quarterly" || rawCycle === "yearly"
              ? rawCycle
              : "monthly";
          const rawSt = String(data.status ?? "active");
          const status: ProductSubscriberStatus =
            rawSt === "trial" || rawSt === "paused" || rawSt === "churned"
              ? rawSt
              : "active";
          return {
            id: d.id,
            productId: String(data.productId ?? ""),
            businessName: String(data.businessName ?? ""),
            ownerName: String(data.ownerName ?? ""),
            phone: String(data.phone ?? ""),
            email: String(data.email ?? ""),
            city: String(data.city ?? ""),
            address: String(data.address ?? ""),
            planName: String(data.planName ?? "Standard"),
            billingCycle,
            fee: Number(data.fee ?? 0),
            status,
            startDate: String(data.startDate ?? ""),
            nextRenewalDate: String(data.nextRenewalDate ?? ""),
            notes: String(data.notes ?? ""),
            payments: Array.isArray(data.payments) ? data.payments : [],
            createdAt: ts?.toDate ? ts.toDate() : null,
          };
        });
        setProductSubs(rows);
      },
      () => {
        // handled via products permission banner
      }
    );

    const unsubProductIssues = onSnapshot(
      query(collection(db, "productIssues")),
      (snap) => {
        const rows: ProductIssue[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const upd = data.updatedAt as Timestamp | undefined;
          const rawPl = String(data.platform ?? "web");
          const platform: ProductPlatform =
            rawPl === "mobile" || rawPl === "both" ? rawPl : "web";
          const rawType = String(data.type ?? "bug");
          const type: ProductIssueType =
            rawType === "feature" ||
            rawType === "improvement" ||
            rawType === "ui"
              ? rawType
              : "bug";
          const rawSt = String(data.status ?? "reported");
          const status: ProductIssueStatus =
            rawSt === "todo" ||
            rawSt === "in-progress" ||
            rawSt === "retest" ||
            rawSt === "done"
              ? rawSt
              : "reported";
          return {
            id: d.id,
            productId: String(data.productId ?? ""),
            title: String(data.title ?? ""),
            description: String(data.description ?? ""),
            type,
            platform,
            priority: (data.priority as TaskPriority) || "medium",
            status,
            module: String(data.module ?? ""),
            reportedBy: String(data.reportedBy ?? ""),
            subscriberName: String(data.subscriberName ?? ""),
            screenshotKey: data.screenshotKey
              ? String(data.screenshotKey)
              : undefined,
            screenshotName: data.screenshotName
              ? String(data.screenshotName)
              : undefined,
            linkedTestCaseId: data.linkedTestCaseId
              ? String(data.linkedTestCaseId)
              : undefined,
            createdAt: ts?.toDate ? ts.toDate() : null,
            updatedAt: upd?.toDate ? upd.toDate() : null,
          };
        });
        setProductIssues(rows);
      },
      () => {
        // handled via products permission banner
      }
    );

    const unsubProductCases = onSnapshot(
      query(collection(db, "productTestCases")),
      (snap) => {
        const rows: ProductTestCase[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const rawPl = String(data.platform ?? "web");
          const platform: ProductPlatform =
            rawPl === "mobile" || rawPl === "both" ? rawPl : "web";
          const rawSt = String(data.status ?? "pending");
          const status: ProductTestStatus =
            rawSt === "pass" || rawSt === "fail" || rawSt === "blocked"
              ? rawSt
              : "pending";
          return {
            id: d.id,
            productId: String(data.productId ?? ""),
            module: String(data.module ?? "General"),
            title: String(data.title ?? ""),
            steps: String(data.steps ?? ""),
            expectedResult: String(data.expectedResult ?? ""),
            actualResult: String(data.actualResult ?? ""),
            platform,
            status,
            testedBy: String(data.testedBy ?? ""),
            lastTestedAt: String(data.lastTestedAt ?? ""),
            linkedIssueId: data.linkedIssueId
              ? String(data.linkedIssueId)
              : undefined,
            createdAt: ts?.toDate ? ts.toDate() : null,
          };
        });
        setProductTestCases(rows);
      },
      () => {
        // handled via products permission banner
      }
    );

    return () => {
      unsubEnquiries();
      unsubProjects();
      unsubClients();
      unsubClientProjects();
      unsubMessages();
      unsubInvoices();
      unsubExpenses();
      unsubTasks();
      unsubVault();
      unsubProductsList();
      unsubProductSubs();
      unsubProductIssues();
      unsubProductCases();
    };
  }, []);

  // Compute unread chat counts per project, per client, and total
  const unreadByProject: Record<string, number> = {};
  const unreadByClient: Record<string, number> = {};
  let totalUnreadChat = 0;
  void seenTick;
  for (const m of chatMsgIndex) {
    if (!m.projectId) continue;
    const lastSeen = getChatLastSeen("admin", m.projectId);
    if (m.createdAtMs > lastSeen) {
      unreadByProject[m.projectId] = (unreadByProject[m.projectId] || 0) + 1;
      unreadByClient[m.clientUid] = (unreadByClient[m.clientUid] || 0) + 1;
      totalUnreadChat += 1;
    }
  }

  function handleOpenChatFromToast(clientUid: string, projectId: string) {
    setSelectedClientUid(clientUid);
    setActiveTab("clients");
    setOpenChatTrigger({
      nonce: Date.now(),
      clientUid,
      projectId,
    });
    activeClientViewRef.current = {
      clientUid,
      projectId,
      view: "chat",
    };
    setChatToast(null);
  }

  const newLeadsCount = enquiries.filter((e) => e.status === "new").length;
  const activeClient = selectedClientUid
    ? clients.find((c) => c.uid === selectedClientUid) ?? null
    : null;

  function openCreateClient(closeMobile = false) {
    setActiveTab("clients");
    setNewClientTrigger((n) => n + 1);
    if (closeMobile) setSidebarOpen(false);
  }

  function openAddExpenseDrawer() {
    setActiveTab("expenses");
    setAddExpenseTrigger((n) => n + 1);
  }

  function handleOpenClientView(
    clientUid: string,
    view: "board" | "billing" | "chat",
    projectId?: string
  ) {
    setSelectedClientUid(clientUid);
    setActiveTab("clients");
    setOpenViewTrigger({
      nonce: Date.now(),
      clientUid,
      projectId,
      view,
    });
    activeClientViewRef.current = {
      clientUid,
      projectId: projectId ?? null,
      view,
    };
  }

  function handleConvertLeadToClient(lead: EnquiryRecord) {
    const allowedServices = [
      "Web Development",
      "App Development",
      "AI Automation",
      "WordPress Development",
    ];
    const matchedService = allowedServices.includes(lead.projectType)
      ? lead.projectType
      : "Web Development";
    const companyName = lead.company?.trim() || "";
    const projectTitle = companyName
      ? `${companyName} — ${lead.projectType}`
      : lead.projectType;

    setPrefillClientTrigger({
      nonce: Date.now(),
      enquiryId: lead.id,
      name: lead.name,
      company: companyName,
      email: lead.email,
      phone: lead.phone,
      city: lead.city,
      projectTitle,
      serviceType: matchedService,
    });
    setActiveTab("clients");
  }

  const NAV_ITEMS: {
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    badgeTone?: "brand" | "muted";
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "enquiries",
      label: "Enquiries",
      icon: Inbox,
      badge: newLeadsCount > 0 ? newLeadsCount : undefined,
      badgeTone: "brand",
    },
    {
      id: "clients",
      label: "Clients",
      icon: Users,
      badge:
        totalUnreadChat > 0
          ? totalUnreadChat
          : clients.length > 0
          ? clients.length
          : undefined,
      badgeTone: totalUnreadChat > 0 ? "brand" : "muted",
    },
    {
      id: "products",
      label: "Products",
      icon: Package,
      badge: productsList.length > 0 ? productsList.length : undefined,
      badgeTone: "muted",
    },
    {
      id: "expenses",
      label: "Expenses",
      icon: Wallet,
      badge: expenses.length > 0 ? expenses.length : undefined,
      badgeTone: "muted",
    },
    {
      id: "vault",
      label: "Credentials",
      icon: KeyRound,
      badge: vaultItems.length > 0 ? vaultItems.length : undefined,
      badgeTone: "muted",
    },
    { id: "projects", label: "Portfolio", icon: FolderKanban },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  function renderNavLinks(isMobile = false) {
    return (
      <nav className="mt-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (item.id === "clients") {
                  setSelectedClientUid(null);
                  setListResetNonce((n) => n + 1);
                }
                if (isMobile) setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#14110f] text-white"
                  : "text-[#6b635b] hover:bg-[#f3ede4] hover:text-[#14110f]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4" aria-hidden="true" />
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold leading-none ${
                    item.badgeTone === "brand"
                      ? "bg-[#ee4412] text-white"
                      : active
                      ? "bg-white/15 text-white"
                      : "bg-[#f3ede4] text-[#6b635b]"
                  }`}
                >
                  {item.id === "clients" && item.badgeTone === "brand" && (
                    <MessageSquare className="w-2.5 h-2.5" aria-hidden="true" />
                  )}
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    );
  }

  async function handleSignOut() {
    if (!auth) return;
    await signOut(auth);
  }

  function handleCopyRules() {
    navigator.clipboard.writeText(RULES_SNIPPET);
    setCopiedRules(true);
    setTimeout(() => setCopiedRules(false), 2000);
  }

  return (
    <div className="min-h-screen bg-[#f3ede4] text-[#14110f] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-56 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#e8e0d4] p-4 justify-between gap-4">
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand */}
          <div className="flex items-center gap-2.5 px-2 pb-5 border-b border-[#efe9df] shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#14110f] text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M12 3L20 12L12 21L4 12L12 3Z"
                  fill="currentColor"
                  opacity="0.95"
                />
                <circle cx="12" cy="12" r="3" fill="#ffffff" />
              </svg>
            </span>
            <div>
              <div className="text-sm font-bold tracking-tight leading-none">
                Antech<span className="text-[#ee4412]">.</span> Admin
              </div>
              <div className="text-[11px] text-[#6b635b] mt-0.5">
                antechdigital.com
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <div className="flex-1 overflow-y-auto min-h-0 pr-0.5">
            {renderNavLinks(false)}
          </div>
        </div>

        {/* Bottom User Card */}
        <div className="space-y-2.5 pt-4 border-t border-[#efe9df]">
          <Link
            href="/"
            target="_blank"
            className="w-full inline-flex items-center justify-between rounded-2xl bg-[#f3ede4] hover:bg-[#e8e0d4] px-3.5 py-2.5 text-xs font-semibold text-[#14110f] transition-colors"
          >
            View Live Website
            <ExternalLink className="w-3.5 h-3.5 text-[#6b635b]" />
          </Link>

          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#14110f] truncate">
                {user.displayName || "Admin"}
              </div>
              <div className="text-[11px] text-[#6b635b] truncate">
                {user.email}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-full p-2 text-[#6b635b] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-50 bg-black/40 lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-64 h-full bg-white p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col min-h-0 flex-1">
              <div className="flex items-center justify-between pb-4 border-b border-[#efe9df] shrink-0">
                <span className="text-sm font-bold">
                  Antech<span className="text-[#ee4412]">.</span> Admin
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-full bg-[#f3ede4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto min-h-0">
                {renderNavLinks(true)}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#e8e0d4] py-2.5 text-xs font-semibold text-rose-600 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-56 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#f3ede4]/90 backdrop-blur-xl border-b border-[#e8e0d4] px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden rounded-full bg-white border border-[#e8e0d4] p-2 text-[#14110f] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#14110f] capitalize flex items-center gap-2 min-w-0">
              {activeTab === "clients" && activeClient ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClientUid(null);
                      setListResetNonce((n) => n + 1);
                    }}
                    className="hover:text-[#ee4412] transition-colors cursor-pointer"
                  >
                    Clients
                  </button>
                  <span className="text-[#c9bfb0] font-normal">/</span>
                  <span className="text-[#ee4412] normal-case truncate">
                    {activeClient.name}
                  </span>
                </>
              ) : (
                <span>
                  {activeTab === "vault" ? "Credentials" : activeTab}
                </span>
              )}
            </h1>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#e8e0d4] px-3 py-1 text-[11px] font-semibold text-[#14110f]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Workspace
          </div>
        </header>

        <main className="p-4 sm:p-5 lg:p-6 w-full space-y-5 min-w-0">
          {activeTab === "overview" && (
            <OverviewDashboard
              adminName={user.displayName || "Admin"}
              enquiries={enquiries}
              clients={clients}
              clientProjects={clientProjects}
              portfolioProjects={projects}
              invoices={invoices}
              expenses={expenses}
              products={productsList}
              productSubscribers={productSubs}
              tasks={tasks}
              unreadByClient={unreadByClient}
              totalUnreadChat={totalUnreadChat}
              onNavigateTab={setActiveTab}
              onOpenNewClient={() => openCreateClient(false)}
              onOpenAddExpense={openAddExpenseDrawer}
              onOpenClientBoard={(uid, pid) =>
                handleOpenClientView(uid, "board", pid)
              }
              onOpenClientBilling={(uid, pid) =>
                handleOpenClientView(uid, "billing", pid)
              }
              onOpenClientChat={(uid, pid) =>
                handleOpenClientView(uid, "chat", pid)
              }
            />
          )}

          {activeTab === "enquiries" && (
            <EnquiriesPanel
              enquiries={enquiries}
              onConvertToClient={handleConvertLeadToClient}
            />
          )}

          {activeTab === "clients" && (
            <ClientsPanel
              clients={clients}
              clientProjects={clientProjects}
              selectedClientId={selectedClientUid}
              onSelectClient={setSelectedClientUid}
              newClientTrigger={newClientTrigger}
              prefillClientTrigger={prefillClientTrigger}
              listResetNonce={listResetNonce}
              unreadByProject={unreadByProject}
              unreadByClient={unreadByClient}
              openChatTrigger={openChatTrigger}
              openViewTrigger={openViewTrigger}
              vaultItems={vaultItems}
              vaultPermError={vaultPermError}
              onOpenSettings={() => setActiveTab("settings")}
              onViewStateChange={(state) => {
                activeClientViewRef.current = state;
              }}
            />
          )}

          {activeTab === "products" && (
            <ProductsPanel
              products={productsList}
              subscribers={productSubs}
              issues={productIssues}
              testCases={productTestCases}
              vaultItems={vaultItems}
              clients={clients}
              clientProjects={clientProjects}
              permissionError={productsPermError}
              vaultPermError={vaultPermError}
              onOpenSettings={() => setActiveTab("settings")}
            />
          )}

          {activeTab === "expenses" && (
            <ExpensesPanel
              expenses={expenses}
              clients={clients}
              clientProjects={clientProjects}
              permissionError={expensesPermError}
              addExpenseTrigger={addExpenseTrigger}
              onOpenSettings={() => setActiveTab("settings")}
            />
          )}

          {activeTab === "vault" && (
            <VaultPanel
              items={vaultItems}
              clients={clients}
              clientProjects={clientProjects}
              permissionError={vaultPermError}
              onOpenSettings={() => setActiveTab("settings")}
            />
          )}

          {activeTab === "projects" && <ProjectsPanel projects={projects} />}

          {activeTab === "settings" && (
            <div className="grid lg:grid-cols-2 gap-5">
              <div className="rounded-3xl bg-white border border-[#e8e0d4] p-6 space-y-4">
                <h2 className="text-sm font-bold text-[#14110f]">
                  Connected Firebase Project
                </h2>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-[#efe9df]">
                    <span className="text-[#6b635b]">Project ID</span>
                    <span className="font-mono font-semibold text-[#14110f]">
                      {firebaseConfig.projectId || "Not set"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-[#efe9df]">
                    <span className="text-[#6b635b]">Signed-In Admin</span>
                    <span className="font-semibold text-[#14110f]">
                      {user.email}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#6b635b]">Sync Status</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Live Firestore Listeners
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-white border border-[#e8e0d4] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#14110f]">
                    Recommended Firestore Rules
                  </h2>
                  <button
                    type="button"
                    onClick={handleCopyRules}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e8e0d4] px-3 py-1 text-xs font-semibold text-[#14110f] hover:bg-[#f3ede4] cursor-pointer"
                  >
                    {copiedRules ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Rules
                      </>
                    )}
                  </button>
                </div>
                <pre className="rounded-2xl bg-[#14110f] text-white/90 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed">
                  {RULES_SNIPPET}
                </pre>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Live Incoming Client Message Toast Notification */}
      {chatToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 w-[340px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#14110f] text-white border border-white/10 shadow-[0_22px_50px_-14px_rgba(20,17,15,0.5)] p-3.5 flex items-start gap-3"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ee4412] text-white">
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold truncate">
                New message · {chatToast.senderName}
              </span>
              <button
                type="button"
                onClick={() => setChatToast(null)}
                aria-label="Dismiss notification"
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="mt-0.5 text-[11.5px] text-white/75 truncate">
              {chatToast.text}
            </p>
            <button
              type="button"
              onClick={() =>
                handleOpenChatFromToast(chatToast.clientUid, chatToast.projectId)
              }
              className="mt-2 inline-flex items-center gap-1 rounded-full bg-white text-[#14110f] hover:bg-[#f3ede4] px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer"
            >
              Open Chat →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

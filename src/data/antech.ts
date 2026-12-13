export type ProjectCategory = "saas" | "platform";

export interface ProjectItem {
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
  captured: boolean;
  featured?: boolean;
}

export interface RemoteHub {
  city: string;
  code: string;
  state: string;
  projectsDelivered: string;
  highlight: string;
}

export const COMPANY = {
  name: "Antech Digital",
  shortName: "Antech.",
  domain: "antechdigital.com",
  email: "hello@antechdigital.com",
  tagline: "100% Remote-First Web & Mobile App Studio",
};

export const REMOTE_HUBS: RemoteHub[] = [
  {
    city: "Nagpur",
    code: "NGP",
    state: "Maharashtra",
    projectsDelivered: "5 Live",
    highlight: "TuitionSuite, Mahalaxmi Visuals, WebNinja, LGPS Solar & Shivswarup",
  },
  {
    city: "Pune",
    code: "PNQ",
    state: "Maharashtra",
    projectsDelivered: "3 Live",
    highlight: "Youth of India Talks, Fleetofy & TuitionSuite",
  },
  {
    city: "Maharashtra",
    code: "MH",
    state: "Mumbai, Thane & State",
    projectsDelivered: "6+ Live",
    highlight: "Samanvaya SadhuSeva LDMS & Regional Rollouts",
  },
  {
    city: "Jamshedpur",
    code: "JSR",
    state: "Jharkhand",
    projectsDelivered: "Fleet SaaS",
    highlight: "Fleetofy Smart Transport & Logistics Operations",
  },
  {
    city: "Chandigarh",
    code: "CHD",
    state: "Tricity",
    projectsDelivered: "SaaS & App",
    highlight: "Coaching & Fleet Mobile App Deployments",
  },
  {
    city: "Mohali",
    code: "MOH",
    state: "Punjab",
    projectsDelivered: "Web & Mobile",
    highlight: "EdTech & Custom Business Portals",
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: "tuitionsuite",
    title: "TuitionSuite",
    domain: "tuitionsuite.in",
    liveUrl: "https://tuitionsuite.in/",
    category: "saas",
    categoryLabel: "Coaching OS • Web & App",
    city: "Nagpur & Pune",
    region: "Maharashtra",
    industry: "EdTech SaaS",
    summary:
      "All-in-one coaching institute management OS automating fee installments, due reminders, absentee parent alerts, attendance-gated exams, and batch timetables across Web & Mobile.",
    techStack: ["Next.js", "Mobile App", "TypeScript", "Cloud DB"],
    imageSrc: "/projects/tuitionsuite.png",
    captured: true,
    featured: true,
  },
  {
    id: "mahalaxmivisuals",
    title: "Mahalaxmi Visuals",
    domain: "mahalaxmivisuals.com",
    liveUrl: "https://www.mahalaxmivisuals.com/",
    category: "platform",
    categoryLabel: "Enterprise Platform & Calculator",
    city: "Nagpur",
    region: "Maharashtra",
    industry: "LED Video Walls",
    summary:
      "Turnkey engineering showcase & interactive screen-size calculator for Mahalaxmi Visuals Pvt. Ltd. — indoor micropitch, curved outdoor, 3D anamorphic, and transparent LED walls.",
    techStack: ["Next.js", "Screen Calculator", "Admin Portal", "Tailwind"],
    imageSrc: "/projects/mahalaxmivisuals.png",
    captured: true,
    featured: true,
  },
  {
    id: "fleetofy",
    title: "Fleetofy",
    domain: "fleetofy.com",
    liveUrl: "https://www.fleetofy.com/",
    category: "saas",
    categoryLabel: "Fleet SaaS & App",
    city: "Pune & Jamshedpur",
    region: "Pan-India",
    industry: "Transport & Logistics",
    summary:
      "All-in-one fleet and transport management SaaS built for Indian fleet operators — live GPS tracking, order billing, driver duty records, fuel expense control, and revenue analytics.",
    techStack: ["Next.js", "Mobile & Web", "Live GPS", "PostgreSQL"],
    imageSrc: "/projects/fleetofy.png",
    captured: true,
    featured: true,
  },
  {
    id: "webninjamedia",
    title: "WebNinja Media",
    domain: "webninjamedia.com",
    liveUrl: "https://www.webninjamedia.com/",
    category: "platform",
    categoryLabel: "AI Growth Agency & Admin",
    city: "Nagpur",
    region: "Maharashtra",
    industry: "AI & D2C Marketing",
    summary:
      "AI-enabled performance marketing agency platform for D2C brands featuring case studies, 1:1 expert booking flows, full-funnel growth audits, and custom admin portal.",
    techStack: ["Next.js", "Framer Motion", "Admin CMS", "CRO"],
    imageSrc: "/projects/webninjamedia.png",
    captured: true,
    featured: true,
  },
  {
    id: "youth-of-india-talks",
    title: "Youth of India Talks",
    domain: "youthofindiatalks.org",
    liveUrl: "https://www.youthofindiatalks.org/",
    category: "saas",
    categoryLabel: "Community & Member Portal",
    city: "Pune",
    region: "Maharashtra",
    industry: "Civic & Youth Network",
    summary:
      "India's fast-growing youth dialogue platform with community registration & approval workflows, virtual/offline meeting scheduling, and international diplomacy galleries.",
    techStack: ["Next.js", "Member Auth", "TypeScript", "Tailwind"],
    imageSrc: "/projects/youthofindiatalks.png",
    captured: true,
  },
  {
    id: "sadhuseva",
    title: "Samanvaya — SadhuSeva",
    domain: "sadhuseva.com",
    liveUrl: "https://sadhuseva.com/login",
    category: "saas",
    categoryLabel: "LDMS Web & App Portal",
    city: "Maharashtra",
    region: "Pan-India",
    industry: "Leadership & Operations",
    summary:
      "Leader Documentation & Management System (LDMS) built to organise, coordinate, and track multi-center leadership and devotional service workflows.",
    techStack: ["React", "Next.js", "RBAC Auth", "Cloud API"],
    imageSrc: "/projects/sadhuseva.png",
    captured: true,
  },
  {
    id: "lgpssolarenergy",
    title: "LGPS Hybrid Solar",
    domain: "lgpssolarenergy.com",
    liveUrl: "https://www.lgpssolarenergy.com/",
    category: "platform",
    categoryLabel: "Solar EPC & Savings Calculator",
    city: "Nagpur",
    region: "Maharashtra",
    industry: "CleanTech & Solar",
    summary:
      "Government-empanelled rooftop solar EPC platform with an interactive electricity bill savings calculator, PM-Surya Ghar subsidy guide, and companion Android AMC app.",
    techStack: ["Next.js", "Savings Calculator", "Android App", "SSR"],
    imageSrc: "/projects/lgpssolarenergy.png",
    captured: true,
  },
  {
    id: "shivswarupnagpur",
    title: "Shivswarup Nagpur",
    domain: "shivswarupnagpur.in",
    liveUrl: "https://www.shivswarupnagpur.in/",
    category: "platform",
    categoryLabel: "Cultural & Community Portal",
    city: "Nagpur",
    region: "Maharashtra",
    industry: "Heritage & Community",
    summary:
      "Official portal for Shivswarup Dhol Tasha & Dhwaj Pathak, Nagpur — featuring pathak member admissions, performance video showcases, galleries, and social initiatives.",
    techStack: ["Next.js", "Responsive UI", "Media Gallery", "Forms"],
    imageSrc: "/projects/shivswarupnagpur.png",
    captured: true,
  },
];

export const FAQS = [
  {
    question: "How does Antech Digital deliver projects as a 100% remote company?",
    answer:
      "We run structured weekly sprints with shared Figma boards, live staging links on every push, async Loom walkthroughs, and direct WhatsApp/Slack access to the engineers building your product — serving clients smoothly across Nagpur, Pune, Maharashtra, Jamshedpur, Chandigarh, and Mohali.",
  },
  {
    question: "Have you built real live SaaS apps as well as high-conversion business websites?",
    answer:
      "Yes! Our live production work includes full-stack SaaS & portals like TuitionSuite, Fleetofy, Samanvaya (SadhuSeva), and Youth of India Talks alongside interactive platforms like Mahalaxmi Visuals, WebNinja Media, LGPS Hybrid Solar, and Shivswarup Nagpur.",
  },
  {
    question: "Can you build both our Web App and iOS/Android Mobile App together?",
    answer:
      "Absolutely. Having shipped 6+ web platforms and 3+ mobile app suites, we share unified TypeScript APIs and design systems across Next.js and React Native so both web and mobile launch faster.",
  },
  {
    question: "Do we get full source code ownership, custom domain setup, and support?",
    answer:
      "100%. Your Git repository, cloud hosting, SSL domains, and intellectual property belong completely to your business from day one, backed by dedicated post-launch support.",
  },
  {
    question: "How quickly can we get a project quote?",
    answer:
      "Fill out the direct enquiry form right below — your brief lands straight in our email inbox without middlemen, and we reply within 24 hours with a clear architecture roadmap and fixed quote.",
  },
];

import type {
  DomainItem,
  IntroFocusOption,
  PortfolioProfile,
  ProjectItem,
  ScrollStageCopy,
  StackNode,
} from "@/types/portfolio";

export const PORTFOLIO_PROFILE: PortfolioProfile = {
  name: "Aditya Raj",
  metaTitle: "Aditya Raj — Software Developer",
  metaDescription:
    "Aditya Raj builds backend systems, distributed services, and developer tools. Projects include DotUp, Banking-System, Ride-Hive, and Smart Inventory.",
  headline: "I'm Aditya.",
  subheadline:
    "I build backend systems, distributed services, and developer tools that hold up.",
  // Single place to update contact email
  email: "adityarajk2002@gmail.com",
  github: "https://github.com/AdityaRaj-DE",
  linkedin: "https://www.linkedin.com/in/aditya-raj-a030a0265/",
  socials: [
    { label: "GitHub", url: "https://github.com/AdityaRaj-DE" },
    {
      label: "LinkedIn",
      url: "https://www.linkedin.com/in/aditya-raj-a030a0265/",
    },
  ],
  closingLine: "Let's build something that holds up.",
  closingSubline: "The fastest way to reach me is email or LinkedIn.",
};

export const SCROLL_COPY: ScrollStageCopy = {
  labels: {
    hello: "POND · 00/03",
    intro: "SOFTWARE DEVELOPER",
    projects: "POND · 02/03",
    contact: "POND · 03/03",
  },
  helloHint: "scroll",
  projectsSub: "Four systems, each built around one hard problem.",
  emailLabel: "Email",
  copiedLabel: "Copied",
  repoLabel: "Repo",
  liveLabel: "Live",
};

export const NAV_ITEMS = [
  { id: "intro", label: "Intro", href: "#intro" },
  { id: "projects", label: "Projects", href: "#projects" },
  { id: "contact", label: "Contact", href: "#contact" },
] as const;

export const INTRO_FOCUSES: IntroFocusOption[] = [
  {
    id: "backend",
    label: "Backend",
    proofProject: "Banking-System",
    proofLine:
      "ACID money transfers backed by MySQL stored procedures and row-level locking.",
    highlightedNodes: ["gateway", "ledger", "lock", "mysql"],
  },
  {
    id: "distributed",
    label: "Distributed",
    proofProject: "Ride-Hive",
    proofLine:
      "10 decoupled microservices coordinated over an API gateway, MongoDB, and Socket.io.",
    highlightedNodes: ["gateway", "broker", "workers", "socket"],
  },
  {
    id: "tooling",
    label: "Tooling",
    proofProject: "DotUp",
    proofLine:
      "Idempotent Linux workstation provisioning with --plan dry-runs, checksums, and `dotup repair`.",
    highlightedNodes: ["cli", "detect", "verify", "shell"],
  },
];

export const STACK_NODES: StackNode[] = [
  { id: "TypeScript", label: "TypeScript", category: "language" },
  { id: "Node.js", label: "Node.js", category: "runtime" },
  { id: "React", label: "React", category: "ui" },
  { id: "Next.js", label: "Next.js", category: "ui" },
  { id: "PostgreSQL", label: "PostgreSQL", category: "data" },
  { id: "MySQL", label: "MySQL", category: "data" },
  { id: "MongoDB", label: "MongoDB", category: "data" },
  { id: "Prisma", label: "Prisma", category: "data" },
  { id: "Docker", label: "Docker", category: "infra" },
  { id: "Socket.io", label: "Socket.io", category: "runtime" },
  { id: "Linux", label: "Linux", category: "infra" },
  { id: "Tailwind CSS", label: "Tailwind CSS", category: "ui" },
];

export const DOMAINS: DomainItem[] = [
  {
    id: "backend",
    title: "Backend Systems",
    mindset: "Correctness before convenience",
    description:
      "Transactional integrity, explicit concurrency control, and auditable state transitions at the database boundary.",
    projectSlug: "banking",
    projectName: "Banking-System",
    skills: ["Node.js", "MySQL", "Docker"],
  },
  {
    id: "distributed",
    title: "Distributed & Real-Time",
    mindset: "Think in systems",
    description:
      "Service boundaries that isolate failure, event-driven state propagation, and predictable gateway routing.",
    projectSlug: "ridehive",
    projectName: "Ride-Hive",
    skills: ["Node.js", "MongoDB", "Socket.io", "Docker"],
  },
  {
    id: "tooling",
    title: "Developer Tooling",
    mindset: "Automate the repetitive",
    description:
      "Idempotent CLI workflows that inspect environment state, verify artifacts before execution, and recover from partial failure.",
    projectSlug: "dotup",
    projectName: "DotUp",
    skills: ["TypeScript", "Node.js", "Linux"],
  },
  {
    id: "fullstack",
    title: "Full-Stack Products",
    mindset: "Build for real workflows",
    description:
      "Role-enforced interfaces backed by typed schemas, deterministic server calculations, and clean operational visibility.",
    projectSlug: "inventory",
    projectName: "Smart Inventory",
    skills: [
      "TypeScript",
      "React",
      "Next.js",
      "PostgreSQL",
      "Prisma",
      "Tailwind CSS",
    ],
  },
];

export const RIDE_HIVE_SERVICES = [
  "API Gateway",
  "Auth",
  "Rider",
  "Driver",
  "Ride",
  "Payment",
  "Feedback",
  "Notification",
  "Pool",
  "Admin",
] as const;

export const PROJECTS: ProjectItem[] = [
  {
    id: "dotup",
    index: "01",
    name: "DotUp",
    tagline: "Linux setup automation",
    summary:
      "Sets up a fresh Linux machine: detects, installs, repairs, validates.",
    stack: ["TypeScript", "Linux", "Shell"],
    repoUrl: "https://github.com/AdityaRaj-DE/DotUp",
    liveUrl: "https://dot-up-pied.vercel.app",
    videoUrl: "/videos/dotup-loop.mp4",
    posterUrl: "/videos/dotup-loop-poster.jpg",
    caseStudy: {
      problem:
        "Fresh Linux setups rely on fragile one-off shell scripts that fail mid-run and cannot safely re-run.",
      keyDecision:
        "Idempotent pipeline with `--plan` dry-runs, checksums, and `dotup repair`.",
      howItWorks:
        "Inspects installed tools, previews actions, verifies checksums, applies configuration, and validates.",
    },
  },
  {
    id: "banking",
    index: "02",
    name: "Banking-System",
    tagline: "ACID transfers",
    summary:
      "Money transfers that stay correct under concurrency — ACID, row-level locking.",
    stack: ["React", "Node.js", "MySQL", "Docker"],
    repoUrl: "https://github.com/AdityaRaj-DE/Banking-System",
    videoUrl: "/videos/banking-system-loop.mp4",
    posterUrl: "/videos/banking-system-loop-poster.jpg",
    caseStudy: {
      problem:
        "Concurrent balance updates risk race conditions and inconsistent ledger state.",
      keyDecision:
        "Enforce atomicity inside MySQL stored procedures with row-level locking.",
      howItWorks:
        "Authenticated requests run transactional stored procedures that lock rows and commit atomically.",
    },
  },
  {
    id: "ridehive",
    index: "03",
    name: "Ride-Hive",
    tagline: "10-service architecture",
    summary:
      "Ride-hailing split into 10 services, coordinated in real time.",
    stack: ["Node.js", "MongoDB", "Socket.io", "Docker"],
    repoUrl: "https://github.com/AdityaRaj-DE/Ride-Hive",
    videoUrl: "/videos/ride-hive-loop.mp4",
    posterUrl: "/videos/ride-hive-loop-poster.jpg",
    caseStudy: {
      problem:
        "Coupling rider matching, pooling, payments, and live status in one monolith.",
      keyDecision:
        "Split into 10 services behind an API Gateway with Socket.io updates.",
      howItWorks:
        "Requests route through the gateway to domain services and broadcast live updates via Socket.io.",
    },
  },
  {
    id: "inventory",
    index: "04",
    name: "Smart Inventory",
    tagline: "RBAC inventory",
    summary:
      "Inventory with role-based access; the AI narrates, it never invents the numbers.",
    stack: ["Next.js", "PostgreSQL", "Prisma"],
    repoUrl: "https://github.com/AdityaRaj-DE/Smart-Inventory-Management-System",
    videoUrl: "/videos/smart-inventory-loop.mp4",
    posterUrl: "/videos/smart-inventory-loop-poster.jpg",
    caseStudy: {
      problem:
        "LLMs hallucinate stock math, and flat permissions risk unintended writes.",
      keyDecision:
        "Compute stock thresholds in code and enforce Admin vs. read-only Manager roles.",
      howItWorks:
        "Queries compute exact totals first, then pass verified summaries to generate PDF reports.",
    },
  },
];

import type {
  DomainItem,
  IntroFocusOption,
  PortfolioProfile,
  ProjectItem,
  StackNode,
} from "@/types/portfolio";

export const PORTFOLIO_PROFILE: PortfolioProfile = {
  name: "Aditya Raj",
  headline: "I build systems that hold up.",
  subheadline:
    "Software engineer focused on backend architecture, distributed real-time services, developer tooling, and full-stack products.",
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
  closingSubline:
    "Open to engineering conversations around backend systems, distributed services, and developer tooling.",
};

export const NAV_ITEMS = [
  { id: "intro", label: "Intro", href: "#intro" },
  { id: "work", label: "Work", href: "#work" },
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
  { id: "Prisma", label: "Prisma", category: "data" },
  { id: "MySQL", label: "MySQL", category: "data" },
  { id: "MongoDB", label: "MongoDB", category: "data" },
  { id: "Socket.io", label: "Socket.io", category: "runtime" },
  { id: "Docker", label: "Docker", category: "infra" },
  { id: "Linux/shell", label: "Linux/shell", category: "infra" },
  { id: "JWT/RBAC", label: "JWT/RBAC", category: "runtime" },
  { id: "REST APIs", label: "REST APIs", category: "runtime" },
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
    skills: ["Node.js", "MySQL", "REST APIs", "JWT/RBAC", "Docker"],
  },
  {
    id: "distributed",
    title: "Distributed & Real-Time",
    mindset: "Think in systems",
    description:
      "Service boundaries that isolate failure, event-driven state propagation, and predictable gateway routing.",
    projectSlug: "ridehive",
    projectName: "Ride-Hive",
    skills: ["Node.js", "MongoDB", "Socket.io", "REST APIs", "Docker", "JWT/RBAC"],
  },
  {
    id: "tooling",
    title: "Developer Tooling",
    mindset: "Automate the repetitive",
    description:
      "Idempotent CLI workflows that inspect environment state, verify artifacts before execution, and recover from partial failure.",
    projectSlug: "dotup",
    projectName: "DotUp",
    skills: ["TypeScript", "Node.js", "Linux/shell"],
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
      "JWT/RBAC",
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
    tagline: "Linux workstation setup automation",
    summary:
      "Detects tools, installs missing dependencies, repairs broken installs, configures the environment, and validates the workstation state. Supports Ubuntu, Debian, Pop!_OS, and Linux Mint fully; Fedora and Arch mostly.",
    stack: ["TypeScript", "Node.js", "Linux/shell"],
    repoUrl: "https://github.com/AdityaRaj-DE/DotUp",
    liveUrl: "https://dot-up-pied.vercel.app",
    caseStudy: {
      problem:
        "Fresh Linux setups rely on fragile one-off shell scripts that fail mid-run, skip verification, and cannot safely re-run or repair broken environments.",
      keyDecision:
        "Model provisioning as an idempotent state pipeline with `--plan` dry-runs, SHA checksum verification, and a dedicated `dotup repair` recovery path.",
      howItWorks:
        "DotUp inspects installed binaries and distro package managers, previews planned actions in dry-run mode, verifies downloaded artifacts via checksums, applies configuration, and runs a final validation pass.",
    },
  },
  {
    id: "banking",
    index: "02",
    name: "Banking-System",
    tagline: "ACID transfers with row-level locking",
    summary:
      "Full-stack banking platform built with React, Node.js, and MySQL behind Docker and Caddy. Enforces ACID transfers through stored procedures, row-level locking, authentication, and an admin SQL audit panel.",
    stack: ["React", "Node.js", "MySQL", "Docker", "REST APIs", "JWT/RBAC"],
    repoUrl: "https://github.com/AdityaRaj-DE/Banking-System",
    caseStudy: {
      problem:
        "Concurrent balance updates in application memory risk race conditions, partial debits, and inconsistent ledger state.",
      keyDecision:
        "Push transfer atomicity and concurrency control into MySQL stored procedures with explicit row-level locking (`FOR UPDATE`) rather than relying on application-level checks.",
      howItWorks:
        "Incoming transfer requests authenticate at the API layer and invoke a transactional stored procedure that locks source and destination rows in deterministic order, validates funds, commits atomically, and exposes an admin SQL audit panel.",
    },
  },
  {
    id: "ridehive",
    index: "03",
    name: "Ride-Hive",
    tagline: "10-service ride-hailing architecture",
    summary:
      "Microservices ride-hailing platform composed of 10 services: API Gateway, Auth, Rider, Driver, Ride, Payment, Feedback, Notification, Pool, and Admin. Powered by MongoDB, Socket.io real-time updates, and Docker.",
    stack: ["Node.js", "MongoDB", "Socket.io", "Docker", "REST APIs", "JWT/RBAC"],
    repoUrl: "https://github.com/AdityaRaj-DE/Ride-Hive",
    caseStudy: {
      problem:
        "Coordinating rider matching, driver availability, pooling, payments, and live status updates in a single monolith tightly couples unrelated lifecycles.",
      keyDecision:
        "Split the platform into 10 focused services behind an API Gateway, using MongoDB for domain state and Socket.io for low-latency state propagation.",
      howItWorks:
        "Client requests enter through the API Gateway, authenticate via Auth, dispatch through Ride and Pool/Driver matching, settle in Payment, and push real-time updates through Notification and Socket.io.",
    },
  },
  {
    id: "inventory",
    index: "04",
    name: "Smart Inventory",
    tagline: "RBAC inventory with grounded AI reports",
    summary:
      "Inventory management system built with Next.js, PostgreSQL, Prisma, JWT auth, and strict RBAC (Admin and read-only Manager). Stock thresholds are classified in code before an AI model writes a grounded PDF report.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "JWT/RBAC", "Tailwind CSS"],
    repoUrl: "https://github.com/AdityaRaj-DE/Smart-Inventory-Management-System",
    caseStudy: {
      problem:
        "Delegating inventory math or status classification to an LLM introduces hallucinated totals and unreliable operational reports, while flat permissions risk accidental writes.",
      keyDecision:
        "Compute all stock totals and thresholds deterministically in application code (low ≤ 10, healthy 11–100, overstock > 100) and enforce Admin vs. read-only Manager roles via JWT RBAC.",
      howItWorks:
        "The AI narrates; it never invents the numbers. PostgreSQL + Prisma queries compute exact quantities and threshold buckets first, then pass verified structured summaries to the report generator for PDF output.",
    },
  },
];

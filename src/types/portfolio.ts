export type SectionId = "intro" | "work" | "projects" | "contact";

export type ScrollStageId = "hello" | "intro" | "skills" | "projects" | "contact";

export interface SampledAsciiCell {
  x: number;
  y: number;
  gx: number;
  gy: number;
  alpha: number;
  isEdge: boolean;
  edgeGlyph: string;
}

export type FocusKey = "backend" | "distributed" | "tooling";

export type DomainId = "backend" | "distributed" | "tooling" | "fullstack";

export type SimulationId = "dotup" | "banking" | "ridehive" | "inventory";

export interface SocialLink {
  label: string;
  url: string;
}

export interface PortfolioProfile {
  name: string;
  headline: string;
  subheadline: string;
  /** Change email here in one place */
  email: string;
  github: string;
  linkedin: string;
  socials: SocialLink[];
  closingLine: string;
  closingSubline: string;
}

export interface IntroFocusOption {
  id: FocusKey;
  label: string;
  proofProject: string;
  proofLine: string;
  highlightedNodes: string[];
}

export interface DomainItem {
  id: DomainId;
  title: string;
  mindset: string;
  description: string;
  projectSlug: SimulationId;
  projectName: string;
  skills: string[];
}

export interface StackNode {
  id: string;
  label: string;
  category: "language" | "runtime" | "data" | "infra" | "ui";
}

export interface ProjectCaseStudy {
  problem: string;
  keyDecision: string;
  howItWorks: string;
}

export interface ProjectItem {
  id: SimulationId;
  index: string;
  name: string;
  tagline: string;
  summary: string;
  stack: string[];
  repoUrl: string;
  liveUrl?: string;
  caseStudy: ProjectCaseStudy;
}

export interface SectionLabelProps {
  index: string;
  label: string;
  className?: string;
}

export interface CommandItem {
  id: string;
  label: string;
  group: "Navigate" | "Projects" | "Actions";
  hint?: string;
  perform: () => void;
}

export interface DiagramNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

export type DotUpStepKey = "detect" | "install" | "repair" | "validate";

export interface DotUpSetupStep {
  key: DotUpStepKey;
  command: string;
  detail: string;
}

export type BankingTxStatus = "idle" | "locked" | "queued" | "committed";

export interface BankingSimState {
  phase: 0 | 1 | 2 | 3;
  balance: number;
  tx1: BankingTxStatus;
  tx2: BankingTxStatus;
  log: string;
}

export type InventoryRole = "Admin" | "Manager";

export type InventoryStockStatus = "low" | "healthy" | "overstock";

export interface InventoryStockRow {
  sku: string;
  name: string;
  qty: number;
}

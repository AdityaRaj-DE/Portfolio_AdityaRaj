import type { DomainId, SectionId, SimulationId } from "@/types/portfolio";

export type PondMood = SectionId;

export type PondWaterTheme = 1 | 2 | 3;

export type KoiPattern = "kohaku" | "sanke" | "yamabuki" | "showa";

export interface Vec2 {
  x: number;
  y: number;
}

export interface RectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface KoiSegment {
  x: number;
  y: number;
  angle: number;
}

export interface KoiEntity {
  id: number;
  tag?: string;
  projectId?: SimulationId;
  pattern: KoiPattern;
  segments: KoiSegment[];
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  targetSpeed: number;
  depth: number; // 0 = shallow (bright), 1 = deep (dim/teal)
  targetDepth: number;
  length: number;
  phase: number;
  wanderAngle: number;
  happyUntil: number;
  startleUntil: number;
}

export interface FoodPellet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  maxAge: number;
}

export interface Ripple {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
  strength: number;
  accent: "emerald" | "water";
}

export interface LilyPad {
  id: string;
  domainId?: DomainId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  radius: number;
  targetRadius: number;
  rotation: number;
  notchAngle: number;
  driftPhase: number;
  highlighted: boolean;
}

export interface LightPatch {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  alpha: number;
}

export interface WaterBubble {
  x: number;
  y: number;
  radius: number;
  vy: number;
  alpha: number;
  phase: number;
}

export interface WaterSpeck {
  x: number;
  y: number;
  phase: number;
}

export interface PondTarget {
  x: number;
  y: number;
  koiId?: number;
  expiresAt: number;
}

export interface PondCurrent {
  vx: number;
  vy: number;
  expiresAt: number;
}

export interface PondStateSnapshot {
  mood: PondMood;
  activeDomain: DomainId;
  activeProject: SimulationId;
  calmnessBoost: number;
  paused: boolean;
  waterTheme: PondWaterTheme;
  koiCount: number;
  hasFed: boolean;
  exploredProjects: SimulationId[];
}

export interface PondWaterPalette {
  edge: string;
  center: string;
  deepTint: string;
  dapple: string;
  speck: string;
}

export interface PondConfig {
  desktopKoiCount: number;
  mobileKoiCount: number;
  mobileBreakpoint: number;
  koiLengthMin: number;
  koiLengthMax: number;
  maxRipples: number;
  maxPellets: number;
  pelletLifetimeSec: number;
  startleDistancePx: number;
  baseSpeed: number;
  seekSpeedMultiplier: number;
  contactSpeedMultiplier: number;
  waterThemes: Record<PondWaterTheme, PondWaterPalette>;
}

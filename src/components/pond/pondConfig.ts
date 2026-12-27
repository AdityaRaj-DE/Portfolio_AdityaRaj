import type { FoliageGenConfig, KoiPattern, PondConfig } from "@/types/pond";
import type { SimulationId } from "@/types/portfolio";

/**
 * Single configuration file to tune koi count, size ranges, movement randomness ranges,
 * spatial awareness / anti-crowding limits, colours, and water themes.
 */
export const POND_CONFIG: PondConfig = {
  desktopKoiCount: 5,
  mobileKoiCount: 4,
  mobileBreakpoint: 768,
  maxRipples: 28,
  maxPellets: 40,
  pelletLifetimeSec: 8,
  foodSeekRadiusPx: 300,
  startleDistancePx: 90,

  // Koi size & individual variation ranges (scaled down 25% for more open pond)
  size: {
    desktopViewportRatio: 0.24,
    desktopLengthRange: { min: 158, max: 240 },
    mobileViewportRatio: 0.3,
    mobileLengthRange: { min: 112, max: 154 },
    individualScaleRange: { min: 0.86, max: 1.12 },
    widthRatio: 0.148,
  },

  // Controlled random glide + hover + turn movement ranges (scaled 25% with pond)
  movement: {
    baseSpeed: 27,
    maxSpeed: 66,
    hoverSpeedRange: { min: 0.18, max: 0.4 },
    hoverProbability: 0.25,
    glideDurationRange: { min: 5.2, max: 10.5 },
    turnDurationRange: { min: 1.0, max: 2.2 },
    glideSpeedRange: { min: 0.65, max: 1.18 },
    turnSpeedRange: { min: 0.6, max: 0.88 },
    glideDriftRateMax: 0.04,
    turnRateRange: { min: 0.18, max: 0.42 },
    wanderMaxTurnRate: 0.58,
    seekSpeedMultiplier: 1.65,
    seekMaxTurnRate: 2.85,
    startleSpeedMultiplier: 2.05,
    startleMaxTurnRate: 2.45,
    startleDurationSec: 1.2,
    contactCalmFactor: 0.45,
  },

  // Real-life fish biomechanics: follow-the-leader BEND clamp, render-time swim wave, thrust/drag
  biomechanics: {
    jointMaxBendRad: 0.15,
    swimWaveAmpRatio: 0.044,
    pelletClaimPenaltyPx: 85,
    thrustAccel: 145,
    waterDrag: 1.75,
    turnFlickEnergy: 0.68,
    kickIntervalRange: { min: 2.4, max: 5.2 },
    kickDurationRange: { min: 0.36, max: 0.68 },
    kickEnergyBoost: 0.85,
    swimEnergyDecay: 2.35,
    coastTailAmplitude: 0.025,
    burstTailAmplitude: 0.32,
    snappyTurnThresholdRad: 0.65,
    snappyTurnDurationSec: 0.38,
    snappyTurnRateMultiplier: 2.15,
    pectoralFinLengthRatio: 0.19,
    pelvicFinLengthRatio: 0.1,
  },

  // Spatial awareness & low-bump passing (fish can cross paths smoothly)
  spatial: {
    separationLengthFactor: 0.34,
    separationStrength: 0.16,
    separationDepthThreshold: 0.24,
    crowdRadiusLengthFactor: 0.58,
    maxKoiPerZone: 2,
    crowdDeflectStrength: 0.2,
    edgeMarginRatio: 0.07,
    edgeTurnStrength: 0.52,
    panelAvoidPadding: 14,
    panelAvoidStrength: 0.22,
    maxAttractedKoi: 2,
  },

  waterThemes: {
    1: {
      edge: "#031215",
      center: "#104c52",
      deepTint: "#07262a",
      dapple: "rgba(98, 224, 206, 0.09)",
      speck: "rgba(186, 240, 232, 0.16)",
    },
    2: {
      edge: "#020e14",
      center: "#0d3e4d",
      deepTint: "#052029",
      dapple: "rgba(110, 212, 230, 0.085)",
      speck: "rgba(176, 228, 240, 0.15)",
    },
    3: {
      edge: "#03120f",
      center: "#0e463b",
      deepTint: "#06231e",
      dapple: "rgba(74, 222, 168, 0.085)",
      speck: "rgba(167, 243, 208, 0.15)",
    },
  },
};

export const PROJECT_KOI_META: Array<{
  projectId: SimulationId;
  tag: string;
  pattern: KoiPattern;
}> = [
  { projectId: "dotup", tag: "KOI-01 · DOTUP", pattern: "kohaku" },
  { projectId: "banking", tag: "KOI-02 · BANKING-SYSTEM", pattern: "sanke" },
  { projectId: "ridehive", tag: "KOI-03 · RIDE-HIVE", pattern: "yamabuki" },
  { projectId: "inventory", tag: "KOI-04 · SMART-INVENTORY", pattern: "showa" },
];

export const KOI_PALETTES: Record<
  KoiPattern,
  {
    base: string;
    primary: string;
    secondaryPatch: string;
    fin: string;
    eye: string;
  }
> = {
  kohaku: {
    base: "#f7f1e6",
    primary: "#f26522",
    secondaryPatch: "#d94814",
    fin: "rgba(247, 241, 230, 0.42)",
    eye: "#081214",
  },
  sanke: {
    base: "#f5efe4",
    primary: "#ea581c",
    secondaryPatch: "#1c2629",
    fin: "rgba(245, 239, 228, 0.4)",
    eye: "#081214",
  },
  yamabuki: {
    base: "#f69d2c",
    primary: "#f4631e",
    secondaryPatch: "#faf4ea",
    fin: "rgba(250, 244, 234, 0.44)",
    eye: "#081214",
  },
  showa: {
    base: "#f3ece0",
    primary: "#e85418",
    secondaryPatch: "#172022",
    fin: "rgba(243, 236, 224, 0.4)",
    eye: "#081214",
  },
};

export const FOLIAGE_PALETTES = {
  boulder: {
    lit: "#d4ccb6",
    mid: "#707c6f",
    shade: "#2c3832",
    accent: "#5e8f5a",
    foam: "rgba(186, 240, 232, 0.45)",
  },
  slate: {
    lit: "#95a7aa",
    mid: "#4a5c60",
    shade: "#1f2b2e",
    accent: "#6c8488",
    foam: "rgba(186, 240, 232, 0.42)",
  },
  mossy: {
    lit: "#8ac272",
    mid: "#4f7a49",
    shade: "#25382a",
    accent: "#a5b88a",
    foam: "rgba(186, 240, 232, 0.44)",
  },
  canopy: {
    lit: "#95d177",
    mid: "#468249",
    shade: "#1d4429",
  },
  fern: {
    lit: "#a7de82",
    mid: "#549152",
    shade: "#21492c",
  },
  reed: {
    lit: "#8cc46c",
    mid: "#4a7c45",
    shade: "#234227",
  },
  "moss-shrub": {
    lit: "#7bbd76",
    mid: "#376d45",
    shade: "#173623",
    blossom: "#e6efe0",
  },
} as const;

export const FOLIAGE_GEN_CONFIG: FoliageGenConfig = {
  desktopScale: 1.16,
  mobileScale: 0.6,
  cornerBoulderRadiusRange: { min: 0.14, max: 0.185 },
  cornerBushRadiusRange: { min: 0.11, max: 0.155 },
  flankRadiusRange: { min: 0.045, max: 0.09 },
  bankElementRadiusRange: { min: 0.04, max: 0.125 },
  desktopSideBankCountRange: { min: 4, max: 6 },
  mobileCapCountRange: { min: 3, max: 4 },
  positionJitter: 0.028,
};

export const FOLIAGE_LAYOUT: Array<{
  id: string;
  kind: "rock" | "bush";
  variant:
    | "boulder"
    | "slate"
    | "mossy"
    | "canopy"
    | "fern"
    | "reed"
    | "moss-shrub";
  scope?: "all" | "desktop" | "mobile";
  nx: number;
  ny: number;
  rRatio: number;
  seed: number;
}> = [
  // ── 4 Corners (shared, heavier to curve the pond into an oval) ──
  // Top-left corner
  { id: "rock-tl-1", kind: "rock", variant: "boulder", scope: "all", nx: 0.04, ny: 0.08, rRatio: 0.145, seed: 11 },
  { id: "rock-tl-2", kind: "rock", variant: "slate", scope: "all", nx: 0.14, ny: 0.04, rRatio: 0.072, seed: 17 },
  { id: "bush-tl-1", kind: "bush", variant: "canopy", scope: "all", nx: 0.02, ny: 0.18, rRatio: 0.115, seed: 23 },
  { id: "bush-tl-2", kind: "bush", variant: "fern", scope: "all", nx: 0.21, ny: 0.02, rRatio: 0.058, seed: 31 },

  // Top-right corner
  { id: "rock-tr-1", kind: "rock", variant: "boulder", scope: "all", nx: 0.95, ny: 0.09, rRatio: 0.15, seed: 59 },
  { id: "rock-tr-2", kind: "rock", variant: "mossy", scope: "all", nx: 0.86, ny: 0.05, rRatio: 0.068, seed: 61 },
  { id: "bush-tr-1", kind: "bush", variant: "canopy", scope: "all", nx: 0.97, ny: 0.21, rRatio: 0.115, seed: 67 },
  { id: "bush-tr-2", kind: "bush", variant: "fern", scope: "all", nx: 0.79, ny: 0.02, rRatio: 0.055, seed: 51 },

  // Bottom-right corner
  { id: "rock-br-1", kind: "rock", variant: "boulder", scope: "all", nx: 0.94, ny: 0.9, rRatio: 0.145, seed: 109 },
  { id: "bush-br-1", kind: "bush", variant: "canopy", scope: "all", nx: 0.83, ny: 0.96, rRatio: 0.11, seed: 127 },
  { id: "bush-br-2", kind: "bush", variant: "fern", scope: "all", nx: 0.97, ny: 0.8, rRatio: 0.072, seed: 139 },
  { id: "rock-br-2", kind: "rock", variant: "slate", scope: "all", nx: 0.76, ny: 0.98, rRatio: 0.048, seed: 145 },

  // Bottom-left corner
  { id: "rock-bl-1", kind: "rock", variant: "mossy", scope: "all", nx: 0.05, ny: 0.91, rRatio: 0.145, seed: 173 },
  { id: "bush-bl-1", kind: "bush", variant: "canopy", scope: "all", nx: 0.15, ny: 0.96, rRatio: 0.1, seed: 179 },
  { id: "rock-bl-2", kind: "rock", variant: "slate", scope: "all", nx: 0.02, ny: 0.79, rRatio: 0.062, seed: 181 },
  { id: "bush-bl-2", kind: "bush", variant: "reed", scope: "all", nx: 0.23, ny: 0.98, rRatio: 0.048, seed: 167 },

  // ── Desktop-only: Left & Right side banks (middle-top & middle-bottom stay OPEN -> horizontal oval) ──
  { id: "bush-r-1", kind: "bush", variant: "fern", scope: "desktop", nx: 0.98, ny: 0.35, rRatio: 0.075, seed: 73 },
  { id: "rock-r-1", kind: "rock", variant: "slate", scope: "desktop", nx: 0.96, ny: 0.49, rRatio: 0.12, seed: 79 },
  { id: "rock-r-2", kind: "rock", variant: "boulder", scope: "desktop", nx: 0.91, ny: 0.56, rRatio: 0.058, seed: 83 },
  { id: "bush-r-2", kind: "bush", variant: "moss-shrub", scope: "desktop", nx: 0.98, ny: 0.69, rRatio: 0.088, seed: 97 },

  { id: "bush-l-1", kind: "bush", variant: "reed", scope: "desktop", nx: 0.02, ny: 0.67, rRatio: 0.064, seed: 191 },
  { id: "rock-l-1", kind: "rock", variant: "boulder", scope: "desktop", nx: 0.02, ny: 0.53, rRatio: 0.098, seed: 193 },
  { id: "bush-l-2", kind: "bush", variant: "fern", scope: "desktop", nx: 0.03, ny: 0.39, rRatio: 0.078, seed: 197 },
  { id: "rock-l-2", kind: "rock", variant: "mossy", scope: "desktop", nx: 0.02, ny: 0.28, rRatio: 0.048, seed: 199 },

  // ── Mobile-only: Top & Bottom caps (side middles stay OPEN -> vertical oval) ──
  { id: "bush-mob-top-1", kind: "bush", variant: "reed", scope: "mobile", nx: 0.35, ny: 0.02, rRatio: 0.058, seed: 211 },
  { id: "rock-mob-top-1", kind: "rock", variant: "mossy", scope: "mobile", nx: 0.5, ny: 0.015, rRatio: 0.075, seed: 223 },
  { id: "bush-mob-top-2", kind: "bush", variant: "moss-shrub", scope: "mobile", nx: 0.65, ny: 0.02, rRatio: 0.062, seed: 227 },

  { id: "bush-mob-bot-1", kind: "bush", variant: "fern", scope: "mobile", nx: 0.36, ny: 0.98, rRatio: 0.062, seed: 233 },
  { id: "rock-mob-bot-1", kind: "rock", variant: "boulder", scope: "mobile", nx: 0.51, ny: 0.98, rRatio: 0.078, seed: 239 },
  { id: "bush-mob-bot-2", kind: "bush", variant: "reed", scope: "mobile", nx: 0.66, ny: 0.98, rRatio: 0.056, seed: 241 },
];

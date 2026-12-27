import type { KoiPattern, PondConfig } from "@/types/pond";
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
    startleSpeedMultiplier: 2.15,
    startleMaxTurnRate: 3.6,
    startleDurationSec: 1.8,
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
  nx: number;
  ny: number;
  rRatio: number;
  seed: number;
}> = [
  // Top-left corner & upper-left bank
  { id: "rock-tl-1", kind: "rock", variant: "boulder", nx: 0.04, ny: 0.08, rRatio: 0.135, seed: 11 },
  { id: "rock-tl-2", kind: "rock", variant: "slate", nx: 0.12, ny: 0.05, rRatio: 0.058, seed: 17 },
  { id: "bush-tl-1", kind: "bush", variant: "canopy", nx: 0.02, ny: 0.16, rRatio: 0.105, seed: 23 },
  { id: "bush-tl-2", kind: "bush", variant: "fern", nx: 0.17, ny: 0.03, rRatio: 0.068, seed: 31 },

  // Top edge (framing under navbar)
  { id: "bush-top-1", kind: "bush", variant: "reed", nx: 0.27, ny: 0.02, rRatio: 0.045, seed: 37 },
  { id: "rock-top-1", kind: "rock", variant: "mossy", nx: 0.38, ny: 0.02, rRatio: 0.052, seed: 41 },
  { id: "bush-top-2", kind: "bush", variant: "moss-shrub", nx: 0.48, ny: 0.015, rRatio: 0.062, seed: 43 },
  { id: "rock-top-2", kind: "rock", variant: "slate", nx: 0.6, ny: 0.02, rRatio: 0.042, seed: 47 },
  { id: "bush-top-3", kind: "bush", variant: "fern", nx: 0.71, ny: 0.02, rRatio: 0.075, seed: 51 },
  { id: "bush-top-4", kind: "bush", variant: "canopy", nx: 0.82, ny: 0.03, rRatio: 0.095, seed: 53 },

  // Top-right corner
  { id: "rock-tr-1", kind: "rock", variant: "boulder", nx: 0.95, ny: 0.09, rRatio: 0.145, seed: 59 },
  { id: "rock-tr-2", kind: "rock", variant: "mossy", nx: 0.88, ny: 0.13, rRatio: 0.05, seed: 61 },
  { id: "bush-tr-1", kind: "bush", variant: "canopy", nx: 0.97, ny: 0.22, rRatio: 0.11, seed: 67 },
  { id: "bush-tr-2", kind: "bush", variant: "reed", nx: 0.92, ny: 0.28, rRatio: 0.046, seed: 71 },

  // Right border (varied boulders, slate & hanging foliage)
  { id: "bush-r-1", kind: "bush", variant: "fern", nx: 0.98, ny: 0.37, rRatio: 0.072, seed: 73 },
  { id: "rock-r-1", kind: "rock", variant: "slate", nx: 0.96, ny: 0.49, rRatio: 0.125, seed: 79 },
  { id: "rock-r-2", kind: "rock", variant: "boulder", nx: 0.9, ny: 0.56, rRatio: 0.062, seed: 83 },
  { id: "rock-r-3", kind: "rock", variant: "mossy", nx: 0.95, ny: 0.63, rRatio: 0.038, seed: 89 },
  { id: "bush-r-2", kind: "bush", variant: "moss-shrub", nx: 0.98, ny: 0.72, rRatio: 0.09, seed: 97 },

  // Bottom-right corner
  { id: "rock-br-1", kind: "rock", variant: "boulder", nx: 0.94, ny: 0.9, rRatio: 0.13, seed: 109 },
  { id: "bush-br-1", kind: "bush", variant: "canopy", nx: 0.84, ny: 0.95, rRatio: 0.115, seed: 127 },
  { id: "bush-br-2", kind: "bush", variant: "fern", nx: 0.97, ny: 0.82, rRatio: 0.068, seed: 139 },
  { id: "rock-br-2", kind: "rock", variant: "slate", nx: 0.75, ny: 0.97, rRatio: 0.048, seed: 145 },

  // Bottom border
  { id: "bush-bot-1", kind: "bush", variant: "reed", nx: 0.64, ny: 0.98, rRatio: 0.056, seed: 149 },
  { id: "rock-bot-1", kind: "rock", variant: "mossy", nx: 0.52, ny: 0.98, rRatio: 0.072, seed: 151 },
  { id: "bush-bot-2", kind: "bush", variant: "moss-shrub", nx: 0.4, ny: 0.98, rRatio: 0.088, seed: 157 },
  { id: "rock-bot-2", kind: "rock", variant: "boulder", nx: 0.28, ny: 0.97, rRatio: 0.044, seed: 163 },
  { id: "bush-bot-3", kind: "bush", variant: "fern", nx: 0.18, ny: 0.96, rRatio: 0.066, seed: 167 },

  // Bottom-left corner
  { id: "rock-bl-1", kind: "rock", variant: "mossy", nx: 0.05, ny: 0.91, rRatio: 0.14, seed: 173 },
  { id: "bush-bl-1", kind: "bush", variant: "canopy", nx: 0.11, ny: 0.96, rRatio: 0.095, seed: 179 },
  { id: "rock-bl-2", kind: "rock", variant: "slate", nx: 0.03, ny: 0.79, rRatio: 0.052, seed: 181 },

  // Left border
  { id: "bush-l-1", kind: "bush", variant: "reed", nx: 0.02, ny: 0.68, rRatio: 0.06, seed: 191 },
  { id: "rock-l-1", kind: "rock", variant: "boulder", nx: 0.02, ny: 0.55, rRatio: 0.098, seed: 193 },
  { id: "bush-l-2", kind: "bush", variant: "fern", nx: 0.03, ny: 0.42, rRatio: 0.078, seed: 197 },
  { id: "rock-l-2", kind: "rock", variant: "mossy", nx: 0.02, ny: 0.3, rRatio: 0.046, seed: 199 },
];

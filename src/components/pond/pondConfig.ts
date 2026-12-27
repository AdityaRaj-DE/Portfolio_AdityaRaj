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
  rock: {
    lit: "#cfc7b2",
    mid: "#6e7a6d",
    shade: "#2c3832",
    moss: "#5c8c5a",
    foam: "rgba(186, 240, 232, 0.45)",
  },
  bush: {
    lit: "#92cc74",
    mid: "#468249",
    shade: "#1e452a",
  },
} as const;

export const FOLIAGE_LAYOUT: Array<{
  id: string;
  kind: "rock" | "bush";
  nx: number;
  ny: number;
  rRatio: number;
  seed: number;
}> = [
  // Top-left bank outcrop
  { id: "rock-tl", kind: "rock", nx: 0.05, ny: 0.08, rRatio: 0.09, seed: 11 },
  { id: "bush-tl-1", kind: "bush", nx: 0.12, ny: 0.05, rRatio: 0.065, seed: 23 },
  { id: "bush-tl-2", kind: "bush", nx: 0.03, ny: 0.19, rRatio: 0.07, seed: 37 },

  // Top-right bank & overhanging bushes
  { id: "rock-tr", kind: "rock", nx: 0.94, ny: 0.11, rRatio: 0.085, seed: 41 },
  { id: "bush-tr-1", kind: "bush", nx: 0.87, ny: 0.06, rRatio: 0.072, seed: 53 },
  { id: "bush-tr-2", kind: "bush", nx: 0.96, ny: 0.24, rRatio: 0.068, seed: 67 },

  // Mid-right shoreline boulder cluster
  { id: "rock-mr-1", kind: "rock", nx: 0.95, ny: 0.52, rRatio: 0.095, seed: 79 },
  { id: "rock-mr-2", kind: "rock", nx: 0.89, ny: 0.59, rRatio: 0.055, seed: 83 },
  { id: "bush-mr", kind: "bush", nx: 0.97, ny: 0.43, rRatio: 0.06, seed: 97 },

  // Bottom-right overhanging foliage
  { id: "rock-br", kind: "rock", nx: 0.93, ny: 0.91, rRatio: 0.082, seed: 109 },
  { id: "bush-br-1", kind: "bush", nx: 0.84, ny: 0.95, rRatio: 0.075, seed: 127 },
  { id: "bush-br-2", kind: "bush", nx: 0.96, ny: 0.82, rRatio: 0.062, seed: 139 },

  // Bottom-left mossy bank
  { id: "rock-bl", kind: "rock", nx: 0.06, ny: 0.9, rRatio: 0.085, seed: 151 },
  { id: "bush-bl", kind: "bush", nx: 0.14, ny: 0.94, rRatio: 0.065, seed: 163 },
];

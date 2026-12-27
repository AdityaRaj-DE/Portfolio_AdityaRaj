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
  foodSeekRadiusPx: 380,
  startleDistancePx: 120,

  // Koi size & individual variation ranges
  size: {
    desktopViewportRatio: 0.32,
    desktopLengthRange: { min: 210, max: 320 },
    mobileViewportRatio: 0.4,
    mobileLengthRange: { min: 150, max: 205 },
    individualScaleRange: { min: 0.86, max: 1.12 },
    widthRatio: 0.148,
  },

  // Controlled random glide + turn movement ranges
  movement: {
    baseSpeed: 42,
    glideDurationRange: { min: 2.6, max: 5.4 },
    turnDurationRange: { min: 0.9, max: 1.9 },
    glideSpeedRange: { min: 0.84, max: 1.24 },
    turnSpeedRange: { min: 0.72, max: 0.94 },
    glideDriftRateMax: 0.08,
    turnRateRange: { min: 0.22, max: 0.56 },
    wanderMaxTurnRate: 0.68,
    seekSpeedMultiplier: 1.72,
    seekMaxTurnRate: 2.85,
    startleSpeedMultiplier: 2.2,
    startleMaxTurnRate: 3.6,
    startleDurationSec: 1.8,
    contactCalmFactor: 0.42,
  },

  // Real-life fish biomechanics: rigid torso, kick-and-glide tail, side fins, snappy vs subtle turns
  biomechanics: {
    rigidTorsoRatio: 0.38,
    tailFlexStartRatio: 0.62,
    kickIntervalRange: { min: 2.2, max: 4.8 },
    kickDurationRange: { min: 0.38, max: 0.72 },
    kickEnergyBoost: 0.85,
    swimEnergyDecay: 2.1,
    coastTailAmplitude: 0.035,
    burstTailAmplitude: 0.34,
    snappyTurnThresholdRad: 0.75,
    snappyTurnDurationSec: 0.38,
    snappyTurnRateMultiplier: 2.1,
    pectoralFinLengthRatio: 0.19,
    pelvicFinLengthRatio: 0.1,
  },

  // Spatial awareness & max-2-per-zone anti-crowding rules
  spatial: {
    separationLengthFactor: 0.68,
    crowdRadiusLengthFactor: 0.9,
    maxKoiPerZone: 2,
    crowdDeflectStrength: 0.55,
    edgeMarginRatio: 0.12,
    edgeTurnStrength: 0.72,
    panelAvoidPadding: 28,
    panelAvoidStrength: 0.45,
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

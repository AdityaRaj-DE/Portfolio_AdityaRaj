import type { KoiPattern, PondConfig } from "@/types/pond";
import type { SimulationId } from "@/types/portfolio";

/**
 * Single configuration file to tune koi count, size, colours, speeds, and water themes.
 */
export const POND_CONFIG: PondConfig = {
  desktopKoiCount: 5,
  mobileKoiCount: 4,
  mobileBreakpoint: 768,
  koiLengthMin: 220,
  koiLengthMax: 330,
  maxRipples: 28,
  maxPellets: 40,
  pelletLifetimeSec: 8,
  startleDistancePx: 120,
  baseSpeed: 42,
  seekSpeedMultiplier: 1.75,
  contactSpeedMultiplier: 0.56,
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

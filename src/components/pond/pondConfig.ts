import type { KoiPattern, PondConfig } from "@/types/pond";
import type { SimulationId } from "@/types/portfolio";

/**
 * Single configuration file to tune koi count, colours, speeds, and water themes.
 */
export const POND_CONFIG: PondConfig = {
  desktopKoiCount: 7,
  mobileKoiCount: 4,
  mobileBreakpoint: 768,
  maxRipples: 24,
  maxPellets: 36,
  pelletLifetimeSec: 8,
  baseSpeed: 38,
  seekSpeedMultiplier: 1.55,
  contactSpeedMultiplier: 0.58,
  cellSize: 6,
  waterThemes: {
    1: {
      edge: "#041214",
      center: "#0b2e33",
      deepTint: "#071d20",
      dapple: "rgba(94, 214, 196, 0.055)",
      speck: "rgba(182, 236, 226, 0.14)",
    },
    2: {
      edge: "#030e13",
      center: "#092531",
      deepTint: "#061820",
      dapple: "rgba(110, 210, 225, 0.05)",
      speck: "rgba(176, 224, 236, 0.13)",
    },
    3: {
      edge: "#05110f",
      center: "#0b2c26",
      deepTint: "#071c18",
      dapple: "rgba(74, 222, 168, 0.055)",
      speck: "rgba(167, 243, 208, 0.13)",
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
    primary: string;
    secondary: string;
    patch: string;
    fin: string;
    eye: string;
  }
> = {
  kohaku: {
    primary: "#f26b2e",
    secondary: "#f6f1e7",
    patch: "#d94e1f",
    fin: "rgba(246, 241, 231, 0.45)",
    eye: "#0b1416",
  },
  sanke: {
    primary: "#e85d26",
    secondary: "#f4efe6",
    patch: "#1c2426",
    fin: "rgba(244, 239, 230, 0.42)",
    eye: "#0b1416",
  },
  yamabuki: {
    primary: "#f59e0b",
    secondary: "#f8f4ec",
    patch: "#d97706",
    fin: "rgba(248, 244, 236, 0.45)",
    eye: "#0b1416",
  },
  showa: {
    primary: "#ea580c",
    secondary: "#f3eee6",
    patch: "#182022",
    fin: "rgba(243, 238, 230, 0.4)",
    eye: "#0b1416",
  },
};

import type {
  PondLightingState,
  PondWaterPalette,
  TimeOfDayChoice,
} from "@/types/pond";
import { clamp, lerp } from "./math";

interface RGB {
  r: number;
  g: number;
  b: number;
  a?: number;
}

interface PhaseStop {
  hour: number;
  edge: RGB;
  center: RGB;
  deepTint: RGB;
  dapple: RGB;
  speck: RGB;
  moon: number;
}

const PHASE_STOPS: readonly PhaseStop[] = [
  {
    // Midnight
    hour: 0,
    edge: { r: 2, g: 9, b: 18 },
    center: { r: 8, g: 32, b: 56 },
    deepTint: { r: 4, g: 18, b: 34 },
    dapple: { r: 176, g: 210, b: 255, a: 0.065 },
    speck: { r: 180, g: 214, b: 255, a: 0.16 },
    moon: 1,
  },
  {
    // Dawn
    hour: 6.2,
    edge: { r: 4, g: 19, b: 24 },
    center: { r: 16, g: 68, b: 77 },
    deepTint: { r: 9, g: 40, b: 48 },
    dapple: { r: 255, g: 198, b: 152, a: 0.085 },
    speck: { r: 255, g: 222, b: 188, a: 0.18 },
    moon: 0.15,
  },
  {
    // Midday
    hour: 12.5,
    edge: { r: 3, g: 16, b: 18 },
    center: { r: 11, g: 57, b: 66 },
    deepTint: { r: 6, g: 32, b: 37 },
    dapple: { r: 176, g: 248, b: 232, a: 0.075 },
    speck: { r: 170, g: 240, b: 226, a: 0.18 },
    moon: 0,
  },
  {
    // Dusk / Golden Hour
    hour: 18.2,
    edge: { r: 5, g: 17, b: 24 },
    center: { r: 18, g: 51, b: 68 },
    deepTint: { r: 8, g: 30, b: 44 },
    dapple: { r: 255, g: 172, b: 120, a: 0.085 },
    speck: { r: 255, g: 204, b: 166, a: 0.17 },
    moon: 0.35,
  },
  {
    // Night
    hour: 21.0,
    edge: { r: 2, g: 9, b: 18 },
    center: { r: 8, g: 32, b: 56 },
    deepTint: { r: 4, g: 18, b: 34 },
    dapple: { r: 176, g: 210, b: 255, a: 0.065 },
    speck: { r: 180, g: 214, b: 255, a: 0.16 },
    moon: 1,
  },
  {
    // Wrap to 24
    hour: 24,
    edge: { r: 2, g: 9, b: 18 },
    center: { r: 8, g: 32, b: 56 },
    deepTint: { r: 4, g: 18, b: 34 },
    dapple: { r: 176, g: 210, b: 255, a: 0.065 },
    speck: { r: 180, g: 214, b: 255, a: 0.16 },
    moon: 1,
  },
];

function mixRgb(a: RGB, b: RGB, t: number): string {
  const r = Math.round(lerp(a.r, b.r, t));
  const g = Math.round(lerp(a.g, b.g, t));
  const bl = Math.round(lerp(a.b, b.b, t));
  if (a.a !== undefined && b.a !== undefined) {
    const al = lerp(a.a, b.a, t).toFixed(3);
    return `rgba(${r}, ${g}, ${bl}, ${al})`;
  }
  return `rgb(${r}, ${g}, ${bl})`;
}

function resolveHour(choice: TimeOfDayChoice): number {
  if (choice === "dawn") return 6.2;
  if (choice === "day") return 12.5;
  if (choice === "dusk") return 18.2;
  if (choice === "night") return 22.5;
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

export function computePondLighting(
  choice: TimeOfDayChoice,
  displayMode: boolean
): PondLightingState {
  // Keep portfolio mode in balanced sunlit pond unless user switches to Display Mode or overrides
  const effectiveChoice: TimeOfDayChoice =
    !displayMode && choice === "auto" ? "day" : choice;
  const hour = resolveHour(effectiveChoice);

  let s0 = PHASE_STOPS[0];
  let s1 = PHASE_STOPS[1];
  for (let i = 0; i < PHASE_STOPS.length - 1; i++) {
    if (hour >= PHASE_STOPS[i].hour && hour <= PHASE_STOPS[i + 1].hour) {
      s0 = PHASE_STOPS[i];
      s1 = PHASE_STOPS[i + 1];
      break;
    }
  }

  const span = Math.max(0.01, s1.hour - s0.hour);
  const t = clamp((hour - s0.hour) / span, 0, 1);

  const palette: PondWaterPalette = {
    edge: mixRgb(s0.edge, s1.edge, t),
    center: mixRgb(s0.center, s1.center, t),
    deepTint: mixRgb(s0.deepTint, s1.deepTint, t),
    dapple: mixRgb(s0.dapple, s1.dapple, t),
    speck: mixRgb(s0.speck, s1.speck, t),
  };

  const moonStrength = lerp(s0.moon, s1.moon, t);

  // Sun/moon stays cleanly on one side (right-upper pond) and shifts gently across its arc
  const dayArc = clamp((hour - 6) / 12, 0, 1);
  const celestialNx = moonStrength > 0.5 ? 0.8 : lerp(0.84, 0.72, dayArc);
  const celestialNy =
    moonStrength > 0.5 ? 0.22 : 0.26 - Math.sin(dayArc * Math.PI) * 0.1;

  // Shadows point away from the celestial light source and lengthen near dawn/dusk
  const stretch = moonStrength > 0.5 ? 0.95 : 1.25 - Math.sin(dayArc * Math.PI) * 0.45;
  const shadowDx = (0.5 - celestialNx) * 2.4 * stretch;
  const shadowDy = (0.65 - celestialNy) * 1.6 * stretch;
  const shadowAlpha = lerp(0.46, 0.34, moonStrength);

  return {
    hour,
    moonStrength,
    shadowDx,
    shadowDy,
    shadowAlpha,
    celestialNx,
    celestialNy,
    palette,
  };
}

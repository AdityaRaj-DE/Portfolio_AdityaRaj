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
  tintRgb: [number, number, number];
  tintStrength: number;
  brightness: number;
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
    tintRgb: [36, 76, 132],
    tintStrength: 0.44,
    brightness: 0.68,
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
    tintRgb: [255, 196, 148],
    tintStrength: 0.16,
    brightness: 0.92,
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
    tintRgb: [255, 255, 255],
    tintStrength: 0,
    brightness: 1.0,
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
    tintRgb: [255, 152, 98],
    tintStrength: 0.22,
    brightness: 0.84,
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
    tintRgb: [36, 76, 132],
    tintStrength: 0.44,
    brightness: 0.68,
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
    tintRgb: [36, 76, 132],
    tintStrength: 0.44,
    brightness: 0.68,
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
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _displayMode = false
): PondLightingState {
  const hour = resolveHour(choice);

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

  // Sun arcs east -> zenith -> west (6:00..18:00); moon arcs across the night pond (18:00..6:00)
  const dayArc = clamp((hour - 6) / 12, 0, 1);
  const nightHour = hour >= 18 ? hour - 18 : hour + 6;
  const nightArc = clamp(nightHour / 12, 0, 1);

  const celestialNx =
    moonStrength > 0.5
      ? lerp(0.82, 0.24, nightArc)
      : lerp(0.84, 0.22, dayArc);
  const celestialNy =
    moonStrength > 0.5
      ? 0.28 - Math.sin(nightArc * Math.PI) * 0.12
      : 0.32 - Math.sin(dayArc * Math.PI) * 0.18;

  // Shadows point away from the celestial light source and lengthen near dawn/dusk
  const arcSin = Math.sin((moonStrength > 0.5 ? nightArc : dayArc) * Math.PI);
  const stretch = moonStrength > 0.5 ? 1.05 - arcSin * 0.25 : 1.35 - arcSin * 0.55;
  const shadowDx = (0.5 - celestialNx) * 2.2 * stretch;
  const shadowDy = (0.58 - celestialNy) * 1.6 * stretch;
  const shadowAlpha = lerp(0.46, 0.34, moonStrength);

  const tintRgb: [number, number, number] = [
    Math.round(lerp(s0.tintRgb[0], s1.tintRgb[0], t)),
    Math.round(lerp(s0.tintRgb[1], s1.tintRgb[1], t)),
    Math.round(lerp(s0.tintRgb[2], s1.tintRgb[2], t)),
  ];
  const tintStrength = lerp(s0.tintStrength, s1.tintStrength, t);
  const brightness = lerp(s0.brightness, s1.brightness, t);
  const tintKey = `${Math.round(tintStrength * 12)}-${Math.round(
    brightness * 12
  )}-${Math.round(tintRgb[0] / 24)}`;

  return {
    hour,
    moonStrength,
    shadowDx,
    shadowDy,
    shadowAlpha,
    celestialNx,
    celestialNy,
    tintRgb,
    tintStrength,
    brightness,
    tintKey,
    palette,
  };
}

/**
 * Applies time-of-day atmospheric tint & brightness to a base RGB triple.
 */
export function applyLightingToRgb(
  r: number,
  g: number,
  b: number,
  lighting: PondLightingState
): string {
  const s = lighting.tintStrength;
  const br = lighting.brightness;
  const tr = Math.round(lerp(r, lighting.tintRgb[0], s) * br);
  const tg = Math.round(lerp(g, lighting.tintRgb[1], s) * br);
  const tb = Math.round(lerp(b, lighting.tintRgb[2], s) * br);
  return `rgb(${tr}, ${tg}, ${tb})`;
}

/**
 * Produces a cached offscreen tinted copy of an ASCII sprite canvas so foliage
 * and lily pads match Dawn/Day/Dusk/Night lighting at zero per-frame cost.
 */
export function getTintedSprite(
  cache: Map<string, HTMLCanvasElement>,
  baseKey: string,
  baseSprite: HTMLCanvasElement,
  lighting: PondLightingState
): HTMLCanvasElement {
  if (lighting.tintStrength < 0.02 && lighting.brightness > 0.98) {
    return baseSprite;
  }
  const key = `${baseKey}-${lighting.tintKey}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const off = document.createElement("canvas");
  off.width = baseSprite.width;
  off.height = baseSprite.height;
  const ctx = off.getContext("2d");
  if (!ctx) return baseSprite;

  ctx.drawImage(baseSprite, 0, 0);

  // Darken slightly for twilight/night, then apply atmospheric tint clipped to sprite alpha
  if (lighting.brightness < 0.98) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = `rgba(2, 8, 18, ${(1 - lighting.brightness).toFixed(2)})`;
    ctx.fillRect(0, 0, off.width, off.height);
  }
  if (lighting.tintStrength > 0.02) {
    ctx.globalCompositeOperation = "source-atop";
    const [tr, tg, tb] = lighting.tintRgb;
    ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${(lighting.tintStrength * 0.78).toFixed(2)})`;
    ctx.fillRect(0, 0, off.width, off.height);
  }

  cache.set(key, off);
  return off;
}

import type {
  PondLightingState,
  PondObstacle,
  PondObstacleKind,
  PondObstacleVariant,
} from "@/types/pond";
import {
  FOLIAGE_GEN_CONFIG,
  POND_CONFIG,
} from "../pondConfig";
import { getTintedSprite } from "./lighting";
import { clamp, lerp, randomInRange } from "./math";

const ROCK_GLYPHS = ["@", "#", "%", "=", "+", "*", ":", "."] as const;
const SLATE_GLYPHS = ["=", "-", "_", "#", ":", ".", "+", "="] as const;
const BUSH_GLYPHS = ["&", "*", "o", "#", "%", "+", ":", "."] as const;
const REED_GLYPHS = ["|", "/", "\\", ";", ":", "*", "'", "."] as const;

const ROCK_VARIANTS: Array<
  Extract<PondObstacleVariant, "boulder" | "slate" | "mossy">
> = ["boulder", "slate", "mossy"];
const BUSH_VARIANTS: Array<
  Extract<PondObstacleVariant, "canopy" | "fern" | "reed" | "moss-shrub">
> = ["canopy", "fern", "reed", "moss-shrub"];

type RGB = [number, number, number];

const ROCK_RAMPS: Record<
  Extract<PondObstacleVariant, "boulder" | "slate" | "mossy">,
  RGB[]
> = {
  boulder: [
    [28, 36, 34],   // deep crevice shadow
    [48, 58, 52],   // shaded stone
    [82, 90, 80],   // cool mid slate
    [122, 124, 108],// weathered grey-tan
    [164, 154, 128],// warm sandstone
    [206, 194, 164],// sunlit crest
    [235, 226, 198],// bright rim highlight
  ],
  slate: [
    [22, 32, 36],
    [38, 52, 58],
    [62, 80, 86],
    [94, 114, 118],
    [132, 150, 154],
    [172, 188, 190],
    [208, 220, 222],
  ],
  mossy: [
    [24, 36, 30],
    [42, 62, 46],
    [68, 96, 62],
    [102, 132, 78],
    [138, 166, 98],
    [178, 196, 128],
    [214, 222, 164],
  ],
};

const MOSS_ACCENT_RAMP: RGB[] = [
  [38, 68, 42],
  [64, 108, 56],
  [104, 146, 68],
  [146, 178, 86],
];

const BUSH_RAMPS: Record<
  Extract<PondObstacleVariant, "canopy" | "fern" | "reed" | "moss-shrub">,
  RGB[]
> = {
  canopy: [
    [16, 40, 24],   // deep pine under-canopy
    [28, 68, 38],   // shadowed leaf
    [46, 102, 52],  // mid forest green
    [72, 136, 62],  // vibrant leaf
    [112, 168, 76], // sunlit olive-sage
    [154, 204, 96], // bright lime tip
    [194, 232, 132],// sunlit highlight
  ],
  fern: [
    [18, 44, 26],
    [32, 76, 42],
    [54, 114, 56],
    [84, 150, 68],
    [124, 184, 84],
    [168, 216, 108],
    [206, 240, 146],
  ],
  reed: [
    [22, 44, 24],
    [40, 74, 38],
    [66, 108, 52],
    [98, 140, 66],
    [138, 172, 82],
    [176, 200, 108],
    [212, 224, 144],
  ],
  "moss-shrub": [
    [14, 36, 26],
    [26, 62, 42],
    [42, 94, 58],
    [66, 128, 74],
    [100, 162, 92],
    [142, 194, 118],
    [182, 222, 152],
  ],
};

const spriteCache = new Map<string, HTMLCanvasElement>();
const shadowCache = new Map<string, HTMLCanvasElement>();

function hash2D(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

/** Smooth 3-octave organic noise in [0, 1] — eliminates grid/checkerboard artifacts */
function fbm2D(x: number, y: number, seed: number): number {
  return (
    valueNoise2D(x, y, seed) * 0.58 +
    valueNoise2D(x * 2.1, y * 2.1, seed + 19) * 0.28 +
    valueNoise2D(x * 4.3, y * 4.3, seed + 47) * 0.14
  );
}

function sampleRamp(ramp: RGB[], t: number): string {
  const clamped = clamp(t, 0, 1);
  const scaled = clamped * (ramp.length - 1);
  const i0 = Math.floor(scaled);
  const i1 = Math.min(ramp.length - 1, i0 + 1);
  const frac = scaled - i0;
  const r = Math.round(lerp(ramp[i0][0], ramp[i1][0], frac));
  const g = Math.round(lerp(ramp[i0][1], ramp[i1][1], frac));
  const b = Math.round(lerp(ramp[i0][2], ramp[i1][2], frac));
  return `rgb(${r}, ${g}, ${b})`;
}

function seededNoise(angle: number, seed: number): number {
  return (
    Math.sin(angle * 3 + seed * 1.3) * 0.13 +
    Math.cos(angle * 5 - seed * 0.7) * 0.08 +
    Math.sin(angle * 2 + seed * 2.1) * 0.07
  );
}

function buildRockSprite(
  radius: number,
  seed: number,
  variant: Extract<PondObstacleVariant, "boulder" | "slate" | "mossy">
): HTMLCanvasElement {
  const cell = 4;
  const pad = 16;
  const dim = Math.ceil((radius + pad) * 2);
  const off = document.createElement("canvas");
  off.width = dim;
  off.height = dim;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  const cx = dim * 0.5;
  const cy = dim * 0.5;
  const ramp = ROCK_RAMPS[variant];
  ctx.font = `bold ${cell + 1}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const sunX = -0.65;
  const sunY = -0.75;
  const glyphs = variant === "slate" ? SLATE_GLYPHS : ROCK_GLYPHS;

  for (let gy = cell * 0.5; gy < dim; gy += cell) {
    for (let gx = cell * 0.5; gx < dim; gx += cell) {
      const dx = gx - cx;
      const dy = (gy - cy) * (variant === "slate" ? 1.28 : 1);
      const dist = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const edgeN = fbm2D(gx * 0.045, gy * 0.045, seed + 5) * 0.14 - 0.07;
      const edgeR = radius * (0.88 + seededNoise(a, seed) + edgeN);

      if (dist >= edgeR && dist <= edgeR + 5) {
        if (hash2D(Math.floor(gx), Math.floor(gy), seed) > 0.68) {
          ctx.globalAlpha = 0.42;
          ctx.fillStyle = "rgba(186, 240, 232, 0.5)";
          ctx.fillText(dist < edgeR + 2.5 ? "~" : ":", gx, gy);
        }
        continue;
      }

      if (dist > edgeR) continue;

      const norm = dist / edgeR;
      const nx = dist > 0.01 ? (dx / dist) * norm : 0;
      const ny = dist > 0.01 ? (dy / dist) * norm : 0;
      const dotSun = nx * sunX + ny * sunY;

      // Smooth organic mineral & moss noise (zero checkerboard!)
      const strata =
        variant === "slate"
          ? fbm2D(dx * 0.03, dy * 0.12, seed)
          : fbm2D(dx * 0.055, dy * 0.055, seed);
      const mossNoise = fbm2D(dx * 0.05, dy * 0.05, seed + 131);

      const light = clamp(
        0.5 + dotSun * 0.42 + (1 - norm) * 0.16 + (strata - 0.5) * 0.34,
        0,
        1
      );

      const useMoss =
        (variant === "mossy" && mossNoise > 0.44) ||
        (variant === "boulder" && mossNoise > 0.62 && dotSun > -0.2);

      const fill = useMoss
        ? sampleRamp(MOSS_ACCENT_RAMP, light)
        : sampleRamp(ramp, light);

      const gIdx = Math.min(
        glyphs.length - 1,
        Math.floor((1 - light) * (glyphs.length - 1) + strata * 1.5)
      );
      const ch = useMoss && mossNoise > 0.58 ? "&" : glyphs[Math.max(0, gIdx)];

      ctx.globalAlpha = 0.24;
      ctx.fillStyle = fill;
      ctx.fillRect(gx - cell * 0.48, gy - cell * 0.48, cell * 0.96, cell * 0.96);

      ctx.globalAlpha = 0.94;
      ctx.fillText(ch, gx, gy);
    }
  }

  return off;
}

function buildBushSprite(
  radius: number,
  seed: number,
  variant: Extract<PondObstacleVariant, "canopy" | "fern" | "reed" | "moss-shrub">
): HTMLCanvasElement {
  const cell = 4;
  const pad = 16;
  const dim = Math.ceil((radius + pad) * 2);
  const off = document.createElement("canvas");
  off.width = dim;
  off.height = dim;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  const cx = dim * 0.5;
  const cy = dim * 0.5;
  const ramp = BUSH_RAMPS[variant];
  ctx.font = `bold ${cell + 1}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const sunX = -0.65;
  const sunY = -0.75;

  const lobes =
    variant === "canopy"
      ? [
          { ox: 0, oy: 0, lr: radius * 0.74 },
          { ox: -radius * 0.34, oy: -radius * 0.22, lr: radius * 0.56 },
          { ox: radius * 0.32, oy: -radius * 0.16, lr: radius * 0.54 },
          { ox: -radius * 0.22, oy: radius * 0.28, lr: radius * 0.52 },
          { ox: radius * 0.28, oy: radius * 0.26, lr: radius * 0.5 },
        ]
      : [{ ox: 0, oy: 0, lr: radius * 0.96 }];

  for (let gy = cell * 0.5; gy < dim; gy += cell) {
    for (let gx = cell * 0.5; gx < dim; gx += cell) {
      let inside = false;
      let minNorm = 1;
      let bestDx = 0;
      let bestDy = 0;
      let angle = 0;

      const edgeNoise = fbm2D(gx * 0.06, gy * 0.06, seed + 29) * 0.18 - 0.09;

      for (const lobe of lobes) {
        const dx = gx - (cx + lobe.ox);
        const dy = gy - (cy + lobe.oy);
        const d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);

        let shapeFactor = 1;
        if (variant === "fern") {
          shapeFactor = 0.7 + 0.32 * Math.abs(Math.cos(a * 4 + seed));
        } else if (variant === "reed") {
          shapeFactor = 0.64 + 0.38 * Math.abs(Math.sin(a * 7 + seed));
        } else {
          shapeFactor = 0.9 + Math.sin(a * 4 + seed) * 0.1;
        }

        const r = lobe.lr * (shapeFactor + edgeNoise);
        if (d <= r) {
          inside = true;
          const n = d / r;
          if (n < minNorm) {
            minNorm = n;
            bestDx = dx / (r || 1);
            bestDy = dy / (r || 1);
            angle = a;
          }
        }
      }

      if (!inside) continue;

      const leafCluster = fbm2D(gx * 0.085, gy * 0.085, seed);
      const micro = hash2D(Math.floor(gx), Math.floor(gy), seed + 7);

      // Organic airy gaps at outer canopy edge
      if (minNorm > 0.82 && leafCluster < 0.45 && micro > 0.45) continue;

      const dotSun = bestDx * sunX + bestDy * sunY;
      const light = clamp(
        0.48 + dotSun * 0.44 + (1 - minNorm) * 0.16 + (leafCluster - 0.5) * 0.42,
        0,
        1
      );

      // Subtle woody twig hints deep inside canopy, or pale blossoms on moss-shrub/canopy
      let fill: string;
      let ch: string;

      if (minNorm < 0.28 && leafCluster < 0.28 && variant !== "reed") {
        fill = "rgb(92, 74, 56)";
        ch = "/";
      } else if (
        (variant === "moss-shrub" || variant === "canopy") &&
        micro > 0.955 &&
        light > 0.58
      ) {
        fill = micro > 0.978 ? "rgb(244, 232, 186)" : "rgb(236, 244, 224)";
        ch = micro > 0.975 ? "o" : "°";
      } else {
        fill = sampleRamp(ramp, light);
        if (variant === "reed") {
          ch = REED_GLYPHS[Math.floor((1 - light) * 6 + micro * 2) % REED_GLYPHS.length];
        } else if (variant === "fern") {
          ch =
            light > 0.68
              ? Math.abs(Math.cos(angle)) > 0.5
                ? "~"
                : Math.sin(angle) * Math.cos(angle) > 0
                  ? "\\"
                  : "/"
              : BUSH_GLYPHS[Math.floor((1 - light) * 6 + micro * 2) % BUSH_GLYPHS.length];
        } else {
          ch = BUSH_GLYPHS[Math.floor((1 - light) * 6 + micro * 2) % BUSH_GLYPHS.length];
        }
      }

      ctx.globalAlpha = 0.22;
      ctx.fillStyle = fill;
      ctx.fillRect(gx - cell * 0.46, gy - cell * 0.46, cell * 0.92, cell * 0.92);

      ctx.globalAlpha = 0.92;
      ctx.fillText(ch, gx, gy);
    }
  }

  return off;
}

const tintedFoliageCache = new Map<string, HTMLCanvasElement>();

function getObstacleSprite(
  obs: PondObstacle,
  lighting?: PondLightingState
): {
  sprite: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
} {
  const qRadius = Math.max(18, Math.round(obs.radius / 4) * 4);
  const key = `${obs.kind}-${obs.variant}-${obs.seed}-${qRadius}`;
  let sprite = spriteCache.get(key);
  if (!sprite) {
    sprite =
      obs.kind === "rock"
        ? buildRockSprite(
            qRadius,
            obs.seed,
            obs.variant as "boulder" | "slate" | "mossy"
          )
        : buildBushSprite(
            qRadius,
            obs.seed,
            obs.variant as "canopy" | "fern" | "reed" | "moss-shrub"
          );
    spriteCache.set(key, sprite);
  }

  let shadow = shadowCache.get(key);
  if (!shadow) {
    shadow = document.createElement("canvas");
    shadow.width = sprite.width;
    shadow.height = sprite.height;
    const sctx = shadow.getContext("2d");
    if (sctx) {
      sctx.drawImage(sprite, 0, 0);
      sctx.globalCompositeOperation = "source-in";
      sctx.fillStyle = "#01090b";
      sctx.fillRect(0, 0, shadow.width, shadow.height);
    }
    shadowCache.set(key, shadow);
  }

  const finalSprite = lighting
    ? getTintedSprite(tintedFoliageCache, key, sprite, lighting)
    : sprite;

  return { sprite: finalSprite, shadow };
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeSeed(): number {
  return Math.floor(10 + Math.random() * 9000);
}

export function createPondObstacles(
  width: number,
  height: number
): PondObstacle[] {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  const scale = isMobile
    ? FOLIAGE_GEN_CONFIG.mobileScale
    : FOLIAGE_GEN_CONFIG.desktopScale;
  const minDim = Math.min(width, height);
  const jitter = FOLIAGE_GEN_CONFIG.positionJitter;
  const obstacles: PondObstacle[] = [];

  const pushObs = (
    id: string,
    kind: PondObstacleKind,
    variant: PondObstacleVariant,
    nx: number,
    ny: number,
    rRatio: number
  ) => {
    const cx = clamp(nx, 0, 1);
    const cy = clamp(ny, 0, 1);
    obstacles.push({
      id,
      kind,
      variant,
      nx: cx,
      ny: cy,
      rRatio,
      x: cx * width,
      y: cy * height,
      radius: Math.max(20, rRatio * minDim * scale),
      seed: makeSeed(),
      swayPhase: obstacles.length * 1.15,
    });
  };

  const corners: Array<{ cx: number; cy: number; sx: number; sy: number; tag: string }> = [
    { cx: 0.02, cy: 0.03, sx: 1, sy: 1, tag: "tl" },
    { cx: 0.98, cy: 0.03, sx: -1, sy: 1, tag: "tr" },
    { cx: 0.98, cy: 0.97, sx: -1, sy: -1, tag: "br" },
    { cx: 0.02, cy: 0.97, sx: 1, sy: -1, tag: "bl" },
  ];

  for (const c of corners) {
    pushObs(
      `corner-rock-${c.tag}`,
      "rock",
      pickRandom(ROCK_VARIANTS),
      c.cx + (Math.random() - 0.5) * 0.02,
      c.cy + (Math.random() - 0.5) * 0.02,
      randomInRange(FOLIAGE_GEN_CONFIG.cornerBoulderRadiusRange)
    );

    pushObs(
      `corner-bush-${c.tag}`,
      "bush",
      Math.random() < 0.7 ? "canopy" : pickRandom(BUSH_VARIANTS),
      c.cx + c.sx * (0.04 + Math.random() * 0.05),
      c.cy + c.sy * (0.03 + Math.random() * 0.06),
      randomInRange(FOLIAGE_GEN_CONFIG.cornerBushRadiusRange)
    );

    for (let f = 0; f < 2; f++) {
      const isHoriz = f === 0;
      const kind: PondObstacleKind = Math.random() < 0.45 ? "rock" : "bush";
      const variant = kind === "rock" ? pickRandom(ROCK_VARIANTS) : pickRandom(BUSH_VARIANTS);
      const along = 0.11 + Math.random() * 0.09;
      const inward = 0.01 + Math.random() * 0.035;
      pushObs(
        `flank-${c.tag}-${f}`,
        kind,
        variant,
        c.cx + c.sx * (isHoriz ? along : inward),
        c.cy + c.sy * (isHoriz ? inward : along),
        randomInRange(FOLIAGE_GEN_CONFIG.flankRadiusRange)
      );
    }
  }

  if (!isMobile) {
    const countPerSide = Math.round(
      randomInRange(FOLIAGE_GEN_CONFIG.desktopSideBankCountRange)
    );
    for (const sideX of [0.02, 0.98]) {
      for (let i = 0; i < countPerSide; i++) {
        const t = (i + 0.5) / countPerSide;
        const ny = 0.25 + t * 0.5 + (Math.random() * 2 - 1) * jitter;
        const nx = sideX + (sideX < 0.5 ? 1 : -1) * (Math.random() * 0.03);
        const kind: PondObstacleKind = Math.random() < 0.48 ? "rock" : "bush";
        const variant =
          kind === "rock" ? pickRandom(ROCK_VARIANTS) : pickRandom(BUSH_VARIANTS);
        pushObs(
          `side-${sideX < 0.5 ? "l" : "r"}-${i}`,
          kind,
          variant,
          nx,
          ny,
          randomInRange(FOLIAGE_GEN_CONFIG.bankElementRadiusRange)
        );
      }
    }
  } else {
    const countPerCap = Math.round(
      randomInRange(FOLIAGE_GEN_CONFIG.mobileCapCountRange)
    );
    for (const capY of [0.02, 0.98]) {
      for (let i = 0; i < countPerCap; i++) {
        const t = (i + 0.5) / countPerCap;
        const nx = 0.3 + t * 0.4 + (Math.random() * 2 - 1) * jitter;
        const ny = capY + (capY < 0.5 ? 1 : -1) * (Math.random() * 0.02);
        const kind: PondObstacleKind = Math.random() < 0.45 ? "rock" : "bush";
        const variant =
          kind === "rock" ? pickRandom(ROCK_VARIANTS) : pickRandom(BUSH_VARIANTS);
        pushObs(
          `cap-${capY < 0.5 ? "t" : "b"}-${i}`,
          kind,
          variant,
          nx,
          ny,
          randomInRange(FOLIAGE_GEN_CONFIG.bankElementRadiusRange)
        );
      }
    }
  }

  return obstacles;
}

let lastWasMobile: boolean | null = null;

export function resizePondObstacles(
  obstacles: PondObstacle[],
  width: number,
  height: number
): PondObstacle[] {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  if (lastWasMobile !== null && lastWasMobile !== isMobile) {
    lastWasMobile = isMobile;
    return createPondObstacles(width, height);
  }
  lastWasMobile = isMobile;

  const scale = isMobile
    ? FOLIAGE_GEN_CONFIG.mobileScale
    : FOLIAGE_GEN_CONFIG.desktopScale;
  const minDim = Math.min(width, height);

  for (const obs of obstacles) {
    obs.x = obs.nx * width;
    obs.y = obs.ny * height;
    obs.radius = Math.max(20, obs.rRatio * minDim * scale);
  }
  return obstacles;
}

export function drawPondFoliage(
  ctx: CanvasRenderingContext2D,
  obstacles: PondObstacle[],
  nowSec: number,
  lighting?: PondLightingState
) {
  if (typeof document === "undefined") return;

  for (const pass of ["rock", "bush"] as const) {
    for (const obs of obstacles) {
      if (obs.kind !== pass) continue;

      const swayX =
        obs.kind === "bush" ? Math.sin(nowSec * 0.75 + obs.swayPhase) * 2.8 : 0;
      const swayY =
        obs.kind === "bush"
          ? Math.cos(nowSec * 0.62 + obs.swayPhase) * 2.0
          : 0;
      const swayRot =
        obs.kind === "bush"
          ? Math.sin(nowSec * 0.68 + obs.swayPhase) * 0.02
          : 0;

      const { sprite, shadow } = getObstacleSprite(obs, lighting);

      // 1. Subtle shimmering water reflection cast just below/around overhanging bushes
      if (obs.kind === "bush") {
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.translate(
          obs.x + swayX * 0.6 + 8,
          obs.y + obs.radius * 0.42 + swayY * 0.6
        );
        ctx.scale(1.02, -0.48);
        ctx.transform(1, 0, Math.sin(nowSec * 1.1 + obs.swayPhase) * 0.06, 1, 0, 0);
        ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
        ctx.restore();
      }

      // 2. Shape-matched cast shadow onto water / pond floor
      const sDx = lighting ? lighting.shadowDx : 0.85;
      const sDy = lighting ? lighting.shadowDy : 1.0;
      const sBaseA = lighting ? lighting.shadowAlpha : 0.44;
      const shadowOffsetX =
        obs.kind === "bush" ? sDx * 22 + swayX * 1.25 : sDx * 14;
      const shadowOffsetY =
        obs.kind === "bush" ? sDy * 24 + swayY * 1.25 : sDy * 16;
      ctx.save();
      ctx.globalAlpha = obs.kind === "bush" ? sBaseA + 0.04 : sBaseA;
      ctx.translate(obs.x + shadowOffsetX, obs.y + shadowOffsetY);
      if (swayRot !== 0) ctx.rotate(swayRot);
      ctx.drawImage(shadow, -shadow.width * 0.5, -shadow.height * 0.5);
      ctx.restore();

      // 3. Subtle waterline ripple lapping around rock base
      if (obs.kind === "rock") {
        ctx.save();
        ctx.font = "9px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle =
          lighting && lighting.moonStrength > 0.5
            ? "rgba(186, 214, 255, 0.36)"
            : "rgba(186, 240, 232, 0.45)";
        const ringCount = 12;
        for (let w = 0; w < ringCount; w++) {
          const a = (w / ringCount) * Math.PI * 2 + nowSec * 0.12;
          const pulse = Math.sin(nowSec * 1.4 + w * 1.7 + obs.seed);
          if (pulse < 0.15) continue;
          const rr = obs.radius * 0.94 + pulse * 3;
          ctx.globalAlpha = (pulse - 0.15) * 0.48;
          ctx.fillText(
            w % 2 === 0 ? "~" : ":",
            obs.x + Math.cos(a) * rr,
            obs.y + Math.sin(a) * rr
          );
        }
        ctx.restore();
      }

      // 4. High-detail ASCII rock or swaying bush sprite
      ctx.save();
      ctx.translate(obs.x + swayX, obs.y + swayY);
      if (swayRot !== 0) ctx.rotate(swayRot);
      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
      ctx.restore();
    }
  }
}

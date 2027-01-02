import type {
  LilyPad,
  PondLightingState,
  PondObstacle,
  RectBox,
} from "@/types/pond";
import type { DomainId, SimulationId } from "@/types/portfolio";
import { POND_CONFIG } from "../pondConfig";
import { getTintedSprite } from "./lighting";
import { clamp, lerp } from "./math";

type RGB = [number, number, number];

const PAD_RAMP: RGB[] = [
  [28, 64, 42],   // shaded outer rim
  [48, 102, 62],  // deep sage
  [76, 138, 84],  // mid botanical sage
  [112, 174, 104],// sunlit leaf
  [152, 206, 132],// bright pale-sage center/rim
];

const PAD_HIGHLIGHT_RAMP: RGB[] = [
  [24, 78, 56],
  [42, 124, 84],
  [68, 168, 112],
  [104, 208, 144],
  [148, 236, 176],
];

const PAD_GLYPHS = ["@", "#", "%", "=", "+", "*", ":", "."] as const;

const padSpriteCache = new Map<string, HTMLCanvasElement>();
const tintedPadCache = new Map<string, HTMLCanvasElement>();
const padShadowCache = new Map<string, HTMLCanvasElement>();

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

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function buildLilyPadSprite(
  radius: number,
  notchAngle: number,
  highlighted: boolean,
  seed: number
): HTMLCanvasElement {
  const cell = 4;
  const pad = 10;
  const dim = Math.ceil((radius + pad) * 2);
  const off = document.createElement("canvas");
  off.width = dim;
  off.height = dim;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  const cx = dim * 0.5;
  const cy = dim * 0.5;
  const notchHalf = 0.22;
  const ramp = highlighted ? PAD_HIGHLIGHT_RAMP : PAD_RAMP;

  ctx.font = `bold ${cell + 1}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const sunX = -0.65;
  const sunY = -0.75;

  for (let gy = cell * 0.5; gy < dim; gy += cell) {
    for (let gx = cell * 0.5; gx < dim; gx += cell) {
      const dx = gx - cx;
      const dy = gy - cy;
      const dist = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);

      // Carve V-notch
      const relA = Math.abs(normalizeAngle(a - notchAngle));
      if (relA < notchHalf) continue;

      const edgeR =
        radius * (0.96 + Math.sin(a * 6 + seed * 0.7) * 0.03);
      if (dist > edgeR) continue;

      const norm = dist / edgeR;
      const nx = dist > 0.01 ? (dx / dist) * norm : 0;
      const ny = dist > 0.01 ? (dy / dist) * norm : 0;
      const dotSun = nx * sunX + ny * sunY;

      // Check proximity to 7 curved radial veins
      let onVein = false;
      for (let v = 0; v < 7; v++) {
        const veinA = notchAngle + notchHalf + 0.32 + v * 0.78 + norm * 0.12;
        const da = Math.abs(normalizeAngle(a - veinA));
        if (da * dist < 2.3 && norm > 0.12 && norm < 0.92) {
          onVein = true;
          break;
        }
      }

      const isRim = norm > 0.88;
      const light = clamp(
        0.54 +
          (1 - norm) * 0.24 +
          dotSun * 0.26 +
          (isRim && dotSun > 0 ? 0.22 : 0) +
          (onVein ? 0.16 : 0),
        0,
        1
      );

      const fill = sampleRamp(ramp, light);
      let ch: string;
      if (onVein) {
        ch = Math.abs(Math.cos(a)) > 0.5 ? "-" : Math.sin(a) * Math.cos(a) > 0 ? "\\" : "/";
      } else if (isRim) {
        ch = dotSun > 0 ? "+" : ":";
      } else {
        const gIdx = Math.min(
          PAD_GLYPHS.length - 1,
          Math.floor((1 - light) * 5 + ((Math.floor(gx + gy) + seed) % 2))
        );
        ch = PAD_GLYPHS[Math.max(0, gIdx)];
      }

      ctx.globalAlpha = highlighted ? 0.34 : 0.28;
      ctx.fillStyle = fill;
      ctx.fillRect(gx - cell * 0.48, gy - cell * 0.48, cell * 0.96, cell * 0.96);

      ctx.globalAlpha = onVein || isRim ? 0.96 : 0.86;
      ctx.fillText(ch, gx, gy);
    }
  }

  return off;
}

function getPadSprites(
  radius: number,
  notchAngle: number,
  highlighted: boolean,
  seed: number,
  lighting?: PondLightingState
): {
  sprite: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
} {
  const qRadius = Math.max(20, Math.round(radius / 4) * 4);
  const qNotch = Math.round(notchAngle * 4) / 4;
  const key = `${qRadius}-${qNotch}-${highlighted ? 1 : 0}-${seed}`;

  let sprite = padSpriteCache.get(key);
  if (!sprite) {
    sprite = buildLilyPadSprite(qRadius, qNotch, highlighted, seed);
    padSpriteCache.set(key, sprite);
  }

  let shadow = padShadowCache.get(key);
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
    padShadowCache.set(key, shadow);
  }

  const finalSprite = lighting
    ? getTintedSprite(tintedPadCache, key, sprite, lighting)
    : sprite;

  return { sprite: finalSprite, shadow };
}

/**
 * Draws a single notched ASCII lily pad + its pond shadow onto a target canvas
 * for interactive skill/project pads.
 */
export function drawLabeledAsciiPad(
  canvas: HTMLCanvasElement,
  radius: number,
  notchAngle: number,
  highlighted: boolean,
  seed: number
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { sprite, shadow } = getPadSprites(radius, notchAngle, highlighted, seed);
  const padMargin = 14;
  const w = sprite.width + padMargin;
  const h = sprite.height + padMargin;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5 - 3;
  const cy = h * 0.5 - 4;

  ctx.save();
  ctx.globalAlpha = 0.44;
  ctx.drawImage(shadow, cx - shadow.width * 0.5 + 8, cy - shadow.height * 0.5 + 10);
  ctx.restore();

  ctx.drawImage(sprite, cx - sprite.width * 0.5, cy - sprite.height * 0.5);
}

export function getCenterTextExclusion(
  width: number,
  height: number,
  kind: "skill" | "project"
): RectBox {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  const halfW = isMobile ? width * 0.36 : Math.min(340, width * 0.28);
  const top = height * (isMobile ? 0.16 : 0.18);
  const bottom =
    height * (kind === "project" ? (isMobile ? 0.68 : 0.66) : isMobile ? 0.54 : 0.55);
  return {
    left: width * 0.5 - halfW,
    right: width * 0.5 + halfW,
    top,
    bottom,
  };
}

/**
 * Ensures a lily pad position stays in open water — clear of rocks/bushes, other pads,
 * and an optional center-text exclusion box.
 */
export function resolvePadBounds(
  x: number,
  y: number,
  radius: number,
  obstacles: PondObstacle[],
  otherPads: LilyPad[],
  selfId: string,
  width: number,
  height: number,
  exclusionRect: RectBox | null = null
): { x: number; y: number } {
  let px = clamp(x, radius + 16, width - radius - 16);
  let py = clamp(y, radius + 16, height - radius - 16);

  for (let pass = 0; pass < 6; pass++) {
    if (exclusionRect) {
      const pad = radius + 18;
      const exLeft = exclusionRect.left - pad;
      const exRight = exclusionRect.right + pad;
      const exTop = exclusionRect.top - pad;
      const exBottom = exclusionRect.bottom + pad;
      if (px > exLeft && px < exRight && py > exTop && py < exBottom) {
        const dLeft = px - exLeft;
        const dRight = exRight - px;
        const dTop = py - exTop;
        const dBottom = exBottom - py;
        const minSide = Math.min(dLeft, dRight, dTop, dBottom);
        if (minSide === dLeft) px = exLeft;
        else if (minSide === dRight) px = exRight;
        else if (minSide === dTop) py = exTop;
        else py = exBottom;
      }
    }

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const minDist = obs.radius + radius + 14;
      const dx = px - obs.x;
      const dy = py - obs.y;
      const d = Math.hypot(dx, dy);
      if (d < minDist) {
        const nx = d > 0.01 ? dx / d : width * 0.5 - obs.x;
        const ny = d > 0.01 ? dy / d : height * 0.5 - obs.y;
        const nLen = Math.hypot(nx, ny) || 1;
        px = obs.x + (nx / nLen) * minDist;
        py = obs.y + (ny / nLen) * minDist;
      }
    }

    for (let i = 0; i < otherPads.length; i++) {
      const other = otherPads[i];
      if (other.id === selfId) continue;
      const minDist = other.radius + radius + 22;
      const dx = px - other.x;
      const dy = py - other.y;
      const d = Math.hypot(dx, dy);
      if (d < minDist) {
        const nx = d > 0.01 ? dx / d : 1;
        const ny = d > 0.01 ? dy / d : 0;
        const nLen = Math.hypot(nx, ny) || 1;
        px = other.x + (nx / nLen) * minDist;
        py = other.y + (ny / nLen) * minDist;
      }
    }

    px = clamp(px, radius + 16, width - radius - 16);
    py = clamp(py, radius + 16, height - radius - 16);
  }

  return { x: px, y: py };
}

export function createLilyPads(
  width: number,
  height: number,
  obstacles: PondObstacle[]
): LilyPad[] {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  const baseScale = isMobile ? 0.54 : 0.78;
  const minDim = Math.min(width, height);

  const specs: Array<{ id: string; domainId?: DomainId; rRatio: number }> = [
    { id: "domain-backend", domainId: "backend", rRatio: 0.068 },
    { id: "domain-distributed", domainId: "distributed", rRatio: 0.062 },
    { id: "domain-tooling", domainId: "tooling", rRatio: 0.065 },
    { id: "domain-fullstack", domainId: "fullstack", rRatio: 0.072 },
    { id: "ambient-1", rRatio: 0.056 },
    { id: "ambient-2", rRatio: 0.044 },
    { id: "ambient-3", rRatio: 0.05 },
  ];

  const pads: LilyPad[] = [];

  for (let idx = 0; idx < specs.length; idx++) {
    const spec = specs[idx];
    const r = Math.max(24, spec.rRatio * minDim * baseScale);

    // Randomize open-water position clear of foliage & other pads
    let bestX = width * (0.18 + Math.random() * 0.64);
    let bestY = height * (0.18 + Math.random() * 0.64);

    for (let attempt = 0; attempt < 18; attempt++) {
      const candX = width * (0.15 + Math.random() * 0.7);
      const candY = height * (0.15 + Math.random() * 0.7);
      const hitObs = obstacles.some(
        (obs) => Math.hypot(obs.x - candX, obs.y - candY) < obs.radius + r + 16
      );
      const hitPad = pads.some(
        (p) => Math.hypot(p.x - candX, p.y - candY) < p.radius + r + 18
      );
      if (!hitObs && !hitPad) {
        bestX = candX;
        bestY = candY;
        break;
      }
    }

    const resolved = resolvePadBounds(
      bestX,
      bestY,
      r,
      obstacles,
      pads,
      spec.id,
      width,
      height
    );

    pads.push({
      id: spec.id,
      domainId: spec.domainId,
      homeNx: resolved.x / Math.max(1, width),
      homeNy: resolved.y / Math.max(1, height),
      baseRadiusRatio: spec.rRatio,
      x: resolved.x,
      y: resolved.y,
      targetX: resolved.x,
      targetY: resolved.y,
      radius: r,
      targetRadius: r,
      rotation: Math.random() * Math.PI * 2,
      notchAngle: Math.random() * Math.PI * 2,
      driftPhase: idx * 1.4,
      seed: Math.floor(10 + Math.random() * 9000),
      highlighted: false,
    });
  }

  return pads;
}

export function createLabeledPads(
  items: ReadonlyArray<{ id: string; label: string; projectId?: SimulationId }>,
  width: number,
  height: number,
  obstacles: PondObstacle[],
  kind: "skill" | "project"
): LilyPad[] {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  const baseScale = isMobile ? 0.56 : 0.78;
  const minDim = Math.min(width, height);
  const exclusion = getCenterTextExclusion(width, height, kind);
  const pads: LilyPad[] = [];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const rRatio =
      kind === "project"
        ? 0.062 + Math.random() * 0.014
        : 0.048 + Math.random() * 0.018;
    const r = Math.max(26, rRatio * minDim * baseScale);

    let bestX = width * (0.12 + Math.random() * 0.76);
    let bestY = height * (0.12 + Math.random() * 0.76);

    for (let attempt = 0; attempt < 36; attempt++) {
      const candX = width * (0.1 + Math.random() * 0.8);
      const candY = height * (0.1 + Math.random() * 0.8);

      const inCenter =
        candX > exclusion.left - r - 18 &&
        candX < exclusion.right + r + 18 &&
        candY > exclusion.top - r - 18 &&
        candY < exclusion.bottom + r + 18;
      if (inCenter) continue;

      const hitObs = obstacles.some(
        (obs) => Math.hypot(obs.x - candX, obs.y - candY) < obs.radius + r + 16
      );
      const hitPad = pads.some(
        (p) => Math.hypot(p.x - candX, p.y - candY) < p.radius + r + 16
      );
      if (!hitObs && !hitPad) {
        bestX = candX;
        bestY = candY;
        break;
      }
    }

    const resolved = resolvePadBounds(
      bestX,
      bestY,
      r,
      obstacles,
      pads,
      item.id,
      width,
      height,
      exclusion
    );

    pads.push({
      id: `${kind}-${item.id}`,
      skillId: kind === "skill" ? item.id : undefined,
      projectId: item.projectId,
      label: item.label,
      homeNx: resolved.x / Math.max(1, width),
      homeNy: resolved.y / Math.max(1, height),
      baseRadiusRatio: rRatio,
      x: resolved.x,
      y: resolved.y,
      targetX: resolved.x,
      targetY: resolved.y,
      radius: r,
      targetRadius: r,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.02 + Math.random() * 0.025),
      notchAngle: Math.random() * Math.PI * 2,
      driftPhase: idx * 1.3 + Math.random() * 2,
      seed: Math.floor(10 + Math.random() * 9000),
      highlighted: false,
    });
  }

  return pads;
}

export function drawLilyPads(
  ctx: CanvasRenderingContext2D,
  pads: LilyPad[],
  nowSec: number,
  presence = 1,
  hideLabelId: string | null = null,
  lighting?: PondLightingState
) {
  if (typeof document === "undefined") return;

  const shadowDx = lighting ? lighting.shadowDx : 0.85;
  const shadowDy = lighting ? lighting.shadowDy : 1.0;
  const shadowAlpha = lighting ? lighting.shadowAlpha : 0.44;

  for (const pad of pads) {
    const p = pad.presence ?? presence;
    if (p < 0.02) continue;

    const dipScale = 0.52 + 0.48 * p;
    const bobScale =
      (1 + Math.sin(nowSec * 0.7 + pad.driftPhase) * 0.015) * dipScale;
    const drawX = pad.x + Math.sin(pad.driftPhase) * 3.2;
    const drawY = pad.y + Math.cos(pad.driftPhase * 0.8) * 3.2;

    const { sprite, shadow } = getPadSprites(
      pad.radius,
      pad.notchAngle,
      pad.highlighted,
      pad.seed,
      lighting
    );

    // 1. Cast shadow onto water & any fish swimming underneath
    ctx.save();
    ctx.globalAlpha = shadowAlpha * p;
    ctx.translate(drawX + shadowDx * 14, drawY + shadowDy * 16);
    ctx.rotate(pad.rotation);
    ctx.scale(bobScale, bobScale);
    ctx.drawImage(shadow, -shadow.width * 0.5, -shadow.height * 0.5);
    ctx.restore();

    // 2. High-detail ASCII lily pad sprite
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(drawX, drawY);
    ctx.rotate(pad.rotation);
    ctx.scale(bobScale, bobScale);
    ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
    ctx.restore();

    // 3. Optional upright monospace label centered on the pad
    if (pad.label && pad.projectId !== hideLabelId) {
      ctx.save();
      ctx.globalAlpha = p;
      const fontSize = Math.max(10, Math.min(13, Math.round(pad.radius * 0.27)));
      ctx.font = `600 ${fontSize}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(1, 9, 11, 0.85)";
      ctx.fillText(pad.label, drawX + 1, drawY + 1.5);
      ctx.fillStyle = pad.highlighted ? "#b8ffe0" : "#f0fbf7";
      ctx.fillText(pad.label, drawX, drawY);
      ctx.restore();
    }
  }
}

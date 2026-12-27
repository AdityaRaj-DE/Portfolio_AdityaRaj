import type { PondObstacle } from "@/types/pond";
import { FOLIAGE_LAYOUT, FOLIAGE_PALETTES, POND_CONFIG } from "../pondConfig";

const ROCK_GLYPHS = ["@", "#", "%", "=", "+", "*", ":", "."] as const;
const BUSH_GLYPHS = ["&", "*", "o", "#", "%", "+", ":", "."] as const;

const spriteCache = new Map<string, HTMLCanvasElement>();

function seededNoise(angle: number, seed: number): number {
  return (
    Math.sin(angle * 3 + seed * 1.3) * 0.12 +
    Math.cos(angle * 5 - seed * 0.7) * 0.08 +
    Math.sin(angle * 2 + seed * 2.1) * 0.07
  );
}

function buildRockSprite(radius: number, seed: number): HTMLCanvasElement {
  const cell = 5;
  const pad = 16;
  const dim = Math.ceil((radius + pad) * 2);
  const off = document.createElement("canvas");
  off.width = dim;
  off.height = dim;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  const cx = dim * 0.5;
  const cy = dim * 0.5;
  ctx.font = `bold ${cell + 1}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Sun vector from top-left
  const sunX = -0.65;
  const sunY = -0.75;

  for (let gy = cell * 0.5; gy < dim; gy += cell) {
    for (let gx = cell * 0.5; gx < dim; gx += cell) {
      const dx = gx - cx;
      const dy = gy - cy;
      const dist = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const edgeR = radius * (0.88 + seededNoise(a, seed));

      // Subtle waterline foam/moss ring just outside the rock
      if (dist >= edgeR && dist <= edgeR + 6) {
        if (((Math.floor(gx) + Math.floor(gy) + seed) % 3) === 0) {
          ctx.globalAlpha = 0.42;
          ctx.fillStyle = FOLIAGE_PALETTES.rock.foam;
          ctx.fillText(dist < edgeR + 3 ? "~" : ":", gx, gy);
        }
        continue;
      }

      if (dist > edgeR) continue;

      const norm = dist / edgeR;
      const nx = dist > 0.01 ? (dx / dist) * norm : 0;
      const ny = dist > 0.01 ? (dy / dist) * norm : 0;
      const dotSun = nx * sunX + ny * sunY;

      // Pick facet shade + moss patches
      const mossPatch =
        Math.sin(dx * 0.09 + seed) * Math.cos(dy * 0.08 - seed) > 0.42;

      let fill: string;
      let ch: string;
      if (mossPatch && dotSun > -0.25) {
        fill = FOLIAGE_PALETTES.rock.moss;
        ch = ROCK_GLYPHS[(Math.abs(Math.floor(gx + gy)) + seed) % 4];
      } else if (dotSun > 0.18 || norm < 0.32) {
        fill = FOLIAGE_PALETTES.rock.lit;
        ch = ROCK_GLYPHS[(Math.abs(Math.floor(gx * 3 + gy)) + seed) % 4];
      } else if (dotSun > -0.28) {
        fill = FOLIAGE_PALETTES.rock.mid;
        ch = ROCK_GLYPHS[3 + ((Math.abs(Math.floor(gx + gy * 2)) + seed) % 3)];
      } else {
        fill = FOLIAGE_PALETTES.rock.shade;
        ch = ROCK_GLYPHS[5 + ((Math.abs(Math.floor(gx + gy)) + seed) % 3)];
      }

      ctx.globalAlpha = 0.36;
      ctx.fillStyle = fill;
      ctx.fillRect(gx - cell * 0.48, gy - cell * 0.48, cell * 0.96, cell * 0.96);

      ctx.globalAlpha = 0.94;
      ctx.fillText(ch, gx, gy);
    }
  }

  return off;
}

function buildBushSprite(radius: number, seed: number): HTMLCanvasElement {
  const cell = 5;
  const pad = 14;
  const dim = Math.ceil((radius + pad) * 2);
  const off = document.createElement("canvas");
  off.width = dim;
  off.height = dim;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  const cx = dim * 0.5;
  const cy = dim * 0.5;
  ctx.font = `bold ${cell + 1}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const sunX = -0.65;
  const sunY = -0.75;

  // Multi-lobe organic leaf canopy
  const lobes = [
    { ox: 0, oy: 0, lr: radius * 0.72 },
    { ox: -radius * 0.32, oy: -radius * 0.22, lr: radius * 0.55 },
    { ox: radius * 0.3, oy: -radius * 0.16, lr: radius * 0.52 },
    { ox: -radius * 0.22, oy: radius * 0.28, lr: radius * 0.5 },
    { ox: radius * 0.26, oy: radius * 0.26, lr: radius * 0.48 },
  ];

  for (let gy = cell * 0.5; gy < dim; gy += cell) {
    for (let gx = cell * 0.5; gx < dim; gx += cell) {
      let inside = false;
      let minNorm = 1;
      let bestDx = 0;
      let bestDy = 0;

      for (const lobe of lobes) {
        const dx = gx - (cx + lobe.ox);
        const dy = gy - (cy + lobe.oy);
        const d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);
        const r = lobe.lr * (0.9 + Math.sin(a * 4 + seed) * 0.1);
        if (d <= r) {
          inside = true;
          const n = d / r;
          if (n < minNorm) {
            minNorm = n;
            bestDx = dx / (r || 1);
            bestDy = dy / (r || 1);
          }
        }
      }

      if (!inside) continue;

      const dotSun = bestDx * sunX + bestDy * sunY;
      const leafHash = Math.abs(Math.floor(gx * 7 + gy * 13 + seed)) % 8;

      // Slight airy gaps at outer canopy edge
      if (minNorm > 0.84 && leafHash > 4) continue;

      let fill: string;
      let ch: string;
      if (dotSun > 0.15 || minNorm < 0.34) {
        fill = FOLIAGE_PALETTES.bush.lit;
        ch = BUSH_GLYPHS[leafHash % 4];
      } else if (dotSun > -0.3) {
        fill = FOLIAGE_PALETTES.bush.mid;
        ch = BUSH_GLYPHS[2 + (leafHash % 4)];
      } else {
        fill = FOLIAGE_PALETTES.bush.shade;
        ch = BUSH_GLYPHS[5 + (leafHash % 3)];
      }

      ctx.globalAlpha = 0.28;
      ctx.fillStyle = fill;
      ctx.fillRect(gx - cell * 0.46, gy - cell * 0.46, cell * 0.92, cell * 0.92);

      ctx.globalAlpha = 0.92;
      ctx.fillText(ch, gx, gy);
    }
  }

  return off;
}

function getObstacleSprite(obs: PondObstacle): HTMLCanvasElement {
  const qRadius = Math.max(18, Math.round(obs.radius / 4) * 4);
  const key = `${obs.kind}-${obs.seed}-${qRadius}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const sprite =
    obs.kind === "rock"
      ? buildRockSprite(qRadius, obs.seed)
      : buildBushSprite(qRadius, obs.seed);
  spriteCache.set(key, sprite);
  return sprite;
}

export function createPondObstacles(
  width: number,
  height: number
): PondObstacle[] {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  const scale = isMobile ? 0.56 : 0.78;
  const minDim = Math.min(width, height);

  return FOLIAGE_LAYOUT.map((spec, idx) => ({
    id: spec.id,
    kind: spec.kind,
    nx: spec.nx,
    ny: spec.ny,
    rRatio: spec.rRatio,
    x: spec.nx * width,
    y: spec.ny * height,
    radius: Math.max(22, spec.rRatio * minDim * scale),
    seed: spec.seed,
    swayPhase: idx * 1.15,
  }));
}

export function resizePondObstacles(
  obstacles: PondObstacle[],
  width: number,
  height: number
) {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  const scale = isMobile ? 0.56 : 0.78;
  const minDim = Math.min(width, height);

  for (const obs of obstacles) {
    obs.x = obs.nx * width;
    obs.y = obs.ny * height;
    obs.radius = Math.max(22, obs.rRatio * minDim * scale);
  }
}

export function drawPondFoliage(
  ctx: CanvasRenderingContext2D,
  obstacles: PondObstacle[],
  nowSec: number
) {
  if (typeof document === "undefined") return;

  // Draw rocks first, then overhanging bushes above them
  for (const pass of ["rock", "bush"] as const) {
    for (const obs of obstacles) {
      if (obs.kind !== pass) continue;

      const swayX =
        obs.kind === "bush" ? Math.sin(nowSec * 0.75 + obs.swayPhase) * 2.5 : 0;
      const swayY =
        obs.kind === "bush"
          ? Math.cos(nowSec * 0.62 + obs.swayPhase) * 1.8
          : 0;
      const swayRot =
        obs.kind === "bush"
          ? Math.sin(nowSec * 0.68 + obs.swayPhase) * 0.018
          : 0;

      // 1. Cast shadow onto water / pond floor down-right
      ctx.save();
      const shadowOffsetX = obs.kind === "bush" ? 18 + swayX * 1.3 : 12;
      const shadowOffsetY = obs.kind === "bush" ? 22 + swayY * 1.3 : 15;
      const shR = obs.radius * 1.08;
      const sg = ctx.createRadialGradient(
        obs.x + shadowOffsetX,
        obs.y + shadowOffsetY,
        shR * 0.2,
        obs.x + shadowOffsetX,
        obs.y + shadowOffsetY,
        shR
      );
      sg.addColorStop(0, "rgba(1, 9, 11, 0.5)");
      sg.addColorStop(1, "rgba(1, 9, 11, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(
        obs.x + shadowOffsetX,
        obs.y + shadowOffsetY,
        shR,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      // 2. Cached high-detail ASCII rock or swaying bush sprite
      const sprite = getObstacleSprite(obs);
      ctx.save();
      ctx.translate(obs.x + swayX, obs.y + swayY);
      if (swayRot !== 0) ctx.rotate(swayRot);
      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
      ctx.restore();
    }
  }
}

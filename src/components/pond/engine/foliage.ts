import type { PondObstacle, PondObstacleVariant } from "@/types/pond";
import { FOLIAGE_LAYOUT, FOLIAGE_PALETTES, POND_CONFIG } from "../pondConfig";

const ROCK_GLYPHS = ["@", "#", "%", "=", "+", "*", ":", "."] as const;
const SLATE_GLYPHS = ["=", "-", "_", "#", ":", ".", "+", "="] as const;
const BUSH_GLYPHS = ["&", "*", "o", "#", "%", "+", ":", "."] as const;
const REED_GLYPHS = ["|", "/", "\\", ";", ":", "*", "'", "."] as const;

const spriteCache = new Map<string, HTMLCanvasElement>();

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
  const pal = FOLIAGE_PALETTES[variant];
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
      const edgeR = radius * (0.88 + seededNoise(a, seed));

      if (dist >= edgeR && dist <= edgeR + 6) {
        if ((Math.floor(gx) + Math.floor(gy) + seed) % 3 === 0) {
          ctx.globalAlpha = 0.44;
          ctx.fillStyle = pal.foam;
          ctx.fillText(dist < edgeR + 3 ? "~" : ":", gx, gy);
        }
        continue;
      }

      if (dist > edgeR) continue;

      const norm = dist / edgeR;
      const nx = dist > 0.01 ? (dx / dist) * norm : 0;
      const ny = dist > 0.01 ? (dy / dist) * norm : 0;
      const dotSun = nx * sunX + ny * sunY;

      const accentPatch =
        variant === "mossy"
          ? Math.sin(dx * 0.08 + seed) * Math.cos(dy * 0.08 - seed) > -0.05
          : Math.sin(dx * 0.09 + seed) * Math.cos(dy * 0.08 - seed) > 0.42;

      let fill: string;
      let ch: string;
      if (accentPatch && dotSun > -0.3) {
        fill = pal.accent;
        ch = variant === "mossy" ? "&" : glyphs[(Math.abs(Math.floor(gx + gy)) + seed) % 4];
      } else if (dotSun > 0.18 || norm < 0.3) {
        fill = pal.lit;
        ch = glyphs[(Math.abs(Math.floor(gx * 3 + gy)) + seed) % 4];
      } else if (dotSun > -0.28) {
        fill = pal.mid;
        ch = glyphs[3 + ((Math.abs(Math.floor(gx + gy * 2)) + seed) % 3)];
      } else {
        fill = pal.shade;
        ch = glyphs[5 + ((Math.abs(Math.floor(gx + gy)) + seed) % 3)];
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

function buildBushSprite(
  radius: number,
  seed: number,
  variant: Extract<PondObstacleVariant, "canopy" | "fern" | "reed" | "moss-shrub">
): HTMLCanvasElement {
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
  const pal = FOLIAGE_PALETTES[variant];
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

      for (const lobe of lobes) {
        const dx = gx - (cx + lobe.ox);
        const dy = gy - (cy + lobe.oy);
        const d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);

        let shapeFactor = 1;
        if (variant === "fern") {
          // Star-like feathery fronds
          shapeFactor = 0.7 + 0.32 * Math.abs(Math.cos(a * 4 + seed));
        } else if (variant === "reed") {
          // Spiky grass/reed tufts
          shapeFactor = 0.64 + 0.38 * Math.abs(Math.sin(a * 7 + seed));
        } else {
          shapeFactor = 0.9 + Math.sin(a * 4 + seed) * 0.1;
        }

        const r = lobe.lr * shapeFactor;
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

      const dotSun = bestDx * sunX + bestDy * sunY;
      const leafHash = Math.abs(Math.floor(gx * 7 + gy * 13 + seed)) % 12;

      if (minNorm > 0.85 && leafHash > 6) continue;

      let fill: string;
      let ch: string;

      if (variant === "moss-shrub" && leafHash === 11 && dotSun > 0) {
        fill = FOLIAGE_PALETTES["moss-shrub"].blossom;
        ch = minNorm < 0.5 ? "o" : "°";
      } else if (dotSun > 0.15 || minNorm < 0.34) {
        fill = pal.lit;
        ch =
          variant === "reed"
            ? REED_GLYPHS[leafHash % 4]
            : variant === "fern"
              ? Math.abs(Math.cos(angle)) > 0.5
                ? "~"
                : Math.sin(angle) * Math.cos(angle) > 0
                  ? "\\"
                  : "/"
              : BUSH_GLYPHS[leafHash % 4];
      } else if (dotSun > -0.3) {
        fill = pal.mid;
        ch =
          variant === "reed"
            ? REED_GLYPHS[2 + (leafHash % 4)]
            : BUSH_GLYPHS[2 + (leafHash % 4)];
      } else {
        fill = pal.shade;
        ch =
          variant === "reed"
            ? REED_GLYPHS[4 + (leafHash % 4)]
            : BUSH_GLYPHS[5 + (leafHash % 3)];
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
  const key = `${obs.kind}-${obs.variant}-${obs.seed}-${qRadius}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const sprite =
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
  return sprite;
}

export function createPondObstacles(
  width: number,
  height: number
): PondObstacle[] {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  const scale = isMobile ? 0.6 : 1.14;
  const minDim = Math.min(width, height);

  return FOLIAGE_LAYOUT.map((spec, idx) => ({
    id: spec.id,
    kind: spec.kind,
    variant: spec.variant,
    nx: spec.nx,
    ny: spec.ny,
    rRatio: spec.rRatio,
    x: spec.nx * width,
    y: spec.ny * height,
    radius: Math.max(20, spec.rRatio * minDim * scale),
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
  const scale = isMobile ? 0.6 : 1.14;
  const minDim = Math.min(width, height);

  for (const obs of obstacles) {
    obs.x = obs.nx * width;
    obs.y = obs.ny * height;
    obs.radius = Math.max(20, obs.rRatio * minDim * scale);
  }
}

export function drawPondFoliage(
  ctx: CanvasRenderingContext2D,
  obstacles: PondObstacle[],
  nowSec: number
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

      // Cast shadow onto water / pond floor down-right
      ctx.save();
      const shadowOffsetX = obs.kind === "bush" ? 20 + swayX * 1.3 : 14;
      const shadowOffsetY = obs.kind === "bush" ? 24 + swayY * 1.3 : 17;
      const shR = obs.radius * 1.12;
      const sg = ctx.createRadialGradient(
        obs.x + shadowOffsetX,
        obs.y + shadowOffsetY,
        shR * 0.2,
        obs.x + shadowOffsetX,
        obs.y + shadowOffsetY,
        shR
      );
      sg.addColorStop(0, "rgba(1, 9, 11, 0.54)");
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

      // Cached high-detail ASCII rock or swaying bush sprite
      const sprite = getObstacleSprite(obs);
      ctx.save();
      ctx.translate(obs.x + swayX, obs.y + swayY);
      if (swayRot !== 0) ctx.rotate(swayRot);
      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
      ctx.restore();
    }
  }
}

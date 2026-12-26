import type {
  KoiEntity,
  LilyPad,
  PondStateSnapshot,
  PondWaterPalette,
} from "@/types/pond";
import { KOI_PALETTES, POND_CONFIG } from "../pondConfig";
import type { PondWorld } from "./pond";

const CELL_GLYPHS = ["=", "-", "+", "/", "\\", "~", "o", "#"] as const;

function drawWater(
  ctx: CanvasRenderingContext2D,
  world: PondWorld,
  palette: PondWaterPalette,
  nowSec: number
) {
  const { width, height } = world;
  const grad = ctx.createRadialGradient(
    width * 0.56,
    height * 0.42,
    Math.min(width, height) * 0.06,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.85
  );
  grad.addColorStop(0, palette.center);
  grad.addColorStop(0.62, palette.deepTint);
  grad.addColorStop(1, palette.edge);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Dappled light patches
  for (const patch of world.patches) {
    const pGrad = ctx.createRadialGradient(
      patch.x,
      patch.y,
      0,
      patch.x,
      patch.y,
      patch.radius
    );
    pGrad.addColorStop(0, palette.dapple);
    pGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(patch.x, patch.y, patch.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sparse faint "~" specks
  if (!world.lowDetailMode) {
    ctx.font = "11px monospace";
    ctx.fillStyle = palette.speck;
    for (let i = 0; i < world.specks.length; i++) {
      const s = world.specks[i];
      const dx = Math.sin(nowSec * 0.4 + s.phase) * 6;
      ctx.fillText("~", s.x + dx, s.y);
    }
  }
}

function drawLilyPad(ctx: CanvasRenderingContext2D, pad: LilyPad) {
  const drawX = pad.x + Math.sin(pad.driftPhase) * 3;
  const drawY = pad.y + Math.cos(pad.driftPhase * 0.8) * 3;
  const notchHalf = 0.24;

  // Floor shadow
  ctx.save();
  ctx.translate(drawX + 8, drawY + 12);
  ctx.rotate(pad.rotation);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(
    0,
    0,
    pad.radius,
    pad.notchAngle + notchHalf,
    pad.notchAngle + Math.PI * 2 - notchHalf
  );
  ctx.closePath();
  ctx.fillStyle = "rgba(2, 10, 12, 0.36)";
  ctx.fill();
  ctx.restore();

  // Pad body
  ctx.save();
  ctx.translate(drawX, drawY);
  ctx.rotate(pad.rotation);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(
    0,
    0,
    pad.radius,
    pad.notchAngle + notchHalf,
    pad.notchAngle + Math.PI * 2 - notchHalf
  );
  ctx.closePath();

  ctx.fillStyle = pad.highlighted
    ? "rgba(134, 197, 158, 0.34)"
    : "rgba(122, 173, 142, 0.2)";
  ctx.fill();

  ctx.lineWidth = pad.highlighted ? 1.5 : 1;
  ctx.strokeStyle = pad.highlighted
    ? "rgba(16, 185, 129, 0.65)"
    : "rgba(166, 214, 183, 0.22)";
  ctx.stroke();

  // Radial veins
  ctx.strokeStyle = pad.highlighted
    ? "rgba(16, 185, 129, 0.28)"
    : "rgba(194, 232, 206, 0.12)";
  ctx.lineWidth = 0.8;
  for (let v = 0; v < 7; v++) {
    const a = pad.notchAngle + notchHalf + 0.35 + v * 0.78;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * pad.radius * 0.86, Math.sin(a) * pad.radius * 0.86);
    ctx.stroke();
  }

  ctx.restore();
}

function drawKoiMosaic(
  ctx: CanvasRenderingContext2D,
  koi: KoiEntity,
  snapshot: PondStateSnapshot
) {
  const palette = KOI_PALETTES[koi.pattern];
  const cell = POND_CONFIG.cellSize;
  const alpha = Math.max(0.28, 1 - koi.depth * 0.62);
  const scale = 1 - koi.depth * 0.24;

  // Pond floor shadow under koi
  ctx.save();
  ctx.globalAlpha = alpha * 0.32;
  ctx.fillStyle = "#020b0d";
  for (let s = 0; s < koi.segments.length; s++) {
    const seg = koi.segments[s];
    const t = s / (koi.segments.length - 1);
    const widthFactor = Math.sin(Math.pow(t, 0.65) * Math.PI);
    const r = Math.max(2, (3 + widthFactor * 9) * koi.size * scale);
    ctx.beginPath();
    ctx.arc(seg.x + 8, seg.y + 12, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pectoral fins & forked tail (translucent)
  const shoulder = koi.segments[2];
  const tail = koi.segments[koi.segments.length - 1];
  if (shoulder && tail) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = palette.fin;

    for (const side of [-1, 1]) {
      const finAngle = shoulder.angle + side * 1.15;
      ctx.beginPath();
      ctx.ellipse(
        shoulder.x + Math.cos(finAngle) * 11 * koi.size * scale,
        shoulder.y + Math.sin(finAngle) * 11 * koi.size * scale,
        8 * koi.size * scale,
        3.6 * koi.size * scale,
        finAngle,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Forked tail
    const tailAngle = tail.angle + Math.PI;
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(
      tail.x + Math.cos(tailAngle - 0.42) * 18 * koi.size * scale,
      tail.y + Math.sin(tailAngle - 0.42) * 18 * koi.size * scale
    );
    ctx.lineTo(
      tail.x + Math.cos(tailAngle) * 9 * koi.size * scale,
      tail.y + Math.sin(tailAngle) * 9 * koi.size * scale
    );
    ctx.lineTo(
      tail.x + Math.cos(tailAngle + 0.42) * 18 * koi.size * scale,
      tail.y + Math.sin(tailAngle + 0.42) * 18 * koi.size * scale
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Character-cell mosaic body
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `bold ${cell + 2}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let s = 0; s < koi.segments.length; s++) {
    const seg = koi.segments[s];
    const t = s / (koi.segments.length - 1);
    const widthFactor = Math.sin(Math.pow(t, 0.62) * Math.PI);
    const halfWidth = Math.max(1, Math.round(widthFactor * 2.4 * koi.size));
    const perpX = -Math.sin(seg.angle);
    const perpY = Math.cos(seg.angle);

    for (let w = -halfWidth; w <= halfWidth; w++) {
      const gx = Math.round((seg.x + perpX * w * cell * scale) / cell) * cell;
      const gy = Math.round((seg.y + perpY * w * cell * scale) / cell) * cell;

      // Deterministic koi spot pattern
      const spotSeed = (s * 7 + w * 13 + koi.id * 5) % 11;
      const color =
        spotSeed < 5
          ? palette.primary
          : spotSeed === 6 && (koi.pattern === "sanke" || koi.pattern === "showa")
            ? palette.patch
            : palette.secondary;

      const glyph = CELL_GLYPHS[(s + Math.abs(w) + koi.id) % CELL_GLYPHS.length];

      ctx.fillStyle = color;
      ctx.fillRect(gx - cell * 0.42, gy - cell * 0.42, cell * 0.84, cell * 0.84);
      ctx.fillStyle = "rgba(4, 14, 16, 0.42)";
      ctx.fillText(glyph, gx, gy);
    }
  }

  // Tiny eyes on head
  const head = koi.segments[0];
  const perpX = -Math.sin(head.angle);
  const perpY = Math.cos(head.angle);
  ctx.fillStyle = palette.eye;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      head.x + Math.cos(head.angle) * 2 + perpX * side * 4 * scale,
      head.y + Math.sin(head.angle) * 2 + perpY * side * 4 * scale,
      1.6,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Subtle mono tag on active project koi in Projects mood
  if (
    snapshot.mood === "projects" &&
    koi.tag &&
    koi.projectId === snapshot.activeProject
  ) {
    ctx.globalAlpha = 0.88;
    ctx.font = "10px monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#10b981";
    ctx.fillText(koi.tag, head.x + 14, head.y - 14);
  }

  ctx.restore();
}

export function renderPond(
  ctx: CanvasRenderingContext2D,
  world: PondWorld,
  snapshot: PondStateSnapshot,
  nowSec: number
) {
  const palette = POND_CONFIG.waterThemes[snapshot.waterTheme];
  drawWater(ctx, world, palette, nowSec);

  // Ripples beneath shallow layer
  for (const r of world.ripples) {
    if (!r.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.opacity);
    ctx.strokeStyle =
      r.accent === "emerald" ? "rgba(16, 185, 129, 0.85)" : "rgba(182, 236, 226, 0.65)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();

    if (r.radius > 16) {
      ctx.globalAlpha = Math.max(0, r.opacity * 0.45);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Food pellets
  for (const p of world.pellets) {
    if (!p.active) continue;
    const life = 1 - p.age / p.maxAge;
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, life);
    ctx.fillStyle = "#f4c07a";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * Math.max(0.5, life), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sort koi deepest-first so shallow koi swim over deeper ones
  const sortedKoi = [...world.kois].sort((a, b) => b.depth - a.depth);
  for (const koi of sortedKoi) {
    if (koi.depth > 0.4) drawKoiMosaic(ctx, koi, snapshot);
  }

  // Lily pads
  for (const pad of world.pads) {
    drawLilyPad(ctx, pad);
  }

  // Shallow koi pass near pads
  for (const koi of sortedKoi) {
    if (koi.depth <= 0.4) drawKoiMosaic(ctx, koi, snapshot);
  }
}

import type {
  KoiEntity,
  LilyPad,
  PondStateSnapshot,
  PondWaterPalette,
} from "@/types/pond";
import { KOI_PALETTES, POND_CONFIG } from "../pondConfig";
import type { PondWorld } from "./pond";

let cachedCausticTile: HTMLCanvasElement | null = null;

function getCausticTile(): HTMLCanvasElement {
  if (cachedCausticTile) return cachedCausticTile;
  const size = 256;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  if (octx) {
    octx.clearRect(0, 0, size, size);
    const loops = [
      [54, 64, 46],
      [148, 52, 54],
      [212, 146, 48],
      [96, 178, 58],
      [184, 214, 42],
      [34, 210, 38],
    ];
    for (const [x, y, r] of loops) {
      const g = octx.createRadialGradient(x, y, r * 0.2, x, y, r);
      g.addColorStop(0, "rgba(128, 240, 224, 0)");
      g.addColorStop(0.65, "rgba(128, 240, 224, 0.08)");
      g.addColorStop(0.85, "rgba(164, 248, 234, 0.14)");
      g.addColorStop(1, "rgba(128, 240, 224, 0)");
      octx.fillStyle = g;
      octx.beginPath();
      octx.arc(x, y, r, 0, Math.PI * 2);
      octx.fill();
    }
  }
  cachedCausticTile = off;
  return off;
}

function drawWater(
  ctx: CanvasRenderingContext2D,
  world: PondWorld,
  palette: PondWaterPalette,
  nowSec: number
) {
  const { width, height } = world;

  // 1. Deep teal radial gradient (lighter sunlit turquoise center-right)
  const grad = ctx.createRadialGradient(
    width * 0.68,
    height * 0.42,
    Math.min(width, height) * 0.05,
    width * 0.55,
    height * 0.48,
    Math.max(width, height) * 0.88
  );
  grad.addColorStop(0, palette.center);
  grad.addColorStop(0.55, palette.deepTint);
  grad.addColorStop(1, palette.edge);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Dappled light patches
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

  // 3. Cheap pre-rendered caustic tile drift
  if (!world.lowDetailMode && typeof document !== "undefined") {
    const tile = getCausticTile();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.55 * world.moodBrightness;
    const shiftX = (nowSec * 9) % 256;
    const shiftY = (nowSec * 6) % 256;
    ctx.translate(shiftX - 256, shiftY - 256);
    for (let x = 0; x < width + 512; x += 256) {
      for (let y = 0; y < height + 512; y += 256) {
        ctx.drawImage(tile, x, y);
      }
    }
    ctx.restore();
  }

  // 4. Tiny rising bubbles & sparse "~" specks
  if (!world.lowDetailMode) {
    ctx.save();
    for (const b of world.bubbles) {
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = "rgba(186, 240, 232, 0.55)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.font = "11px monospace";
    ctx.fillStyle = palette.speck;
    for (const s of world.specks) {
      const dx = Math.sin(nowSec * 0.45 + s.phase) * 7;
      ctx.fillText("~", s.x + dx, s.y);
    }
    ctx.restore();
  }

  // 5. Mood depth vignette (intro brightest, contact deepest)
  if (world.moodBrightness < 0.99) {
    ctx.save();
    ctx.fillStyle = `rgba(2, 10, 12, ${(1 - world.moodBrightness) * 0.55})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function drawLilyPad(
  ctx: CanvasRenderingContext2D,
  pad: LilyPad,
  nowSec: number
) {
  const bobScale = 1 + Math.sin(nowSec * 0.7 + pad.driftPhase) * 0.015;
  const r = pad.radius * bobScale;
  const drawX = pad.x + Math.sin(pad.driftPhase) * 3.5;
  const drawY = pad.y + Math.cos(pad.driftPhase * 0.8) * 3.5;
  const notchHalf = 0.22;

  const buildPadPath = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const startA = pad.notchAngle + notchHalf;
    const endA = pad.notchAngle + Math.PI * 2 - notchHalf;
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startA + (endA - startA) * t;
      const edgeRipple = 1 + Math.sin(a * 6 + pad.driftPhase * 0.2) * 0.025;
      ctx.lineTo(Math.cos(a) * r * edgeRipple, Math.sin(a) * r * edgeRipple);
    }
    ctx.closePath();
  };

  // Floor shadow
  ctx.save();
  ctx.translate(drawX + 12, drawY + 16);
  ctx.rotate(pad.rotation);
  buildPadPath();
  ctx.fillStyle = "rgba(1, 9, 11, 0.42)";
  ctx.fill();
  ctx.restore();

  // Pad body with pale-sage radial gradient
  ctx.save();
  ctx.translate(drawX, drawY);
  ctx.rotate(pad.rotation);
  buildPadPath();

  const grad = ctx.createRadialGradient(-r * 0.15, -r * 0.15, r * 0.08, 0, 0, r);
  if (pad.highlighted) {
    grad.addColorStop(0, "rgba(167, 224, 178, 0.56)");
    grad.addColorStop(0.65, "rgba(92, 168, 122, 0.42)");
    grad.addColorStop(1, "rgba(44, 108, 76, 0.36)");
  } else {
    grad.addColorStop(0, "rgba(154, 206, 164, 0.42)");
    grad.addColorStop(0.7, "rgba(82, 142, 104, 0.3)");
    grad.addColorStop(1, "rgba(42, 88, 64, 0.24)");
  }
  ctx.fillStyle = grad;
  ctx.fill();

  // Rim highlight
  ctx.lineWidth = pad.highlighted ? 1.8 : 1.1;
  ctx.strokeStyle = pad.highlighted
    ? "rgba(16, 185, 129, 0.78)"
    : "rgba(196, 236, 204, 0.3)";
  ctx.stroke();

  // Soft curved radial veins
  ctx.strokeStyle = pad.highlighted
    ? "rgba(210, 248, 220, 0.32)"
    : "rgba(214, 242, 220, 0.16)";
  ctx.lineWidth = 0.9;
  const startA = pad.notchAngle + notchHalf + 0.32;
  for (let v = 0; v < 7; v++) {
    const a = startA + v * 0.78;
    const midR = r * 0.48;
    const endR = r * 0.88;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
      Math.cos(a + 0.12) * midR,
      Math.sin(a + 0.12) * midR,
      Math.cos(a) * endR,
      Math.sin(a) * endR
    );
    ctx.stroke();
  }

  ctx.restore();
}

function getBodyWidthAt(t: number, maxHalfWidth: number): number {
  // Biological koi profile: broad rounded head/shoulders at ~30% length, slim peduncle
  if (t < 0.08) {
    return maxHalfWidth * (0.45 + (t / 0.08) * 0.4);
  }
  if (t < 0.32) {
    const k = (t - 0.08) / 0.24;
    return maxHalfWidth * (0.85 + Math.sin(k * Math.PI * 0.5) * 0.15);
  }
  const k = (t - 0.32) / 0.68;
  return maxHalfWidth * Math.max(0.11, Math.pow(1 - k, 1.35) * 0.92 + 0.08 * (1 - k));
}

const ASCII_DENSE = ["@", "#", "W", "M", "&", "8", "%"] as const;
const ASCII_MID = ["=", "+", "*", "o", "x", "~"] as const;
const ASCII_LIGHT = [":", "-", ".", "/", "\\", "~"] as const;

const visitedCells = new Set<number>();

function sampleSpineAt(
  koi: KoiEntity,
  u: number
): { x: number; y: number; angle: number } {
  const segs = koi.renderSegments;
  const maxIdx = segs.length - 1;
  const f = Math.max(0, Math.min(maxIdx, u * maxIdx));
  const i0 = Math.floor(f);
  const i1 = Math.min(maxIdx, i0 + 1);
  const frac = f - i0;
  const s0 = segs[i0];
  const s1 = segs[i1];
  return {
    x: s0.x + (s1.x - s0.x) * frac,
    y: s0.y + (s1.y - s0.y) * frac,
    angle: s0.angle + (s1.angle - s0.angle) * frac,
  };
}

function getPatchColor(
  koi: KoiEntity,
  u: number,
  vNorm: number
): { fill: string; glyphSet: readonly string[]; isPatch: boolean } {
  const palette = KOI_PALETTES[koi.pattern];

  // Smooth organic blotches in spine-local (u, vNorm) coordinates
  const wave1 =
    Math.sin(u * 10.5 + koi.id * 1.7 + vNorm * 2.1) +
    Math.cos(u * 5.2 - vNorm * 2.6 + koi.id);
  const wave2 =
    Math.cos(u * 14.0 - koi.id * 2.3 + vNorm * 3.0) +
    Math.sin(u * 7.5 + vNorm * 1.4);

  const isHeadCap = u < 0.16 && Math.abs(vNorm) < 0.72;
  const isPrimaryPatch = isHeadCap || wave1 > 0.35;
  const isSumiPatch =
    (koi.pattern === "sanke" || koi.pattern === "showa") &&
    wave2 > 1.05 &&
    u > 0.18 &&
    u < 0.85;

  if (isSumiPatch) {
    return { fill: palette.secondaryPatch, glyphSet: ASCII_DENSE, isPatch: true };
  }
  if (isPrimaryPatch) {
    return { fill: palette.primary, glyphSet: ASCII_DENSE, isPatch: true };
  }
  return { fill: palette.base, glyphSet: ASCII_MID, isPatch: false };
}

function drawAsciiKoi(
  ctx: CanvasRenderingContext2D,
  koi: KoiEntity,
  snapshot: PondStateSnapshot
) {
  const palette = KOI_PALETTES[koi.pattern];
  const scale = 1 - koi.depth * 0.24;
  const alpha = Math.max(0.34, 1 - koi.depth * 0.56);
  const cell = koi.depth > 0.45 ? 6 : 5;
  const maxHalfWidth = koi.length * POND_CONFIG.size.widthRatio * scale;

  const segs = koi.renderSegments;
  const head = segs[0];
  const shoulder = segs[4];
  const pelvic = segs[8];
  const tail = segs[segs.length - 1];

  // 1. Soft pond-floor shadow (subtle ASCII dots offset down-right)
  ctx.save();
  ctx.globalAlpha = alpha * 0.22;
  ctx.fillStyle = "#01090b";
  ctx.font = `${cell + 1}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 24; i++) {
    const u = i / 23;
    const pt = sampleSpineAt(koi, u);
    const hw = getBodyWidthAt(u, maxHalfWidth);
    const px = -Math.sin(pt.angle);
    const py = Math.cos(pt.angle);
    const sx = pt.x + 11 + koi.depth * 6;
    const sy = pt.y + 15 + koi.depth * 8;
    const steps = Math.max(1, Math.round(hw / (cell * 1.1)));
    for (let k = -steps; k <= steps; k++) {
      const gx = Math.round((sx + px * k * cell) / cell) * cell;
      const gy = Math.round((sy + py * k * cell) / cell) * cell;
      ctx.fillText(".", gx, gy);
    }
  }
  ctx.restore();

  // 2. High-detail ASCII side (pectoral) fins, pelvic fins & forked tail
  ctx.save();
  ctx.font = `${cell + 1}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const drawAsciiFin = (
    anchorX: number,
    anchorY: number,
    finAngle: number,
    span: number,
    side: -1 | 1
  ) => {
    const shoulderOffset = maxHalfWidth * 0.55;
    const baseX = anchorX - Math.sin(shoulder.angle) * side * shoulderOffset;
    const baseY = anchorY + Math.cos(shoulder.angle) * side * shoulderOffset;

    for (let r = cell; r <= span; r += cell) {
      const t = r / span;
      const spread = t * span * 0.48;
      for (let w = -spread; w <= spread * 0.7; w += cell) {
        const fx = baseX + Math.cos(finAngle) * r - Math.sin(finAngle) * w;
        const fy = baseY + Math.sin(finAngle) * r + Math.cos(finAngle) * w;
        const gx = Math.round(fx / cell) * cell;
        const gy = Math.round(fy / cell) * cell;

        ctx.fillStyle = palette.fin;
        ctx.globalAlpha = alpha * (0.28 * (1 - t * 0.45));
        ctx.fillRect(gx - cell * 0.46, gy - cell * 0.46, cell * 0.92, cell * 0.92);

        ctx.globalAlpha = alpha * (0.85 - t * 0.25);
        const ch = t > 0.72 ? "~" : side > 0 ? "/" : "\\";
        ctx.fillText(ch, gx, gy);
      }
    }
  };

  // Large pectoral (side) fins driven by independent left/right fin angles
  const pecSpan = koi.length * POND_CONFIG.biomechanics.pectoralFinLengthRatio * scale;
  drawAsciiFin(shoulder.x, shoulder.y, shoulder.angle - koi.leftFinAngle, pecSpan, -1);
  drawAsciiFin(shoulder.x, shoulder.y, shoulder.angle + koi.rightFinAngle, pecSpan, 1);

  // Smaller pelvic fins further back
  const pelSpan = koi.length * POND_CONFIG.biomechanics.pelvicFinLengthRatio * scale;
  drawAsciiFin(pelvic.x, pelvic.y, pelvic.angle - 1.25, pelSpan, -1);
  drawAsciiFin(pelvic.x, pelvic.y, pelvic.angle + 1.25, pelSpan, 1);

  // Forked ASCII tail driven by biomechanics tailAngleOffset
  const tailLen = koi.length * 0.19 * scale;
  const tailAngle = tail.angle + Math.PI + koi.tailAngleOffset;
  for (let r = cell; r <= tailLen; r += cell) {
    const t = r / tailLen;
    const forkHalf = t * tailLen * 0.54;
    for (let w = -forkHalf; w <= forkHalf; w += cell) {
      if (t > 0.42 && Math.abs(w) < (t - 0.42) * tailLen * 0.44) continue;
      const tx = tail.x + Math.cos(tailAngle) * r - Math.sin(tailAngle) * w;
      const ty = tail.y + Math.sin(tailAngle) * r + Math.cos(tailAngle) * w;
      const gx = Math.round(tx / cell) * cell;
      const gy = Math.round(ty / cell) * cell;

      ctx.fillStyle = palette.fin;
      ctx.globalAlpha = alpha * (0.26 * (1 - t * 0.4));
      ctx.fillRect(gx - cell * 0.46, gy - cell * 0.46, cell * 0.92, cell * 0.92);

      ctx.globalAlpha = alpha * (0.88 - t * 0.25);
      const ch = t > 0.75 ? "~" : Math.abs(w) > forkHalf * 0.5 ? "/" : "=";
      ctx.fillText(ch, gx, gy);
    }
  }
  ctx.restore();

  // 3. High-detail ASCII character-cell body
  visitedCells.clear();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `bold ${cell + 1}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const longSteps = Math.max(36, Math.round((koi.length * scale) / (cell * 0.85)));

  for (let i = 0; i <= longSteps; i++) {
    const u = i / longSteps;
    const pt = sampleSpineAt(koi, u);
    const hw = getBodyWidthAt(u, maxHalfWidth);
    const px = -Math.sin(pt.angle);
    const py = Math.cos(pt.angle);
    const latSteps = Math.max(1, Math.ceil(hw / (cell * 0.85)));

    for (let j = -latSteps; j <= latSteps; j++) {
      const dist = j * cell * 0.85;
      if (Math.abs(dist) > hw) continue;

      const gx = Math.round((pt.x + px * dist) / cell) * cell;
      const gy = Math.round((pt.y + py * dist) / cell) * cell;
      const key = (gx + 1024) * 8192 + (gy + 1024);
      if (visitedCells.has(key)) continue;
      visitedCells.add(key);

      const vNorm = hw > 0 ? dist / hw : 0;
      const edgeFactor = Math.abs(vNorm);
      const { fill, glyphSet, isPatch } = getPatchColor(koi, u, vNorm);

      // Subtle tinted cell backing so patches & silhouette read vividly over deep teal
      ctx.fillStyle = fill;
      ctx.globalAlpha = alpha * (edgeFactor > 0.82 ? 0.16 : 0.28);
      ctx.fillRect(gx - cell * 0.48, gy - cell * 0.48, cell * 0.96, cell * 0.96);

      // Choose ASCII character by dorsal density vs edge lightness
      let char: string;
      if (edgeFactor > 0.82) {
        char = ASCII_LIGHT[(i + Math.abs(j)) % ASCII_LIGHT.length];
      } else if (edgeFactor < 0.25 && u > 0.15 && u < 0.82) {
        char = ASCII_DENSE[(i + Math.abs(j) + koi.id) % ASCII_DENSE.length];
      } else {
        const pool = isPatch ? glyphSet : ASCII_MID;
        char = pool[(i * 3 + Math.abs(j) + koi.id) % pool.length];
      }

      ctx.globalAlpha = alpha * (edgeFactor > 0.85 ? 0.72 : 0.96);
      ctx.fillStyle = fill;
      ctx.fillText(char, gx, gy);
    }
  }

  // 4. Crisp eyes with specular highlight
  const eyeOffset = koi.length * 0.056 * scale;
  const eyeForward = koi.length * 0.014 * scale;
  const perpX = -Math.sin(head.angle);
  const perpY = Math.cos(head.angle);

  for (const side of [-1, 1]) {
    const ex =
      Math.round(
        (head.x + Math.cos(head.angle) * eyeForward + perpX * side * eyeOffset) /
          cell
      ) * cell;
    const ey =
      Math.round(
        (head.y + Math.sin(head.angle) * eyeForward + perpY * side * eyeOffset) /
          cell
      ) * cell;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = palette.eye;
    ctx.fillRect(ex - cell * 0.45, ey - cell * 0.45, cell * 0.9, cell * 0.9);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("o", ex, ey);
  }

  // 5. Subtle mono tag on active project koi in Projects mood
  if (
    snapshot.mood === "projects" &&
    koi.tag &&
    koi.projectId === snapshot.activeProject
  ) {
    ctx.globalAlpha = 0.92;
    ctx.font = "11px monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#10b981";
    ctx.fillText(koi.tag, head.x + 18, head.y - 18);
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

  // Ripples
  for (const r of world.ripples) {
    if (!r.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.opacity);
    ctx.strokeStyle =
      r.accent === "emerald"
        ? "rgba(16, 185, 129, 0.88)"
        : "rgba(190, 244, 236, 0.72)";
    ctx.lineWidth = 1.4;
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
    ctx.globalAlpha = Math.max(0.2, life);
    ctx.fillStyle = "#f5c27a";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * Math.max(0.5, life), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const sortedKoi = [...world.kois].sort((a, b) => b.depth - a.depth);
  for (const koi of sortedKoi) {
    if (koi.depth > 0.35) drawAsciiKoi(ctx, koi, snapshot);
  }

  for (const pad of world.pads) {
    drawLilyPad(ctx, pad, nowSec);
  }

  for (const koi of sortedKoi) {
    if (koi.depth <= 0.35) drawAsciiKoi(ctx, koi, snapshot);
  }
}

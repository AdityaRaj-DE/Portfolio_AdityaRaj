import type { PondWaterPalette } from "@/types/pond";
import type { PondWorld } from "./pond";

const FIELD_SIZE = 256;
let cachedFieldA: Float32Array | null = null;
let cachedFieldB: Float32Array | null = null;

/**
 * Builds a seamless 256x256 toroidal Voronoi-edge (F2 - F1) lookup table once.
 * Sampling two counter-drifting, rotated fields creates organic in-place morphing
 * water caustics without one-direction conveyor-belt scrolling.
 */
function buildVoronoiField(seedOffset: number): Float32Array {
  const field = new Float32Array(FIELD_SIZE * FIELD_SIZE);
  const gridN = 9;
  const cellW = FIELD_SIZE / gridN;
  const pts: Array<{ x: number; y: number }> = [];

  for (let gy = 0; gy < gridN; gy++) {
    for (let gx = 0; gx < gridN; gx++) {
      const seed = (gx * 73856093) ^ (gy * 19349663) ^ seedOffset;
      const rx = ((Math.sin(seed) * 43758.5453) % 1 + 1) % 1;
      const ry = ((Math.sin(seed + 17.3) * 28461.193) % 1 + 1) % 1;
      pts.push({
        x: (gx + 0.16 + rx * 0.68) * cellW,
        y: (gy + 0.16 + ry * 0.68) * cellW,
      });
    }
  }

  for (let y = 0; y < FIELD_SIZE; y++) {
    for (let x = 0; x < FIELD_SIZE; x++) {
      let d1 = 1e9;
      let d2 = 1e9;

      for (let i = 0; i < pts.length; i++) {
        let dx = Math.abs(x - pts[i].x);
        let dy = Math.abs(y - pts[i].y);
        if (dx > FIELD_SIZE * 0.5) dx = FIELD_SIZE - dx;
        if (dy > FIELD_SIZE * 0.5) dy = FIELD_SIZE - dy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }

      const edgeDist = d2 - d1;
      const raw = Math.max(0, 1 - edgeDist / 5.2);
      field[y * FIELD_SIZE + x] = Math.pow(raw, 2.0);
    }
  }

  return field;
}

function getFields(): { a: Float32Array; b: Float32Array } {
  if (!cachedFieldA) cachedFieldA = buildVoronoiField(17);
  if (!cachedFieldB) cachedFieldB = buildVoronoiField(97);
  return { a: cachedFieldA, b: cachedFieldB };
}

function sampleField(field: Float32Array, x: number, y: number): number {
  const xi = ((Math.floor(x) % FIELD_SIZE) + FIELD_SIZE) % FIELD_SIZE;
  const yi = ((Math.floor(y) % FIELD_SIZE) + FIELD_SIZE) % FIELD_SIZE;
  return field[yi * FIELD_SIZE + xi];
}

function cellHash(gx: number, gy: number): number {
  const n = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Renders the pond water environment:
 * 1. Deep-teal-to-sunlit-turquoise radial depth base + submerged stones
 * 2. Perimeter overhanging bank/canopy shadows
 * 3. High-detail ASCII interference caustic web (morphs & waves in place, zero conveyor-belt drift)
 * 4. In-place twinkling ASCII sun glints & rising bubbles
 */
export function drawPondWater(
  ctx: CanvasRenderingContext2D,
  world: PondWorld,
  palette: PondWaterPalette,
  nowSec: number
) {
  const { width, height } = world;
  const sunX = width * 0.64;
  const sunY = height * 0.44;
  const maxDim = Math.max(width, height);
  const minDim = Math.min(width, height);

  // 1. Deep teal -> sunlit turquoise radial depth base
  const grad = ctx.createRadialGradient(
    sunX,
    sunY,
    minDim * 0.04,
    width * 0.56,
    height * 0.48,
    maxDim * 0.9
  );
  grad.addColorStop(0, palette.center);
  grad.addColorStop(0.54, palette.deepTint);
  grad.addColorStop(1, palette.edge);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Submerged pond floor stones
  const stones = [
    [0.52, 0.24, 56],
    [0.58, 0.29, 38],
    [0.47, 0.3, 32],
    [0.78, 0.72, 64],
    [0.24, 0.68, 48],
  ];
  ctx.save();
  for (const [sx, sy, sr] of stones) {
    const x = sx * width;
    const y = sy * height;
    const sg = ctx.createRadialGradient(x, y, sr * 0.1, x, y, sr);
    sg.addColorStop(0, "rgba(14, 58, 54, 0.34)");
    sg.addColorStop(0.72, "rgba(8, 36, 36, 0.2)");
    sg.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(x, y, sr * 1.25, sr * 0.92, sx * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Soft dappled sunlight patches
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

  // 4. Perimeter canopy/bank shadows
  ctx.save();
  const shadowCorners: Array<[number, number, number]> = [
    [0.05, 0.1, 0.34],
    [0.96, 0.08, 0.3],
    [0.95, 0.92, 0.36],
    [0.06, 0.92, 0.32],
  ];
  for (const [cx, cy, rRatio] of shadowCorners) {
    const x = cx * width;
    const y = cy * height;
    const r = minDim * rRatio;
    const sh = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    sh.addColorStop(0, "rgba(2, 11, 13, 0.54)");
    sh.addColorStop(1, "rgba(2, 11, 13, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Fine, clustered ASCII interference caustic web + waving glints (scaled 25% finer)
  const { a: fieldA, b: fieldB } = getFields();
  const cell = world.lowDetailMode ? 11 : world.isMobile ? 8 : 6;
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);

  // Counter-rotating / counter-drifting coordinates so caustics morph in place
  const cosR = 0.848; // ~32 deg
  const sinR = 0.53;
  const driftA_x = nowSec * 4.5;
  const driftA_y = -nowSec * 3.6;
  const driftB_x = -nowSec * 4.0;
  const driftB_y = nowSec * 4.4;

  ctx.save();
  ctx.font = `${cell}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const brightThresh = 0.62;
  const midThresh = 0.38;
  const faintThresh = 0.25;

  for (let r = 0; r < rows; r++) {
    const py = r * cell + cell * 0.5;
    const waveX = Math.sin(nowSec * 0.85 + py * 0.022) * 8;

    for (let c = 0; c < cols; c++) {
      const px = c * cell + cell * 0.5;
      const waveY = Math.cos(nowSec * 0.72 + px * 0.018) * 7;

      // Sunlit clearing mask + organic cluster pockets + foliage shadow blocking
      const dSun = Math.hypot(px - sunX, py - sunY) / (maxDim * 0.72);
      const sunMask = Math.max(0.12, 1 - Math.pow(Math.min(1, dSun), 1.45) * 0.88);
      const clusterPocket =
        0.55 +
        0.45 *
          Math.sin(px * 0.0085 + nowSec * 0.15) *
          Math.cos(py * 0.0095 - nowSec * 0.12);
      if (clusterPocket < 0.28) continue;

      // Rocks & bushes block sunlight caustics and cast shadows onto the water
      let shadeFactor = 1;
      for (let oi = 0; oi < world.obstacles.length; oi++) {
        const obs = world.obstacles[oi];
        const sx = obs.x + (obs.kind === "bush" ? 18 : 12);
        const sy = obs.y + (obs.kind === "bush" ? 22 : 15);
        const dObs = Math.hypot(px - obs.x, py - obs.y);
        const dShadow = Math.hypot(px - sx, py - sy);
        if (dObs < obs.radius * 0.95) {
          shadeFactor = 0;
          break;
        }
        if (dShadow < obs.radius * 1.18) {
          const t = dShadow / (obs.radius * 1.18);
          shadeFactor = Math.min(shadeFactor, 0.14 + t * 0.86);
        }
      }
      if (shadeFactor <= 0.01) continue;

      // Sample Field A (scaled 1.3x finer with pond)
      const ax = (px + waveX) * 1.25 + driftA_x;
      const ay = (py + waveY) * 1.25 + driftA_y;
      const c1 = sampleField(fieldA, ax, ay);

      // Sample Field B (rotated & scaled differently, drifting opposite)
      const rx = (px * cosR - py * sinR) * 1.45 + waveY + driftB_x;
      const ry = (px * sinR + py * cosR) * 1.45 + waveX + driftB_y;
      const c2 = sampleField(fieldB, rx, ry);

      // Interference combination: tight bright clusters morphing in place
      const interference = Math.min(1, c1 * 0.5 + c2 * 0.5 + c1 * c2 * 1.7);
      const intensity =
        interference * sunMask * clusterPocket * shadeFactor * world.moodBrightness;

      const h = cellHash(c, r);

      if (intensity > brightThresh) {
        // Dark refractive trough / floor shadow offset down-right from bright caustic crest
        ctx.globalAlpha = Math.min(0.45, intensity * 0.42);
        ctx.fillStyle = "#01090b";
        ctx.fillText("·", px + 3, py + 4);

        ctx.globalAlpha = Math.min(0.88, intensity * 0.94);
        ctx.fillStyle = "rgba(164, 248, 234, 0.06)";
        ctx.fillRect(px - cell * 0.44, py - cell * 0.44, cell * 0.88, cell * 0.88);

        ctx.fillStyle = "#bcfbf0";
        const ch = intensity > 0.8 ? "+" : (c + r) % 2 === 0 ? "~" : "=";
        ctx.fillText(ch, px, py);
      } else if (intensity > midThresh) {
        ctx.globalAlpha = intensity * 0.72;
        ctx.fillStyle = "#6edbc8";
        const ch = h > 0.6 ? "~" : h > 0.3 ? "-" : ":";
        ctx.fillText(ch, px, py);
      } else if (intensity > faintThresh) {
        ctx.globalAlpha = intensity * 0.46;
        ctx.fillStyle = palette.speck;
        ctx.fillText(h > 0.5 ? "·" : ".", px, py);
      } else if (h < 0.016 && sunMask > 0.42 && shadeFactor > 0.65) {
        // Transient in-place twinkling specular sun glints WITH paired floor shadow
        const twinkle = 0.5 + 0.5 * Math.sin(nowSec * 1.6 + h * 320);
        if (twinkle > 0.72) {
          const sparkAlpha = (twinkle - 0.72) * 2.3 * sunMask * world.moodBrightness;
          ctx.globalAlpha = sparkAlpha * 0.52;
          ctx.fillStyle = "#01090b";
          ctx.fillText("·", px + 4, py + 5);

          ctx.globalAlpha = sparkAlpha;
          ctx.fillStyle = "#dcfef6";
          ctx.fillText(twinkle > 0.9 ? "*" : "+", px, py);
        }
      }
    }
  }

  // Rising bubbles
  for (const b of world.bubbles) {
    ctx.globalAlpha = b.alpha;
    ctx.fillStyle = "rgba(196, 248, 238, 0.65)";
    ctx.fillText(b.radius > 1.8 ? "o" : "°", b.x, b.y);
  }
  ctx.restore();

  // 6. Mood depth darkening (intro brightest, contact deepest)
  if (world.moodBrightness < 0.99) {
    ctx.save();
    ctx.fillStyle = `rgba(2, 10, 12, ${(1 - world.moodBrightness) * 0.55})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

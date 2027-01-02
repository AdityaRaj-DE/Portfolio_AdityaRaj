import type { PondLightingState } from "@/types/pond";
import { clamp, lerp } from "./math";
import type { PondWorld } from "./pond";

const FIELD_SIZE = 256;
let cachedFieldA: Float32Array | null = null;
let cachedFieldB: Float32Array | null = null;
let cachedFloorCanvas: HTMLCanvasElement | null = null;
let cachedFloorKey = "";
const FLOOR_SEED = Math.floor(100 + Math.random() * 9000);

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
    const gy0 = Math.floor((y / FIELD_SIZE) * gridN);
    for (let x = 0; x < FIELD_SIZE; x++) {
      const gx0 = Math.floor((x / FIELD_SIZE) * gridN);
      let d1 = 1e9;
      let d2 = 1e9;

      for (let oy = -1; oy <= 1; oy++) {
        const ngy = (gy0 + oy + gridN) % gridN;
        const rowOff = ngy * gridN;
        for (let ox = -1; ox <= 1; ox++) {
          const ngx = (gx0 + ox + gridN) % gridN;
          const pt = pts[rowOff + ngx];
          let dx = Math.abs(x - pt.x);
          let dy = Math.abs(y - pt.y);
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
      }

      const edgeDist = d2 - d1;
      const raw = Math.max(0, 1 - edgeDist / 5.2);
      field[y * FIELD_SIZE + x] = Math.pow(raw, 2.0);
    }
  }

  return field;
}

export function getVoronoiFields(): {
  a: Float32Array;
  b: Float32Array;
  size: number;
} {
  if (!cachedFieldA) cachedFieldA = buildVoronoiField(17);
  if (!cachedFieldB) cachedFieldB = buildVoronoiField(97);
  return { a: cachedFieldA, b: cachedFieldB, size: FIELD_SIZE };
}

function getFields(): { a: Float32Array; b: Float32Array } {
  return getVoronoiFields();
}

/**
 * Samples live water caustic intensity (0..1) at a viewport coordinate (px, py)
 * using the same counter-drifting Voronoi fields drawn on the pond surface.
 */
export function sampleWaterCausticLight(
  px: number,
  py: number,
  nowSec: number
): number {
  const { a: fieldA, b: fieldB } = getFields();
  const cosR = 0.848;
  const sinR = 0.53;
  const waveX = Math.sin(nowSec * 0.85 + py * 0.022) * 8;
  const waveY = Math.cos(nowSec * 0.72 + px * 0.018) * 7;

  const ax = (px + waveX) * 0.82 + nowSec * 4.5;
  const ay = (py + waveY) * 0.82 - nowSec * 3.6;

  const rx = px * cosR - py * sinR;
  const ry = px * sinR + py * cosR;
  const bx = rx * 0.76 - nowSec * 4.0 + 91;
  const by = ry * 0.76 + nowSec * 4.4 + 47;

  const vA = sampleField(fieldA, ax, ay);
  const vB = sampleField(fieldB, bx, by);
  const raw = clamp(vA * 0.56 + vB * 0.56 + Math.sqrt(vA * vB) * 0.45, 0, 1);
  return raw;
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

function hash2D(ix: number, iy: number, seed: number): number {
  let n =
    Math.imul(ix, 374761393) ^
    Math.imul(iy, 668265263) ^
    Math.imul(seed, 1442695041);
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
  return lerp(
    lerp(hash2D(ix, iy, seed), hash2D(ix + 1, iy, seed), ux),
    lerp(hash2D(ix, iy + 1, seed), hash2D(ix + 1, iy + 1, seed), ux),
    uy
  );
}

function fbm2D(x: number, y: number, seed: number): number {
  return (
    valueNoise2D(x, y, seed) * 0.6 +
    valueNoise2D(x * 2.1, y * 2.1, seed + 17) * 0.28 +
    valueNoise2D(x * 4.2, y * 4.2, seed + 41) * 0.12
  );
}

/**
 * Pre-renders the submerged pond floor (organic moss carpets + clustered river stones & pebbles)
 * onto an offscreen canvas so caustics and koi swim visibly above a deep, textured riverbed.
 */
export function getPondFloorCanvas(
  width: number,
  height: number
): HTMLCanvasElement {
  const key = `${Math.round(width / 40)}x${Math.round(height / 40)}`;
  if (cachedFloorCanvas && cachedFloorKey === key) return cachedFloorCanvas;

  const scale = 0.5;
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.floor(width * scale));
  off.height = Math.max(1, Math.floor(height * scale));
  const ctx = off.getContext("2d");
  if (!ctx) return off;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const isMobile = width < 768;
  const cell = 6;

  // 1. Organic underwater moss & algae carpets
  ctx.font = `${cell}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let y = cell * 0.5; y < height; y += cell) {
    for (let x = cell * 0.5; x < width; x += cell) {
      const m = fbm2D(x * 0.006, y * 0.006, FLOOR_SEED);
      if (m < 0.46) continue;

      const density = (m - 0.46) / 0.54;
      const micro = hash2D(Math.floor(x), Math.floor(y), FLOOR_SEED + 3);
      if (micro > 0.38 + density * 0.45) continue;

      const gVal = Math.round(lerp(66, 126, density));
      const bVal = Math.round(lerp(52, 82, density));
      ctx.globalAlpha = clamp(0.18 + density * 0.28, 0, 0.48);
      ctx.fillStyle = `rgb(24, ${gVal}, ${bVal})`;
      ctx.fillRect(x - cell * 0.45, y - cell * 0.45, cell * 0.9, cell * 0.9);
      ctx.fillStyle = `rgb(56, ${gVal + 32}, ${bVal + 18})`;
      ctx.fillText(micro > 0.62 ? "&" : micro > 0.35 ? ":" : ".", x, y);
    }
  }

  // 2. High-detail ASCII submerged river stones & pebbles (irregular faceted shapes, never plain ovals)
  const clusterCount = isMobile ? 7 : 12;
  const stones: Array<{ x: number; y: number; r: number; s: number }> = [];

  for (let c = 0; c < clusterCount; c++) {
    const cx = (0.1 + hash2D(c, 1, FLOOR_SEED) * 0.8) * width;
    const cy = (0.1 + hash2D(c, 2, FLOOR_SEED) * 0.8) * height;
    const count = 3 + Math.floor(hash2D(c, 3, FLOOR_SEED) * 5);

    for (let i = 0; i < count; i++) {
      const a = hash2D(c * 13 + i, 4, FLOOR_SEED) * Math.PI * 2;
      const dist = hash2D(c * 13 + i, 5, FLOOR_SEED) * (isMobile ? 48 : 74);
      const r =
        (isMobile ? 8 : 11) +
        Math.pow(hash2D(c * 13 + i, 6, FLOOR_SEED), 1.4) * (isMobile ? 18 : 28);
      stones.push({
        x: cx + Math.cos(a) * dist,
        y: cy + Math.sin(a) * dist,
        r,
        s: c * 31 + i + 17,
      });
    }
  }

  stones.sort((a, b) => b.r - a.r);

  const sCell = 4;
  const sunX = -0.65;
  const sunY = -0.75;
  const stoneGlyphs = ["%", "=", "+", "*", ":", "."] as const;

  ctx.font = `bold ${sCell + 1}px monospace`;
  for (const st of stones) {
    const mossyTone = st.s % 3 === 0;
    const pad = 8;
    const x0 = Math.max(0, Math.floor((st.x - st.r - pad) / sCell) * sCell);
    const x1 = Math.min(width, st.x + st.r + pad);
    const y0 = Math.max(0, Math.floor((st.y - st.r - pad) / sCell) * sCell);
    const y1 = Math.min(height, st.y + st.r + pad);

    // Shadow pass (offset down-right)
    for (let gy = y0 + sCell * 0.5; gy <= y1; gy += sCell) {
      for (let gx = x0 + sCell * 0.5; gx <= x1; gx += sCell) {
        const dx = gx - (st.x + 5);
        const dy = gy - (st.y + 6);
        const dist = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);
        const edgeR =
          st.r *
          (0.86 +
            Math.sin(a * 3 + st.s) * 0.12 +
            Math.cos(a * 5 - st.s * 0.7) * 0.08);
        if (dist <= edgeR) {
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = "#01090b";
          ctx.fillRect(gx - sCell * 0.48, gy - sCell * 0.48, sCell * 0.96, sCell * 0.96);
        }
      }
    }

    // Faceted ASCII stone body (submerged teal-moss mineral shading)
    for (let gy = y0 + sCell * 0.5; gy <= y1; gy += sCell) {
      for (let gx = x0 + sCell * 0.5; gx <= x1; gx += sCell) {
        const dx = gx - st.x;
        const dy = gy - st.y;
        const dist = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);
        const edgeR =
          st.r *
          (0.86 +
            Math.sin(a * 3 + st.s) * 0.12 +
            Math.cos(a * 5 - st.s * 0.7) * 0.08);
        if (dist > edgeR) continue;

        const norm = dist / edgeR;
        const nx = dist > 0.01 ? (dx / dist) * norm : 0;
        const ny = dist > 0.01 ? (dy / dist) * norm : 0;
        const dotSun = nx * sunX + ny * sunY;
        const mineral = fbm2D(dx * 0.09, dy * 0.09, st.s);
        const light = clamp(
          0.48 + dotSun * 0.42 + (1 - norm) * 0.18 + (mineral - 0.5) * 0.3,
          0,
          1
        );

        const rCol = Math.round(lerp(12, mossyTone ? 54 : 58, light));
        const gCol = Math.round(lerp(36, mossyTone ? 116 : 108, light));
        const bCol = Math.round(lerp(38, mossyTone ? 78 : 100, light));

        ctx.globalAlpha = 0.24 + light * 0.18;
        ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
        ctx.fillRect(gx - sCell * 0.48, gy - sCell * 0.48, sCell * 0.96, sCell * 0.96);

        ctx.globalAlpha = 0.42 + light * 0.36;
        ctx.fillStyle = `rgb(${rCol + 26}, ${gCol + 34}, ${bCol + 26})`;
        const gIdx = Math.min(
          stoneGlyphs.length - 1,
          Math.floor((1 - light) * (stoneGlyphs.length - 1))
        );
        ctx.fillText(stoneGlyphs[Math.max(0, gIdx)], gx, gy);
      }
    }
  }

  cachedFloorCanvas = off;
  cachedFloorKey = key;
  return off;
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
  lighting: PondLightingState,
  nowSec: number
) {
  const { palette } = lighting;
  const { width, height } = world;
  const z = world.cameraZoom || 1;
  const halfW = (width * 0.5) / z;
  const halfH = (height * 0.5) / z;
  const viewLeft = Math.min(0, world.cameraX - halfW - 24);
  const viewTop = Math.min(0, world.cameraY - halfH - 24);
  const viewRight = Math.max(width, world.cameraX + halfW + 24);
  const viewBottom = Math.max(height, world.cameraY + halfH + 24);

  const sunX = width * lighting.celestialNx;
  const sunY = height * lighting.celestialNy;
  const maxDim = Math.max(width, height);
  const minDim = Math.min(width, height);

  // 1. Deep teal -> sunlit turquoise radial depth base (covers overscanned zoomed view)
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
  ctx.fillRect(viewLeft, viewTop, viewRight - viewLeft, viewBottom - viewTop);

  // 2. Submerged mossy pond floor & clustered river stones/pebbles (mirrored seamlessly past edges)
  if (typeof document !== "undefined") {
    const floor = getPondFloorCanvas(width, height);
    const startTileX = Math.floor(viewLeft / width);
    const endTileX = Math.floor((viewRight - 1) / width);
    const startTileY = Math.floor(viewTop / height);
    const endTileY = Math.floor((viewBottom - 1) / height);

    for (let ty = startTileY; ty <= endTileY; ty++) {
      for (let tx = startTileX; tx <= endTileX; tx++) {
        const flipX = Math.abs(tx) % 2 === 1;
        const flipY = Math.abs(ty) % 2 === 1;
        if (!flipX && !flipY) {
          ctx.drawImage(floor, tx * width, ty * height, width, height);
        } else {
          ctx.save();
          ctx.translate(
            tx * width + (flipX ? width : 0),
            ty * height + (flipY ? height : 0)
          );
          ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
          ctx.drawImage(floor, 0, 0, width, height);
          ctx.restore();
        }
      }
    }
  }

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

  // 5. Fine, clustered ASCII interference caustic web + waving glints (covers zoomed view)
  const { a: fieldA, b: fieldB } = getFields();
  const cell = world.lowDetailMode ? 11 : world.isMobile ? 8 : 6;
  const colStart = Math.floor(viewLeft / cell);
  const colEnd = Math.ceil(viewRight / cell);
  const rowStart = Math.floor(viewTop / cell);
  const rowEnd = Math.ceil(viewBottom / cell);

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

  for (let r = rowStart; r < rowEnd; r++) {
    const py = r * cell + cell * 0.5;
    const waveX = Math.sin(nowSec * 0.85 + py * 0.022) * 8;

    for (let c = colStart; c < colEnd; c++) {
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

  // Sun / Moon water reflection on one side of the pond
  const moonStr = lighting.moonStrength;
  const reflR = minDim * (0.14 + (1 - moonStr) * 0.06);
  const reflGrad = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, reflR);
  if (moonStr > 0.5) {
    reflGrad.addColorStop(0, "rgba(219, 234, 254, 0.24)");
    reflGrad.addColorStop(0.45, "rgba(186, 214, 255, 0.09)");
    reflGrad.addColorStop(1, "rgba(186, 214, 255, 0)");
  } else {
    reflGrad.addColorStop(0, "rgba(255, 240, 198, 0.22)");
    reflGrad.addColorStop(0.45, "rgba(255, 224, 162, 0.08)");
    reflGrad.addColorStop(1, "rgba(255, 224, 162, 0)");
  }
  ctx.fillStyle = reflGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, reflR, 0, Math.PI * 2);
  ctx.fill();

  // Broken horizontal ASCII reflection column shimmering on the water
  ctx.save();
  ctx.font = "11px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = moonStr > 0.5 ? "#dbeafe" : "#fef0c7";
  for (let row = 0; row < 10; row++) {
    const ry = sunY - 12 + row * 12;
    const spread = (1 - row / 11) * (moonStr > 0.5 ? 28 : 42) + 12;
    const sway = Math.sin(nowSec * 1.1 + row * 0.85) * 6;
    const segs = 3 + (row % 3);
    for (let s = 0; s < segs; s++) {
      const frac = segs === 1 ? 0 : (s / (segs - 1)) * 2 - 1;
      const rx = sunX + frac * spread + sway;
      const shimmer = 0.45 + 0.55 * Math.sin(nowSec * 1.8 + row * 1.3 + s * 2.1);
      ctx.globalAlpha = (1 - row / 11) * (0.14 + shimmer * 0.24);
      ctx.fillText(row % 2 === 0 ? "~" : "-", rx, ry);
    }
  }
  ctx.restore();

  // Rising bubbles
  drawPondBubbles(ctx, world);
  ctx.restore();

  // 6. Mood depth darkening (intro brightest, contact deepest)
  if (world.moodBrightness < 0.99) {
    ctx.save();
    ctx.fillStyle = `rgba(2, 10, 12, ${(1 - world.moodBrightness) * 0.55})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

export function drawPondBubbles(
  ctx: CanvasRenderingContext2D,
  world: PondWorld
) {
  if (world.bubbles.length === 0) return;
  ctx.save();
  ctx.font = "11px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(196, 248, 238, 0.65)";
  for (const b of world.bubbles) {
    ctx.globalAlpha = b.alpha;
    ctx.fillText(b.radius > 1.8 ? "o" : "°", b.x, b.y);
  }
  ctx.restore();
}

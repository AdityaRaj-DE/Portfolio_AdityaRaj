import type {
  FoodPellet,
  KoiEntity,
  KoiPattern,
  KoiSegment,
  PondCurrent,
  PondTarget,
  RectBox,
} from "@/types/pond";
import { POND_CONFIG, PROJECT_KOI_META } from "../pondConfig";

const SEGMENT_COUNT = 16;

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function computeKoiLength(width: number, height: number): number {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  if (isMobile) {
    return Math.max(155, Math.min(205, Math.min(width, height) * 0.42));
  }
  return Math.max(
    POND_CONFIG.koiLengthMin,
    Math.min(POND_CONFIG.koiLengthMax, Math.min(width, height) * 0.34)
  );
}

export function createKoiList(
  count: number,
  width: number,
  height: number
): KoiEntity[] {
  const ambientPatterns: KoiPattern[] = ["kohaku", "sanke", "yamabuki"];
  const kois: KoiEntity[] = [];
  const baseLength = computeKoiLength(width, height);
  const isMobile = width < POND_CONFIG.mobileBreakpoint;

  // Bias initial spawn toward open-water right & center zones
  const spawnPositions: Array<[number, number, number]> = [
    [0.68, 0.32, 2.5],
    [0.78, 0.62, -2.2],
    [0.54, 0.74, -0.7],
    [0.82, 0.24, 2.9],
    [0.46, 0.22, 0.4],
  ];

  for (let i = 0; i < count; i++) {
    const meta = PROJECT_KOI_META[i];
    const pattern = meta
      ? meta.pattern
      : ambientPatterns[i % ambientPatterns.length];

    const [sx, sy, sa] = spawnPositions[i % spawnPositions.length];
    const startX = width * (isMobile ? 0.25 + (i * 0.16) % 0.55 : sx);
    const startY = height * (isMobile ? 0.22 + (i * 0.18) % 0.58 : sy);
    const length = baseLength * (0.9 + (i % 3) * 0.08);
    const segLen = length / (SEGMENT_COUNT - 1);

    const segments: KoiSegment[] = [];
    for (let s = 0; s < SEGMENT_COUNT; s++) {
      segments.push({
        x: startX - Math.cos(sa) * s * segLen,
        y: startY - Math.sin(sa) * s * segLen,
        angle: sa,
      });
    }

    kois.push({
      id: i,
      tag: meta?.tag,
      projectId: meta?.projectId,
      pattern,
      segments,
      vx: Math.cos(sa) * POND_CONFIG.baseSpeed,
      vy: Math.sin(sa) * POND_CONFIG.baseSpeed,
      angle: sa,
      speed: POND_CONFIG.baseSpeed,
      targetSpeed: POND_CONFIG.baseSpeed,
      depth: 0.08 + (i % 3) * 0.18,
      targetDepth: 0.08 + (i % 3) * 0.18,
      length,
      phase: i * 1.9,
      wanderAngle: sa,
      happyUntil: 0,
      startleUntil: 0,
    });
  }

  return kois;
}

export function stepKoi(
  koi: KoiEntity,
  allKoi: KoiEntity[],
  pellets: FoodPellet[],
  target: PondTarget | null,
  current: PondCurrent | null,
  avoidRects: RectBox[],
  width: number,
  height: number,
  dt: number,
  nowSec: number,
  calmness: number,
  onEatPellet: (pellet: FoodPellet) => void
) {
  const head = koi.segments[0];
  let desiredAngle = koi.angle;
  let seekingFood = false;
  const startled = koi.startleUntil > nowSec;

  // 1. Food seeking (nearest 2-3 koi react within ~300ms)
  let nearestPellet: FoodPellet | null = null;
  let nearestDist = 380;

  if (!startled) {
    for (let i = 0; i < pellets.length; i++) {
      const p = pellets[i];
      if (!p.active) continue;
      const d = Math.hypot(p.x - head.x, p.y - head.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearestPellet = p;
      }
    }
  }

  if (startled) {
    desiredAngle = koi.wanderAngle;
  } else if (nearestPellet) {
    seekingFood = true;
    desiredAngle = Math.atan2(
      nearestPellet.y - head.y,
      nearestPellet.x - head.x
    );
    if (nearestDist < 22) {
      onEatPellet(nearestPellet);
    }
  } else if (koi.happyUntil > nowSec) {
    desiredAngle = koi.angle + 1.85 * dt;
  } else if (
    target &&
    target.expiresAt > nowSec &&
    (target.koiId === undefined || target.koiId === koi.id)
  ) {
    const dx = target.x - head.x;
    const dy = target.y - head.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 95) {
      desiredAngle = Math.atan2(dy, dx);
    } else {
      desiredAngle = Math.atan2(dy, dx) + Math.PI * 0.48;
    }
  } else {
    koi.wanderAngle += Math.sin(nowSec * 0.75 + koi.id * 2.3) * 0.7 * dt;
    desiredAngle = koi.wanderAngle;
  }

  // 2. Soft separation from other koi
  let sepX = 0;
  let sepY = 0;
  for (let i = 0; i < allKoi.length; i++) {
    const other = allKoi[i];
    if (other.id === koi.id) continue;
    const oh = other.segments[0];
    const dx = head.x - oh.x;
    const dy = head.y - oh.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01 && dist < 96) {
      const push = (96 - dist) / 96;
      sepX += (dx / dist) * push;
      sepY += (dy / dist) * push;
    }
  }
  if (sepX !== 0 || sepY !== 0) {
    const sepAngle = Math.atan2(sepY, sepX);
    desiredAngle += normalizeAngle(sepAngle - desiredAngle) * 0.35;
  }

  // 3. Soft avoidance of interactive panels / nav / links (unless seeking food directly)
  if (!seekingFood && avoidRects.length > 0) {
    const pad = 26;
    for (let i = 0; i < avoidRects.length; i++) {
      const r = avoidRects[i];
      if (
        head.x > r.left - pad &&
        head.x < r.right + pad &&
        head.y > r.top - pad &&
        head.y < r.bottom + pad
      ) {
        const cx = (r.left + r.right) * 0.5;
        const cy = (r.top + r.bottom) * 0.5;
        const away = Math.atan2(head.y - cy, head.x - cx);
        desiredAngle += normalizeAngle(away - desiredAngle) * 0.45;
      }
    }
  }

  // 4. Smooth edge avoidance
  const margin = Math.min(width, height) * 0.12;
  if (
    head.x < margin ||
    head.x > width - margin ||
    head.y < margin ||
    head.y > height - margin
  ) {
    const centerAngle = Math.atan2(
      height * 0.5 - head.y,
      width * 0.55 - head.x
    );
    desiredAngle += normalizeAngle(centerAngle - desiredAngle) * 0.65;
  }

  // 5. Speed & gradual turn
  const speedBase = POND_CONFIG.baseSpeed * (1 - calmness * 0.42);
  koi.targetSpeed = startled
    ? speedBase * 2.25
    : seekingFood
      ? speedBase * POND_CONFIG.seekSpeedMultiplier
      : koi.happyUntil > nowSec
        ? speedBase * 1.4
        : speedBase;

  koi.speed = lerp(koi.speed, koi.targetSpeed, Math.min(1, dt * (startled ? 6 : 3.2)));
  koi.depth = lerp(koi.depth, koi.targetDepth, Math.min(1, dt * 1.5));

  const angleDiff = normalizeAngle(desiredAngle - koi.angle);
  const maxTurn = (startled ? 3.8 : seekingFood ? 2.9 : 1.45) * dt;
  const clampedTurn = Math.max(-maxTurn, Math.min(maxTurn, angleDiff));
  koi.angle = normalizeAngle(koi.angle + clampedTurn);

  // Move head (+ water current drift if active)
  let dx = Math.cos(koi.angle) * koi.speed * dt;
  let dy = Math.sin(koi.angle) * koi.speed * dt;
  if (current && current.expiresAt > nowSec) {
    dx += current.vx * dt;
    dy += current.vy * dt;
  }

  head.x = Math.max(-60, Math.min(width + 60, head.x + dx));
  head.y = Math.max(-60, Math.min(height + 60, head.y + dy));
  head.angle = koi.angle;

  // 6. Smooth spine chain with tail sweep proportional to speed & turn
  const turnEnergy = Math.min(1.5, Math.abs(angleDiff) * 0.8);
  koi.phase +=
    dt * (2.6 + (koi.speed / POND_CONFIG.baseSpeed) * 2.4 + turnEnergy * 2.0);
  const segLen = koi.length / (SEGMENT_COUNT - 1);

  for (let s = 1; s < SEGMENT_COUNT; s++) {
    const prev = koi.segments[s - 1];
    const curr = koi.segments[s];
    const segAngle = Math.atan2(prev.y - curr.y, prev.x - curr.x);
    const tailFactor = Math.pow(s / (SEGMENT_COUNT - 1), 1.4);
    const waveAmp = tailFactor * (0.065 + turnEnergy * 0.04);
    const wave = Math.sin(koi.phase - s * 0.45) * waveAmp;
    const finalAngle = segAngle + wave;

    curr.x = prev.x - Math.cos(finalAngle) * segLen;
    curr.y = prev.y - Math.sin(finalAngle) * segLen;
    curr.angle = finalAngle;
  }
}

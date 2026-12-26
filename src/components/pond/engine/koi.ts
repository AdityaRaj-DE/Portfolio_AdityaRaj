import type {
  FoodPellet,
  KoiEntity,
  KoiPattern,
  KoiSegment,
  PondTarget,
} from "@/types/pond";
import { POND_CONFIG, PROJECT_KOI_META } from "../pondConfig";

const SEGMENT_COUNT = 12;

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function createKoiList(
  count: number,
  width: number,
  height: number
): KoiEntity[] {
  const ambientPatterns: KoiPattern[] = ["kohaku", "sanke", "yamabuki"];
  const kois: KoiEntity[] = [];

  for (let i = 0; i < count; i++) {
    const meta = PROJECT_KOI_META[i];
    const pattern = meta
      ? meta.pattern
      : ambientPatterns[i % ambientPatterns.length];

    const startX = width * (0.18 + ((i * 0.19) % 0.68));
    const startY = height * (0.2 + ((i * 0.23) % 0.65));
    const startAngle = (i * 1.37) % (Math.PI * 2);
    const size = meta ? 1.04 : 0.86 + (i % 3) * 0.08;
    const segLen = 9 * size;

    const segments: KoiSegment[] = [];
    for (let s = 0; s < SEGMENT_COUNT; s++) {
      segments.push({
        x: startX - Math.cos(startAngle) * s * segLen,
        y: startY - Math.sin(startAngle) * s * segLen,
        angle: startAngle,
      });
    }

    kois.push({
      id: i,
      tag: meta?.tag,
      projectId: meta?.projectId,
      pattern,
      segments,
      vx: Math.cos(startAngle) * POND_CONFIG.baseSpeed,
      vy: Math.sin(startAngle) * POND_CONFIG.baseSpeed,
      angle: startAngle,
      speed: POND_CONFIG.baseSpeed,
      targetSpeed: POND_CONFIG.baseSpeed,
      depth: 0.18 + (i % 3) * 0.22,
      targetDepth: 0.18 + (i % 3) * 0.22,
      size,
      phase: i * 1.7,
      wanderAngle: startAngle,
      happyUntil: 0,
    });
  }

  return kois;
}

export function stepKoi(
  koi: KoiEntity,
  allKoi: KoiEntity[],
  pellets: FoodPellet[],
  target: PondTarget | null,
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

  // 1. Check nearest active food pellet
  let nearestPellet: FoodPellet | null = null;
  let nearestDist = 260;

  for (let i = 0; i < pellets.length; i++) {
    const p = pellets[i];
    if (!p.active) continue;
    const d = Math.hypot(p.x - head.x, p.y - head.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearestPellet = p;
    }
  }

  if (nearestPellet) {
    seekingFood = true;
    desiredAngle = Math.atan2(
      nearestPellet.y - head.y,
      nearestPellet.x - head.x
    );
    if (nearestDist < 16) {
      onEatPellet(nearestPellet);
    }
  } else if (koi.happyUntil > nowSec) {
    // Subtle happy circle on simulation completion
    desiredAngle = koi.angle + 1.8 * dt;
  } else if (
    target &&
    target.expiresAt > nowSec &&
    (target.koiId === undefined || target.koiId === koi.id)
  ) {
    const dx = target.x - head.x;
    const dy = target.y - head.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 75) {
      desiredAngle = Math.atan2(dy, dx);
    } else {
      // Gentle orbit around attraction point
      desiredAngle = Math.atan2(dy, dx) + Math.PI * 0.48;
    }
  } else {
    // Smooth wander
    koi.wanderAngle += (Math.sin(nowSec * 0.9 + koi.id * 2.1) * 0.75) * dt;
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
    if (dist > 0.01 && dist < 68) {
      const push = (68 - dist) / 68;
      sepX += (dx / dist) * push;
      sepY += (dy / dist) * push;
    }
  }

  if (sepX !== 0 || sepY !== 0) {
    const sepAngle = Math.atan2(sepY, sepX);
    const diff = normalizeAngle(sepAngle - desiredAngle);
    desiredAngle += diff * 0.35;
  }

  // 3. Smooth edge avoidance
  const margin = Math.min(width, height) * 0.12;
  let edgeX = 0;
  let edgeY = 0;
  if (head.x < margin) edgeX = 1;
  else if (head.x > width - margin) edgeX = -1;
  if (head.y < margin) edgeY = 1;
  else if (head.y > height - margin) edgeY = -1;

  if (edgeX !== 0 || edgeY !== 0) {
    const centerAngle = Math.atan2(
      height * 0.5 - head.y,
      width * 0.5 - head.x
    );
    const diff = normalizeAngle(centerAngle - desiredAngle);
    desiredAngle += diff * 0.65;
  }

  // 4. Turn rate & speed smoothing
  const speedBase = POND_CONFIG.baseSpeed * (1 - calmness * 0.42);
  koi.targetSpeed = seekingFood
    ? speedBase * POND_CONFIG.seekSpeedMultiplier
    : koi.happyUntil > nowSec
      ? speedBase * 1.35
      : speedBase;

  koi.speed = lerp(koi.speed, koi.targetSpeed, Math.min(1, dt * 3));
  koi.depth = lerp(koi.depth, koi.targetDepth, Math.min(1, dt * 1.5));

  const angleDiff = normalizeAngle(desiredAngle - koi.angle);
  const maxTurn = (seekingFood ? 2.6 : 1.55) * dt;
  const clampedTurn = Math.max(-maxTurn, Math.min(maxTurn, angleDiff));
  koi.angle = normalizeAngle(koi.angle + clampedTurn);

  // Move head
  head.x += Math.cos(koi.angle) * koi.speed * dt;
  head.y += Math.sin(koi.angle) * koi.speed * dt;
  head.angle = koi.angle;

  // Keep inside bounds softly on resize
  head.x = Math.max(-40, Math.min(width + 40, head.x));
  head.y = Math.max(-40, Math.min(height + 40, head.y));

  // 5. Spine chain following with subtle swim undulation
  koi.phase += dt * (2.6 + (koi.speed / POND_CONFIG.baseSpeed) * 2.4);
  const segLen = 9 * koi.size;

  for (let s = 1; s < koi.segments.length; s++) {
    const prev = koi.segments[s - 1];
    const curr = koi.segments[s];
    const dx = prev.x - curr.x;
    const dy = prev.y - curr.y;
    const segAngle = Math.atan2(dy, dx);

    const waveAmp = (s / koi.segments.length) * 0.08;
    const wave = Math.sin(koi.phase - s * 0.55) * waveAmp;
    const finalAngle = segAngle + wave;

    curr.x = prev.x - Math.cos(finalAngle) * segLen;
    curr.y = prev.y - Math.sin(finalAngle) * segLen;
    curr.angle = finalAngle;
  }
}

import type {
  FoodPellet,
  KoiEntity,
  KoiPattern,
  KoiSegment,
  KoiTurnStyle,
  PondCurrent,
  PondTarget,
  RectBox,
} from "@/types/pond";
import { POND_CONFIG, PROJECT_KOI_META } from "../pondConfig";
import {
  updateAnatomicalSpine,
  updateBurstAndCoast,
  updateTurningAndFins,
} from "./biomechanics";
import { clamp, lerp, normalizeAngle, randomInRange } from "./math";
import {
  computeBoundaryAvoidance,
  computePanelAvoidance,
  computeScopedTargetAngle,
  computeSpatialSeparation,
  findNearestPellet,
  updateKoiMotionPhase,
} from "./steering";

const SEGMENT_COUNT = 16;

export function computeKoiLength(
  width: number,
  height: number,
  sizeFactor = 1
): number {
  const { size, mobileBreakpoint } = POND_CONFIG;
  const isMobile = width < mobileBreakpoint;
  const base = isMobile
    ? clamp(
        Math.min(width, height) * size.mobileViewportRatio,
        size.mobileLengthRange.min,
        size.mobileLengthRange.max
      )
    : clamp(
        Math.min(width, height) * size.desktopViewportRatio,
        size.desktopLengthRange.min,
        size.desktopLengthRange.max
      );

  return base * sizeFactor;
}

export function createKoiList(
  count: number,
  width: number,
  height: number
): KoiEntity[] {
  const ambientPatterns: KoiPattern[] = ["kohaku", "sanke", "yamabuki"];
  const turnStyles: KoiTurnStyle[] = ["subtle-arc", "balanced", "snappy"];
  const kois: KoiEntity[] = [];
  const isMobile = width < POND_CONFIG.mobileBreakpoint;

  const spawnZones: Array<[number, number, number]> = [
    [0.74, 0.24, 2.6],
    [0.84, 0.68, -2.3],
    [0.54, 0.78, -0.5],
    [0.32, 0.24, 0.45],
    [0.58, 0.44, 1.9],
  ];

  for (let i = 0; i < count; i++) {
    const meta = PROJECT_KOI_META[i];
    const pattern = meta
      ? meta.pattern
      : ambientPatterns[i % ambientPatterns.length];

    const [sx, sy, sa] = spawnZones[i % spawnZones.length];
    const startX = width * (isMobile ? 0.22 + ((i * 0.18) % 0.6) : sx);
    const startY = height * (isMobile ? 0.2 + ((i * 0.2) % 0.62) : sy);

    const sizeFactor = randomInRange(POND_CONFIG.size.individualScaleRange);
    const length = computeKoiLength(width, height, sizeFactor);
    const segLen = length / (SEGMENT_COUNT - 1);

    const segments: KoiSegment[] = [];
    for (let s = 0; s < SEGMENT_COUNT; s++) {
      segments.push({
        x: startX - Math.cos(sa) * s * segLen,
        y: startY - Math.sin(sa) * s * segLen,
        angle: sa,
      });
    }

    const initialSpeedFactor = randomInRange(POND_CONFIG.movement.glideSpeedRange);

    kois.push({
      id: i,
      tag: meta?.tag,
      projectId: meta?.projectId,
      pattern,
      segments,
      vx: Math.cos(sa) * POND_CONFIG.movement.baseSpeed * initialSpeedFactor,
      vy: Math.sin(sa) * POND_CONFIG.movement.baseSpeed * initialSpeedFactor,
      angle: sa,
      speed: POND_CONFIG.movement.baseSpeed * initialSpeedFactor,
      targetSpeed: POND_CONFIG.movement.baseSpeed * initialSpeedFactor,
      depth: 0.08 + (i % 3) * 0.18,
      targetDepth: 0.08 + (i % 3) * 0.18,
      length,
      sizeFactor,
      phase: i * 1.9,
      motionPhase: "glide",
      phaseEndsAt: randomInRange(POND_CONFIG.movement.glideDurationRange),
      cruiseSpeedFactor: initialSpeedFactor,
      turnRate: (Math.random() * 2 - 1) * POND_CONFIG.movement.glideDriftRateMax,
      turnStyle: turnStyles[i % turnStyles.length],
      swimEnergy: 0.12,
      nextKickAt: randomInRange(POND_CONFIG.biomechanics.kickIntervalRange),
      kickEndsAt: 0,
      turnCurvature: 0,
      snappyTurnUntil: 0,
      leftFinAngle: 1.12,
      rightFinAngle: 1.12,
      tailAngleOffset: 0,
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
  const { movement } = POND_CONFIG;
  const head = koi.segments[0];
  const startled = koi.startleUntil > nowSec;

  // 1. Primary steering intent
  let desiredAngle = koi.angle;
  let seekingFood = false;

  if (startled) {
    desiredAngle = koi.angle + koi.turnRate * dt;
  } else {
    const foodMatch = findNearestPellet(koi, pellets);
    if (foodMatch) {
      seekingFood = true;
      desiredAngle = Math.atan2(
        foodMatch.pellet.y - head.y,
        foodMatch.pellet.x - head.x
      );
      if (foodMatch.dist < 22) {
        onEatPellet(foodMatch.pellet);
      }
    } else if (koi.happyUntil > nowSec) {
      desiredAngle = koi.angle + 1.85 * dt;
    } else {
      const targetAngle = computeScopedTargetAngle(koi, allKoi, target, nowSec);
      desiredAngle =
        targetAngle !== null
          ? targetAngle
          : updateKoiMotionPhase(koi, nowSec, dt);
    }
  }

  // 2. Spatial awareness, panel avoidance, and boundary banking
  desiredAngle = computeSpatialSeparation(koi, allKoi, desiredAngle);
  if (!seekingFood) {
    desiredAngle = computePanelAvoidance(koi, avoidRects, desiredAngle);
  }
  desiredAngle = computeBoundaryAvoidance(koi, width, height, desiredAngle);

  // 3. Burst-and-coast propulsion & subtle/snappy turning + side fins
  updateBurstAndCoast(koi, seekingFood, startled, dt, nowSec);
  const angleDiff = normalizeAngle(desiredAngle - koi.angle);
  updateTurningAndFins(koi, angleDiff, startled, seekingFood, dt, nowSec);

  // 4. Speed responds to swimEnergy bursts and calmness
  const speedBase =
    movement.baseSpeed * (1 - calmness * movement.contactCalmFactor);
  const burstBoost = 1 + koi.swimEnergy * 0.45;

  koi.targetSpeed = startled
    ? speedBase * movement.startleSpeedMultiplier
    : seekingFood
      ? speedBase * movement.seekSpeedMultiplier
      : koi.happyUntil > nowSec
        ? speedBase * 1.4
        : speedBase * koi.cruiseSpeedFactor * burstBoost;

  koi.speed = lerp(
    koi.speed,
    koi.targetSpeed,
    Math.min(1, dt * (startled ? 6.5 : 3.2))
  );
  koi.depth = lerp(koi.depth, koi.targetDepth, Math.min(1, dt * 1.5));

  // Move head (+ water current drift if active)
  let dx = Math.cos(koi.angle) * koi.speed * dt;
  let dy = Math.sin(koi.angle) * koi.speed * dt;
  if (current && current.expiresAt > nowSec) {
    dx += current.vx * dt;
    dy += current.vy * dt;
  }

  head.x = clamp(head.x + dx, -60, width + 60);
  head.y = clamp(head.y + dy, -60, height + 60);
  head.angle = koi.angle;

  // 5. 3-Zone anatomical spine rig (rigid torso + flexible tail)
  updateAnatomicalSpine(koi, dt);
}

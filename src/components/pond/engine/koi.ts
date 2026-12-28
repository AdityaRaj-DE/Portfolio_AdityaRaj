import type {
  FoodPellet,
  KoiEntity,
  KoiPattern,
  KoiSegment,
  KoiTurnStyle,
  PondCurrent,
  PondObstacle,
  PondTarget,
  RectBox,
} from "@/types/pond";
import { POND_CONFIG, PROJECT_KOI_META } from "../pondConfig";
import {
  buildRenderSpine,
  integrateFishSpeed,
  solveFollowTheLeaderSpine,
  updateBurstAndCoast,
  updateTurningAndFins,
} from "./biomechanics";
import { clamp, lerp, normalizeAngle, randomInRange } from "./math";
import {
  computeBoundaryAvoidance,
  computeObstacleAvoidance,
  computePanelAvoidance,
  computeScopedTargetAngle,
  computeSpatialSeparation,
  findNearestPellet,
  resolveObstacleCollisions,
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
  height: number,
  obstacles: PondObstacle[] = []
): KoiEntity[] {
  const ambientPatterns: KoiPattern[] = ["kohaku", "sanke", "yamabuki"];
  const turnStyles: KoiTurnStyle[] = ["subtle-arc", "balanced", "snappy"];
  const kois: KoiEntity[] = [];

  for (let i = 0; i < count; i++) {
    const meta = PROJECT_KOI_META[i];
    const pattern = meta
      ? meta.pattern
      : ambientPatterns[i % ambientPatterns.length];

    // Random spawn position in open water away from other koi and rocks/bushes
    let startX = width * (0.2 + Math.random() * 0.6);
    let startY = height * (0.2 + Math.random() * 0.6);
    for (let attempt = 0; attempt < 14; attempt++) {
      const tooCloseToKoi = kois.some(
        (other) =>
          Math.hypot(other.segments[0].x - startX, other.segments[0].y - startY) <
          120
      );
      const insideObstacle = obstacles.some(
        (obs) => Math.hypot(obs.x - startX, obs.y - startY) < obs.radius + 32
      );
      if (!tooCloseToKoi && !insideObstacle) break;
      startX = width * (0.2 + Math.random() * 0.6);
      startY = height * (0.2 + Math.random() * 0.6);
    }
    const sa = Math.random() * Math.PI * 2;

    const sizeFactor = randomInRange(POND_CONFIG.size.individualScaleRange);
    const length = computeKoiLength(width, height, sizeFactor);
    const segLen = length / (SEGMENT_COUNT - 1);

    const segments: KoiSegment[] = [];
    const renderSegments: KoiSegment[] = [];
    for (let s = 0; s < SEGMENT_COUNT; s++) {
      const seg = {
        x: startX - Math.cos(sa) * s * segLen,
        y: startY - Math.sin(sa) * s * segLen,
        angle: sa,
      };
      segments.push(seg);
      renderSegments.push({ ...seg });
    }

    const initialSpeedFactor = randomInRange(POND_CONFIG.movement.glideSpeedRange);
    // Randomize depth so some koi swim near the surface and some deeper
    const baseDepth =
      i === 0
        ? 0.05 + Math.random() * 0.1
        : i === count - 1
          ? 0.52 + Math.random() * 0.2
          : 0.06 + Math.random() * 0.64;

    kois.push({
      id: i,
      tag: meta?.tag,
      projectId: meta?.projectId,
      pattern,
      segments,
      renderSegments,
      vx: Math.cos(sa) * POND_CONFIG.movement.baseSpeed * initialSpeedFactor,
      vy: Math.sin(sa) * POND_CONFIG.movement.baseSpeed * initialSpeedFactor,
      angle: sa,
      speed: POND_CONFIG.movement.baseSpeed * initialSpeedFactor,
      targetSpeed: POND_CONFIG.movement.baseSpeed * initialSpeedFactor,
      depth: baseDepth,
      targetDepth: baseDepth,
      baseDepth,
      length,
      sizeFactor,
      phase: i * 1.9,
      motionPhase: "glide",
      phaseEndsAt: randomInRange(POND_CONFIG.movement.glideDurationRange),
      cruiseSpeedFactor: initialSpeedFactor,
      turnRate: (Math.random() * 2 - 1) * POND_CONFIG.movement.glideDriftRateMax,
      turnStyle: turnStyles[i % turnStyles.length],
      beat: 0.5,
      kick: 0,
      flee: 0,
      fleeAngle: sa,
      swimEnergy: 0.25,
      nextKickAt: randomInRange(POND_CONFIG.biomechanics.kickIntervalRange),
      kickEndsAt: 0,
      turnCurvature: 0,
      snappyTurnUntil: 0,
      leftFinAngle: 1.12,
      rightFinAngle: 1.12,
      tailAngleOffset: 0,
      happyUntil: 0,
      startleUntil: 0,
      blockedTime: 0,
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
  obstacles: PondObstacle[],
  width: number,
  height: number,
  dt: number,
  nowSec: number,
  calmness: number,
  onEatPellet: (pellet: FoodPellet) => void
) {
  const head = koi.segments[0];
  const startled = koi.startleUntil > nowSec || koi.flee > 0.1;

  // 1. Primary steering intent (only steer toward fleeAngle during initial 0.45s dart,
  //    then let normal obstacle/boundary steering guide the fish smoothly into open water)
  let desiredAngle = koi.angle;
  let seekingFood = false;

  if (koi.flee > 0.72) {
    desiredAngle = koi.fleeAngle;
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

  // 2. Spatial awareness, rock/bush wall avoidance, panel avoidance, and boundary banking
  desiredAngle = computeSpatialSeparation(koi, allKoi, desiredAngle);
  const obstacleAvoid = computeObstacleAvoidance(koi, obstacles, desiredAngle);
  desiredAngle = obstacleAvoid.angle;
  if (!seekingFood) {
    desiredAngle = computePanelAvoidance(koi, avoidRects, desiredAngle);
  }
  desiredAngle = computeBoundaryAvoidance(koi, width, height, desiredAngle);

  // 3. Coupled beat/kick propulsion, turning & inverse side-fin sculling
  updateBurstAndCoast(koi, seekingFood, startled, dt, nowSec);
  const angleDiff = normalizeAngle(desiredAngle - koi.angle);
  updateTurningAndFins(
    koi,
    angleDiff,
    startled,
    seekingFood,
    dt,
    nowSec,
    obstacleAvoid.urgency
  );

  // 4. Thrust-driven speed integration & surface-rise when eating
  integrateFishSpeed(koi, seekingFood, startled, calmness, dt);
  const desiredDepth = seekingFood ? 0.04 : koi.targetDepth;
  koi.depth = lerp(koi.depth, desiredDepth, Math.min(1, dt * 1.8));

  const prevX = head.x;
  const prevY = head.y;

  // Move head (+ water current drift if active)
  let dx = Math.cos(koi.angle) * koi.speed * dt;
  let dy = Math.sin(koi.angle) * koi.speed * dt;
  if (current && current.expiresAt > nowSec) {
    dx += current.vx * dt;
    dy += current.vy * dt;
  }

  head.x = clamp(head.x + dx, 16, width - 16);
  head.y = clamp(head.y + dy, 16, height - 16);
  head.angle = koi.angle;

  // Hard wall enforcement with tangent slide so koi never pin against rocks or bushes
  const wasBlocked = resolveObstacleCollisions(koi, obstacles, width, height, dt);

  // Anti-stuck watchdog: if pinned with near-zero progress, steer smoothly toward open center
  const moved = Math.hypot(head.x - prevX, head.y - prevY);
  if (wasBlocked || moved < Math.max(0.4, koi.speed * dt * 0.25)) {
    koi.blockedTime += dt;
    if (koi.blockedTime > 0.35) {
      const centerAngle = Math.atan2(height * 0.5 - head.y, width * 0.5 - head.x);
      const escapeSign = koi.id % 2 === 0 ? 1 : -1;
      const escapeAngle = normalizeAngle(centerAngle + escapeSign * 0.55);
      koi.angle = normalizeAngle(
        koi.angle + normalizeAngle(escapeAngle - koi.angle) * Math.min(1, dt * 3.5)
      );
      head.angle = koi.angle;
      koi.kick = Math.max(koi.kick, 0.45);
    }
  } else {
    koi.blockedTime = Math.max(0, koi.blockedTime - dt * 2.5);
  }

  // 5. Solve trailing spine segments cleanly behind the safely bounded head
  solveFollowTheLeaderSpine(koi);
  buildRenderSpine(koi, dt);
}

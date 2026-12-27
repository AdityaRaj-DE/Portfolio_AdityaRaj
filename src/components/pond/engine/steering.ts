import type {
  FoodPellet,
  KoiEntity,
  PondObstacle,
  PondTarget,
  RectBox,
} from "@/types/pond";
import { POND_CONFIG } from "../pondConfig";
import { normalizeAngle, randomInRange } from "./math";

/**
 * Transitions a koi between controlled random straight-glide phases
 * and gentle turning phases using ranges defined in POND_CONFIG.movement.
 */
export function updateKoiMotionPhase(koi: KoiEntity, nowSec: number, dt: number): number {
  const { movement } = POND_CONFIG;

  if (nowSec >= koi.phaseEndsAt) {
    if (koi.motionPhase === "glide") {
      koi.motionPhase = "turn";
      koi.phaseEndsAt = nowSec + randomInRange(movement.turnDurationRange);
      koi.cruiseSpeedFactor = randomInRange(movement.turnSpeedRange);
      const sign = Math.random() < 0.5 ? -1 : 1;
      koi.turnRate = sign * randomInRange(movement.turnRateRange);
      // Sudden tail flick when initiating a turn
      koi.kick = Math.max(koi.kick, POND_CONFIG.biomechanics.turnFlickEnergy);
      koi.kickEndsAt = nowSec + 0.32;
    } else {
      koi.motionPhase = "glide";
      koi.phaseEndsAt = nowSec + randomInRange(movement.glideDurationRange);
      // Allow some glides to be very slow near-still hovers
      const isHover = Math.random() < movement.hoverProbability;
      koi.cruiseSpeedFactor = isHover
        ? randomInRange(movement.hoverSpeedRange)
        : randomInRange(movement.glideSpeedRange);
      koi.turnRate = (Math.random() * 2 - 1) * movement.glideDriftRateMax;
    }
  }

  return normalizeAngle(koi.angle + koi.turnRate * dt);
}

/**
 * Finds the nearest active pellet within foodSeekRadiusPx, applying a claim
 * penalty so koi spread out across scattered pellets instead of piling on one.
 */
export function findNearestPellet(
  koi: KoiEntity,
  pellets: FoodPellet[]
): { pellet: FoodPellet; dist: number } | null {
  const head = koi.segments[0];
  let best: FoodPellet | null = null;
  let bestScore = POND_CONFIG.foodSeekRadiusPx;
  let bestRawDist = 0;

  for (let i = 0; i < pellets.length; i++) {
    const p = pellets[i];
    if (!p.active) continue;
    const rawDist = Math.hypot(p.x - head.x, p.y - head.y);
    const score = rawDist + p.claim * POND_CONFIG.biomechanics.pelletClaimPenaltyPx;
    if (score < bestScore) {
      bestScore = score;
      bestRawDist = rawDist;
      best = p;
    }
  }

  if (best) {
    best.claim++;
    return { pellet: best, dist: bestRawDist };
  }
  return null;
}

/**
 * Computes steering toward an attraction point if this koi is within the
 * allowed maxAttractedKoi nearest to that target.
 */
export function computeScopedTargetAngle(
  koi: KoiEntity,
  allKoi: KoiEntity[],
  target: PondTarget | null,
  nowSec: number
): number | null {
  if (!target || target.expiresAt <= nowSec) return null;

  if (target.koiId !== undefined) {
    if (target.koiId !== koi.id) return null;
  } else {
    // Only the nearest `maxAttractedKoi` fish respond to a general point
    const head = koi.segments[0];
    const myDist = Math.hypot(target.x - head.x, target.y - head.y);
    let closerCount = 0;
    for (let i = 0; i < allKoi.length; i++) {
      const other = allKoi[i];
      if (other.id === koi.id) continue;
      const oh = other.segments[0];
      if (Math.hypot(target.x - oh.x, target.y - oh.y) < myDist) {
        closerCount++;
      }
    }
    if (closerCount >= POND_CONFIG.spatial.maxAttractedKoi) {
      return null;
    }
  }

  const head = koi.segments[0];
  const dx = target.x - head.x;
  const dy = target.y - head.y;
  const dist = Math.hypot(dx, dy);

  return dist > 95
    ? Math.atan2(dy, dx)
    : Math.atan2(dy, dx) + Math.PI * 0.48;
}

/**
 * Body-aware separation + max-2-per-zone anti-crowding deflection.
 * Ensures at most `maxKoiPerZone` (2) koi share a local neighborhood.
 */
export function computeSpatialSeparation(
  koi: KoiEntity,
  allKoi: KoiEntity[],
  desiredAngle: number
): number {
  const { spatial } = POND_CONFIG;
  const head = koi.segments[0];
  const sepRadius = koi.length * spatial.separationLengthFactor;
  const crowdRadius = koi.length * spatial.crowdRadiusLengthFactor;

  let sepX = 0;
  let sepY = 0;
  let nearbyCount = 0;
  let clusterX = 0;
  let clusterY = 0;

  for (let i = 0; i < allKoi.length; i++) {
    const other = allKoi[i];
    if (other.id === koi.id) continue;

    // Check head and mid-body of the other koi
    const oh = other.segments[0];
    const om = other.segments[Math.floor(other.segments.length * 0.45)];

    const dHead = Math.hypot(head.x - oh.x, head.y - oh.y);
    const dMid = Math.hypot(head.x - om.x, head.y - om.y);
    const minDist = Math.min(dHead, dMid);
    const refPt = dHead <= dMid ? oh : om;

    // Only nudge if both koi are at similar depth (different-depth koi glide past each other)
    const depthDiff = Math.abs(koi.depth - other.depth);
    if (depthDiff < spatial.separationDepthThreshold && minDist > 0.01 && minDist < sepRadius) {
      const push = (sepRadius - minDist) / sepRadius;
      sepX += ((head.x - refPt.x) / minDist) * push;
      sepY += ((head.y - refPt.y) / minDist) * push;
    }

    if (dHead < crowdRadius) {
      nearbyCount++;
      clusterX += oh.x;
      clusterY += oh.y;
    }
  }

  let adjusted = desiredAngle;

  if (sepX !== 0 || sepY !== 0) {
    const sepAngle = Math.atan2(sepY, sepX);
    adjusted += normalizeAngle(sepAngle - adjusted) * spatial.separationStrength;
  }

  // If 2+ other koi are already meeting nearby, deflect around the crowd
  if (nearbyCount >= spatial.maxKoiPerZone) {
    const cx = clusterX / nearbyCount;
    const cy = clusterY / nearbyCount;
    const awayAngle = Math.atan2(head.y - cy, head.x - cx);
    adjusted += normalizeAngle(awayAngle - adjusted) * spatial.crowdDeflectStrength;
  }

  return adjusted;
}

/**
 * Wall-normal + tangent banking so koi glide smoothly along edges
 * instead of funneling into the center of the screen.
 */
export function computeBoundaryAvoidance(
  koi: KoiEntity,
  width: number,
  height: number,
  desiredAngle: number
): number {
  const { edgeMarginRatio, edgeTurnStrength } = POND_CONFIG.spatial;
  const head = koi.segments[0];
  const margin = Math.min(width, height) * edgeMarginRatio;

  let nx = 0;
  let ny = 0;

  if (head.x < margin) nx += (margin - head.x) / margin;
  else if (head.x > width - margin) nx -= (head.x - (width - margin)) / margin;

  if (head.y < margin) ny += (margin - head.y) / margin;
  else if (head.y > height - margin) ny -= (head.y - (height - margin)) / margin;

  if (nx === 0 && ny === 0) return desiredAngle;

  // Blend inward normal with a gentle tangent bias based on current heading
  const normalAngle = Math.atan2(ny, nx);
  return desiredAngle + normalizeAngle(normalAngle - desiredAngle) * edgeTurnStrength;
}

/**
 * Softly steers koi away from interactive UI panels and links.
 */
export function computePanelAvoidance(
  koi: KoiEntity,
  avoidRects: RectBox[],
  desiredAngle: number
): number {
  if (avoidRects.length === 0) return desiredAngle;

  const { panelAvoidPadding, panelAvoidStrength } = POND_CONFIG.spatial;
  const head = koi.segments[0];
  let adjusted = desiredAngle;

  for (let i = 0; i < avoidRects.length; i++) {
    const r = avoidRects[i];
    if (
      head.x > r.left - panelAvoidPadding &&
      head.x < r.right + panelAvoidPadding &&
      head.y > r.top - panelAvoidPadding &&
      head.y < r.bottom + panelAvoidPadding
    ) {
      const cx = (r.left + r.right) * 0.5;
      const cy = (r.top + r.bottom) * 0.5;
      const away = Math.atan2(head.y - cy, head.x - cx);
      adjusted += normalizeAngle(away - adjusted) * panelAvoidStrength;
    }
  }

  return adjusted;
}

/**
 * Multi-feeler predictive avoidance around rocks and shoreline bushes:
 * detects obstacles well ahead of the fish so it turns smoothly early
 * and maintains a comfortable distance without sudden snaps.
 */
export function computeObstacleAvoidance(
  koi: KoiEntity,
  obstacles: PondObstacle[],
  desiredAngle: number
): number {
  if (obstacles.length === 0) return desiredAngle;

  const head = koi.segments[0];
  const bodyHalfWidth = koi.length * POND_CONFIG.size.widthRatio;
  const comfortMargin = bodyHalfWidth + 46;

  // Far feeler, mid feeler, and angled whiskers for early smooth turning
  const feelers = [
    { dist: koi.length * 0.9, offset: 0, weight: 1.0 },
    { dist: koi.length * 0.5, offset: 0, weight: 1.35 },
    { dist: koi.length * 0.65, offset: 0.38, weight: 0.85 },
    { dist: koi.length * 0.65, offset: -0.38, weight: 0.85 },
  ];

  let repelX = 0;
  let repelY = 0;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const clearance = obs.radius + comfortMargin;

    const dHead = Math.hypot(head.x - obs.x, head.y - obs.y);
    if (dHead < clearance) {
      const w = Math.pow((clearance - dHead) / clearance, 0.85) * 1.8;
      const len = dHead || 1;
      repelX += ((head.x - obs.x) / len) * w;
      repelY += ((head.y - obs.y) / len) * w;
    }

    for (let f = 0; f < feelers.length; f++) {
      const fl = feelers[f];
      const fa = koi.angle + fl.offset;
      const fx = head.x + Math.cos(fa) * fl.dist;
      const fy = head.y + Math.sin(fa) * fl.dist;
      const dFeel = Math.hypot(fx - obs.x, fy - obs.y);
      if (dFeel < clearance) {
        const w = ((clearance - dFeel) / clearance) * fl.weight;
        const len = dFeel || 1;
        repelX += ((fx - obs.x) / len) * w;
        repelY += ((fy - obs.y) / len) * w;
      }
    }
  }

  if (repelX === 0 && repelY === 0) return desiredAngle;

  const awayAngle = Math.atan2(repelY, repelX);
  const strength = Math.min(0.95, Math.hypot(repelX, repelY) * 0.65);
  return desiredAngle + normalizeAngle(awayAngle - desiredAngle) * strength;
}

/**
 * Smooth safety boundary on the head only (never snaps angle or breaks spine segments).
 */
export function resolveObstacleCollisions(
  koi: KoiEntity,
  obstacles: PondObstacle[],
  width: number,
  height: number
) {
  const head = koi.segments[0];
  const headClearance = koi.length * POND_CONFIG.size.widthRatio * 0.7 + 12;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const minDist = obs.radius + headClearance;
      const dx = head.x - obs.x;
      const dy = head.y - obs.y;
      const dist = Math.hypot(dx, dy);

      if (dist < minDist) {
        const nx = dist > 0.01 ? dx / dist : width * 0.5 - obs.x;
        const ny = dist > 0.01 ? dy / dist : height * 0.5 - obs.y;
        const nLen = Math.hypot(nx, ny) || 1;
        head.x = obs.x + (nx / nLen) * minDist;
        head.y = obs.y + (ny / nLen) * minDist;
      }
    }
  }

  head.x = Math.max(18, Math.min(width - 18, head.x));
  head.y = Math.max(18, Math.min(height - 18, head.y));
}

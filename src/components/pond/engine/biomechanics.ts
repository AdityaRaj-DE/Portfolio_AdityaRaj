import type { KoiEntity } from "@/types/pond";
import { POND_CONFIG } from "../pondConfig";
import { clamp, lerp, normalizeAngle, randomInRange } from "./math";

/**
 * Coupled beat + kick + flee propulsion state:
 * - `beat` oscillates smoothly (0.12..1.0) to create natural burst-and-coast cadence.
 * - `kick` spikes to 1 on turns, eating, bursts, or startles, then decays exponentially.
 * - `swimEnergy` combines `beat` and `kick` for downstream speed/tail/fin coupling.
 */
export function updateBurstAndCoast(
  koi: KoiEntity,
  seekingFood: boolean,
  startled: boolean,
  dt: number,
  nowSec: number
) {
  const { biomechanics } = POND_CONFIG;

  // Smooth natural swim beat cycle
  koi.beat = 0.5 + 0.5 * Math.sin(nowSec * 0.55 + koi.id * 1.9);

  if (seekingFood && !startled && nowSec >= koi.kickEndsAt) {
    koi.kick = Math.max(koi.kick, 0.78);
    koi.kickEndsAt = nowSec + 0.36;
  } else if (!startled && nowSec >= koi.nextKickAt && koi.cruiseSpeedFactor > 0.35) {
    koi.kick = Math.max(koi.kick, biomechanics.kickEnergyBoost);
    const kickDur = randomInRange(biomechanics.kickDurationRange);
    koi.kickEndsAt = nowSec + kickDur;
    koi.nextKickAt =
      nowSec + kickDur + randomInRange(biomechanics.kickIntervalRange);
  }

  koi.kick *= Math.exp(-3.2 * dt);
  if (koi.kick < 0.01) koi.kick = 0;

  koi.flee *= Math.exp(-1.35 * dt);
  if (koi.flee < 0.01) koi.flee = 0;

  koi.swimEnergy = clamp(koi.beat * 0.55 + koi.kick * 0.75 + koi.flee * 0.6, 0, 1);
}

/**
 * Integrates forward speed from coupled beat/kick thrust minus water drag.
 * Allows near-still hovers up to controlled brisk bursts.
 */
export function integrateFishSpeed(
  koi: KoiEntity,
  seekingFood: boolean,
  startled: boolean,
  calmness: number,
  dt: number,
  speedScale = 1
) {
  const { movement, biomechanics } = POND_CONFIG;

  const calmScale = 1 - calmness * movement.contactCalmFactor;
  const hurry =
    (1 + 1.4 * koi.flee) *
    (1 + 0.85 * koi.kick) *
    (seekingFood ? movement.seekSpeedMultiplier : 1) *
    (startled ? 1.15 : 1);

  const turnFloor =
    koi.motionPhase === "turn" || Math.abs(koi.turnCurvature) > 0.08
      ? movement.baseSpeed * calmScale * 0.58
      : movement.baseSpeed * calmScale * 0.22;

  const desiredSpeed =
    Math.max(
      turnFloor,
      movement.baseSpeed *
        calmScale *
        koi.cruiseSpeedFactor *
        (0.42 + 0.68 * koi.beat) *
        hurry
    ) * speedScale;

  const thrustDrive = desiredSpeed * biomechanics.waterDrag;
  const accel = thrustDrive - koi.speed * biomechanics.waterDrag;
  koi.speed = clamp(koi.speed + accel * dt, 6, movement.maxSpeed * speedScale);
}

/**
 * Turning & inverse side-fin sculling:
 * - Turning triggers a brief tail kick on sudden angle changes.
 * - Side fins scull MORE when `beat` is low (coasting/slow) and tuck when bursting.
 * - During turns, inner fin flares to brake while outer fin sweeps.
 */
export function updateTurningAndFins(
  koi: KoiEntity,
  angleDiff: number,
  startled: boolean,
  seekingFood: boolean,
  dt: number,
  nowSec: number,
  avoidanceUrgency = 0
): number {
  const { movement, biomechanics } = POND_CONFIG;

  const turnThreshold =
    koi.turnStyle === "snappy"
      ? biomechanics.snappyTurnThresholdRad * 0.65
      : biomechanics.snappyTurnThresholdRad;

  if (
    Math.abs(angleDiff) > turnThreshold &&
    (seekingFood || startled || koi.turnStyle === "snappy")
  ) {
    if (nowSec > koi.snappyTurnUntil) {
      koi.snappyTurnUntil = nowSec + biomechanics.snappyTurnDurationSec;
      koi.kick = Math.max(koi.kick, biomechanics.turnFlickEnergy);
    }
  }

  const isSnappy = nowSec < koi.snappyTurnUntil || startled;

  let maxTurn = startled
    ? movement.startleMaxTurnRate
    : seekingFood
      ? movement.seekMaxTurnRate
      : movement.wanderMaxTurnRate;

  if (koi.turnStyle === "subtle-arc" && !startled) {
    maxTurn *= 0.78;
  }
  if (isSnappy && !startled) {
    maxTurn *= biomechanics.snappyTurnRateMultiplier;
  }
  if (avoidanceUrgency > 0.1) {
    maxTurn *= 1 + Math.min(1, avoidanceUrgency) * 1.65;
  }

  const clampedTurn = clamp(angleDiff, -maxTurn * dt, maxTurn * dt);
  koi.angle = normalizeAngle(koi.angle + clampedTurn);

  const angularVel = clampedTurn / Math.max(0.001, dt);
  const targetCurvature = clamp(angularVel * 0.28, -0.55, 0.55);
  koi.turnCurvature = lerp(
    koi.turnCurvature,
    targetCurvature,
    Math.min(1, dt * (isSnappy ? 10 : 5))
  );

  // Inverse sculling: fins scull gently more while slow/coasting, tuck during fast kicks
  const scull = 0.18 * (1 - koi.beat) * Math.sin(koi.phase * 0.5);
  const bank = clamp(koi.turnCurvature * 0.65, -0.35, 0.35);
  const baseRest = lerp(1.02, 1.36, clamp(koi.beat * 0.5 + koi.kick * 0.6, 0, 1));

  koi.leftFinAngle = lerp(
    koi.leftFinAngle,
    baseRest + scull - bank,
    Math.min(1, dt * 6)
  );
  koi.rightFinAngle = lerp(
    koi.rightFinAngle,
    baseRest - scull + bank,
    Math.min(1, dt * 6)
  );

  return clampedTurn;
}

/**
 * Follow-the-leader spine chain with joint angle clamping (`jointMaxBendRad`):
 * Each segment stays at its previous world position and trails the one ahead of it,
 * clamped to max joint bend so turns curl smoothly into a C-curve without 3-block kinks.
 */
export function solveFollowTheLeaderSpine(koi: KoiEntity) {
  const segs = koi.segments;
  const segLen = koi.length / (segs.length - 1);
  const maxBend = POND_CONFIG.biomechanics.jointMaxBendRad;

  let bx = -Math.cos(koi.angle);
  let by = -Math.sin(koi.angle);

  for (let j = 1; j < segs.length; j++) {
    const prev = segs[j - 1];
    const curr = segs[j];

    let vx = curr.x - prev.x;
    let vy = curr.y - prev.y;
    const d = Math.hypot(vx, vy) || 1;
    vx /= d;
    vy /= d;

    // Clamp relative joint bend angle so the spine never kinks or folds
    const bend = Math.atan2(bx * vy - by * vx, bx * vx + by * vy);
    if (Math.abs(bend) > maxBend) {
      const clamped = Math.sign(bend) * maxBend;
      const c = Math.cos(clamped);
      const s = Math.sin(clamped);
      const nx = bx * c - by * s;
      const ny = bx * s + by * c;
      vx = nx;
      vy = ny;
    }

    curr.x = prev.x + vx * segLen;
    curr.y = prev.y + vy * segLen;
    curr.angle = Math.atan2(-vy, -vx);

    bx = vx;
    by = vy;
  }
}

/**
 * Applies the traveling lateral swim wave ONLY to `renderSegments`,
 * keeping the physical follow-the-leader spine clean and kink-free.
 */
export function buildRenderSpine(koi: KoiEntity, dt: number) {
  const { movement, biomechanics } = POND_CONFIG;
  const segs = koi.segments;
  const rSegs = koi.renderSegments;
  const n = segs.length;

  const speedRatio = clamp(koi.speed / movement.maxSpeed, 0, 1);
  koi.phase += dt * (2.2 + 5.2 * koi.beat + 3.5 * speedRatio) * (1 + 0.65 * koi.kick);

  const swim = clamp(0.18 + 0.72 * koi.beat + 0.55 * koi.kick, 0.12, 1.35);

  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    let tx = segs[a].x - segs[b].x;
    let ty = segs[a].y - segs[b].y;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;

    const off =
      koi.length *
      biomechanics.swimWaveAmpRatio *
      (0.04 + 0.96 * Math.pow(s, 2.2)) *
      swim *
      Math.sin(koi.phase - s * 4.6);

    rSegs[i].x = segs[i].x - ty * off;
    rSegs[i].y = segs[i].y + tx * off;
    rSegs[i].angle = segs[i].angle;
  }

  // Recompute smooth tangent angles on renderSegments
  for (let i = 0; i < n - 1; i++) {
    rSegs[i].angle = Math.atan2(
      rSegs[i].y - rSegs[i + 1].y,
      rSegs[i].x - rSegs[i + 1].x
    );
  }
  rSegs[n - 1].angle = rSegs[n - 2].angle;

  koi.tailAngleOffset =
    0.04 * swim * Math.sin(koi.phase - 4.6) * 4.0 + koi.turnCurvature * 0.28;
}

import type { KoiEntity } from "@/types/pond";
import { POND_CONFIG } from "../pondConfig";
import { clamp, lerp, normalizeAngle, randomInRange } from "./math";

function lerpAngle(a: number, b: number, t: number): number {
  return normalizeAngle(a + normalizeAngle(b - a) * t);
}

/**
 * Updates burst-and-coast swimEnergy:
 * - Periodically triggers a brief tail kick so fish don't wiggle endlessly.
 * - Spikes immediately on food snap, startle, or sudden turns.
 * - Decays smoothly back to calm coasting.
 */
export function updateBurstAndCoast(
  koi: KoiEntity,
  seekingFood: boolean,
  startled: boolean,
  dt: number,
  nowSec: number
) {
  const { biomechanics } = POND_CONFIG;

  if (startled) {
    koi.swimEnergy = 1;
    koi.kickEndsAt = nowSec + 0.45;
  } else if (seekingFood && nowSec >= koi.kickEndsAt) {
    koi.swimEnergy = Math.max(koi.swimEnergy, 0.82);
    koi.kickEndsAt = nowSec + 0.36;
    koi.nextKickAt = nowSec + 0.58;
  } else if (nowSec >= koi.nextKickAt && koi.cruiseSpeedFactor > 0.4) {
    koi.swimEnergy = clamp(
      koi.swimEnergy + biomechanics.kickEnergyBoost,
      0,
      1
    );
    const kickDur = randomInRange(biomechanics.kickDurationRange);
    koi.kickEndsAt = nowSec + kickDur;
    koi.nextKickAt =
      nowSec + kickDur + randomInRange(biomechanics.kickIntervalRange);
  }

  if (nowSec > koi.kickEndsAt && !startled) {
    koi.swimEnergy *= Math.exp(-biomechanics.swimEnergyDecay * dt);
    if (koi.swimEnergy < 0.01) koi.swimEnergy = 0;
  }
}

/**
 * Integrates real forward speed from tail thrust minus hydrodynamic drag,
 * so fast tail wiggling visibly propels the fish forward and coasting slows
 * down naturally all the way to near-still hover.
 */
export function integrateFishSpeed(
  koi: KoiEntity,
  seekingFood: boolean,
  startled: boolean,
  calmness: number,
  dt: number
) {
  const { movement, biomechanics } = POND_CONFIG;

  const calmScale = 1 - calmness * movement.contactCalmFactor;
  const baselineSpeed =
    movement.baseSpeed *
    calmScale *
    (startled
      ? movement.startleSpeedMultiplier
      : seekingFood
        ? movement.seekSpeedMultiplier
        : koi.cruiseSpeedFactor);

  // Baseline gentle fin/cruise drive + active tail-wiggle thrust
  const cruiseDrive = baselineSpeed * biomechanics.waterDrag;
  const tailThrust =
    koi.swimEnergy *
    biomechanics.thrustAccel *
    calmScale *
    (startled ? 1.35 : seekingFood ? 1.15 : 1);

  const accel = tailThrust + cruiseDrive - koi.speed * biomechanics.waterDrag;
  koi.speed = clamp(koi.speed + accel * dt, 3, movement.maxSpeed);
}

/**
 * Computes subtle vs snappy turning dynamics, rudder curvature, and
 * independent left/right pectoral (side) fin angles.
 */
export function updateTurningAndFins(
  koi: KoiEntity,
  angleDiff: number,
  startled: boolean,
  seekingFood: boolean,
  dt: number,
  nowSec: number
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
      koi.swimEnergy = Math.max(koi.swimEnergy, biomechanics.turnFlickEnergy);
      koi.kickEndsAt = Math.max(koi.kickEndsAt, nowSec + 0.3);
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
  if (isSnappy) {
    maxTurn *= biomechanics.snappyTurnRateMultiplier;
  }

  const clampedTurn = clamp(angleDiff, -maxTurn * dt, maxTurn * dt);
  koi.angle = normalizeAngle(koi.angle + clampedTurn);

  // Smooth continuous body curvature for turning (no sudden block kinks)
  const angularVel = clampedTurn / Math.max(0.001, dt);
  const targetCurvature = clamp(angularVel * (isSnappy ? 0.35 : 0.22), -0.65, 0.65);
  koi.turnCurvature = lerp(
    koi.turnCurvature,
    targetCurvature,
    Math.min(1, dt * (isSnappy ? 10 : 5))
  );

  // Side (pectoral) fin kinematics coupled to speed, swimEnergy, and turning
  const speedRatio = clamp(koi.speed / movement.maxSpeed, 0, 1);
  const baseRestAngle = lerp(1.02, 1.38, Math.max(koi.swimEnergy, speedRatio * 0.7));
  const featherRate = 1.4 + (koi.swimEnergy + speedRatio * 0.5) * 6.0;
  const featherAmp = lerp(0.08, 0.22, Math.max(koi.swimEnergy, speedRatio * 0.6));
  const leftFeather = Math.sin(koi.phase * 0.75) * featherAmp;
  const rightFeather = Math.sin(koi.phase * 0.75 + 0.35) * featherAmp;

  const turnBrake = clamp(koi.turnCurvature * 1.15, -0.45, 0.45);
  koi.leftFinAngle = lerp(
    koi.leftFinAngle,
    baseRestAngle - turnBrake + leftFeather,
    Math.min(1, dt * featherRate)
  );
  koi.rightFinAngle = lerp(
    koi.rightFinAngle,
    baseRestAngle + turnBrake + rightFeather,
    Math.min(1, dt * featherRate)
  );

  return clampedTurn;
}

/**
 * Unified Continuous Smooth Spine Rig (eliminates "three-block" kinking):
 * - No hard threshold split; stiffness tapers smoothly from head to tail.
 * - Turning creates one continuous C-curve across the body.
 * - Tail wiggle frequency & amplitude depend directly on speed, swimEnergy, and turn rate.
 */
export function updateAnatomicalSpine(koi: KoiEntity, dt: number) {
  const { movement, biomechanics } = POND_CONFIG;
  const segs = koi.segments;
  const segLen = koi.length / (segs.length - 1);

  const speedRatio = clamp(koi.speed / movement.maxSpeed, 0, 1);
  const activeDrive = clamp(
    koi.swimEnergy * 0.75 + speedRatio * 0.45 + Math.abs(koi.turnCurvature) * 0.35,
    0,
    1
  );

  // Tail beat frequency scales with actual fish movement & burst energy
  const waveSpeed = 1.2 + activeDrive * 13.5;
  koi.phase += dt * waveSpeed;

  const tailWaveAmp = lerp(
    biomechanics.coastTailAmplitude,
    biomechanics.burstTailAmplitude,
    activeDrive
  );

  for (let s = 1; s < segs.length; s++) {
    const u = s / (segs.length - 1);
    const prev = segs[s - 1];
    const curr = segs[s];

    const followAngle = Math.atan2(prev.y - curr.y, prev.x - curr.x);

    // Smooth continuous stiffness curve: firm at head, supple toward tail
    const headStiffness = Math.pow(1 - u, 1.6) * 0.55;
    const baseAngle = lerpAngle(followAngle, prev.angle, headStiffness);

    // Single smooth C-curve across the body during turns (zero kinks)
    const bodyCurve = koi.turnCurvature * Math.sin(u * Math.PI) * 0.22;

    // Tail propulsion wave grows smoothly toward the tail
    const tailWave =
      Math.sin(koi.phase - u * 3.8) * tailWaveAmp * Math.pow(u, 1.85);

    const finalAngle = normalizeAngle(baseAngle + bodyCurve + tailWave);
    curr.angle = finalAngle;
    curr.x = prev.x - Math.cos(finalAngle) * segLen;
    curr.y = prev.y - Math.sin(finalAngle) * segLen;
  }

  koi.tailAngleOffset =
    koi.turnCurvature * 0.45 + Math.sin(koi.phase - 4.0) * tailWaveAmp * 1.15;
}

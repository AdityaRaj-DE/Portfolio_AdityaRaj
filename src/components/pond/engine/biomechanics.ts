import type { KoiEntity } from "@/types/pond";
import { POND_CONFIG } from "../pondConfig";
import { clamp, lerp, normalizeAngle, randomInRange } from "./math";

/**
 * Updates burst-and-coast swimEnergy:
 * - Periodically triggers a brief tail kick so fish don't wiggle endlessly.
 * - Spikes immediately on food snap or startle.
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
    koi.swimEnergy = Math.max(koi.swimEnergy, 0.78);
    koi.kickEndsAt = nowSec + 0.35;
    koi.nextKickAt = nowSec + 0.55;
  } else if (nowSec >= koi.nextKickAt) {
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

  // Decay swimEnergy when not actively kicking
  if (nowSec > koi.kickEndsAt && !startled) {
    koi.swimEnergy *= Math.exp(-biomechanics.swimEnergyDecay * dt);
    if (koi.swimEnergy < 0.01) koi.swimEnergy = 0;
  }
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

  // Trigger snappy C-start turn on sudden large heading change, startle, or snappy fish
  const turnThreshold =
    koi.turnStyle === "snappy"
      ? biomechanics.snappyTurnThresholdRad * 0.65
      : biomechanics.snappyTurnThresholdRad;

  if (
    (Math.abs(angleDiff) > turnThreshold && (seekingFood || startled)) ||
    (koi.turnStyle === "snappy" && Math.abs(angleDiff) > turnThreshold * 1.15)
  ) {
    if (nowSec > koi.snappyTurnUntil) {
      koi.snappyTurnUntil = nowSec + biomechanics.snappyTurnDurationSec;
      koi.swimEnergy = Math.max(koi.swimEnergy, 0.85);
    }
  }

  const isSnappy = nowSec < koi.snappyTurnUntil || startled;

  // Base turn rate by mode & individual turnStyle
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

  // Smooth rudder curvature (subtle C-bend during normal turns, sharper during snappy turns)
  const targetCurvature = clamp(
    (clampedTurn / Math.max(0.001, dt)) * (isSnappy ? 0.32 : 0.18),
    -0.55,
    0.55
  );
  koi.turnCurvature = lerp(
    koi.turnCurvature,
    targetCurvature,
    Math.min(1, dt * (isSnappy ? 12 : 5))
  );

  // Side (pectoral) fin kinematics:
  // - Coasting: fins extend ~1.12 rad and feather gently
  // - Bursting: fins tuck slightly back (~1.38 rad)
  // - Turning: inner fin flares forward/out to brake & pivot, outer fin sweeps back
  const baseRestAngle = lerp(1.08, 1.38, koi.swimEnergy);
  const featherRate = 1.6 + koi.swimEnergy * 6.5;
  const featherAmp = lerp(0.09, 0.22, koi.swimEnergy);
  const leftFeather = Math.sin(koi.phase * 0.75) * featherAmp;
  const rightFeather = Math.sin(koi.phase * 0.75 + 0.35) * featherAmp;

  const turnBrake = clamp(koi.turnCurvature * 1.1, -0.45, 0.45);
  const targetLeftFin = baseRestAngle - turnBrake + leftFeather;
  const targetRightFin = baseRestAngle + turnBrake + rightFeather;

  koi.leftFinAngle = lerp(koi.leftFinAngle, targetLeftFin, Math.min(1, dt * featherRate));
  koi.rightFinAngle = lerp(koi.rightFinAngle, targetRightFin, Math.min(1, dt * featherRate));

  return clampedTurn;
}

/**
 * 3-Zone Anatomical Spine Rig:
 * - Zone A (0..rigidTorsoRatio): Rigid head & broad shoulders (no worm wiggle).
 * - Zone B (rigidTorsoRatio..tailFlexStartRatio): Smooth rudder curve.
 * - Zone C (tailFlexStartRatio..1): Flexible peduncle & tail driven by swimEnergy.
 */
export function updateAnatomicalSpine(koi: KoiEntity, dt: number) {
  const { movement, biomechanics } = POND_CONFIG;
  const segs = koi.segments;
  const segLen = koi.length / (segs.length - 1);

  // Phase advances fast during bursts, gently during coast
  const waveSpeed = 2.0 + koi.swimEnergy * 11.5 + (koi.speed / movement.baseSpeed) * 1.5;
  koi.phase += dt * waveSpeed;

  const tailWaveAmp = lerp(
    biomechanics.coastTailAmplitude,
    biomechanics.burstTailAmplitude,
    koi.swimEnergy
  );

  for (let s = 1; s < segs.length; s++) {
    const u = s / (segs.length - 1);
    const prev = segs[s - 1];
    const curr = segs[s];

    if (u <= biomechanics.rigidTorsoRatio) {
      // Zone A: Rigid front torso aligned with head heading (eliminates worm look)
      const rigidAngle = lerp(koi.angle, prev.angle, 0.35);
      curr.angle = rigidAngle;
      curr.x = prev.x - Math.cos(rigidAngle) * segLen;
      curr.y = prev.y - Math.sin(rigidAngle) * segLen;
      continue;
    }

    const followAngle = Math.atan2(prev.y - curr.y, prev.x - curr.x);

    // Zone B -> C flexibility ramp
    const flexT = clamp(
      (u - biomechanics.rigidTorsoRatio) / (1 - biomechanics.rigidTorsoRatio),
      0,
      1
    );
    const rudderBend = koi.turnCurvature * flexT * 0.22;

    // Tail beat activates primarily past tailFlexStartRatio
    const tailT = clamp(
      (u - biomechanics.tailFlexStartRatio) /
        (1 - biomechanics.tailFlexStartRatio),
      0,
      1
    );
    const beat = Math.sin(koi.phase - u * 4.2) * tailWaveAmp * (0.25 + tailT * 0.75);

    const finalAngle = followAngle + rudderBend + beat;
    curr.angle = finalAngle;
    curr.x = prev.x - Math.cos(finalAngle) * segLen;
    curr.y = prev.y - Math.sin(finalAngle) * segLen;
  }

  // Tail fin whip offset
  koi.tailAngleOffset =
    koi.turnCurvature * 0.45 + Math.sin(koi.phase - 4.4) * tailWaveAmp * 1.15;
}

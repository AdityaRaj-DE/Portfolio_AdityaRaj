import type {
  FoodPellet,
  KoiEntity,
  LightPatch,
  LilyPad,
  PondCurrent,
  PondMood,
  PondObstacle,
  PondStateSnapshot,
  PondTarget,
  RectBox,
  Ripple,
  WaterBubble,
  WaterSpeck,
} from "@/types/pond";
import type { DomainId, SimulationId } from "@/types/portfolio";
import { DOMAINS } from "@/content/portfolio";
import { POND_CONFIG } from "../pondConfig";
import { createPondObstacles, resizePondObstacles } from "./foliage";
import { easeInOutCubic, lerp } from "./math";
import { computeKoiLength, createKoiList, stepKoi } from "./koi";

export interface PondWorld {
  width: number;
  height: number;
  isMobile: boolean;
  kois: KoiEntity[];
  pellets: FoodPellet[];
  ripples: Ripple[];
  pads: LilyPad[];
  obstacles: PondObstacle[];
  patches: LightPatch[];
  bubbles: WaterBubble[];
  specks: WaterSpeck[];
  target: PondTarget | null;
  current: PondCurrent | null;
  avoidRects: RectBox[];
  calmness: number;
  moodBrightness: number;
  lowDetailMode: boolean;
  slowFrameStreak: number;
}

function createPadPool(width: number, height: number): LilyPad[] {
  // Varied sizes: 90-260px diameter (45-130px radius on desktop)
  const specs = [
    { id: "domain-backend", domainId: "backend" as DomainId, r: 96 },
    { id: "domain-distributed", domainId: "distributed" as DomainId, r: 84 },
    { id: "domain-tooling", domainId: "tooling" as DomainId, r: 90 },
    { id: "domain-fullstack", domainId: "fullstack" as DomainId, r: 102 },
    { id: "ambient-1", r: 122 },
    { id: "ambient-2", r: 58 },
    { id: "ambient-3", r: 74 },
  ];

  return specs.map((spec, idx) => ({
    id: spec.id,
    domainId: spec.domainId,
    x: width * (0.14 + ((idx * 0.14) % 0.74)),
    y: height * (0.15 + ((idx * 0.17) % 0.7)),
    targetX: width * 0.5,
    targetY: height * 0.5,
    radius: spec.r,
    targetRadius: spec.r,
    rotation: idx * 0.9,
    notchAngle: (idx * 1.15) % (Math.PI * 2),
    driftPhase: idx * 1.4,
    highlighted: false,
  }));
}

export function createPondWorld(width: number, height: number): PondWorld {
  const isMobile = width < POND_CONFIG.mobileBreakpoint;
  const koiCount = isMobile
    ? POND_CONFIG.mobileKoiCount
    : POND_CONFIG.desktopKoiCount;

  const pellets: FoodPellet[] = Array.from(
    { length: POND_CONFIG.maxPellets },
    () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 3.2,
      age: 0,
      maxAge: POND_CONFIG.pelletLifetimeSec,
      claim: 0,
    })
  );

  const ripples: Ripple[] = Array.from(
    { length: POND_CONFIG.maxRipples },
    (_, idx) => ({
      active: false,
      x: 0,
      y: 0,
      radius: 4,
      maxRadius: 96,
      opacity: 0,
      strength: 1,
      accent: "water",
      kind: "ring",
      angle: 0,
      seed: idx * 1.7,
    })
  );

  const patches: LightPatch[] = Array.from({ length: 7 }, (_, i) => ({
    x: width * ((i * 0.19 + 0.12) % 1),
    y: height * ((i * 0.27 + 0.14) % 1),
    radius: Math.min(width, height) * (0.2 + (i % 3) * 0.08),
    vx: (i % 2 === 0 ? 1 : -1) * (4 + i * 0.6),
    vy: (i % 3 === 0 ? 1 : -1) * (3 + i * 0.4),
    alpha: 0.55 + (i % 3) * 0.15,
  }));

  const bubbles: WaterBubble[] = Array.from({ length: 14 }, (_, i) => ({
    x: ((i * 0.37 + 0.11) % 1) * width,
    y: ((i * 0.53 + 0.07) % 1) * height,
    radius: 1.2 + (i % 3) * 0.7,
    vy: 8 + (i % 4) * 3.5,
    alpha: 0.18 + (i % 3) * 0.07,
    phase: i * 1.1,
  }));

  const specks: WaterSpeck[] = Array.from({ length: 26 }, (_, i) => ({
    x: ((i * 0.6180339) % 1) * width,
    y: ((i * 0.381966) % 1) * height,
    phase: i * 0.8,
  }));

  const obstacles = createPondObstacles(width, height);

  return {
    width,
    height,
    isMobile,
    kois: createKoiList(koiCount, width, height, obstacles),
    pellets,
    ripples,
    pads: createPadPool(width, height),
    obstacles,
    patches,
    bubbles,
    specks,
    target: null,
    current: null,
    avoidRects: [],
    calmness: 0.12,
    moodBrightness: 1,
    lowDetailMode: false,
    slowFrameStreak: 0,
  };
}

export function resizePondWorld(
  world: PondWorld,
  width: number,
  height: number
) {
  const prevW = world.width || width;
  const prevH = world.height || height;
  const sx = width / prevW;
  const sy = height / prevH;

  world.width = width;
  world.height = height;
  world.isMobile = width < POND_CONFIG.mobileBreakpoint;

  for (let i = 0; i < world.kois.length; i++) {
    const koi = world.kois[i];
    koi.length = computeKoiLength(width, height, koi.sizeFactor);
    for (let s = 0; s < koi.segments.length; s++) {
      const seg = koi.segments[s];
      seg.x = Math.max(20, Math.min(width - 20, seg.x * sx));
      seg.y = Math.max(20, Math.min(height - 20, seg.y * sy));
      if (koi.renderSegments[s]) {
        koi.renderSegments[s].x = seg.x;
        koi.renderSegments[s].y = seg.y;
      }
    }
  }

  for (const pad of world.pads) {
    pad.x *= sx;
    pad.y *= sy;
    pad.targetX *= sx;
    pad.targetY *= sy;
  }

  world.obstacles = resizePondObstacles(world.obstacles, width, height);

  for (const speck of world.specks) {
    speck.x *= sx;
    speck.y *= sy;
  }

  for (const bubble of world.bubbles) {
    bubble.x *= sx;
    bubble.y *= sy;
  }
}

export function spawnRipple(
  world: PondWorld,
  x: number,
  y: number,
  strength = 0.7,
  accent: "emerald" | "water" = "water",
  kind: "ring" | "wake" = "ring",
  angle = 0
) {
  const slot = world.ripples.find((r) => !r.active) ?? world.ripples[0];
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.radius = kind === "wake" ? 6 : 4;
  slot.maxRadius = (kind === "wake" ? 42 : 60) + strength * 72;
  slot.opacity = 0.58 * Math.min(1.2, strength);
  slot.strength = strength;
  slot.accent = accent;
  slot.kind = kind;
  slot.angle = angle;
  slot.seed = Math.random() * 10;
}

export function dropFood(world: PondWorld, x: number, y: number) {
  let dropped = 0;
  for (let i = 0; i < world.pellets.length && dropped < 10; i++) {
    const p = world.pellets[i];
    if (p.active) continue;
    const angle = (dropped / 10) * Math.PI * 2 + (dropped % 3) * 0.25;
    const dist = 8 + (dropped % 4) * 8;
    p.active = true;
    let px = x + Math.cos(angle) * dist;
    let py = y + Math.sin(angle) * dist;

    // Push food outside rocks/bushes into open water
    for (const obs of world.obstacles) {
      const dx = px - obs.x;
      const dy = py - obs.y;
      const d = Math.hypot(dx, dy);
      if (d < obs.radius + 10) {
        const nx = d > 0.01 ? dx / d : 1;
        const ny = d > 0.01 ? dy / d : 0;
        px = obs.x + nx * (obs.radius + 12);
        py = obs.y + ny * (obs.radius + 12);
      }
    }

    p.x = px;
    p.y = py;
    p.vx = Math.cos(angle) * 10;
    p.vy = Math.sin(angle) * 10;
    p.radius = 3.2;
    p.age = 0;
    p.maxAge = POND_CONFIG.pelletLifetimeSec;
    p.claim = 0;
    dropped++;
  }
  spawnRipple(world, x, y, 0.95, "water");
}

export function handleWaterClick(
  world: PondWorld,
  x: number,
  y: number,
  nowSec: number
): boolean {
  // Check if click is near any koi head or mid-body -> startle smoothly away
  for (const koi of world.kois) {
    const head = koi.segments[0];
    const mid = koi.segments[Math.floor(koi.segments.length * 0.45)];
    const dHead = Math.hypot(head.x - x, head.y - y);
    const dMid = Math.hypot(mid.x - x, mid.y - y);

    if (Math.min(dHead, dMid) <= POND_CONFIG.startleDistancePx) {
      let away = Math.atan2(head.y - y, head.x - x);
      // Avoid 180-deg flip over own spine if clicked directly ahead of the nose
      let diff = away - koi.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 2.2) {
        away = koi.angle + (diff >= 0 ? 1.55 : -1.55);
      }

      koi.startleUntil = nowSec + POND_CONFIG.movement.startleDurationSec;
      koi.flee = 1;
      koi.fleeAngle = away;
      koi.motionPhase = "glide";
      koi.phaseEndsAt = nowSec + 3.5;
      koi.turnRate = 0;
      koi.kick = 1;
      if (world.target?.koiId === koi.id) {
        world.target = null;
      }
      spawnRipple(world, head.x, head.y, 1.05, "water");
      return false; // startled, not a feed
    }
  }

  dropFood(world, x, y);
  return true;
}

function updateMoodTargets(
  world: PondWorld,
  snapshot: PondStateSnapshot,
  nowSec: number
) {
  const { width, height, isMobile } = world;
  const mood: PondMood = snapshot.mood;
  const baseScale = isMobile ? 0.56 : 1;

  const targetBright =
    mood === "intro"
      ? 1.0
      : mood === "work"
        ? 0.92
        : mood === "projects"
          ? 0.85
          : 0.72;
  world.moodBrightness = lerp(world.moodBrightness, targetBright, 0.035);

  const moodCalm =
    mood === "contact"
      ? 0.85
      : mood === "projects"
        ? 0.34
        : mood === "work"
          ? 0.28
          : 0.12;
  const targetCalm = Math.min(1, moodCalm + snapshot.calmnessBoost * 0.35);
  world.calmness = lerp(world.calmness, targetCalm, 0.04);

  const edgeAnchors: Array<[number, number]> = [
    [0.12, 0.14],
    [0.9, 0.16],
    [0.09, 0.84],
    [0.91, 0.84],
    [0.86, 0.48],
    [0.16, 0.48],
    [0.58, 0.1],
  ];

  const workAnchorsDesktop: Array<[number, number]> = [
    [0.64, 0.24],
    [0.88, 0.28],
    [0.64, 0.72],
    [0.88, 0.72],
    [0.1, 0.15],
    [0.1, 0.85],
    [0.92, 0.9],
  ];

  const workAnchorsMobile: Array<[number, number]> = [
    [0.24, 0.26],
    [0.76, 0.26],
    [0.24, 0.74],
    [0.76, 0.74],
    [0.12, 0.12],
    [0.88, 0.14],
    [0.88, 0.88],
  ];

  const anchors =
    mood === "work"
      ? isMobile
        ? workAnchorsMobile
        : workAnchorsDesktop
      : edgeAnchors;

  for (let i = 0; i < world.pads.length; i++) {
    const pad = world.pads[i];
    const [ax, ay] = anchors[i % anchors.length];
    pad.targetX = ax * width;
    pad.targetY = ay * height;
    const isActiveDomain =
      mood === "work" && pad.domainId === snapshot.activeDomain;
    pad.highlighted = isActiveDomain;
    const baseR = (pad.domainId ? 88 : 96 - (i % 3) * 16) * 0.75;
    pad.targetRadius = baseR * baseScale * (isActiveDomain ? 1.15 : 1);
  }

  for (const koi of world.kois) {
    if (mood === "projects") {
      const isSelected = koi.projectId === snapshot.activeProject;
      koi.targetDepth = isSelected ? 0.04 : 0.74;
      if (isSelected && (!world.target || world.target.expiresAt <= nowSec)) {
        world.target = {
          x: width * (isMobile ? 0.5 : 0.72),
          y: height * 0.48,
          koiId: koi.id,
          expiresAt: nowSec + 1.4,
        };
      }
    } else if (mood === "work") {
      const idx = DOMAINS.findIndex((d) => d.id === snapshot.activeDomain);
      const pad = world.pads[Math.max(0, idx)];
      koi.targetDepth = koi.baseDepth;
      if (
        pad &&
        koi.id === 0 &&
        (!world.target || world.target.expiresAt <= nowSec)
      ) {
        world.target = {
          x: pad.x,
          y: pad.y,
          koiId: 0,
          expiresAt: nowSec + 1.2,
        };
      }
    } else if (mood === "contact") {
      koi.targetDepth = Math.min(0.75, koi.baseDepth + 0.12);
      if (!world.target || world.target.expiresAt <= nowSec) {
        world.target = {
          x: width * 0.72,
          y: height * 0.46,
          expiresAt: nowSec + 1.6,
        };
      }
    } else {
      koi.targetDepth = koi.baseDepth;
    }
  }
}

export function stepPondWorld(
  world: PondWorld,
  snapshot: PondStateSnapshot,
  dt: number,
  nowSec: number
) {
  if (dt > 0.026) {
    world.slowFrameStreak++;
    if (world.slowFrameStreak > 12) world.lowDetailMode = true;
  } else {
    world.slowFrameStreak = Math.max(0, world.slowFrameStreak - 1);
  }

  updateMoodTargets(world, snapshot, nowSec);

  const easeFactor = easeInOutCubic(Math.min(1, dt * 1.4));

  for (const pad of world.pads) {
    pad.x = lerp(pad.x, pad.targetX, easeFactor);
    pad.y = lerp(pad.y, pad.targetY, easeFactor);
    pad.radius = lerp(pad.radius, pad.targetRadius, easeFactor);
    pad.rotation += dt * 0.03;
    pad.driftPhase += dt * 0.42;
  }

  for (const patch of world.patches) {
    patch.x += patch.vx * dt;
    patch.y += patch.vy * dt;
    if (patch.x < -patch.radius) patch.x = world.width + patch.radius;
    if (patch.x > world.width + patch.radius) patch.x = -patch.radius;
    if (patch.y < -patch.radius) patch.y = world.height + patch.radius;
    if (patch.y > world.height + patch.radius) patch.y = -patch.radius;
  }

  for (const b of world.bubbles) {
    b.y -= b.vy * dt;
    b.x += Math.sin(nowSec * 1.2 + b.phase) * 4 * dt;
    if (b.y < -10) {
      b.y = world.height + 10;
      b.x = ((b.x + world.width * 0.37) % world.width);
    }
  }

  for (const p of world.pellets) {
    if (!p.active) continue;
    p.claim = 0;
    p.age += dt;
    if (p.age >= p.maxAge) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
  }

  for (const r of world.ripples) {
    if (!r.active) continue;
    r.radius += (58 + r.strength * 24) * dt;
    r.opacity -= 0.33 * dt;
    if (r.opacity <= 0.01 || r.radius >= r.maxRadius) {
      r.active = false;
    }
  }

  for (const koi of world.kois) {
    stepKoi(
      koi,
      world.kois,
      world.pellets,
      world.target,
      world.current,
      world.avoidRects,
      world.obstacles,
      world.width,
      world.height,
      dt,
      nowSec,
      world.calmness,
      (pellet) => {
        pellet.active = false;
        koi.kick = 1;
        spawnRipple(world, pellet.x, pellet.y, 0.55, "water");
      }
    );

    // Subtle V-shaped tail wake during active tail kicks
    if (koi.kick > 0.65 && Math.random() < dt * 2.4) {
      const tail = koi.segments[koi.segments.length - 1];
      spawnRipple(world, tail.x, tail.y, 0.36, "water", "wake", tail.angle);
    }
  }
}

export function triggerHappyProjectKoi(
  world: PondWorld,
  projectId: SimulationId,
  nowSec: number
) {
  const koi = world.kois.find((k) => k.projectId === projectId);
  if (!koi) return;
  koi.happyUntil = nowSec + 2.2;
  const head = koi.segments[0];
  spawnRipple(world, head.x, head.y, 1.15, "emerald");
}

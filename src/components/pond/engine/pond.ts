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
import type { SimulationId } from "@/types/portfolio";
import { DOMAINS, PROJECTS } from "@/content/portfolio";
import { POND_CONFIG } from "../pondConfig";
import { createPondObstacles, resizePondObstacles } from "./foliage";
import {
  createLabeledPads,
  createLilyPads,
  getCenterTextExclusion,
  resolvePadBounds,
} from "./lilypads";
import { easeInOutCubic, lerp } from "./math";
import { computeKoiLength, createKoiList, createSingleKoi, stepKoi } from "./koi";

export interface PondWorld {
  width: number;
  height: number;
  isMobile: boolean;
  kois: KoiEntity[];
  pellets: FoodPellet[];
  ripples: Ripple[];
  pads: LilyPad[];
  projectPads: LilyPad[];
  obstacles: PondObstacle[];
  patches: LightPatch[];
  bubbles: WaterBubble[];
  specks: WaterSpeck[];
  target: PondTarget | null;
  current: PondCurrent | null;
  avoidRects: RectBox[];
  calmness: number;
  moodBrightness: number;
  decorativePadPresence: number;
  projectPadPresence: number;
  lastPadMood: PondStateSnapshot["mood"];
  cameraX: number;
  cameraY: number;
  cameraZoom: number;
  lowDetailMode: boolean;
  slowFrameStreak: number;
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
  const projectPads = createLabeledPads(
    PROJECTS.map((p) => ({ id: p.id, label: p.name, projectId: p.id })),
    width,
    height,
    obstacles,
    "project"
  );

  return {
    width,
    height,
    isMobile,
    kois: createKoiList(koiCount, width, height, obstacles),
    pellets,
    ripples,
    pads: createLilyPads(width, height, obstacles),
    projectPads,
    obstacles,
    patches,
    bubbles,
    specks,
    target: null,
    current: null,
    avoidRects: [],
    calmness: 0.12,
    moodBrightness: 1,
    decorativePadPresence: 1,
    projectPadPresence: 0,
    lastPadMood: "intro",
    cameraX: width * 0.5,
    cameraY: height * 0.5,
    cameraZoom: 1,
    lowDetailMode: false,
    slowFrameStreak: 0,
  };
}

export function screenToWorld(
  world: PondWorld,
  sx: number,
  sy: number
): { x: number; y: number } {
  const z = world.cameraZoom || 1;
  return {
    x: world.cameraX + (sx - world.width * 0.5) / z,
    y: world.cameraY + (sy - world.height * 0.5) / z,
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

  const projExcl = getCenterTextExclusion(width, height, "project");
  for (const pad of world.projectPads) {
    const safe = resolvePadBounds(
      pad.x * sx,
      pad.y * sy,
      pad.radius,
      world.obstacles,
      world.projectPads,
      pad.id,
      width,
      height,
      projExcl
    );
    pad.x = safe.x;
    pad.y = safe.y;
  }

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
  kind: "ring" | "wake" | "sink" = "ring",
  angle = 0
) {
  const slot = world.ripples.find((r) => !r.active) ?? world.ripples[0];
  slot.active = true;
  slot.x = x;
  slot.y = y;
  if (kind === "sink") {
    slot.radius = 50 + strength * 44;
    slot.maxRadius = 6;
  } else {
    slot.radius = kind === "wake" ? 6 : 8;
    slot.maxRadius = (kind === "wake" ? 42 : 64) + strength * 76;
  }
  slot.opacity = 0.62 * Math.min(1.25, strength);
  slot.strength = strength;
  slot.accent = accent;
  slot.kind = kind;
  slot.angle = angle;
  slot.seed = Math.random() * 10;
}

export function dropFood(world: PondWorld, x: number, y: number) {
  const targetCount = 7 + Math.floor(Math.random() * 7); // 7..13 pellets
  const pattern = Math.floor(Math.random() * 3); // 0: organic scatter, 1: hand-toss arc, 2: multi-clump
  const throwAngle = Math.random() * Math.PI * 2;
  const maxSpread = 28 + Math.random() * 26;
  const clumpCount = 2 + Math.floor(Math.random() * 2);
  const clumps = Array.from({ length: clumpCount }, () => {
    const a = Math.random() * Math.PI * 2;
    const d = 8 + Math.random() * 24;
    return { dx: Math.cos(a) * d, dy: Math.sin(a) * d };
  });

  let dropped = 0;
  for (let i = 0; i < world.pellets.length && dropped < targetCount; i++) {
    const p = world.pellets[i];
    if (p.active) continue;

    let angle = Math.random() * Math.PI * 2;
    let dist = Math.sqrt(Math.random()) * maxSpread;
    let px = x;
    let py = y;

    if (pattern === 1) {
      // Hand-toss arc: elongated fan in a random direction
      const fan = (Math.random() - 0.5) * 1.15;
      angle = throwAngle + fan;
      dist = 6 + Math.random() * (maxSpread * 1.25);
      px = x + Math.cos(angle) * dist;
      py = y + Math.sin(angle) * dist;
    } else if (pattern === 2) {
      // Multi-clump: 2-3 uneven clusters plus stray crumbs
      const c = clumps[dropped % clumps.length];
      angle = Math.random() * Math.PI * 2;
      dist = Math.random() * 14;
      px = x + c.dx + Math.cos(angle) * dist;
      py = y + c.dy + Math.sin(angle) * dist;
    } else {
      px = x + Math.cos(angle) * dist;
      py = y + Math.sin(angle) * dist;
    }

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

    const driftSpeed = 4 + Math.random() * 14;
    const driftAngle = pattern === 1 ? angle + (Math.random() - 0.5) * 0.4 : Math.random() * Math.PI * 2;

    p.active = true;
    p.x = px;
    p.y = py;
    p.vx = Math.cos(driftAngle) * driftSpeed;
    p.vy = Math.sin(driftAngle) * driftSpeed;
    p.radius = 2.4 + Math.random() * 1.4;
    p.age = 0;
    p.maxAge = POND_CONFIG.pelletLifetimeSec * (0.8 + Math.random() * 0.35);
    p.claim = 0;
    dropped++;
  }
  spawnRipple(world, x, y, 0.85 + Math.random() * 0.25, "water");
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

  const workAnchorsDesktop: Array<[number, number]> = [
    [0.58, 0.28],
    [0.8, 0.3],
    [0.58, 0.68],
    [0.8, 0.68],
  ];

  const workAnchorsMobile: Array<[number, number]> = [
    [0.26, 0.28],
    [0.74, 0.28],
    [0.26, 0.72],
    [0.74, 0.72],
  ];

  const minDim = Math.min(width, height);

  for (let i = 0; i < world.pads.length; i++) {
    const pad = world.pads[i];
    const isActiveDomain =
      mood === "work" && pad.domainId === snapshot.activeDomain;
    pad.highlighted = isActiveDomain;

    const baseR = pad.baseRadiusRatio * minDim * baseScale;
    pad.targetRadius = Math.max(22, baseR * (isActiveDomain ? 1.15 : 1));

    let rawX = pad.homeNx * width;
    let rawY = pad.homeNy * height;

    if (mood === "work" && pad.domainId) {
      const idx = DOMAINS.findIndex((d) => d.id === pad.domainId);
      const anchor = (isMobile ? workAnchorsMobile : workAnchorsDesktop)[
        Math.max(0, idx)
      ];
      if (anchor) {
        rawX = anchor[0] * width;
        rawY = anchor[1] * height;
      }
    }

    const bounded = resolvePadBounds(
      rawX,
      rawY,
      pad.targetRadius,
      world.obstacles,
      world.pads,
      pad.id,
      width,
      height
    );
    pad.targetX = bounded.x;
    pad.targetY = bounded.y;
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
    const safe = resolvePadBounds(
      pad.x,
      pad.y,
      pad.radius,
      world.obstacles,
      world.pads,
      pad.id,
      world.width,
      world.height
    );
    pad.x = safe.x;
    pad.y = safe.y;
    pad.rotation += dt * 0.03;
    pad.driftPhase += dt * 0.42;
  }

  // Staggered random dip/rise per lily pad on mood transitions
  if (snapshot.mood !== world.lastPadMood) {
    const prevWasDecor =
      world.lastPadMood === "intro" || world.lastPadMood === "contact";
    const nextIsDecor =
      snapshot.mood === "intro" || snapshot.mood === "contact";

    if (prevWasDecor !== nextIsDecor) {
      for (const pad of world.pads) {
        pad.transitionDelay = Math.random() * 0.45;
        pad.ripplePending = true;
      }
    }
    if (world.lastPadMood === "projects" || snapshot.mood === "projects") {
      for (const pad of world.projectPads) {
        pad.transitionDelay = Math.random() * 0.48;
        pad.ripplePending = true;
      }
    }
    world.lastPadMood = snapshot.mood;
  }

  // Dip decorative lily pads down when Projects labeled pads rise (each at its own staggered time)
  const targetPadPresence = snapshot.mood === "projects" ? 0 : 1;
  world.decorativePadPresence = lerp(
    world.decorativePadPresence,
    targetPadPresence,
    Math.min(1, dt * 4.2)
  );
  for (const pad of world.pads) {
    if (pad.presence === undefined) pad.presence = world.decorativePadPresence;
    if (pad.transitionDelay && pad.transitionDelay > 0) {
      pad.transitionDelay = Math.max(0, pad.transitionDelay - dt);
    } else {
      if (pad.ripplePending) {
        pad.ripplePending = false;
        const rising = targetPadPresence > 0.5;
        spawnRipple(
          world,
          pad.x,
          pad.y,
          rising ? 1.2 : 1.05,
          rising ? "emerald" : "water",
          rising ? "ring" : "sink"
        );
      }
      pad.presence = lerp(pad.presence, targetPadPresence, Math.min(1, dt * 5.4));
    }
  }

  const targetProjPresence = snapshot.mood === "projects" ? 1 : 0;
  world.projectPadPresence = lerp(
    world.projectPadPresence,
    targetProjPresence,
    Math.min(1, dt * 4.2)
  );
  for (const pad of world.projectPads) {
    if (pad.presence === undefined) pad.presence = world.projectPadPresence;
    if (pad.transitionDelay && pad.transitionDelay > 0) {
      pad.transitionDelay = Math.max(0, pad.transitionDelay - dt);
    } else {
      if (pad.ripplePending) {
        pad.ripplePending = false;
        const rising = targetProjPresence > 0.5;
        spawnRipple(
          world,
          pad.x,
          pad.y,
          rising ? 1.4 : 1.1,
          rising ? "emerald" : "water",
          rising ? "ring" : "sink"
        );
      }
      pad.presence = lerp(pad.presence, targetProjPresence, Math.min(1, dt * 5.4));
    }
  }

  const projExcl = getCenterTextExclusion(world.width, world.height, "project");
  const openPadRef =
    snapshot.mood === "projects" && snapshot.openProject
      ? world.projectPads.find((p) => p.projectId === snapshot.openProject) ?? null
      : null;

  for (const pad of world.projectPads) {
    pad.highlighted = pad.projectId === snapshot.activeProject;
    pad.rotation += (pad.rotSpeed ?? 0.025) * dt;
    pad.driftPhase += dt * 0.42;
    const isOpen =
      snapshot.mood === "projects" && snapshot.openProject === pad.projectId;
    const minDim = Math.min(world.width, world.height);
    const baseScale = world.isMobile ? 0.56 : 0.78;
    const restR = Math.max(26, pad.baseRadiusRatio * minDim * baseScale);
    const openR = world.isMobile
      ? Math.min(138, world.width * 0.31)
      : Math.min(172, minDim * 0.22);
    pad.targetRadius = isOpen ? openR : restR;
    pad.radius = lerp(pad.radius, pad.targetRadius, Math.min(1, dt * 4.5));

    if (isOpen) {
      const safeOpen = resolvePadBounds(
        pad.x,
        pad.y,
        pad.radius + 12,
        world.obstacles,
        [],
        pad.id,
        world.width,
        world.height
      );
      pad.x = lerp(pad.x, safeOpen.x, Math.min(1, dt * 4.5));
      pad.y = lerp(pad.y, safeOpen.y, Math.min(1, dt * 4.5));
    } else if (openPadRef) {
      // Gently push non-open project pads clear of the expanded open pad
      const safeOther = resolvePadBounds(
        pad.x,
        pad.y,
        pad.radius + 14,
        world.obstacles,
        [openPadRef],
        pad.id,
        world.width,
        world.height,
        projExcl
      );
      pad.x = lerp(pad.x, safeOther.x, Math.min(1, dt * 5.0));
      pad.y = lerp(pad.y, safeOther.y, Math.min(1, dt * 5.0));
    }
  }

  // Cinematic camera pan & zoom onto opened project lily pad
  const openPad =
    snapshot.mood === "projects" && snapshot.openProject
      ? world.projectPads.find((p) => p.projectId === snapshot.openProject) ?? null
      : null;
  const targetCamX = openPad ? openPad.x : world.width * 0.5;
  const targetCamY = openPad ? openPad.y : world.height * 0.5;
  const targetZoom = openPad ? (world.isMobile ? 1.42 : 1.62) : 1;
  const camRate = Math.min(1, dt * 4.2);
  world.cameraX = lerp(world.cameraX, targetCamX, camRate);
  world.cameraY = lerp(world.cameraY, targetCamY, camRate);
  world.cameraZoom = lerp(world.cameraZoom, targetZoom, camRate);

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
    if (r.kind === "sink") {
      r.radius -= (48 + r.strength * 20) * dt;
      r.opacity -= 0.42 * dt;
      if (r.opacity <= 0.01 || r.radius <= r.maxRadius) {
        r.active = false;
      }
    } else {
      r.radius += (58 + r.strength * 24) * dt;
      r.opacity -= 0.33 * dt;
      if (r.opacity <= 0.01 || r.radius >= r.maxRadius) {
        r.active = false;
      }
    }
  }

  for (const koi of world.kois) {
    const effectiveSpeedFactor = snapshot.customization.speedMix
      ? koi.speedFactor
      : 1;
    const effectiveSizeFactor = snapshot.customization.sizeMix
      ? koi.sizeFactor
      : 1;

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
      },
      snapshot.customization.speedScale * effectiveSpeedFactor
    );

    const targetLen = computeKoiLength(
      world.width,
      world.height,
      effectiveSizeFactor * snapshot.customization.sizeScale
    );
    koi.length = lerp(koi.length, targetLen, Math.min(1, dt * 6));

    if (snapshot.customization.patternChoice !== "mix") {
      koi.pattern = snapshot.customization.patternChoice;
    }
    if (snapshot.customization.turnChoice !== "mix") {
      koi.turnStyle = snapshot.customization.turnChoice;
    }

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

export function addKoiToWorld(
  world: PondWorld,
  patternChoice: PondStateSnapshot["customization"]["patternChoice"]
) {
  if (world.kois.length >= 12) return;
  const nextId = world.kois.reduce((m, k) => Math.max(m, k.id), -1) + 1;
  const patternOverride = patternChoice === "mix" ? undefined : patternChoice;
  const newKoi = createSingleKoi(
    nextId,
    world.width,
    world.height,
    world.obstacles,
    world.kois,
    patternOverride
  );
  world.kois.push(newKoi);
  const head = newKoi.segments[0];
  spawnRipple(world, head.x, head.y, 1.15, "emerald");
}

export function removeKoiFromWorld(world: PondWorld) {
  if (world.kois.length <= 1) return;
  const removed = world.kois.pop();
  if (removed) {
    const head = removed.segments[0];
    spawnRipple(world, head.x, head.y, 0.85, "water", "sink");
  }
}

export function randomizePondEnvironment(world: PondWorld) {
  world.obstacles = createPondObstacles(world.width, world.height);
  world.pads = createLilyPads(world.width, world.height, world.obstacles);
  for (const pad of world.pads) {
    spawnRipple(world, pad.x, pad.y, 1.1, "emerald");
  }
}

export function randomizeKoiSizes(world: PondWorld) {
  for (const koi of world.kois) {
    koi.sizeFactor = 0.72 + Math.random() * 0.65;
    const head = koi.segments[0];
    spawnRipple(world, head.x, head.y, 0.7, "water");
  }
}

export function randomizeKoiSpeeds(world: PondWorld) {
  for (const koi of world.kois) {
    koi.speedFactor = 0.6 + Math.random() * 0.95;
    koi.kick = Math.max(koi.kick, 0.65);
    const head = koi.segments[0];
    spawnRipple(world, head.x, head.y, 0.7, "water");
  }
}

export function resetWorldKoi(world: PondWorld) {
  const count = world.isMobile
    ? POND_CONFIG.mobileKoiCount
    : POND_CONFIG.desktopKoiCount;
  world.kois = createKoiList(count, world.width, world.height, world.obstacles);
}

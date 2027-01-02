"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { POND_CONFIG } from "./pondConfig";
import { pondStore } from "./pondStore";
import {
  addKoiToWorld,
  createPondWorld,
  dropFood,
  handleWaterClick,
  randomizeKoiSizes,
  randomizeKoiSpeeds,
  randomizePondEnvironment,
  removeKoiFromWorld,
  resetWorldKoi,
  resizePondWorld,
  screenToWorld,
  spawnRipple,
  stepPondWorld,
  triggerHappyProjectKoi,
  type PondWorld,
} from "./engine/pond";
import { renderPond, sampleKoiTintAt } from "./engine/render";
import { sampleWaterCausticLight } from "./engine/water";
import {
  createWaterWebGLRenderer,
  type WaterWebGLRenderer,
} from "./engine/waterWebGL";
import type { LilyPad, RectBox } from "@/types/pond";

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'a, button, input, textarea, select, [role="button"], [role="tab"], [role="dialog"], [data-pond-panel]'
    )
  );
}

function collectAvoidRects(): RectBox[] {
  const nodes = document.querySelectorAll(
    "[data-pond-panel], header, footer a, #intro a"
  );
  const rects: RectBox[] = [];
  const vh = window.innerHeight;
  nodes.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh || r.width === 0 || r.height === 0) return;
    rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  });
  return rects;
}

export function PondCanvas() {
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<PondWorld | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const glCanvas = glCanvasRef.current;
    const waterGL: WaterWebGLRenderer | null = glCanvas
      ? createWaterWebGLRenderer(glCanvas)
      : null;

    const configureSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isMobile = w < POND_CONFIG.mobileBreakpoint;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);

      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (waterGL) {
        waterGL.resize(w, h, Math.min(dpr, 1.25));
      }

      if (!worldRef.current) {
        const created = createPondWorld(w, h);
        worldRef.current = created;
        pondStore.setKoiCount(created.kois.length);
      } else {
        resizePondWorld(worldRef.current, w, h);
      }
      if (worldRef.current) {
        worldRef.current.avoidRects = collectAvoidRects();
      }
    };

    configureSize();

    pondStore.registerSamplers({
      sampleLight: (x, y) => {
        return worldRef.current
          ? sampleWaterCausticLight(x, y, performance.now() / 1000)
          : 0;
      },
      sampleKoiTint: (x, y, out) => {
        const w = worldRef.current;
        return w ? sampleKoiTintAt(w, x, y, out) : false;
      },
    });

    const unsubCmd = pondStore.subscribeCommands((cmd) => {
      const world = worldRef.current;
      if (!world) return;
      const nowSec = performance.now() / 1000;

      if (cmd.type === "feed") {
        dropFood(world, cmd.x, cmd.y);
      } else if (cmd.type === "ripple") {
        spawnRipple(world, cmd.x, cmd.y, cmd.strength, cmd.accent);
      } else if (cmd.type === "attract") {
        const koi = cmd.projectId
          ? world.kois.find((k) => k.projectId === cmd.projectId)
          : undefined;
        world.target = {
          x: cmd.x,
          y: cmd.y,
          koiId: koi?.id,
          expiresAt: nowSec + 2.0,
        };
      } else if (cmd.type === "current") {
        world.current = {
          vx: cmd.vx,
          vy: cmd.vy,
          expiresAt: nowSec + 1.4,
        };
      } else if (cmd.type === "happy") {
        triggerHappyProjectKoi(world, cmd.projectId, nowSec);
      } else if (cmd.type === "addKoi") {
        addKoiToWorld(world, pondStore.getSnapshot().customization.patternChoice);
        pondStore.setKoiCount(world.kois.length);
      } else if (cmd.type === "removeKoi") {
        removeKoiFromWorld(world);
        pondStore.setKoiCount(world.kois.length);
      } else if (cmd.type === "randomize") {
        randomizePondEnvironment(world);
      } else if (cmd.type === "randomizeFishSizes") {
        randomizeKoiSizes(world);
      } else if (cmd.type === "randomizeFishSpeeds") {
        randomizeKoiSpeeds(world);
      } else if (cmd.type === "resetKoi") {
        resetWorldKoi(world);
        pondStore.setKoiCount(world.kois.length);
      }
    });

    let lastPointerRipple = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType === "touch") return;

      if (isInteractiveTarget(e.target)) {
        document.body.classList.remove("cursor-pointer");
        return;
      }

      const w = worldRef.current;
      if (w) {
        const pt = screenToWorld(w, e.clientX, e.clientY);
        const pads = w.projectPadPresence > 0.45 ? w.projectPads : null;
        const hoveringPad =
          pads?.some(
            (p) => Math.hypot(pt.x - p.x, pt.y - p.y) <= p.radius + 8
          ) ?? false;
        document.body.classList.toggle("cursor-pointer", hoveringPad);
      }

      const now = performance.now();
      if (now - lastPointerRipple < 240) return;
      lastPointerRipple = now;
      pondStore.ripple(e.clientX, e.clientY, 0.32, "water");
      if (worldRef.current && (!worldRef.current.target || worldRef.current.target.expiresAt < now / 1000)) {
        pondStore.attractTo(e.clientX, e.clientY);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (isInteractiveTarget(e.target)) return;
      const world = worldRef.current;
      if (!world) return;
      const pt = screenToWorld(world, e.clientX, e.clientY);
      const snap = pondStore.getSnapshot();

      const activePads: LilyPad[] | null =
        world.projectPadPresence > 0.45 ? world.projectPads : null;
      if (activePads) {
        const hitPad = activePads.find(
          (p) => Math.hypot(pt.x - p.x, pt.y - p.y) <= p.radius + 8
        );
        if (hitPad && hitPad.projectId) {
          pondStore.setOpenProject(hitPad.projectId);
          pondStore.ripple(hitPad.x, hitPad.y, 1.35, "emerald");
          pondStore.attractTo(hitPad.x, hitPad.y, hitPad.projectId);
          return;
        }
      }

      if (snap.openProject) {
        pondStore.setOpenProject(null);
        return;
      }

      const fed = handleWaterClick(
        world,
        pt.x,
        pt.y,
        performance.now() / 1000
      );
      if (fed && !pondStore.getSnapshot().hasFed) {
        pondStore.feed(e.clientX, e.clientY);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (isInteractiveTarget(e.target)) return;
      e.preventDefault();
      pondStore.feed(e.clientX, e.clientY);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag =
        e.target instanceof HTMLElement ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "Escape" && pondStore.getSnapshot().openProject) {
        pondStore.setOpenProject(null);
      } else if (e.code === "Space" && tag !== "button" && tag !== "a") {
        e.preventDefault();
        pondStore.togglePause();
      } else if (e.key === "1") {
        pondStore.setWaterTheme(1);
      } else if (e.key === "2") {
        pondStore.setWaterTheme(2);
      } else if (e.key === "3") {
        pondStore.setWaterTheme(3);
      }
    };

    let avoidRaf = 0;
    const refreshAvoidRects = () => {
      if (avoidRaf) return;
      avoidRaf = window.requestAnimationFrame(() => {
        avoidRaf = 0;
        if (worldRef.current) {
          worldRef.current.avoidRects = collectAvoidRects();
        }
      });
    };

    window.addEventListener("resize", configureSize);
    window.addEventListener("scroll", refreshAvoidRects, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("click", onClick);
    window.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);

    const unsubStore = pondStore.subscribe(() => {
      refreshAvoidRects();
    });

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const world = worldRef.current;
      if (!world) return;

      const snapshot = pondStore.getSnapshot();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden && !snapshot.paused) {
        if (reducedMotion) {
          renderPond(ctx, world, snapshot, now / 1000, waterGL);
          return;
        }
        stepPondWorld(world, snapshot, dt, now / 1000);
        renderPond(ctx, world, snapshot, now / 1000, waterGL);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    if (reducedMotion && worldRef.current) {
      renderPond(
        ctx,
        worldRef.current,
        pondStore.getSnapshot(),
        performance.now() / 1000,
        waterGL
      );
      const unsubStatic = pondStore.subscribe(() => {
        if (worldRef.current) {
          renderPond(
            ctx,
            worldRef.current,
            pondStore.getSnapshot(),
            performance.now() / 1000,
            waterGL
          );
        }
      });
      return () => {
        unsubStatic();
        unsubStore();
        unsubCmd();
        waterGL?.dispose();
        window.removeEventListener("resize", configureSize);
        window.removeEventListener("scroll", refreshAvoidRects);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("click", onClick);
        window.removeEventListener("contextmenu", onContextMenu);
        window.removeEventListener("keydown", onKeyDown);
        pondStore.registerSamplers(null);
      };
    }

    rafId = window.requestAnimationFrame(frame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (avoidRaf) window.cancelAnimationFrame(avoidRaf);
      unsubStore();
      unsubCmd();
      waterGL?.dispose();
      document.body.classList.remove("cursor-pointer");
      pondStore.registerSamplers(null);
      window.removeEventListener("resize", configureSize);
      window.removeEventListener("scroll", refreshAvoidRects);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("click", onClick);
      window.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [reducedMotion]);

  return (
    <>
      <canvas
        ref={glCanvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 h-full w-full pointer-events-none"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 h-full w-full pointer-events-none"
      />
    </>
  );
}

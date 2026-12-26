"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { POND_CONFIG } from "./pondConfig";
import { pondStore } from "./pondStore";
import { usePondSection } from "./usePondSection";
import {
  createPondWorld,
  dropFood,
  resizePondWorld,
  spawnRipple,
  stepPondWorld,
  triggerHappyProjectKoi,
  type PondWorld,
} from "./engine/pond";
import { renderPond } from "./engine/render";

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'a, button, input, textarea, select, [role="button"], [role="tab"], [role="dialog"], [data-pond-panel]'
    )
  );
}

export function PondCanvas() {
  usePondSection();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<PondWorld | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const configureSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isMobile = w < POND_CONFIG.mobileBreakpoint;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!worldRef.current) {
        const created = createPondWorld(w, h);
        worldRef.current = created;
        pondStore.setKoiCount(created.kois.length);
      } else {
        resizePondWorld(worldRef.current, w, h);
      }
    };

    configureSize();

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
      } else if (cmd.type === "happy") {
        triggerHappyProjectKoi(world, cmd.projectId, nowSec);
      }
    });

    const onClick = (e: MouseEvent) => {
      if (isInteractiveTarget(e.target)) return;
      pondStore.feed(e.clientX, e.clientY);
    };

    const onContextMenu = (e: MouseEvent) => {
      if (isInteractiveTarget(e.target)) return;
      e.preventDefault();
      pondStore.feed(e.clientX, e.clientY);
    };

    let lastPointerRipple = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType === "touch") return;
      if (isInteractiveTarget(e.target)) return;
      const now = performance.now();
      if (now - lastPointerRipple < 240) return;
      lastPointerRipple = now;
      pondStore.ripple(e.clientX, e.clientY, 0.28, "water");
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag =
        e.target instanceof HTMLElement ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "Space" && tag !== "button" && tag !== "a") {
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

    window.addEventListener("resize", configureSize);
    window.addEventListener("click", onClick);
    window.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("keydown", onKeyDown);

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
          // Render static calm state once or on state changes
          renderPond(ctx, world, snapshot, now / 1000);
          return;
        }
        stepPondWorld(world, snapshot, dt, now / 1000);
      }

      renderPond(ctx, world, snapshot, now / 1000);
      rafId = window.requestAnimationFrame(frame);
    };

    if (reducedMotion && worldRef.current) {
      renderPond(
        ctx,
        worldRef.current,
        pondStore.getSnapshot(),
        performance.now() / 1000
      );
      const unsubStatic = pondStore.subscribe(() => {
        if (worldRef.current) {
          renderPond(
            ctx,
            worldRef.current,
            pondStore.getSnapshot(),
            performance.now() / 1000
          );
        }
      });
      return () => {
        unsubStatic();
        unsubCmd();
        window.removeEventListener("resize", configureSize);
        window.removeEventListener("click", onClick);
        window.removeEventListener("contextmenu", onContextMenu);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("keydown", onKeyDown);
      };
    }

    rafId = window.requestAnimationFrame(frame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      unsubCmd();
      window.removeEventListener("resize", configureSize);
      window.removeEventListener("click", onClick);
      window.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 h-full w-full pointer-events-none"
    />
  );
}

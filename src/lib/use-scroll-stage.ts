"use client";

import { useEffect, useRef, useState } from "react";
import type { ScrollStageId } from "@/types/portfolio";
import type { PondMood } from "@/types/pond";
import { pondStore } from "@/components/pond/pondStore";

function stageForProgress(p: number): ScrollStageId {
  if (p < 0.16) return "hello";
  if (p < 0.36) return "intro";
  if (p < 0.60) return "skills";
  if (p < 0.84) return "projects";
  return "contact";
}

function moodForStage(stage: ScrollStageId): PondMood {
  if (stage === "hello" || stage === "intro") return "intro";
  if (stage === "skills") return "work";
  if (stage === "projects") return "projects";
  return "contact";
}

/**
 * Tracks smoothed scroll progress (0..1) and emits stage updates only when
 * crossing stage thresholds so the 60fps pond canvas never suffers React churn.
 */
export function useScrollStage(reducedMotion: boolean): ScrollStageId {
  const [stage, setStage] = useState<ScrollStageId>("hello");
  const currentRef = useRef(0);
  const targetRef = useRef(0);
  const lastStageRef = useRef<ScrollStageId>("hello");

  useEffect(() => {
    const readTarget = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      targetRef.current = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    };

    readTarget();
    window.addEventListener("scroll", readTarget, { passive: true });
    window.addEventListener("resize", readTarget);

    let rafId = 0;
    let lastTick = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000));
      lastTick = now;

      if (reducedMotion) {
        currentRef.current = targetRef.current;
      } else {
        const lerpRate = 1 - Math.exp(-7.5 * dt);
        currentRef.current += (targetRef.current - currentRef.current) * lerpRate;
      }

      const nextStage = stageForProgress(currentRef.current);
      if (nextStage !== lastStageRef.current) {
        lastStageRef.current = nextStage;
        setStage(nextStage);
        pondStore.setMood(moodForStage(nextStage));
        pondStore.ripple(
          window.innerWidth * 0.5,
          window.innerHeight * 0.5,
          0.55,
          "emerald"
        );
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("scroll", readTarget);
      window.removeEventListener("resize", readTarget);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return stage;
}

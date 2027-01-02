"use client";

import { useEffect, useRef, useState } from "react";

const ASCII_GLYPHS = "=+-~*:./\\#";

/**
 * Smoothly transforms displayed text into `target` through brief ASCII
 * character morphing whenever `triggerKey` or `target` changes.
 * Respects `reducedMotion` by updating immediately without scramble frames.
 */
export function useAsciiScramble(
  target: string,
  triggerKey: string,
  reducedMotion: boolean,
  durationMs = 420
): string {
  const [display, setDisplay] = useState(target);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (reducedMotion) return;

    const start = performance.now();
    let lastUpdate = 0;
    const len = target.length;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      if (progress < 1 && now - lastUpdate < 33) {
        rafRef.current = window.requestAnimationFrame(tick);
        return;
      }
      lastUpdate = now;
      const revealedCount = Math.floor(progress * len);

      let next = "";
      for (let i = 0; i < len; i++) {
        const ch = target[i];
        if (ch === " " || ch === "\n") {
          next += ch;
        } else if (i < revealedCount || progress >= 1) {
          next += ch;
        } else {
          const glyphIndex =
            (Math.floor(elapsed / 35) + i * 7) % ASCII_GLYPHS.length;
          next += ASCII_GLYPHS[glyphIndex];
        }
      }

      setDisplay(next);
      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [target, triggerKey, reducedMotion, durationMs]);

  return reducedMotion ? target : display;
}

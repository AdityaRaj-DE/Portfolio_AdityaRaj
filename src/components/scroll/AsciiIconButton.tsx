"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

const BRACKET_FRAMES: ReadonlyArray<readonly [string, string]> = [
  ["/", "\\"],
  ["<", ">"],
  ["#", "%"],
  ["{", "}"],
  ["[", "]"],
];

export function AsciiIconButton({
  icon,
  ariaLabel,
  active = false,
  onClick,
}: {
  icon: ReactNode;
  ariaLabel: string;
  active?: boolean;
  onClick: () => void;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [frameIdx, setFrameIdx] = useState(BRACKET_FRAMES.length - 1);
  const [glitching, setGlitching] = useState(false);
  const timerRef = useRef<number>(0);

  const triggerGlitch = () => {
    if (reducedMotion) return;
    window.clearInterval(timerRef.current);
    setGlitching(true);
    let step = 0;
    setFrameIdx(0);

    timerRef.current = window.setInterval(() => {
      step++;
      if (step >= BRACKET_FRAMES.length - 1) {
        window.clearInterval(timerRef.current);
        setFrameIdx(BRACKET_FRAMES.length - 1);
        setGlitching(false);
      } else {
        setFrameIdx(step);
      }
    }, 45);
  };

  useEffect(() => {
    return () => window.clearInterval(timerRef.current);
  }, []);

  const [leftB, rightB] = BRACKET_FRAMES[frameIdx];

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onMouseEnter={triggerGlitch}
      onClick={() => {
        triggerGlitch();
        onClick();
      }}
      className={`inline-flex items-center gap-1.5 px-1.5 py-1 font-mono text-sm text-[#f0f7f5] hover:text-white transition-opacity drop-shadow-[0_2px_8px_rgba(1,9,11,0.9)] ${
        active ? "opacity-100" : "opacity-85 hover:opacity-100"
      } ${glitching ? "ascii-btn-glitch" : ""}`}
    >
      <span aria-hidden="true" className="opacity-70">
        {leftB}
      </span>
      <span className="inline-flex items-center justify-center">{icon}</span>
      <span aria-hidden="true" className="opacity-70">
        {rightB}
      </span>
    </button>
  );
}

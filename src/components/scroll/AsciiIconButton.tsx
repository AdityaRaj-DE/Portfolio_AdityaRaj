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
  label,
  ariaLabel,
  active = false,
  dimmed = false,
  disabled = false,
  href,
  target,
  rel,
  className = "",
  onClick,
}: {
  icon?: ReactNode;
  label?: ReactNode;
  ariaLabel: string;
  active?: boolean;
  dimmed?: boolean;
  disabled?: boolean;
  href?: string;
  target?: string;
  rel?: string;
  className?: string;
  onClick?: () => void;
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

  const classes = `inline-flex items-center gap-1 px-1 py-0.5 font-mono text-xs text-[#f0f7f5] hover:text-white transition-opacity drop-shadow-[0_2px_8px_rgba(1,9,11,0.9)] disabled:opacity-30 disabled:pointer-events-none ${
    active
      ? "opacity-100 font-semibold"
      : dimmed
        ? "opacity-50 hover:opacity-95"
        : "opacity-85 hover:opacity-100"
  } ${glitching ? "ascii-btn-glitch" : ""} ${className}`;

  const content = (
    <>
      <span aria-hidden="true" className={active ? "opacity-95" : "opacity-60"}>
        {leftB}
      </span>
      {icon && (
        <span className="inline-flex items-center justify-center">{icon}</span>
      )}
      {label && <span>{label}</span>}
      <span aria-hidden="true" className={active ? "opacity-95" : "opacity-60"}>
        {rightB}
      </span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        aria-label={ariaLabel}
        onMouseEnter={() => triggerGlitch()}
        onClick={() => {
          triggerGlitch();
          onClick?.();
        }}
        className={classes}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={active || undefined}
      disabled={disabled}
      onMouseEnter={() => !disabled && triggerGlitch()}
      onClick={() => {
        if (disabled) return;
        triggerGlitch();
        onClick?.();
      }}
      className={classes}
    >
      {content}
    </button>
  );
}

"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { drawLabeledAsciiPad } from "@/components/pond/engine/lilypads";

export function AsciiLilyPad({
  label,
  slotClass,
  visible,
  active,
  tabIndex,
  radius = 44,
  notchAngle = 0.6,
  seed = 17,
  onClick,
}: {
  label: string;
  slotClass: string;
  visible: boolean;
  active: boolean;
  tabIndex: number;
  radius?: number;
  notchAngle?: number;
  seed?: number;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawLabeledAsciiPad(canvas, radius, notchAngle, active, seed);
  }, [radius, notchAngle, active, seed]);

  return (
    <button
      type="button"
      tabIndex={tabIndex}
      onClick={onClick}
      aria-label={label}
      className={`ascii-lilypad ${slotClass} group inline-flex items-center justify-center ${
        visible
          ? "ascii-lilypad-visible pointer-events-auto opacity-100 scale-100"
          : "pointer-events-none opacity-0 scale-50"
      } ${active ? "ascii-lilypad-active" : ""}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="w-24 h-24 sm:w-28 sm:h-28 pointer-events-none transition-transform duration-300 group-hover:scale-105"
      />
      <span className="absolute inset-0 flex items-center justify-center px-2 font-mono text-[11px] sm:text-xs font-semibold tracking-wide text-[#f0fbf7] text-center leading-tight drop-shadow-[0_1px_4px_rgba(1,9,11,0.95)] pointer-events-none">
        {label}
      </span>
    </button>
  );
}

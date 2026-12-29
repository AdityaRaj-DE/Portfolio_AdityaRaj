"use client";

import { useEffect, useRef } from "react";
import {
  ASCII_EDGE_GLYPHS,
  BAKED_ASCII_HEADINGS,
} from "@/content/asciiHeadings";
import type { AsciiHeadingKey } from "@/types/portfolio";

const INTERIOR_GLYPHS = ["@", "#", "%", "=", "+"] as const;

export function AsciiWordArt({
  headingKey,
  reducedMotion,
}: {
  headingKey: AsciiHeadingKey;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const monoFont =
      window
        .getComputedStyle(document.documentElement)
        .getPropertyValue("--font-mono-loaded")
        .trim() || "monospace";

    const pair = BAKED_ASCII_HEADINGS[headingKey];
    let grid = pair.desktop;

    const configure = () => {
      const isMobile = window.innerWidth < 640;
      grid = isMobile ? pair.mobile : pair.desktop;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(grid.width * dpr);
      canvas.height = Math.floor(grid.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    configure();

    const drawFrame = (nowMs: number) => {
      const { width, height, cell, cells } = grid;
      ctx.clearRect(0, 0, width, height);
      ctx.font = `600 ${Math.max(2.6, cell - 0.3)}px ${monoFont}, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const t = reducedMotion ? 0 : nowMs / 1000;
      const tileSize = Math.max(1.6, cell - 0.85);
      const halfTile = tileSize * 0.5;

      for (let i = 0; i < cells.length; i++) {
        const [gx, gy, alpha, isEdge, edgeIdx] = cells[i];
        const cx = (gx + 0.5) * cell;
        const cy = (gy + 0.5) * cell;

        // Slow diagonal sunlight sheen + subtle top-left pond lighting
        const wave = 0.5 + 0.5 * Math.sin(gx * 0.065 - t * 0.44 + gy * 0.045);
        const glint = Math.pow(wave, 2.2);
        const shade = 0.58 + glint * 0.42;

        // Soft pond drop shadow matching koi & lily pad lighting
        ctx.fillStyle = "rgba(2, 12, 14, 0.34)";
        if (isEdge === 0) {
          ctx.fillRect(cx - halfTile + 1.5, cy - halfTile + 1.5, tileSize, tileSize);
        } else {
          ctx.fillText(ASCII_EDGE_GLYPHS[edgeIdx], cx + 1.5, cy + 2);
        }

        if (isEdge === 0) {
          // Delicate mosaic tile tinted in cool pond-white -> bright silver-white
          const tileAlpha = (0.34 + glint * 0.36) * alpha;
          const r = Math.round(196 + glint * 54);
          const g = Math.round(224 + glint * 30);
          const b = Math.round(218 + glint * 34);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${tileAlpha.toFixed(2)})`;
          ctx.fillRect(cx - halfTile, cy - halfTile, tileSize, tileSize);

          const glyphIdx =
            Math.floor((1 - shade) * 3.5 + ((gx + gy) % 2)) %
            INTERIOR_GLYPHS.length;
          const glyphAlpha = 0.56 + glint * 0.34;
          ctx.fillStyle = `rgba(244, 252, 250, ${glyphAlpha.toFixed(2)})`;
          ctx.fillText(INTERIOR_GLYPHS[glyphIdx], cx, cy + 0.3);
        } else {
          // Crisp directional ASCII edge outline
          const edgeAlpha = (0.52 + glint * 0.36) * Math.min(1, alpha * 1.3);
          ctx.fillStyle = `rgba(232, 246, 242, ${edgeAlpha.toFixed(2)})`;
          ctx.fillText(ASCII_EDGE_GLYPHS[edgeIdx], cx, cy + 0.3);
        }
      }
    };

    if (reducedMotion) {
      const onResize = () => {
        configure();
        drawFrame(0);
      };
      drawFrame(0);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }

    let rafId = 0;
    const onResize = () => configure();
    window.addEventListener("resize", onResize);

    const loop = (now: number) => {
      drawFrame(now);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", onResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [headingKey, reducedMotion]);

  return (
    <div className="flex justify-center items-center pointer-events-none">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="max-w-full h-auto"
      />
    </div>
  );
}

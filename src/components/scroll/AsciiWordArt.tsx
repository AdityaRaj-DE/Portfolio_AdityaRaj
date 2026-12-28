"use client";

import { useEffect, useRef } from "react";
import type { SampledAsciiCell } from "@/types/portfolio";

const INTERIOR_GLYPHS = ["@", "#", "%", "=", "+"] as const;

function pickEdgeGlyph(
  aLeft: number,
  aRight: number,
  aUp: number,
  aDown: number,
  alpha: number
): string {
  const gx = aRight - aLeft;
  const gy = aDown - aUp;
  const mag = Math.hypot(gx, gy);
  if (mag < 0.08) return alpha > 0.42 ? ":" : ".";

  const angle = Math.atan2(gy, gx);
  const absCos = Math.abs(Math.cos(angle));
  const absSin = Math.abs(Math.sin(angle));

  if (absCos > 0.84) return "|";
  if (absSin > 0.84) return "-";
  return gx * gy > 0 ? "/" : "\\";
}

function sampleWordGrid(
  word: string,
  fontFamily: string,
  fontPx: number,
  cell: number
): { cells: SampledAsciiCell[]; width: number; height: number } {
  const off = document.createElement("canvas");
  const ctx = off.getContext("2d");
  if (!ctx) return { cells: [], width: 380, height: 150 };

  const font = `${fontPx}px ${fontFamily}`;
  ctx.font = font;
  const metrics = ctx.measureText(word);
  const padX = Math.ceil(cell * 5);
  const padY = Math.ceil(cell * 4);
  const width = Math.ceil(metrics.width + padX * 2);
  const height = Math.ceil(fontPx * 1.28 + padY * 2);

  off.width = width;
  off.height = height;

  ctx.font = font;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(word, width * 0.5, height * 0.53);

  const img = ctx.getImageData(0, 0, width, height).data;
  const alphaAt = (px: number, py: number): number => {
    const x = Math.max(0, Math.min(width - 1, Math.round(px)));
    const y = Math.max(0, Math.min(height - 1, Math.round(py)));
    return img[(y * width + x) * 4 + 3] / 255;
  };

  const cells: SampledAsciiCell[] = [];
  const cols = Math.floor(width / cell);
  const rows = Math.floor(height / cell);

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const cx = (gx + 0.5) * cell;
      const cy = (gy + 0.5) * cell;
      const alpha = alphaAt(cx, cy);
      if (alpha < 0.14) continue;

      const aLeft = alphaAt(cx - cell, cy);
      const aRight = alphaAt(cx + cell, cy);
      const aUp = alphaAt(cx, cy - cell);
      const aDown = alphaAt(cx, cy + cell);

      const isEdge =
        alpha < 0.68 ||
        aLeft < 0.36 ||
        aRight < 0.36 ||
        aUp < 0.36 ||
        aDown < 0.36;

      cells.push({
        x: cx,
        y: cy,
        gx,
        gy,
        alpha,
        isEdge,
        edgeGlyph: pickEdgeGlyph(aLeft, aRight, aUp, aDown, alpha),
      });
    }
  }

  return { cells, width, height };
}

export function AsciiWordArt({
  word = "Hello",
  reducedMotion,
}: {
  word?: string;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const displayFont =
      window
        .getComputedStyle(document.documentElement)
        .getPropertyValue("--font-display-loaded")
        .trim() || "sans-serif";
    const monoFont =
      window
        .getComputedStyle(document.documentElement)
        .getPropertyValue("--font-mono-loaded")
        .trim() || "monospace";

    let cellSize = 4;
    let sampled: {
      cells: SampledAsciiCell[];
      width: number;
      height: number;
    } = { cells: [], width: 420, height: 180 };

    const configure = () => {
      const isMobile = window.innerWidth < 640;
      cellSize = isMobile ? 3.5 : 4.2;
      const fontPx = isMobile ? 92 : 164;
      sampled = sampleWordGrid(word, displayFont, fontPx, cellSize);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(sampled.width * dpr);
      canvas.height = Math.floor(sampled.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    configure();
    let cancelled = false;

    const drawFrame = (nowMs: number) => {
      ctx.clearRect(0, 0, sampled.width, sampled.height);
      ctx.font = `600 ${Math.max(3, cellSize - 0.3)}px ${monoFont}, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const t = reducedMotion ? 0 : nowMs / 1000;
      const tileSize = Math.max(1.8, cellSize - 0.9);
      const halfTile = tileSize * 0.5;

      for (let i = 0; i < sampled.cells.length; i++) {
        const c = sampled.cells[i];

        // Slow diagonal sunlight sheen + subtle top-left pond lighting
        const wave =
          0.5 + 0.5 * Math.sin(c.gx * 0.065 - t * 0.44 + c.gy * 0.045);
        const glint = Math.pow(wave, 2.2);
        const shade = 0.58 + glint * 0.42;

        // Soft pond drop shadow matching koi & lily pad lighting
        ctx.fillStyle = "rgba(2, 12, 14, 0.34)";
        if (!c.isEdge) {
          ctx.fillRect(
            c.x - halfTile + 1.5,
            c.y - halfTile + 1.5,
            tileSize,
            tileSize
          );
        } else {
          ctx.fillText(c.edgeGlyph, c.x + 1.5, c.y + 2);
        }

        if (!c.isEdge) {
          // Delicate mosaic tile tinted in cool pond-white -> bright silver-white
          const tileAlpha = (0.34 + glint * 0.36) * c.alpha;
          const r = Math.round(196 + glint * 54);
          const g = Math.round(224 + glint * 30);
          const b = Math.round(218 + glint * 34);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${tileAlpha.toFixed(2)})`;
          ctx.fillRect(c.x - halfTile, c.y - halfTile, tileSize, tileSize);

          const glyphIdx =
            Math.floor((1 - shade) * 3.5 + ((c.gx + c.gy) % 2)) %
            INTERIOR_GLYPHS.length;
          const glyphAlpha = 0.56 + glint * 0.34;
          ctx.fillStyle = `rgba(244, 252, 250, ${glyphAlpha.toFixed(2)})`;
          ctx.fillText(INTERIOR_GLYPHS[glyphIdx], c.x, c.y + 0.3);
        } else {
          // Crisp directional ASCII edge outline
          const edgeAlpha = (0.52 + glint * 0.36) * Math.min(1, c.alpha * 1.3);
          ctx.fillStyle = `rgba(232, 246, 242, ${edgeAlpha.toFixed(2)})`;
          ctx.fillText(c.edgeGlyph, c.x, c.y + 0.3);
        }
      }
    };

    const ensureFontAndSample = async () => {
      if (document.fonts) {
        try {
          await document.fonts.load(`16px ${displayFont}`);
          await document.fonts.ready;
        } catch {
          // Fallback to already-configured font
        }
      }
      if (!cancelled) {
        configure();
        if (reducedMotion) drawFrame(0);
      }
    };
    void ensureFontAndSample();

    if (reducedMotion) {
      const onResize = () => {
        configure();
        drawFrame(0);
      };
      drawFrame(0);
      window.addEventListener("resize", onResize);
      return () => {
        cancelled = true;
        window.removeEventListener("resize", onResize);
      };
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
      cancelled = true;
      window.removeEventListener("resize", onResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [word, reducedMotion]);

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

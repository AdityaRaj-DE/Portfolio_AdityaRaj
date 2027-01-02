"use client";

import { useEffect, useRef } from "react";
import { ASCII_EDGE_GLYPHS } from "@/content/asciiHeadings";
import {
  BAKED_CLOCK_DESKTOP,
  BAKED_CLOCK_MOBILE,
} from "@/content/asciiClockGlyphs";
import { pondStore } from "@/components/pond/pondStore";

const NOISE_GLYPHS = ["/", "\\", "|", "=", "+", "*", "%", "#", "@"] as const;

function cellHash(gx: number, gy: number): number {
  const n = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function AsciiClockArt({
  timeText,
  reducedMotion,
}: {
  timeText: string;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(timeText);
  const prevCharsRef = useRef<string[]>([]);
  const slotBornRef = useRef<number[]>([]);

  useEffect(() => {
    const nowSec = performance.now() / 1000;
    const chars = timeText.split("");
    for (let i = 0; i < chars.length; i++) {
      if (prevCharsRef.current[i] !== chars[i]) {
        slotBornRef.current[i] = nowSec;
      }
    }
    prevCharsRef.current = chars;
    timeRef.current = timeText;
  }, [timeText]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const glowCanvas = glowRef.current;
    if (!canvas || !glowCanvas) return;
    const ctx = canvas.getContext("2d");
    const gctx = glowCanvas.getContext("2d");
    if (!ctx || !gctx) return;

    const monoFont =
      window
        .getComputedStyle(document.documentElement)
        .getPropertyValue("--font-mono-loaded")
        .trim() || "monospace";

    let glyphMap = BAKED_CLOCK_DESKTOP;
    let stageW = 620;
    let stageH = 180;
    let cell = 4.2;
    let gCols = 1;
    let gRows = 1;
    let gImg: ImageData | null = null;
    let cachedBox = canvas.getBoundingClientRect();
    const koiTintOut: [number, number, number, number] = [0, 0, 0, 0];

    const syncBox = () => {
      const r = canvas.getBoundingClientRect();
      cachedBox = r;
      if (r.width > 0 && r.height > 0) {
        pondStore.setHeadingBox({
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
        });
      }
    };

    const configure = () => {
      const isMobile = window.innerWidth < 640;
      glyphMap = isMobile ? BAKED_CLOCK_MOBILE : BAKED_CLOCK_DESKTOP;
      const sample0 = glyphMap["0"];
      cell = sample0.cell;

      // Max width occurs with widest digits ("00:00"); use tight per-glyph kerning
      const chars = timeRef.current.split("");
      const maxDigitW = sample0.width - cell * 2.6;
      const colonW = glyphMap[":"].width - cell * 2.6;
      stageW = Math.ceil(Math.max(maxDigitW * 4 + colonW, chars.reduce((s, c) => s + (glyphMap[c]?.width ?? sample0.width) - cell * 2.6, 0)) + cell * 5);
      stageH = sample0.height;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(stageW * dpr);
      canvas.height = Math.floor(stageH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      gCols = Math.max(1, Math.ceil(stageW / cell));
      gRows = Math.max(1, Math.ceil(stageH / cell));
      glowCanvas.width = gCols;
      glowCanvas.height = gRows;
      gImg = gctx.createImageData(gCols, gRows);

      window.requestAnimationFrame(syncBox);
    };

    configure();

    const drawFrame = (nowMs: number) => {
      ctx.clearRect(0, 0, stageW, stageH);
      if (gImg) gImg.data.fill(0);

      ctx.font = `700 ${Math.max(2.6, cell - 0.15)}px ${monoFont}, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const nowSec = nowMs / 1000;
      const tick = Math.floor(nowSec * 22);
      const gap = cell * 0.08;
      const tileSize = Math.max(1.5, cell - gap * 2);

      const box = cachedBox;
      const sx = box.width > 0 ? box.width / stageW : 1;
      const sy = box.height > 0 ? box.height / stageH : 1;

      const chars = timeRef.current.split("");
      const sample0 = glyphMap["0"];
      const kernOverlap = cell * 2.6;
      const totalContentW = chars.reduce(
        (sum, c) => sum + ((glyphMap[c] ?? sample0).width - kernOverlap),
        0
      );
      let cursorX = (stageW - totalContentW - kernOverlap) * 0.5;

      for (let sIdx = 0; sIdx < chars.length; sIdx++) {
        const ch = chars[sIdx];
        const gGrid = glyphMap[ch] ?? sample0;
        const adv = gGrid.width - kernOverlap;
        const slotBorn = slotBornRef.current[sIdx] ?? 0;
        const age = reducedMotion ? 10 : nowSec - slotBorn;

        for (let i = 0; i < gGrid.cells.length; i++) {
          const [gx, gy, alpha, isEdge, edgeIdx] = gGrid.cells[i];
          const cx = cursorX + (gx + 0.5) * cell;
          const cy = (gy + 0.5) * cell;
          const h = cellHash(gx + sIdx * 31 + 7, gy + 3);
          const settle = 0.08 + h * 0.48;

          const xFrac = Math.min(1, Math.max(0, cx / stageW));
          let r = 204 + xFrac * 24;
          let g = 224 + xFrac * 20;
          let b = 222 + xFrac * 20;

          if (age < settle) {
            const noiseIdx =
              Math.floor(cellHash(i + sIdx * 97, tick) * NOISE_GLYPHS.length) %
              NOISE_GLYPHS.length;
            ctx.globalAlpha = 0.28 + 0.52 * (age / settle);
            ctx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
            ctx.fillText(NOISE_GLYPHS[noiseIdx], cx, cy + 0.2);
            continue;
          }

          const px = box.left + cx * sx;
          const py = box.top + cy * sy;

          const hasKoi = pondStore.sampleKoiTint(px, py, koiTintOut);
          const w = hasKoi ? Math.min(1, koiTintOut[3] * 1.15) : 0;
          if (hasKoi) {
            r += (koiTintOut[0] - r) * w;
            g += (koiTintOut[1] - g) * w;
            b += (koiTintOut[2] - b) * w;
          }

          const rawLight = reducedMotion ? 0 : pondStore.samplePondLight(px, py);
          const l = Math.max(0, Math.min(1, (rawLight - 0.54) / 0.46));
          const L = l * l * (3 - 2 * l);

          r += (255 - r) * 0.48 * L;
          g += (255 - g) * 0.48 * L;
          b += (255 - b) * 0.48 * L;

          const fillRgb = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;

          ctx.globalAlpha = 0.34 * Math.min(1, alpha * 1.2);
          ctx.fillStyle = "#01090b";
          if (isEdge === 0) {
            ctx.fillRect(
              cx - tileSize * 0.5 + 1.5,
              cy - tileSize * 0.5 + 1.5,
              tileSize,
              tileSize
            );
          } else {
            ctx.fillText(ASCII_EDGE_GLYPHS[edgeIdx], cx + 1.5, cy + 1.8);
          }

          if (isEdge === 0 && alpha >= 0.62) {
            ctx.globalAlpha =
              0.66 +
              0.24 * Math.min(1, (alpha - 0.62) / 0.32) +
              0.08 * w +
              0.1 * L;
            ctx.fillStyle = fillRgb;
            ctx.fillRect(
              cx - tileSize * 0.5,
              cy - tileSize * 0.5,
              tileSize,
              tileSize
            );

            const innerChar = alpha > 0.88 ? (h < 0.5 ? "#" : "@") : "%";
            ctx.globalAlpha = 0.26;
            ctx.fillStyle = "#061b1f";
            ctx.fillText(innerChar, cx, cy + 0.25);
          } else if (isEdge === 1) {
            ctx.globalAlpha = Math.min(1, 0.52 + alpha * 0.42 + 0.28 * L);
            ctx.fillStyle = fillRgb;
            ctx.fillText(ASCII_EDGE_GLYPHS[edgeIdx], cx, cy + 0.25);
          } else {
            ctx.globalAlpha = 0.82;
            ctx.fillStyle = fillRgb;
            ctx.fillText(alpha > 0.38 ? "+" : ":", cx, cy + 0.25);
          }

          if (gImg) {
            const ggx = Math.floor(cx / cell);
            const ggy = Math.floor(cy / cell);
            if (ggx >= 0 && ggx < gCols && ggy >= 0 && ggy < gRows) {
              const q = (ggy * gCols + ggx) * 4;
              const ga =
                (alpha >= 0.62 ? 1 : alpha) * (0.14 + 0.62 * w + 0.34 * L);
              gImg.data[q] = Math.round(r);
              gImg.data[q + 1] = Math.round(g);
              gImg.data[q + 2] = Math.round(b);
              gImg.data[q + 3] = Math.min(255, Math.round(ga * 255));
            }
          }
        }

        cursorX += adv;
      }

      if (gImg) gctx.putImageData(gImg, 0, 0);
      ctx.globalAlpha = 1;
    };

    if (reducedMotion) {
      const onResize = () => {
        configure();
        drawFrame(0);
      };
      drawFrame(0);
      window.addEventListener("resize", onResize);
      return () => {
        pondStore.setHeadingBox(null);
        window.removeEventListener("resize", onResize);
      };
    }

    let rafId = 0;
    let lastDraw = 0;
    const onResize = () => configure();
    window.addEventListener("resize", onResize);

    const loop = (now: number) => {
      if (!document.hidden && now - lastDraw >= 41) {
        lastDraw = now;
        drawFrame(now);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      pondStore.setHeadingBox(null);
      window.removeEventListener("resize", onResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <div className="relative inline-flex justify-center items-center pointer-events-none">
      <canvas
        ref={glowRef}
        aria-hidden="true"
        className="ascii-mark-glow absolute inset-0 w-full h-full pointer-events-none"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="relative max-w-full h-auto"
      />
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import {
  ASCII_EDGE_GLYPHS,
  BAKED_ASCII_HEADINGS,
} from "@/content/asciiHeadings";
import { pondStore } from "@/components/pond/pondStore";
import type { AsciiHeadingKey, BakedAsciiGrid } from "@/types/portfolio";

const NOISE_GLYPHS = ["/", "\\", "|", "=", "+", "*", "%", "#", "@"] as const;
const DISSOLVE_DURATION_SEC = 0.68;

function cellHash(gx: number, gy: number): number {
  const n = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function AsciiWordArt({
  headingKey,
  reducedMotion,
}: {
  headingKey: AsciiHeadingKey;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);
  const prevKeyRef = useRef<AsciiHeadingKey | null>(null);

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

    const prevKey = prevKeyRef.current;
    const nextPair = BAKED_ASCII_HEADINGS[headingKey];
    const prevPair =
      prevKey && prevKey !== headingKey
        ? BAKED_ASCII_HEADINGS[prevKey]
        : null;
    prevKeyRef.current = headingKey;

    const scaleGrid = (g: BakedAsciiGrid, factor: number): BakedAsciiGrid => ({
      ...g,
      width: Math.round(g.width * factor),
      height: Math.round(g.height * factor),
      cell: g.cell * factor,
    });
    const inScale = headingKey === "hello" ? 1.05 : 1.1;
    const outScale = prevKey === "hello" ? 1.05 : 1.1;

    let grid: BakedAsciiGrid = nextPair.desktop;
    let outGrid: BakedAsciiGrid | null = prevPair ? prevPair.desktop : null;
    let stageW = grid.width;
    let stageH = grid.height;
    let gCols = 1;
    let gRows = 1;
    let gImg: ImageData | null = null;
    const koiTintOut: [number, number, number, number] = [0, 0, 0, 0];

    let cachedBox = canvas.getBoundingClientRect();
    let innerStrip: HTMLCanvasElement | null = null;
    let noiseStrip: HTMLCanvasElement | null = null;
    let stripSlot = 16;
    let stripCell = 0;

    const ensureStrips = (cell: number) => {
      if (innerStrip && noiseStrip && Math.abs(stripCell - cell) < 0.01) return;
      stripCell = cell;
      const fontSize = Math.max(2.6, cell - 0.15);
      stripSlot = Math.max(8, Math.ceil(cell * 2.2));
      const innerChars = ["#", "@", "%"];

      const ic = document.createElement("canvas");
      ic.width = innerChars.length * stripSlot;
      ic.height = stripSlot;
      const ictx = ic.getContext("2d");
      if (ictx) {
        ictx.font = `700 ${fontSize}px ${monoFont}, monospace`;
        ictx.textAlign = "center";
        ictx.textBaseline = "middle";
        ictx.fillStyle = "#061b1f";
        for (let k = 0; k < innerChars.length; k++) {
          ictx.fillText(innerChars[k], k * stripSlot + stripSlot * 0.5, stripSlot * 0.52);
        }
      }
      innerStrip = ic;

      const nc = document.createElement("canvas");
      nc.width = NOISE_GLYPHS.length * stripSlot;
      nc.height = stripSlot;
      const nctx = nc.getContext("2d");
      if (nctx) {
        nctx.font = `700 ${fontSize}px ${monoFont}, monospace`;
        nctx.textAlign = "center";
        nctx.textBaseline = "middle";
        nctx.fillStyle = "#d8ecea";
        for (let k = 0; k < NOISE_GLYPHS.length; k++) {
          nctx.fillText(NOISE_GLYPHS[k], k * stripSlot + stripSlot * 0.5, stripSlot * 0.52);
        }
      }
      noiseStrip = nc;
    };

    const syncHeadingBox = () => {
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
      grid = scaleGrid(isMobile ? nextPair.mobile : nextPair.desktop, inScale);
      outGrid = prevPair
        ? scaleGrid(isMobile ? prevPair.mobile : prevPair.desktop, outScale)
        : null;

      stageW = outGrid ? Math.max(grid.width, outGrid.width) : grid.width;
      stageH = outGrid ? Math.max(grid.height, outGrid.height) : grid.height;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(stageW * dpr);
      canvas.height = Math.floor(stageH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      gCols = Math.max(1, Math.ceil(stageW / grid.cell));
      gRows = Math.max(1, Math.ceil(stageH / grid.cell));
      glowCanvas.width = gCols;
      glowCanvas.height = gRows;
      gImg = gctx.createImageData(gCols, gRows);
      ensureStrips(grid.cell);

      window.requestAnimationFrame(syncHeadingBox);
    };

    configure();

    const bornAtSec = performance.now() / 1000;

    const drawGridCells = (
      targetGrid: BakedAsciiGrid,
      nowSec: number,
      age: number,
      tick: number,
      box: DOMRect,
      sx: number,
      sy: number,
      mode: "dissolve-out" | "reform-in",
      writeGlow: boolean
    ) => {
      const { width, height, cell, cells } = targetGrid;
      const offsetX = (stageW - width) * 0.5;
      const offsetY = (stageH - height) * 0.5;
      const gap = cell * 0.08;
      const tileSize = Math.max(1.5, cell - gap * 2);

      ctx.font = `700 ${Math.max(2.6, cell - 0.15)}px ${monoFont}, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < cells.length; i++) {
        const [gx, gy, alpha, isEdge, edgeIdx] = cells[i];
        const baseCx = offsetX + (gx + 0.5) * cell;
        const baseCy = offsetY + (gy + 0.5) * cell;
        const h = cellHash(gx + 7, gy + 3);
        const h2 = cellHash(gx * 3 + 11, gy * 5 + 17);

        let localFade = 1;
        let drift = 0;
        let isNoise = false;

        if (mode === "dissolve-out") {
          const outWindow = 0.16 + h * 0.38;
          const p = Math.min(1, age / outWindow);
          if (p >= 1) continue;
          localFade = Math.pow(1 - p, 1.4);
          drift = p * (4 + h2 * 10);
          isNoise = p > 0.22;
        } else if (!reducedMotion) {
          const delay = outGrid ? 0.14 + h * 0.42 : 0.06 + h * 0.45;
          const span = 0.18;
          if (age < delay) continue;
          const p = Math.min(1, (age - delay) / span);
          localFade = p;
          drift = (1 - p) * (3 + h2 * 8);
          isNoise = p < 0.72;
        }

        const driftAngle = h2 * Math.PI * 2;
        const cx = baseCx + Math.cos(driftAngle) * drift;
        const cy = baseCy + Math.sin(driftAngle) * drift;

        const xFrac = Math.min(1, Math.max(0, (gx * cell) / width));
        let r = 204 + xFrac * 24;
        let g = 224 + xFrac * 20;
        let b = 222 + xFrac * 20;

        if (isNoise) {
          const noiseIdx =
            Math.floor(cellHash(i, tick) * NOISE_GLYPHS.length) %
            NOISE_GLYPHS.length;
          ctx.globalAlpha = localFade * 0.72;
          if (noiseStrip) {
            ctx.drawImage(
              noiseStrip,
              noiseIdx * stripSlot,
              0,
              stripSlot,
              stripSlot,
              cx - stripSlot * 0.5,
              cy - stripSlot * 0.5,
              stripSlot,
              stripSlot
            );
          } else {
            ctx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
            ctx.fillText(NOISE_GLYPHS[noiseIdx], cx, cy + 0.2);
          }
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

        // Soft pond drop shadow
        ctx.globalAlpha = 0.34 * Math.min(1, alpha * 1.2) * localFade;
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
            (0.66 +
              0.24 * Math.min(1, (alpha - 0.62) / 0.32) +
              0.08 * w +
              0.1 * L) *
            localFade;
          ctx.fillStyle = fillRgb;
          ctx.fillRect(
            cx - tileSize * 0.5,
            cy - tileSize * 0.5,
            tileSize,
            tileSize
          );

          const innerIdx = alpha > 0.88 ? (h < 0.5 ? 0 : 1) : 2;
          ctx.globalAlpha = 0.26 * localFade;
          if (innerStrip) {
            ctx.drawImage(
              innerStrip,
              innerIdx * stripSlot,
              0,
              stripSlot,
              stripSlot,
              cx - stripSlot * 0.5,
              cy - stripSlot * 0.5,
              stripSlot,
              stripSlot
            );
          } else {
            ctx.fillStyle = "#061b1f";
            ctx.fillText(innerIdx === 0 ? "#" : innerIdx === 1 ? "@" : "%", cx, cy + 0.25);
          }
        } else if (isEdge === 1) {
          ctx.globalAlpha =
            Math.min(1, 0.52 + alpha * 0.42 + 0.28 * L) * localFade;
          ctx.fillStyle = fillRgb;
          ctx.fillText(ASCII_EDGE_GLYPHS[edgeIdx], cx, cy + 0.25);
        } else {
          ctx.globalAlpha = 0.82 * localFade;
          ctx.fillStyle = fillRgb;
          ctx.fillText(alpha > 0.38 ? "+" : ":", cx, cy + 0.25);
        }

        if (writeGlow && gImg) {
          const ggx = Math.floor(cx / grid.cell);
          const ggy = Math.floor(cy / grid.cell);
          if (ggx >= 0 && ggx < gCols && ggy >= 0 && ggy < gRows) {
            const q = (ggy * gCols + ggx) * 4;
            const ga =
              (alpha >= 0.62 ? 1 : alpha) *
              (0.14 + 0.62 * w + 0.34 * L) *
              localFade;
            gImg.data[q] = Math.round(r);
            gImg.data[q + 1] = Math.round(g);
            gImg.data[q + 2] = Math.round(b);
            gImg.data[q + 3] = Math.min(255, Math.round(ga * 255));
          }
        }
      }
    };

    const drawFrame = (nowMs: number) => {
      ctx.clearRect(0, 0, stageW, stageH);
      if (gImg) {
        gImg.data.fill(0);
      }

      const nowSec = nowMs / 1000;
      const age = reducedMotion ? 10 : nowSec - bornAtSec;
      const tick = Math.floor(nowSec * 22);

      const box = cachedBox;
      const sx = box.width > 0 ? box.width / stageW : 1;
      const sy = box.height > 0 ? box.height / stageH : 1;

      if (outGrid && !reducedMotion && age < DISSOLVE_DURATION_SEC) {
        drawGridCells(
          outGrid,
          nowSec,
          age,
          tick,
          box,
          sx,
          sy,
          "dissolve-out",
          false
        );
      }

      drawGridCells(grid, nowSec, age, tick, box, sx, sy, "reform-in", true);

      if (gImg) {
        gctx.putImageData(gImg, 0, 0);
      }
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
      const age = now / 1000 - bornAtSec;
      const inTransition = age < DISSOLVE_DURATION_SEC + 0.1;
      if (!document.hidden && (inTransition || now - lastDraw >= 41)) {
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
  }, [headingKey, reducedMotion]);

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

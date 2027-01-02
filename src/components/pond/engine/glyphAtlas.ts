const GLYPH_LIST = [
  "@",
  "#",
  "W",
  "M",
  "&",
  "8",
  "%",
  "=",
  "+",
  "*",
  "o",
  "x",
  "~",
  ":",
  "-",
  ".",
  "/",
  "\\",
  "·",
] as const;

const GLYPH_INDEX = new Map<string, number>(
  GLYPH_LIST.map((ch, i) => [ch, i])
);

interface GlyphStrip {
  canvas: HTMLCanvasElement;
  slot: number;
}

const stripCache = new Map<string, GlyphStrip>();

function getGlyphStrip(
  color: string,
  fontSize: number,
  bold: boolean
): GlyphStrip | null {
  if (typeof document === "undefined") return null;
  const key = `${color}|${fontSize}|${bold ? 1 : 0}`;
  const existing = stripCache.get(key);
  if (existing) return existing;

  if (stripCache.size > 180) {
    stripCache.clear();
  }

  const slot = Math.max(8, fontSize + 4);
  const canvas = document.createElement("canvas");
  canvas.width = GLYPH_LIST.length * slot;
  canvas.height = slot;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.font = `${bold ? "bold " : ""}${fontSize}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;

  for (let i = 0; i < GLYPH_LIST.length; i++) {
    ctx.fillText(GLYPH_LIST[i], i * slot + slot * 0.5, slot * 0.54);
  }

  const entry: GlyphStrip = { canvas, slot };
  stripCache.set(key, entry);
  return entry;
}

/**
 * Draws a single ASCII character via a cached offscreen sprite strip (`drawImage`),
 * avoiding per-frame `ctx.fillText` font-rasterization overhead.
 */
export function drawAtlasGlyph(
  ctx: CanvasRenderingContext2D,
  ch: string,
  x: number,
  y: number,
  color: string,
  fontSize: number,
  bold = false
): void {
  const idx = GLYPH_INDEX.get(ch);
  const strip = idx !== undefined ? getGlyphStrip(color, fontSize, bold) : null;
  if (!strip || idx === undefined) {
    ctx.fillStyle = color;
    ctx.fillText(ch, x, y);
    return;
  }
  const s = strip.slot;
  ctx.drawImage(
    strip.canvas,
    idx * s,
    0,
    s,
    s,
    x - s * 0.5,
    y - s * 0.5,
    s,
    s
  );
}

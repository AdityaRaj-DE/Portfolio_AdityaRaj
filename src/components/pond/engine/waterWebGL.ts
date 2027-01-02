import type { PondLightingState } from "@/types/pond";
import type { PondWorld } from "./pond";
import { getPondFloorCanvas, getVoronoiFields } from "./water";

const VERT_SRC = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos = vec2(
    float((gl_VertexID & 1) << 2) - 1.0,
    float((gl_VertexID & 2) << 1) - 1.0
  );
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

// Glyph indices in atlas: 0:+, 1:~, 2:=, 3:-, 4::, 5:., 6:·, 7:*
const FRAG_SRC = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform vec2 uWorldSize;
uniform float uTime;
uniform float uCell;
uniform vec3 uCamera; // x, y, zoom
uniform vec2 uSunPos;
uniform float uMoonStrength;
uniform float uMoodBrightness;

uniform vec3 uColorCenter;
uniform vec3 uColorDeep;
uniform vec3 uColorEdge;
uniform vec4 uColorDapple;
uniform vec3 uColorSpeck;

uniform vec4 uPatches[12]; // x, y, radius, active
uniform int uPatchCount;

uniform sampler2D uFieldA;
uniform sampler2D uFieldB;
uniform sampler2D uFloor;
uniform sampler2D uShade;
uniform sampler2D uGlyphAtlas;

out vec4 fragColor;

float cellHash(float gx, float gy) {
  float n = sin(gx * 127.1 + gy * 311.7) * 43758.5453;
  return fract(n);
}

float sampleGlyph(int idx, vec2 localUv) {
  if (localUv.x < 0.0 || localUv.x > 1.0 || localUv.y < 0.0 || localUv.y > 1.0) return 0.0;
  float u = (float(idx) + localUv.x) / 8.0;
  float a = texture(uGlyphAtlas, vec2(u, localUv.y)).a;
  return smoothstep(0.12, 0.72, a);
}

void main() {
  // CSS pixels from top-left
  vec2 screenPos = vec2(
    gl_FragCoord.x / uResolution.x * uWorldSize.x,
    (1.0 - gl_FragCoord.y / uResolution.y) * uWorldSize.y
  );

  // Apply camera zoom/pan
  vec2 wp = (screenPos - uWorldSize * 0.5) / uCamera.z + uCamera.xy;

  float minDim = min(uWorldSize.x, uWorldSize.y);
  float maxDim = max(uWorldSize.x, uWorldSize.y);

  // 1. Radial depth gradient
  vec2 c1 = uSunPos;
  vec2 c2 = uWorldSize * vec2(0.56, 0.48);
  float r0 = minDim * 0.04;
  float r1 = maxDim * 0.9;
  // Approximate off-center radial gradient using blend towards center
  float dSunGrad = length(wp - c1);
  float dMidGrad = length(wp - c2);
  float gT = clamp((mix(dSunGrad, dMidGrad, 0.55) - r0) / max(1.0, r1 - r0), 0.0, 1.0);
  vec3 col = gT < 0.54
    ? mix(uColorCenter, uColorDeep, gT / 0.54)
    : mix(uColorDeep, uColorEdge, (gT - 0.54) / 0.46);

  // 2. Submerged mossy floor (mirrored seamlessly)
  vec2 floorUv = wp / max(vec2(1.0), uWorldSize);
  vec4 floorTex = texture(uFloor, floorUv);
  col = mix(col, floorTex.rgb, floorTex.a);

  // 3. Soft dappled sunlight patches
  for (int i = 0; i < 12; i++) {
    if (i >= uPatchCount) break;
    vec4 p = uPatches[i];
    float dp = length(wp - p.xy) / max(1.0, p.z);
    if (dp < 1.0) {
      float falloff = 1.0 - dp;
      col = mix(col, uColorDapple.rgb, uColorDapple.a * falloff);
    }
  }

  // 4. Perimeter canopy/bank shadows
  vec2 corners[4];
  corners[0] = vec2(0.05, 0.10);
  corners[1] = vec2(0.96, 0.08);
  corners[2] = vec2(0.95, 0.92);
  corners[3] = vec2(0.06, 0.92);
  float cornerR[4];
  cornerR[0] = 0.34;
  cornerR[1] = 0.30;
  cornerR[2] = 0.36;
  cornerR[3] = 0.32;

  for (int i = 0; i < 4; i++) {
    vec2 cp = corners[i] * uWorldSize;
    float cr = minDim * cornerR[i];
    float dc = length(wp - cp);
    if (dc < cr) {
      float st = clamp((dc - cr * 0.15) / max(1.0, cr * 0.85), 0.0, 1.0);
      float sh = 0.54 * (1.0 - st);
      col = mix(col, vec3(2.0 / 255.0, 11.0 / 255.0, 13.0 / 255.0), sh);
    }
  }

  // 5. Fine clustered ASCII interference caustic web
  float cell = uCell;
  vec2 cellIdx = floor(wp / cell);
  vec2 cellOrigin = cellIdx * cell;
  vec2 cellCenter = cellOrigin + cell * 0.5;
  vec2 localUv = (wp - cellOrigin) / cell;

  float waveX = sin(uTime * 0.85 + cellCenter.y * 0.022) * 8.0;
  float waveY = cos(uTime * 0.72 + cellCenter.x * 0.018) * 7.0;

  float dSun = length(cellCenter - uSunPos) / (maxDim * 0.72);
  float sunMask = max(0.12, 1.0 - pow(min(1.0, dSun), 1.45) * 0.88);
  float clusterPocket =
    0.55 +
    0.45 *
      sin(cellCenter.x * 0.0085 + uTime * 0.15) *
      cos(cellCenter.y * 0.0095 - uTime * 0.12);

  vec2 shadeUv = clamp(cellCenter / max(vec2(1.0), uWorldSize), 0.0, 1.0);
  float shadeFactor = texture(uShade, shadeUv).r;

  if (clusterPocket >= 0.28 && shadeFactor > 0.01) {
    float cosR = 0.848;
    float sinR = 0.53;
    vec2 aCoord = (cellCenter + vec2(waveX, waveY)) * 1.25 + vec2(uTime * 4.5, -uTime * 3.6);
    vec2 rotP = vec2(cellCenter.x * cosR - cellCenter.y * sinR, cellCenter.x * sinR + cellCenter.y * cosR);
    vec2 bCoord = rotP * 1.45 + vec2(waveY - uTime * 4.0, waveX + uTime * 4.4);

    float f1 = texture(uFieldA, aCoord / 256.0).r;
    float f2 = texture(uFieldB, bCoord / 256.0).r;
    float interference = min(1.0, f1 * 0.5 + f2 * 0.5 + f1 * f2 * 1.7);
    float intensity = interference * sunMask * clusterPocket * shadeFactor * uMoodBrightness;

    float h = cellHash(cellIdx.x, cellIdx.y);

    if (intensity > 0.62) {
      // Subtle crest backing
      if (localUv.x > 0.06 && localUv.x < 0.94 && localUv.y > 0.06 && localUv.y < 0.94) {
        col = mix(col, vec3(164.0 / 255.0, 248.0 / 255.0, 234.0 / 255.0), 0.06 * min(0.88, intensity * 0.94));
      }
      int gIdx = intensity > 0.8 ? 0 : (mod(cellIdx.x + cellIdx.y, 2.0) < 0.5 ? 1 : 2);
      float ga = sampleGlyph(gIdx, localUv) * min(0.88, intensity * 0.94);
      col = mix(col, vec3(188.0 / 255.0, 251.0 / 255.0, 240.0 / 255.0), ga);
    } else if (intensity > 0.38) {
      int gIdx = h > 0.6 ? 1 : (h > 0.3 ? 3 : 4);
      float ga = sampleGlyph(gIdx, localUv) * (intensity * 0.72);
      col = mix(col, vec3(110.0 / 255.0, 219.0 / 255.0, 200.0 / 255.0), ga);
    } else if (intensity > 0.25) {
      int gIdx = h > 0.5 ? 6 : 5;
      float ga = sampleGlyph(gIdx, localUv) * (intensity * 0.46);
      col = mix(col, uColorSpeck, ga);
    } else if (h < 0.016 && sunMask > 0.42 && shadeFactor > 0.65) {
      float twinkle = 0.5 + 0.5 * sin(uTime * 1.6 + h * 320.0);
      if (twinkle > 0.72) {
        float sparkAlpha = (twinkle - 0.72) * 2.3 * sunMask * uMoodBrightness;
        int gIdx = twinkle > 0.9 ? 7 : 0;
        float ga = sampleGlyph(gIdx, localUv) * sparkAlpha;
        col = mix(col, vec3(220.0 / 255.0, 254.0 / 255.0, 246.0 / 255.0), ga);
      }
    }
  }

  // 6. Sun / Moon water reflection glow + broken horizontal ASCII reflection column
  float reflR = minDim * (0.14 + (1.0 - uMoonStrength) * 0.06);
  float dRefl = length(wp - uSunPos);
  if (dRefl < reflR) {
    float rt = dRefl / max(1.0, reflR);
    vec3 reflRgb = uMoonStrength > 0.5
      ? vec3(205.0 / 255.0, 226.0 / 255.0, 254.0 / 255.0)
      : vec3(1.0, 232.0 / 255.0, 182.0 / 255.0);
    float ra = rt < 0.45
      ? mix(0.24, 0.09, rt / 0.45)
      : mix(0.09, 0.0, (rt - 0.45) / 0.55);
    col = mix(col, reflRgb, ra);
  }

  // Broken horizontal reflection column
  float relY = wp.y - (uSunPos.y - 12.0);
  if (relY >= -6.0 && relY <= 114.0) {
    float row = floor((relY + 6.0) / 12.0);
    if (row >= 0.0 && row < 10.0) {
      float ry = uSunPos.y - 12.0 + row * 12.0;
      float spread = (1.0 - row / 11.0) * (uMoonStrength > 0.5 ? 28.0 : 42.0) + 12.0;
      float sway = sin(uTime * 1.1 + row * 0.85) * 6.0;
      float segs = 3.0 + mod(row, 3.0);
      vec3 rGlyphCol = uMoonStrength > 0.5
        ? vec3(219.0 / 255.0, 234.0 / 255.0, 254.0 / 255.0)
        : vec3(254.0 / 255.0, 240.0 / 255.0, 199.0 / 255.0);
      for (int s = 0; s < 5; s++) {
        if (float(s) >= segs) break;
        float frac = segs <= 1.0 ? 0.0 : (float(s) / (segs - 1.0)) * 2.0 - 1.0;
        float rx = uSunPos.x + frac * spread + sway;
        vec2 rUv = (wp - vec2(rx - 5.5, ry - 5.5)) / 11.0;
        if (rUv.x >= 0.0 && rUv.x <= 1.0 && rUv.y >= 0.0 && rUv.y <= 1.0) {
          float shimmer = 0.45 + 0.55 * sin(uTime * 1.8 + row * 1.3 + float(s) * 2.1);
          float alpha = (1.0 - row / 11.0) * (0.14 + shimmer * 0.24);
          int gIdx = mod(row, 2.0) < 0.5 ? 1 : 3;
          col = mix(col, rGlyphCol, sampleGlyph(gIdx, rUv) * alpha);
        }
      }
    }
  }

  // 7. Mood depth darkening
  if (uMoodBrightness < 0.99) {
    col = mix(col, vec3(2.0 / 255.0, 10.0 / 255.0, 12.0 / 255.0), (1.0 - uMoodBrightness) * 0.55);
  }

  fragColor = vec4(col, 1.0);
}
`;

function parseCssColorRgb(
  color: string,
  out: [number, number, number]
): void {
  if (color.startsWith("#")) {
    const clean = color.slice(1);
    out[0] = (parseInt(clean.slice(0, 2), 16) || 0) / 255;
    out[1] = (parseInt(clean.slice(2, 4), 16) || 0) / 255;
    out[2] = (parseInt(clean.slice(4, 6), 16) || 0) / 255;
    return;
  }
  const m = color.match(/[\d.]+/g);
  if (m && m.length >= 3) {
    out[0] = (parseFloat(m[0]) || 0) / 255;
    out[1] = (parseFloat(m[1]) || 0) / 255;
    out[2] = (parseFloat(m[2]) || 0) / 255;
  }
}

function parseCssColorRgba(
  color: string,
  out: [number, number, number, number]
): void {
  const m = color.match(/[\d.]+/g);
  if (m && m.length >= 4) {
    out[0] = (parseFloat(m[0]) || 0) / 255;
    out[1] = (parseFloat(m[1]) || 0) / 255;
    out[2] = (parseFloat(m[2]) || 0) / 255;
    out[3] = parseFloat(m[3]) || 0;
  }
}

function createGlyphAtlasCanvas(): HTMLCanvasElement {
  const glyphs = ["+", "~", "=", "-", ":", ".", "·", "*"];
  const size = 24;
  const c = document.createElement("canvas");
  c.width = glyphs.length * size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.font = `bold 18px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < glyphs.length; i++) {
    ctx.fillText(glyphs[i], i * size + size * 0.5, size * 0.52);
  }
  return c;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  src: string
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export interface WaterWebGLRenderer {
  render: (
    world: PondWorld,
    lighting: PondLightingState,
    nowSec: number
  ) => void;
  resize: (cssW: number, cssH: number, dpr: number) => void;
  dispose: () => void;
}

export function createWaterWebGLRenderer(
  canvas: HTMLCanvasElement
): WaterWebGLRenderer | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }

  gl.useProgram(prog);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  // Upload Voronoi fields A & B
  const { a: fieldA, b: fieldB, size: fieldSize } = getVoronoiFields();
  const makeFieldTex = (data: Float32Array, unit: number) => {
    const bytes = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i++) {
      bytes[i] = Math.max(0, Math.min(255, Math.round(data[i] * 255)));
    }
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      fieldSize,
      fieldSize,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      bytes
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  };

  const texFieldA = makeFieldTex(fieldA, 0);
  const texFieldB = makeFieldTex(fieldB, 1);

  const texFloor = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, texFloor);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const texShade = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, texShade);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const texGlyph = gl.createTexture();
  const atlasCanvas = createGlyphAtlasCanvas();
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D, texGlyph);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  gl.uniform1i(gl.getUniformLocation(prog, "uFieldA"), 0);
  gl.uniform1i(gl.getUniformLocation(prog, "uFieldB"), 1);
  gl.uniform1i(gl.getUniformLocation(prog, "uFloor"), 2);
  gl.uniform1i(gl.getUniformLocation(prog, "uShade"), 3);
  gl.uniform1i(gl.getUniformLocation(prog, "uGlyphAtlas"), 4);

  const locRes = gl.getUniformLocation(prog, "uResolution");
  const locWorld = gl.getUniformLocation(prog, "uWorldSize");
  const locTime = gl.getUniformLocation(prog, "uTime");
  const locCell = gl.getUniformLocation(prog, "uCell");
  const locCam = gl.getUniformLocation(prog, "uCamera");
  const locSun = gl.getUniformLocation(prog, "uSunPos");
  const locMoon = gl.getUniformLocation(prog, "uMoonStrength");
  const locMood = gl.getUniformLocation(prog, "uMoodBrightness");
  const locCenter = gl.getUniformLocation(prog, "uColorCenter");
  const locDeep = gl.getUniformLocation(prog, "uColorDeep");
  const locEdge = gl.getUniformLocation(prog, "uColorEdge");
  const locDapple = gl.getUniformLocation(prog, "uColorDapple");
  const locSpeck = gl.getUniformLocation(prog, "uColorSpeck");
  const locPatches = gl.getUniformLocation(prog, "uPatches");
  const locPatchCount = gl.getUniformLocation(prog, "uPatchCount");

  let lastFloorRef: HTMLCanvasElement | null = null;
  let lastShadeKey = "";
  const rgbBuf: [number, number, number] = [0, 0, 0];
  const rgbaBuf: [number, number, number, number] = [0, 0, 0, 0];
  const patchVecs = new Float32Array(12 * 4);

  const updateShadeTexture = (world: PondWorld) => {
    const firstObs = world.obstacles[0];
    const key = `${world.width}x${world.height}:${world.obstacles.length}:${
      firstObs
        ? `${Math.round(firstObs.x * 10)},${Math.round(firstObs.y * 10)},${firstObs.seed}`
        : 0
    }`;
    if (key === lastShadeKey) return;
    lastShadeKey = key;

    const sw = Math.max(32, Math.floor(world.width * 0.25));
    const sh = Math.max(32, Math.floor(world.height * 0.25));
    const data = new Uint8Array(sw * sh * 4);
    for (let y = 0; y < sh; y++) {
      const py = ((y + 0.5) / sh) * world.height;
      for (let x = 0; x < sw; x++) {
        const px = ((x + 0.5) / sw) * world.width;
        let shade = 1;
        for (let oi = 0; oi < world.obstacles.length; oi++) {
          const obs = world.obstacles[oi];
          const sx = obs.x + (obs.kind === "bush" ? 18 : 12);
          const sy = obs.y + (obs.kind === "bush" ? 22 : 15);
          const dObs = Math.hypot(px - obs.x, py - obs.y);
          if (dObs < obs.radius * 0.95) {
            shade = 0;
            break;
          }
          const dShadow = Math.hypot(px - sx, py - sy);
          if (dShadow < obs.radius * 1.18) {
            const t = dShadow / (obs.radius * 1.18);
            shade = Math.min(shade, 0.14 + t * 0.86);
          }
        }
        const v = Math.round(shade * 255);
        const idx = (y * sw + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }

    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, texShade);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      sw,
      sh,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      data
    );
  };

  return {
    resize(cssW: number, cssH: number, dpr: number) {
      canvas.width = Math.max(1, Math.floor(cssW * dpr));
      canvas.height = Math.max(1, Math.floor(cssH * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    render(world: PondWorld, lighting: PondLightingState, nowSec: number) {
      gl.useProgram(prog);
      gl.bindVertexArray(vao);

      const floor = getPondFloorCanvas(world.width, world.height);
      if (floor !== lastFloorRef) {
        lastFloorRef = floor;
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, texFloor);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          floor
        );
      }

      updateShadeTexture(world);

      const cell = world.lowDetailMode ? 11 : world.isMobile ? 8 : 6;
      const camZoom = world.cameraZoom > 1.001 ? world.cameraZoom : 1;
      const camX = world.cameraZoom > 1.001 ? world.cameraX : world.width * 0.5;
      const camY = world.cameraZoom > 1.001 ? world.cameraY : world.height * 0.5;

      gl.uniform2f(locRes, canvas.width, canvas.height);
      gl.uniform2f(locWorld, world.width, world.height);
      gl.uniform1f(locTime, nowSec);
      gl.uniform1f(locCell, cell);
      gl.uniform3f(locCam, camX, camY, camZoom);
      gl.uniform2f(
        locSun,
        world.width * lighting.celestialNx,
        world.height * lighting.celestialNy
      );
      gl.uniform1f(locMoon, lighting.moonStrength);
      gl.uniform1f(locMood, world.moodBrightness);

      parseCssColorRgb(lighting.palette.center, rgbBuf);
      gl.uniform3f(locCenter, rgbBuf[0], rgbBuf[1], rgbBuf[2]);
      parseCssColorRgb(lighting.palette.deepTint, rgbBuf);
      gl.uniform3f(locDeep, rgbBuf[0], rgbBuf[1], rgbBuf[2]);
      parseCssColorRgb(lighting.palette.edge, rgbBuf);
      gl.uniform3f(locEdge, rgbBuf[0], rgbBuf[1], rgbBuf[2]);
      parseCssColorRgba(lighting.palette.dapple, rgbaBuf);
      gl.uniform4f(locDapple, rgbaBuf[0], rgbaBuf[1], rgbaBuf[2], rgbaBuf[3]);
      parseCssColorRgb(lighting.palette.speck, rgbBuf);
      gl.uniform3f(locSpeck, rgbBuf[0], rgbBuf[1], rgbBuf[2]);

      const pCount = Math.min(12, world.patches.length);
      for (let i = 0; i < pCount; i++) {
        const p = world.patches[i];
        patchVecs[i * 4] = p.x;
        patchVecs[i * 4 + 1] = p.y;
        patchVecs[i * 4 + 2] = p.radius;
        patchVecs[i * 4 + 3] = 1;
      }
      gl.uniform4fv(locPatches, patchVecs);
      gl.uniform1i(locPatchCount, pCount);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(texFieldA);
      gl.deleteTexture(texFieldB);
      gl.deleteTexture(texFloor);
      gl.deleteTexture(texShade);
      gl.deleteTexture(texGlyph);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

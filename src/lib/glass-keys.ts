import type { KeyDef } from '../data/portfolio';
import { playKeyChime } from './chime';
import { blankTexture, cssColor, openGL, uploadImageTexture, type CompiledProgram, type GL, type GLKit } from './webgl';

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/*  Original procedural artwork for the inside of each glass key      */
/* ------------------------------------------------------------------ */

type Ctx = CanvasRenderingContext2D;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + radius, y);
  c.arcTo(x + w, y, x + w, y + h, radius);
  c.arcTo(x + w, y + h, x, y + h, radius);
  c.arcTo(x, y + h, x, y, radius);
  c.arcTo(x, y, x + w, y, radius);
  c.closePath();
}

function lin(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Array<[number, string]>) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function rad(c: Ctx, x: number, y: number, r0: number, r1: number, stops: Array<[number, string]>) {
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function drawOrb(c: Ctx) {
  c.fillStyle = lin(c, 0, 0, 512, 512, [
    [0, '#0d1858'],
    [0.5, '#08103f'],
    [1, '#030614'],
  ]);
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = rad(c, 256, 300, 10, 310, [
    [0, 'rgba(150,178,255,0.95)'],
    [0.36, 'rgba(80,112,255,0.66)'],
    [0.7, 'rgba(25,42,150,0.35)'],
    [1, 'rgba(4,8,30,0)'],
  ]);
  c.fillRect(0, 0, 512, 512);

  // floating orbit
  c.save();
  c.strokeStyle = rad(c, 256, 256, 40, 250, [
    [0, 'rgba(235,242,255,0.95)'],
    [0.55, 'rgba(108,138,255,0.85)'],
    [1, 'rgba(26,38,130,0.1)'],
  ]);
  c.lineWidth = 18;
  c.filter = 'blur(2px)';
  c.beginPath();
  c.ellipse(256, 286, 192, 82, -0.24, 0.08, Math.PI * 1.92);
  c.stroke();
  c.filter = 'blur(0px)';
  c.strokeStyle = 'rgba(219,229,255,0.72)';
  c.lineWidth = 5;
  c.beginPath();
  c.ellipse(256, 280, 190, 78, -0.24, 0.28, Math.PI * 0.92);
  c.stroke();
  c.restore();

  // glass plate with layered light bands
  c.save();
  c.filter = 'blur(5px)';
  c.fillStyle = lin(c, 50, 380, 460, 470, [
    [0, 'rgba(122,152,255,0.45)'],
    [0.48, 'rgba(207,224,255,0.94)'],
    [1, 'rgba(48,72,190,0.35)'],
  ]);
  c.beginPath();
  c.ellipse(256, 430, 220, 52, 0, 0, TAU);
  c.fill();
  c.restore();
  for (let i = 0; i < 4; i += 1) {
    c.strokeStyle = `rgba(226,237,255,${0.62 - i * 0.13})`;
    c.lineWidth = 13 - i * 2.4;
    c.beginPath();
    c.ellipse(256, 382 + i * 20, 206 - i * 20, 30 - i * 3.2, 0, 0, TAU);
    c.stroke();
  }

  // small specular notes
  const rand = seeded(11);
  for (let i = 0; i < 22; i += 1) {
    const x = 50 + rand() * 412;
    const y = 40 + rand() * 330;
    c.fillStyle = `rgba(210,225,255,${0.12 + rand() * 0.3})`;
    c.beginPath();
    c.arc(x, y, 1.2 + rand() * 2.6, 0, TAU);
    c.fill();
  }
  c.fillStyle = lin(c, 0, 300, 512, 512, [
    [0, 'rgba(2,5,22,0)'],
    [1, 'rgba(2,4,18,0.55)'],
  ]);
  c.fillRect(0, 0, 512, 512);
}

function drawSun(c: Ctx) {
  const rand = seeded(23);
  c.fillStyle = lin(c, 0, 0, 512, 512, [
    [0, '#270703'],
    [0.5, '#3d0a04'],
    [1, '#120201'],
  ]);
  c.fillRect(0, 0, 512, 512);

  // diagonal heat rays
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 24; i += 1) {
    const y = 420 - i * 16 + rand() * 6;
    c.strokeStyle = `rgba(255,${90 + Math.floor(rand() * 70)},22,${0.1 + rand() * 0.3})`;
    c.lineWidth = 1 + rand() * 4;
    c.beginPath();
    c.moveTo(-20, y + 30);
    c.lineTo(540, y - 230 + rand() * 34);
    c.stroke();
  }
  c.restore();

  c.fillStyle = rad(c, 336, 276, 4, 240, [
    [0, '#fff4d8'],
    [0.18, '#ffc178'],
    [0.48, '#ff7329'],
    [0.78, '#b92b0c'],
    [1, 'rgba(70,10,2,0)'],
  ]);
  c.fillRect(0, 0, 512, 512);

  // concentric sun rings
  const rings: Array<[number, number, string]> = [
    [58, 14, 'rgba(255,241,214,0.95)'],
    [92, 22, 'rgba(255,122,46,0.92)'],
    [128, 12, 'rgba(255,203,145,0.78)'],
    [166, 26, 'rgba(255,102,30,0.72)'],
    [206, 10, 'rgba(255,186,110,0.65)'],
    [238, 18, 'rgba(190,45,12,0.62)'],
  ];
  for (const [radius, width, color] of rings) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(336, 276, radius, Math.PI * 0.6, Math.PI * 1.95);
    c.stroke();
  }
  c.fillStyle = rad(c, 336, 276, 0, 58, [
    [0, '#fff7e4'],
    [0.55, '#ffc578'],
    [1, '#ff8139'],
  ]);
  c.beginPath();
  c.arc(336, 276, 52, 0, TAU);
  c.fill();

  // dark plate silhouette lower-left
  c.fillStyle = lin(c, 0, 200, 360, 512, [
    [0, 'rgba(22,3,1,0.88)'],
    [1, 'rgba(6,1,0,0.96)'],
  ]);
  c.beginPath();
  c.ellipse(104, 432, 190, 96, -0.42, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(255,136,62,0.52)';
  c.lineWidth = 6;
  c.beginPath();
  c.ellipse(104, 432, 190, 96, -0.42, Math.PI * 1.05, Math.PI * 1.88);
  c.stroke();
  c.fillStyle = lin(c, 0, 0, 200, 512, [
    [0, 'rgba(4,1,0,0)'],
    [0.6, 'rgba(4,1,0,0)'],
    [1, 'rgba(4,1,0,0.72)'],
  ]);
  c.fillRect(0, 0, 512, 512);
}

function drawTiles(c: Ctx) {
  c.fillStyle = '#f2e9d8';
  c.fillRect(0, 0, 512, 512);
  const palette = ['#ffe16f', '#c5b1ff', '#97dcff', '#a5ecc1', '#ffb09b', '#fff6e4'];
  const rand = seeded(31);
  const cols = 5;
  const rows = 5;
  const size = 512 / cols;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = col * size + 5 + (rand() - 0.5) * 4;
      const y = row * size + 5 + (rand() - 0.5) * 4;
      const w = size - 10 + (rand() - 0.5) * 8;
      const h = size - 10 + (rand() - 0.5) * 8;
      const base = palette[(row * 2 + col * 3 + Math.floor(rand() * 2)) % palette.length];
      c.fillStyle = base;
      rr(c, x, y, w, h, 22 + rand() * 10);
      c.fill();
      // playful inner mark
      c.save();
      c.globalAlpha = 0.55;
      c.strokeStyle = row % 2 ? '#ffffff' : '#3d372f';
      c.lineWidth = 5;
      c.lineCap = 'round';
      if ((row + col) % 3 === 0) {
        c.beginPath();
        c.arc(x + w * 0.5, y + h * 0.5, w * 0.22, 0.25, Math.PI * 1.45);
        c.stroke();
      } else if ((row + col) % 3 === 1) {
        c.beginPath();
        c.moveTo(x + w * 0.28, y + h * 0.35);
        c.quadraticCurveTo(x + w * 0.5, y + h * 0.72, x + w * 0.74, y + h * 0.34);
        c.stroke();
      } else {
        c.fillStyle = row % 2 ? '#ffffff' : '#3d372f';
        c.beginPath();
        c.arc(x + w * 0.5, y + h * 0.5, w * 0.16, 0, TAU);
        c.fill();
      }
      c.restore();
    }
  }
  // wavy white paths tying the colored cells together
  c.save();
  c.strokeStyle = 'rgba(255,255,255,0.94)';
  c.lineWidth = 13;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-10, 120);
  c.bezierCurveTo(110, 48, 190, 190, 300, 112);
  c.bezierCurveTo(382, 52, 440, 122, 530, 78);
  c.stroke();
  c.beginPath();
  c.moveTo(-12, 318);
  c.bezierCurveTo(110, 236, 190, 392, 310, 300);
  c.bezierCurveTo(392, 238, 448, 334, 532, 286);
  c.stroke();
  c.beginPath();
  c.moveTo(62, 540);
  c.bezierCurveTo(96, 438, 172, 446, 210, 520);
  c.stroke();
  c.restore();
  c.fillStyle = lin(c, 0, 380, 0, 512, [
    [0, 'rgba(255,255,255,0)'],
    [1, 'rgba(255,255,255,0.25)'],
  ]);
  c.fillRect(0, 0, 512, 512);
}

function drawGrid(c: Ctx) {
  c.fillStyle = '#070707';
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = rad(c, 270, 240, 20, 340, [
    [0, 'rgba(150,150,150,0.42)'],
    [0.45, 'rgba(72,72,72,0.28)'],
    [1, 'rgba(0,0,0,0)'],
  ]);
  c.fillRect(0, 0, 512, 512);
  c.save();
  c.strokeStyle = 'rgba(255,255,255,0.075)';
  c.lineWidth = 1.5;
  for (let i = 0; i <= 12; i += 1) {
    const at = i * 46;
    c.beginPath();
    c.moveTo(at, 0);
    c.lineTo(at, 512);
    c.stroke();
    c.beginPath();
    c.moveTo(0, at);
    c.lineTo(512, at);
    c.stroke();
  }
  c.restore();

  // glossy graphite slab
  c.save();
  c.filter = 'blur(1px)';
  c.fillStyle = lin(c, 120, 160, 420, 420, [
    [0, '#222222'],
    [0.45, '#0b0b0b'],
    [1, '#020202'],
  ]);
  rr(c, 112, 128, 288, 270, 54);
  c.fill();
  c.restore();
  c.strokeStyle = lin(c, 100, 100, 420, 430, [
    [0, 'rgba(255,255,255,0.62)'],
    [0.4, 'rgba(255,255,255,0.08)'],
    [1, 'rgba(255,255,255,0.28)'],
  ]);
  c.lineWidth = 5;
  rr(c, 112, 128, 288, 270, 54);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.1)';
  c.lineWidth = 2;
  rr(c, 140, 156, 232, 214, 38);
  c.stroke();

  // soft silver arcs
  c.save();
  c.strokeStyle = 'rgba(232,232,232,0.5)';
  c.lineWidth = 16;
  c.filter = 'blur(8px)';
  c.beginPath();
  c.ellipse(256, 380, 190, 66, -0.12, Math.PI * 0.12, Math.PI * 0.92);
  c.stroke();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.72)';
  c.lineWidth = 3.5;
  c.beginPath();
  c.ellipse(256, 384, 190, 64, -0.12, Math.PI * 0.16, Math.PI * 0.8);
  c.stroke();
  c.fillStyle = lin(c, 0, 360, 0, 512, [
    [0, 'rgba(0,0,0,0)'],
    [1, 'rgba(0,0,0,0.5)'],
  ]);
  c.fillRect(0, 0, 512, 512);
}

function drawPetals(c: Ctx) {
  c.fillStyle = lin(c, 0, 0, 512, 512, [
    [0, '#29121d'],
    [0.5, '#1b0b13'],
    [1, '#0d0509'],
  ]);
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = rad(c, 300, 280, 10, 310, [
    [0, 'rgba(255,196,214,0.66)'],
    [0.38, 'rgba(196,94,127,0.48)'],
    [0.78, 'rgba(82,30,50,0.22)'],
    [1, 'rgba(18,6,12,0)'],
  ]);
  c.fillRect(0, 0, 512, 512);

  // layered satin petals
  const petals: Array<[number, number, number, number, number, string, number]> = [
    [255, 320, 176, 72, -0.62, '#e6bcc9', 0.75],
    [250, 285, 152, 62, 0.42, '#f2a6ba', 0.82],
    [270, 260, 128, 54, -0.18, '#9b4a66', 0.9],
    [235, 240, 108, 42, 0.98, '#eacbd3', 0.7],
    [300, 330, 152, 60, 0.74, '#8a3e58', 0.76],
    [190, 336, 140, 56, -0.95, '#cc8099', 0.72],
  ];
  for (const [x, y, rx, ry, angle, color, alpha] of petals) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.globalAlpha = alpha;
    c.fillStyle = rad(c, 0, 0, 4, rx, [
      [0, '#fff4f6'],
      [0.28, color],
      [1, 'rgba(30,10,18,0.05)'],
    ]);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    c.fill();
    c.restore();
  }
  c.strokeStyle = 'rgba(255,226,234,0.5)';
  c.lineWidth = 5;
  c.beginPath();
  c.ellipse(252, 286, 172, 72, -0.24, 0.3, Math.PI * 1.25);
  c.stroke();
  c.fillStyle = rad(c, 256, 256, 0, 240, [
    [0, 'rgba(255,255,255,0.12)'],
    [0.6, 'rgba(255,255,255,0)'],
    [1, 'rgba(0,0,0,0.36)'],
  ]);
  c.fillRect(0, 0, 512, 512);
}

function drawRays(c: Ctx) {
  c.fillStyle = lin(c, 0, 0, 512, 512, [
    [0, '#3a1d03'],
    [0.52, '#2b1402'],
    [1, '#120700'],
  ]);
  c.fillRect(0, 0, 512, 512);
  c.save();
  c.translate(256, 318);
  const count = 26;
  for (let i = 0; i < count; i += 1) {
    const a0 = (i / count) * TAU;
    const a1 = ((i + 0.52) / count) * TAU;
    c.fillStyle = i % 2 ? 'rgba(255,208,116,0.34)' : 'rgba(255,163,54,0.2)';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a0) * 520, Math.sin(a0) * 520);
    c.lineTo(Math.cos(a1) * 520, Math.sin(a1) * 520);
    c.closePath();
    c.fill();
  }
  c.restore();
  c.fillStyle = rad(c, 256, 330, 6, 250, [
    [0, '#fff8e2'],
    [0.18, '#ffe6a4'],
    [0.46, '#ffc257'],
    [0.78, 'rgba(190,106,20,0.42)'],
    [1, 'rgba(70,32,2,0)'],
  ]);
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i += 1) {
    c.strokeStyle = `rgba(255,239,198,${0.64 - i * 0.13})`;
    c.lineWidth = 15 - i * 2.4;
    c.beginPath();
    c.ellipse(256, 392 + i * 20, 204 - i * 22, 42 - i * 4, 0, Math.PI, TAU);
    c.stroke();
  }
  c.fillStyle = rad(c, 256, 354, 2, 90, [
    [0, '#ffffff'],
    [0.42, '#fff0c3'],
    [1, 'rgba(255,196,84,0)'],
  ]);
  c.fillRect(0, 0, 512, 512);
  const rand = seeded(73);
  for (let i = 0; i < 34; i += 1) {
    c.fillStyle = `rgba(255,246,220,${0.12 + rand() * 0.36})`;
    c.beginPath();
    c.arc(40 + rand() * 432, 40 + rand() * 340, 1 + rand() * 2.4, 0, TAU);
    c.fill();
  }
}

const MOTIF_PAINTERS: Record<KeyDef['motif'], (ctx: Ctx) => void> = {
  orb: drawOrb,
  sun: drawSun,
  tiles: drawTiles,
  grid: drawGrid,
  petals: drawPetals,
  rays: drawRays,
};

/** Paint one key's artwork into a 16:9 canvas; used as the stage of the home detail dialog. */
export function paintKeyArtwork(canvas: HTMLCanvasElement, key: Pick<KeyDef, 'motif'>) {
  const width = 1280;
  const height = 720;
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (!c) return;
  const scale = Math.max(width / 512, height / 512);
  c.clearRect(0, 0, width, height);
  c.save();
  c.beginPath();
  c.rect(0, 0, width, height);
  c.clip();
  c.translate((width - 512 * scale) / 2, (height - 512 * scale) / 2);
  c.scale(scale, scale);
  (MOTIF_PAINTERS[key.motif] ?? drawOrb)(c);
  c.restore();
}

function paintInsideAtlas(keys: KeyDef[]): HTMLCanvasElement {
  const side = 512;
  const canvas = document.createElement('canvas');
  canvas.width = side * keys.length;
  canvas.height = side;
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  keys.forEach((key, index) => {
    c.save();
    c.translate(index * side, 0);
    c.beginPath();
    c.rect(0, 0, side, side);
    c.clip();
    (MOTIF_PAINTERS[key.motif] ?? drawOrb)(c);
    c.restore();
  });
  return canvas;
}

function paintGlyphAtlas(keys: KeyDef[]): HTMLCanvasElement {
  const side = 512;
  const canvas = document.createElement('canvas');
  canvas.width = side * keys.length;
  canvas.height = side;
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  c.fillStyle = '#000';
  c.fillRect(0, 0, canvas.width, side);
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = '500 336px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
  keys.forEach((key, index) => {
    const metrics = c.measureText(key.letter);
    const ascent = metrics.actualBoundingBoxAscent || side * 0.48;
    const descent = metrics.actualBoundingBoxDescent || 0;
    const x = index * side + side / 2;
    const y = side / 2 + (ascent - descent) / 2;
    c.fillText(key.letter, x, y);
  });
  return canvas;
}

function stainFor(key: KeyDef): [number, number, number] {
  if (key.motif === 'grid') return [0.52, 0.52, 0.55];
  if (key.motif === 'tiles') return [1, 0.94, 0.8];
  const hex = key.palette.colors[0] ?? '#ffffff';
  const value = hex.replace('#', '');
  const parts = [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16) / 255);
  const top = Math.max(...parts, 0.2);
  return parts.map((part) => Math.max(0.3, part / top)) as [number, number, number];
}

function glyphColorFor(key: KeyDef): [number, number, number] {
  return key.tone === 'dark' ? [0.075, 0.07, 0.06] : [0.975, 0.97, 0.955];
}

/* ------------------------------------------------------------------ */
/*  Shader: ray-marched glass keys in one shared studio               */
/* ------------------------------------------------------------------ */

function buildFragmentShader(keys: KeyDef[]): string {
  const count = keys.length;
  const stainChain = keys
    .map((key, index) => {
      const [r, g, b] = stainFor(key);
      return `  if (id == ${index}) return vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)});`;
    })
    .join('\n');
  const glyphChain = keys
    .map((key, index) => {
      const [r, g, b] = glyphColorFor(key);
      return `  if (id == ${index}) return vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)});`;
    })
    .join('\n');

  return `
precision highp float;
#define KEY_COUNT ${count}
uniform vec2 uRes;
uniform float uSharp;
uniform float uUnit;
uniform vec2 uKeyPos[KEY_COUNT];
uniform vec4 uPose[KEY_COUNT];
uniform vec2 uHand;
uniform vec4 uViewport;
uniform vec3 uShadeA;
uniform vec3 uShadeB;
uniform vec3 uShadeC;
uniform vec3 uShadeD;
uniform sampler2D uInside;
uniform sampler2D uGlyphs;

const float CAM_C = 0.819152;
const float CAM_S = 0.573576;
const vec3 VIEW_DIR = vec3(0.0, -CAM_C, -CAM_S);
const float KEY_HEIGHT = 0.55;
const float IOR = 1.44;

float hash12(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 pageShade(vec2 uv) {
  vec2 q = (uv - vec2(0.5, 0.36)) / vec2(1.25, 0.9);
  float t = clamp(length(q), 0.0, 1.0);
  vec3 c = uShadeA;
  c = mix(c, uShadeB, clamp(t / 0.38, 0.0, 1.0));
  c = mix(c, uShadeC, clamp((t - 0.38) / 0.30, 0.0, 1.0));
  c = mix(c, uShadeD, clamp((t - 0.68) / 0.32, 0.0, 1.0));
  return c;
}

float softBox(vec2 p, vec2 at, vec2 halfSize, float feather) {
  vec2 q = abs(p - at) - halfSize;
  return 1.0 - smoothstep(-feather, feather, max(q.x, q.y));
}

vec3 studioLights(vec3 r) {
  vec3 c = vec3(0.0);
  if (r.y > 0.02) {
    vec2 q = r.xz / r.y;
    c += 6.8 * softBox(q, vec2(-0.95, -1.15), vec2(0.62, 0.34), 0.11);
    c += 3.9 * softBox(q, vec2(1.52, -0.3), vec2(0.12, 1.1), 0.07);
    c += 5.6 * smoothstep(0.35, 0.18, length(q - uHand));
  }
  return c;
}

vec3 backdrop(vec3 r) {
  return mix(vec3(0.018, 0.018, 0.017), vec3(0.085, 0.084, 0.08), smoothstep(-0.32, 0.88, r.y));
}

vec3 studio(vec3 r) {
  return backdrop(r) + studioLights(r) * 0.3;
}

vec3 grade(vec3 c) {
  c = c / (1.0 + max(c - 0.82, 0.0) * 0.62);
  return pow(clamp(c, 0.0, 1.0), vec3(0.4545));
}

float sdRounded2(vec2 p, vec2 halfSize, float radius) {
  vec2 q = abs(p) - halfSize + radius;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
}

float keySDF(vec3 p, vec4 pose) {
  float h = KEY_HEIGHT * max(pose.x, 0.02);
  float t = clamp(p.y / h, 0.0, 1.0);
  p.xz -= pose.yz * t * t;
  float squash = mix(1.0, inversesqrt(max(pose.x, 0.2)), 0.27);
  float taper = (1.0 - 0.16 * t * t + 0.04 * sin(3.14159 * t)) * squash;
  float body = sdRounded2(p.xz / taper, vec2(0.46), 0.2) * taper;
  float dish = 0.07 * exp(-dot(p.xz, p.xz) * 7.5) * smoothstep(0.0, 1.0, t);
  vec2 w = vec2(body, abs(p.y + dish - 0.5 * h) - 0.5 * h) + 0.14;
  return (min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.14) * 0.84;
}

vec3 keyNormal(vec3 p, vec4 pose) {
  vec2 e = vec2(1.0, -1.0) * 0.0015;
  return normalize(
    e.xyy * keySDF(p + e.xyy, pose) +
    e.yyx * keySDF(p + e.yyx, pose) +
    e.yxy * keySDF(p + e.yxy, pose) +
    e.xxx * keySDF(p + e.xxx, pose)
  );
}

vec3 stainOf(int id) {
${stainChain}
  return vec3(0.5);
}

vec3 glyphColorOf(int id) {
${glyphChain}
  return vec3(0.97);
}

vec3 picture(int id, vec2 at) {
  vec2 uv = clamp(at * 0.93 + 0.5, 0.004, 0.996);
  vec3 raw = texture2D(uInside, vec2((uv.x + float(id)) / float(KEY_COUNT), uv.y)).rgb;
  return pow(raw, vec3(2.2));
}

float glyphRaw(int id, vec2 at) {
  vec2 uv = at * vec2(1.12, 1.0) + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return texture2D(uGlyphs, vec2((uv.x + float(id)) / float(KEY_COUNT), uv.y)).r;
}

float glyphSoft(int id, vec2 at) {
  vec2 dx = vec2(0.018, 0.0);
  vec2 dy = vec2(0.0, 0.02);
  return (
    2.0 * glyphRaw(id, at) +
    glyphRaw(id, at + dx) +
    glyphRaw(id, at - dx) +
    glyphRaw(id, at + dy) +
    glyphRaw(id, at - dy)
  ) / 6.0;
}

vec3 insideGlass(int id, vec3 p, vec3 d, float light, vec4 pose) {
  vec3 transmit = vec3(1.0);
  vec3 escaped = vec3(0.0);
  float traveled = 0.0;
  for (int bounce = 0; bounce < 4; bounce++) {
    float far = 0.0;
    for (int step = 0; step < 28; step++) {
      float s = -keySDF(p + d * far, pose);
      if (s < 0.0006 && far > 0.006) break;
      far += max(s * 1.18, 0.0008);
    }
    p += d * far;
    traveled += far;
    if (p.y < 0.05) break;
    vec3 n = -keyNormal(p, pose);
    float face = max(dot(-d, n), 0.0);
    float leaks = smoothstep(0.72, 1.0, face) * 0.78;
    vec3 leakLight = studio(refract(d, n, 1.0 / IOR));
    escaped += transmit * leaks * leakLight * mix(vec3(1.0), stainOf(id), 0.78) * 0.54;
    transmit *= (1.0 - leaks) * 0.94;
    d = reflect(d, n);
    p += n * 0.004;
  }

  vec2 slip = d.xz * 0.016;
  vec3 pic = vec3(
    picture(id, p.xz + slip).r,
    picture(id, p.xz).g,
    picture(id, p.xz - slip).b
  );
  vec2 labelAt = p.xz - pose.yz - vec2(0.035, 0.05);
  float castShadow = glyphSoft(id, labelAt);
  pic *= 1.0 - 0.54 * castShadow;
  vec3 absorption = exp(-traveled * (vec3(1.0) - stainOf(id)) * 0.34);
  vec3 c = escaped + transmit * pic * (1.24 + light * 0.34) * absorption;
  return c;
}

vec4 shadeKey(int id, vec2 at, vec4 pose) {
  vec3 from = vec3(at.x, 0.0, 0.0) - at.y * vec3(0.0, CAM_S, -CAM_C) - VIEW_DIR * 1.6;
  float t = 0.5;
  float s = 1.0;
  for (int i = 0; i < 46; i++) {
    s = keySDF(from + VIEW_DIR * t, pose);
    if (s < 0.0008 || t > 2.6) break;
    t += s * 1.12;
  }
  vec3 p = from + VIEW_DIR * t;
  if (t > 2.6 || p.y < -0.01) return vec4(0.0);

  vec3 n = keyNormal(p, pose);
  float fresnel = pow(1.0 - max(dot(-VIEW_DIR, n), 0.0), 4.0);
  vec3 mirrored = reflect(VIEW_DIR, n);
  vec3 c = insideGlass(id, p - n * 0.006, refract(VIEW_DIR, n, 1.0 / IOR), pose.w, pose);
  float mark = smoothstep(0.35, 0.65, glyphRaw(id, p.xz - pose.yz)) * smoothstep(0.55, 0.85, n.y);
  c = mix(c, glyphColorOf(id), mark * 0.97);
  c = mix(c, backdrop(mirrored), 0.012 + 0.8 * fresnel) + studioLights(mirrored) * (0.055 + 0.3 * fresnel);
  return vec4(grade(c), 1.0);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y * uSharp - gl_FragCoord.y) / uSharp;
  vec2 pageUv = (uViewport.xy + px) / uViewport.zw;
  vec3 page = pageShade(pageUv);
  vec3 ground = pow(page, vec3(2.2));
  int id = 0;
  float near = 1e9;
  vec2 at = vec2(0.0);
  vec4 pose = vec4(0.0);

  for (int i = 0; i < KEY_COUNT; i++) {
    vec2 to = (px - uKeyPos[i]) / uUnit;
    vec2 aim = to + vec2(0.0, 0.18);
    float d = max(abs(aim.x), abs(aim.y));
    if (d < near) {
      near = d;
      id = i;
      at = to;
      pose = uPose[i];
    }
    float up = clamp(uPose[i].x, 0.0, 1.25);
    vec2 table = vec2(to.x, to.y / CAM_C);
    float contact = sdRounded2(table - vec2(0.012, 0.02), vec2(0.46), 0.2);
    float thrownShadow = sdRounded2(table - vec2(0.09, 0.16) * up - uPose[i].yz * 0.4, vec2(0.42), 0.2);
    vec3 tint = stainOf(i);
    float spill = up * (0.5 + 0.3 * uPose[i].w) * smoothstep(0.34, -0.18, thrownShadow);
    ground *= 1.0 - up * 0.72 * exp(-max(contact, 0.0) * 26.0) * (1.0 - tint * 0.34);
    ground += tint * spill * 0.022;
  }

  vec3 colour = pow(ground, vec3(0.4545));
  if (near < 0.84 && pose.x > 0.02) {
    vec2 nudge = vec2(0.27, 0.23) / (uUnit * uSharp);
    vec4 sum = shadeKey(id, at + nudge, pose) + shadeKey(id, at - nudge, pose);
    colour = colour * (1.0 - sum.a * 0.5) + sum.rgb * 0.5;
  }
  colour += (hash12(px) - 0.5) / 255.0 * smoothstep(0.0, 0.004, distance(colour, pow(page, vec3(0.4545))));
  gl_FragColor = vec4(colour, 1.0);
}`;
}

/* ------------------------------------------------------------------ */
/*  Key renderer with independent spring physics                      */
/* ------------------------------------------------------------------ */

interface KeySpring {
  height: number;
  vHeight: number;
  leanX: number;
  vLeanX: number;
  leanZ: number;
  vLeanZ: number;
  light: number;
  down: boolean;
  over: boolean;
  up: boolean;
}

export interface KeysRendererOptions {
  list: HTMLUListElement;
  els: HTMLElement[];
  keys: KeyDef[];
  calm: () => boolean;
  isModalOpen: () => boolean;
  spaceButton: HTMLButtonElement;
  fullName: string;
  onSpaceDown: () => void;
  onSpaceUp: () => void;
  onFirstFrame: () => void;
  onContextLost: () => void;
}

export class KeysRenderer {
  private list: HTMLUListElement;
  private els: HTMLElement[];
  private keys: KeyDef[];
  private calm: () => boolean;
  private isModalOpen: () => boolean;
  private spaceButton: HTMLButtonElement;
  private fullName: string;
  private onSpaceDown: () => void;
  private onSpaceUp: () => void;
  private onFirstFrame: () => void;
  private onContextLost: () => void;

  private canvas: HTMLCanvasElement;
  private kit: GLKit | null = null;
  private gl: GL | null = null;
  private program: CompiledProgram | null = null;
  private abort = new AbortController();
  private timers = new Set<number>();
  private textures: WebGLTexture[] = [];

  private state: KeySpring[] = [];
  private pose = new Float32Array(0);
  private keyPos = new Float32Array(0);
  private centers: Array<{ x: number; y: number }> = [];
  private pointer = { x: -1e4, y: -1e4, on: false, hx: -0.2, hy: -2.4 };
  private tabbed: boolean[] = [];
  private typed = '';
  private spaceKeyboardDown = false;

  private unit = 1;
  private sharp = 1.5;
  private slow = 0;
  private ready = false;
  private shown = false;
  private needsDraw = false;
  private lastNow = 0;
  private started = false;
  private destroyed = false;

  onKeyImpulse: ((index: number, down: boolean) => void) | null = null;
  onBarSplash: (() => void) | null = null;

  constructor(options: KeysRendererOptions) {
    this.list = options.list;
    this.els = options.els;
    this.keys = options.keys;
    this.calm = options.calm;
    this.isModalOpen = options.isModalOpen;
    this.spaceButton = options.spaceButton;
    this.fullName = options.fullName;
    this.onSpaceDown = options.onSpaceDown;
    this.onSpaceUp = options.onSpaceUp;
    this.onFirstFrame = options.onFirstFrame;
    this.onContextLost = options.onContextLost;

    this.state = options.keys.map(() => ({
      height: 0.02,
      vHeight: 0,
      leanX: 0,
      vLeanX: 0,
      leanZ: 0,
      vLeanZ: 0,
      light: 0,
      down: false,
      over: false,
      up: false,
    }));
    this.pose = new Float32Array(options.keys.length * 4);
    this.keyPos = new Float32Array(options.keys.length * 2);
    this.tabbed = options.keys.map(() => false);

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'keys-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.list.prepend(this.canvas);

    this.kit = openGL(this.canvas);
    if (this.kit) {
      this.gl = this.kit.gl;
      this.program = this.kit.link(buildFragmentShader(options.keys));
    }
    this.canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        this.fail();
      },
      { signal: this.abort.signal },
    );
  }

  get canvasEl(): HTMLCanvasElement {
    return this.canvas;
  }

  get isLive(): boolean {
    return this.ready && this.shown && !this.destroyed;
  }

  private setSharp(value: number) {
    this.sharp = value;
  }

  async init(): Promise<boolean> {
    if (!this.kit || !this.program || !this.gl || this.destroyed) {
      this.fail();
      return false;
    }
    try {
      await document.fonts.load('500 340px "Instrument Sans"');
    } catch {
      // Fall back to the system face; the atlas still renders.
    }
    if (this.destroyed) return false;
    const gl = this.gl;
    this.sharp = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);

    gl.useProgram(this.program.program);
    gl.uniform1i(this.program.at('uInside'), 0);
    gl.uniform1i(this.program.at('uGlyphs'), 1);

    const insideAtlas = paintInsideAtlas(this.keys);
    const glyphAtlas = paintGlyphAtlas(this.keys);
    this.textures.push(
      uploadImageTexture(gl, insideAtlas, { unit: 0, uniform: this.program.at('uInside') }),
      uploadImageTexture(gl, glyphAtlas, { unit: 1, uniform: this.program.at('uGlyphs') }),
    );
    void blankTexture;

    const shadeA = cssColor('--shade-a', [0.149, 0.149, 0.149]);
    const shadeB = cssColor('--shade-b', [0.106, 0.106, 0.106]);
    const shadeC = cssColor('--shade-c', [0.067, 0.067, 0.067]);
    const shadeD = cssColor('--shade-d', [0.031, 0.031, 0.031]);
    gl.uniform3f(this.program.at('uShadeA'), shadeA[0], shadeA[1], shadeA[2]);
    gl.uniform3f(this.program.at('uShadeB'), shadeB[0], shadeB[1], shadeB[2]);
    gl.uniform3f(this.program.at('uShadeC'), shadeC[0], shadeC[1], shadeC[2]);
    gl.uniform3f(this.program.at('uShadeD'), shadeD[0], shadeD[1], shadeD[2]);

    this.measure();
    this.bind();
    this.ready = true;
    this.needsDraw = true;
    return true;
  }

  private bind() {
    const signal = this.abort.signal;
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') return;
        this.pointer.x = event.clientX;
        this.pointer.y = event.clientY;
        this.pointer.on = true;
      },
      { passive: true, signal },
    );
    window.addEventListener(
      'pointerout',
      (event) => {
        if (!event.relatedTarget) this.pointer.on = false;
      },
      { passive: true, signal },
    );
    const releaseAll = () => {
      this.state.forEach((_, index) => this.press(index, false));
      this.pointer.on = false;
    };
    window.addEventListener('pointerup', releaseAll, { signal });
    window.addEventListener('pointercancel', releaseAll, { signal });
    window.addEventListener('blur', releaseAll, { signal });

    this.els.forEach((el, index) => {
      el.addEventListener(
        'pointerenter',
        (event) => {
          this.state[index].over = (event as PointerEvent).pointerType !== 'touch';
          this.needsDraw = true;
        },
        { signal },
      );
      el.addEventListener(
        'pointerleave',
        () => {
          this.state[index].over = false;
          this.press(index, false);
          this.needsDraw = true;
        },
        { signal },
      );
      el.addEventListener(
        'pointerdown',
        (event) => {
          if ((event as PointerEvent).button !== 0) return;
          this.press(index, true);
        },
        { signal },
      );
      el.addEventListener(
        'focus',
        () => {
          this.tabbed[index] = el.matches(':focus-visible');
          if (this.tabbed[index]) this.state[index].over = true;
          this.needsDraw = true;
        },
        { signal },
      );
      el.addEventListener(
        'blur',
        () => {
          this.state[index].over = el.matches(':hover');
          this.tabbed[index] = false;
          this.press(index, false);
          this.needsDraw = true;
        },
        { signal },
      );
      el.addEventListener(
        'dragstart',
        (event) => {
          event.preventDefault();
        },
        { signal },
      );
    });

    window.addEventListener(
      'keydown',
      (event) => {
        if (this.isModalOpen() || event.metaKey || event.ctrlKey || event.altKey) return;
        if (this.spaced(event)) {
          event.preventDefault();
          if (event.repeat || this.spaceKeyboardDown) return;
          this.spaceKeyboardDown = true;
          const active = document.activeElement;
          if (active !== this.spaceButton && active instanceof HTMLElement) active.blur();
          this.onSpaceDown();
          return;
        }
        const index = this.indexOfLetter(event.key);
        if (index < 0 || event.repeat) return;
        const active = document.activeElement;
        if (active instanceof HTMLElement && this.els.includes(active) && !this.tabbed[this.els.indexOf(active)]) {
          active.blur();
        }
        this.press(index, true);
        this.typed = (this.typed + this.keys[index].letter).slice(-this.fullName.length);
        if (this.typed === this.fullName) {
          this.typed = '';
          this.jump(260);
        }
      },
      { signal },
    );

    window.addEventListener(
      'keyup',
      (event) => {
        if (this.spaceKeyboardDown && (event.key === ' ' || event.key === 'Enter')) {
          this.spaceKeyboardDown = false;
          event.preventDefault();
          this.onSpaceUp();
          return;
        }
        const index = this.indexOfLetter(event.key);
        if (index >= 0) this.press(index, false);
      },
      { signal },
    );
  }

  private indexOfLetter(key: string): number {
    if (key.length !== 1) return -1;
    const lower = key.toLowerCase();
    return this.keys.findIndex((item) => item.letter.toLowerCase() === lower);
  }

  private spaced(event: KeyboardEvent): boolean {
    if (event.key !== ' ') return false;
    const active = document.activeElement;
    if (active === this.spaceButton) return false;
    const root = document.documentElement;
    const fits = root.scrollHeight <= window.innerHeight + 40;
    if (active === document.body) return fits;
    if (active instanceof HTMLElement && this.els.includes(active)) {
      const index = this.els.indexOf(active);
      return !this.tabbed[index] && fits;
    }
    return false;
  }

  setKeyOver(index: number, over: boolean) {
    this.state[index].over = over;
    this.needsDraw = true;
  }

  press(index: number, down: boolean) {
    const own = this.state[index];
    if (!own || own.down === down) return;
    own.down = down;
    this.needsDraw = true;
    if (down) playKeyChime(index, index === 2 ? 0.8 : 1);

    if (!this.calm()) {
      const origin = this.centers[index];
      if (origin) {
        this.state.forEach((other, place) => {
          if (place === index) return;
          const target = this.centers[place];
          if (!target) return;
          const dx = (target.x - origin.x) / this.unit;
          const dy = (target.y - origin.y) / this.unit;
          const far = Math.hypot(dx, dy) || 1;
          const push = (down ? 1.5 : -1) / (far * far);
          other.vLeanX += (dx / far) * push;
          other.vLeanZ += (dy / far) * push;
          other.vHeight += push * 1.6;
        });
      }
    }
    this.onKeyImpulse?.(index, down);
  }

  kickFromBar(x: number, power: number, barRect: DOMRect) {
    if (!this.ready || this.calm()) return;
    const barCenter = barRect.left + barRect.width / 2;
    const calm = this.calm();
    this.state.forEach((key, index) => {
      const rect = this.els[index].getBoundingClientRect();
      const dx = (rect.left + rect.width / 2 - barCenter) / this.unit - x;
      const dy = (barRect.top - rect.bottom) / this.unit;
      const push = calm ? 0 : power * Math.exp(-(dx * dx) * 0.5 - Math.max(0, dy - 0.8));
      key.vHeight += push;
      key.vLeanX += Math.sign(dx) * push * 0.12;
    });
    this.needsDraw = true;
  }

  kickKeyFromBar(index: number, down: boolean) {
    this.onKeyImpulse?.(index, down);
  }

  getKeyCenterX(index: number): number {
    const rect = this.els[index].getBoundingClientRect();
    return rect.left + rect.width / 2;
  }

  getKeyRect(index: number): DOMRect {
    return this.els[index].getBoundingClientRect();
  }

  getUnit(): number {
    return this.unit;
  }

  jump(after = 0) {
    const calm = this.calm();
    this.keys.forEach((_, index) => {
      const timeout = window.setTimeout(() => {
        this.timers.delete(timeout);
        if (!calm) this.state[index].vHeight += 13;
        this.needsDraw = true;
        playKeyChime(index, 0.62);
      }, after + (calm ? 0 : index * 75));
      this.timers.add(timeout);
    });
    if (!calm) {
      const timeout = window.setTimeout(() => {
        this.timers.delete(timeout);
        this.onBarSplash?.();
      }, after + this.keys.length * 75 + 20);
      this.timers.add(timeout);
    }
  }

  startEntrance() {
    if (this.started) return;
    this.started = true;
    const calm = this.calm();
    this.state.forEach((key, index) => {
      const delay = calm ? 0 : 120 + index * 115;
      const timeout = window.setTimeout(() => {
        this.timers.delete(timeout);
        key.up = true;
        this.needsDraw = true;
      }, delay);
      this.timers.add(timeout);
    });
  }

  measure() {
    if (!this.gl || !this.program || this.destroyed) return;
    const box = this.canvas.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;
    const wide = box.width;
    const tall = box.height;
    this.canvas.width = Math.max(1, Math.round(wide * this.sharp));
    this.canvas.height = Math.max(1, Math.round(tall * this.sharp));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.uniform2f(this.program.at('uRes'), wide, tall);
    const bodyBox = document.body.getBoundingClientRect();
    this.gl.uniform4f(
      this.program.at('uViewport'),
      box.x + window.scrollX,
      box.y + window.scrollY,
      Math.max(bodyBox.width, 1),
      Math.max(bodyBox.height, 1),
    );
    this.gl.uniform1f(this.program.at('uSharp'), this.sharp);

    const first = this.els[0]?.getBoundingClientRect();
    this.unit = first?.width || 1;
    this.gl.uniform1f(this.program.at('uUnit'), this.unit);

    const listRect = this.list.getBoundingClientRect();
    this.centers = [];
    const positions: number[] = [];
    this.els.forEach((el) => {
      const own = el.getBoundingClientRect();
      positions.push(
        own.x - box.x + own.width / 2,
        own.bottom - box.y - this.unit * 0.47 * 0.819,
      );
      this.centers.push({
        x: own.left + own.width / 2 - listRect.left,
        y: own.top + own.height / 2 - listRect.top,
      });
    });
    this.keyPos = new Float32Array(positions);
    this.gl.uniform2fv(this.program.at('uKeyPos'), this.keyPos);
    this.needsDraw = true;
  }

  private stepPhysics(dt: number) {
    const calm = this.calm();
    const pointer = this.pointer;
    let canvasRect: DOMRect | null = null;
    if (pointer.on) canvasRect = this.canvas.getBoundingClientRect();

    this.state.forEach((key, index) => {
      const want = !key.up ? 0.02 : key.down ? 0.5 : key.over ? 1.1 : 1;
      let wx = 0;
      let wy = 0;
      if (pointer.on && canvasRect && !calm) {
        const rect = this.els[index].getBoundingClientRect();
        const dx = (pointer.x - (rect.left + rect.width / 2)) / this.unit;
        const dy = (pointer.y - (rect.top + rect.height / 2)) / this.unit;
        const near = Math.exp(-(dx * dx + dy * dy) * 0.55);
        const lean = key.down ? 0.16 : 0.11;
        wx = Math.max(-1, Math.min(1, dx)) * near * lean;
        wy = Math.max(-1, Math.min(1, dy)) * near * lean;
      }
      if (calm) {
        key.height = want;
        key.leanX = 0;
        key.leanZ = 0;
        key.vHeight = 0;
        key.vLeanX = 0;
        key.vLeanZ = 0;
      } else {
        let left = dt;
        while (left > 0) {
          const h = Math.min(left, 0.004);
          key.vHeight += ((want - key.height) * 620 - key.vHeight * 15) * h;
          key.height = Math.max(0.02, key.height + key.vHeight * h);
          key.vLeanX += ((wx - key.leanX) * 420 - key.vLeanX * 9) * h;
          key.leanX += key.vLeanX * h;
          key.vLeanZ += ((wy - key.leanZ) * 420 - key.vLeanZ * 9) * h;
          key.leanZ += key.vLeanZ * h;
          left -= h;
        }
      }
      const lightTarget = key.down ? 1 : key.over ? 0.5 : 0;
      key.light += (lightTarget - key.light) * Math.min(1, dt * 14);
    });
  }

  private isMoving(): boolean {
    const calm = this.calm();
    return this.state.some((key, index) => {
      if (key.down || key.over) return true;
      if (Math.abs(key.vHeight) + Math.abs(key.vLeanX) + Math.abs(key.vLeanZ) > 0.01) return true;
      if (key.height < 0.985) return true;
      if (calm) return false;
      if (Math.abs(key.height - 1) > 0.002 || Math.abs(key.leanX) > 0.002 || Math.abs(key.leanZ) > 0.002) return true;
      return index === 0 && this.started && this.state.some((item) => !item.up);
    });
  }

  frame(now: number): boolean {
    if (!this.ready || !this.gl || !this.program || this.destroyed) return false;
    const past = this.lastNow ? Math.min(0.05, (now - this.lastNow) / 1000) : 0;
    this.lastNow = now;

    this.stepPhysics(past);

    // Smooth pointer light, independent from the spring state.
    let targetHx = -0.2;
    let targetHy = -2.4;
    if (this.pointer.on) {
      const area = this.canvas.getBoundingClientRect();
      targetHx = ((this.pointer.x - area.x) / area.width - 0.5) * 3;
      targetHy = ((this.pointer.y - area.y) / area.height - 0.5) * 2 - 0.6;
    }
    const lightBlend = Math.min(1, past * 9);
    const beforeHx = this.pointer.hx;
    const beforeHy = this.pointer.hy;
    this.pointer.hx += (targetHx - this.pointer.hx) * lightBlend;
    this.pointer.hy += (targetHy - this.pointer.hy) * lightBlend;
    const lightMoving =
      (Math.abs(this.pointer.hx - beforeHx) > 0.0004 || Math.abs(this.pointer.hy - beforeHy) > 0.0004) &&
      (this.pointer.on || Math.abs(this.pointer.hx - targetHx) > 0.001);

    const moving = this.isMoving();
    if (!this.needsDraw && !moving && !lightMoving) {
      this.slow = Math.max(0, this.slow - 0.25);
      return false;
    }

    // Keep everything that matters in one buffer to upload quickly.
    for (let i = 0; i < this.state.length; i += 1) {
      const key = this.state[i];
      this.pose[i * 4] = key.height;
      this.pose[i * 4 + 1] = key.leanX;
      this.pose[i * 4 + 2] = key.leanZ;
      this.pose[i * 4 + 3] = key.light;
    }

    const gl = this.gl;
    gl.useProgram(this.program.program);
    gl.uniform4fv(this.program.at('uPose'), this.pose);
    gl.uniform2f(this.program.at('uHand'), this.pointer.hx, this.pointer.hy);
    gl.activeTexture(gl.TEXTURE0);
    if (this.textures[0]) gl.bindTexture(gl.TEXTURE_2D, this.textures[0]);
    gl.activeTexture(gl.TEXTURE1);
    if (this.textures[1]) gl.bindTexture(gl.TEXTURE_2D, this.textures[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.needsDraw = false;
    if (!this.shown) {
      this.shown = true;
      this.onFirstFrame();
    }
    // Drop resolution a notch on machines that cannot keep up.
    if (now - (this.slowMark ?? now) > 26 && moving) this.slow += 1;
    this.slowMark = now;
    if (this.slow > 18 && this.sharp > 1) {
      this.setSharp(Math.max(1, this.sharp - 0.3));
      this.slow = 0;
      this.measure();
    } else if (!moving) {
      this.slow = Math.max(0, this.slow - 0.25);
    }
    return true;
  }
  private slowMark: number | undefined;

  fail() {
    if (this.destroyed) return;
    this.ready = false;
    this.shown = false;
    this.abort.abort();
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
    this.canvas.remove();
    try {
      this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // ignore
    }
    this.onContextLost();
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.ready = false;
    this.abort.abort();
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
    this.canvas.remove();
    // Contexts are released by the browser when the canvas goes away.
  }
}

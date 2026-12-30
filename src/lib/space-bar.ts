import { playBarChime } from './chime';
import { createTarget, cssColor, openGL, type CompiledProgram, type GL, type GLKit, type RenderTarget } from './webgl';

const DROPS = 8;
const MODES = 6;
const SIM_W = 1024;
const SIM_H = 256;
const BLUR_W = 32;
const BLUR_H = 8;
const HALF_DEPTH = 0.34;
const BAR_HEIGHT = 0.48;
const CAM_C = 0.819152;
const CAM_S = 0.573576;
const BAR_SCREEN_HEIGHT = 2 * HALF_DEPTH * CAM_C + BAR_HEIGHT * CAM_S;
const PAPER: [number, number, number, number] = [0.125, 0.124, 0.118, 1];
const INKS = [
  '#3b40df',
  '#f4c744',
  '#ee5725',
  '#cbb9f4',
  '#f5e9d0',
  '#9bd5f6',
  '#f0a18a',
  '#f7f6f1',
  '#a7e3b7',
  '#e997ab',
].map(hexToRgb);

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16) / 255) as [number, number, number];
}

const CAMERA_GLSL = `
const float CAM_C = 0.819152;
const float CAM_S = 0.573576;
const vec3 VIEW_DIR = vec3(0.0, -CAM_C, -CAM_S);
const float BAR_HEIGHT = 0.48;
const float IOR = 1.44;

float hash12(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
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

vec3 grade(vec3 c) {
  c = c / (1.0 + max(c - 0.82, 0.0) * 0.62);
  return pow(clamp(c, 0.0, 1.0), vec3(0.4545));
}

float sdRounded2(vec2 p, vec2 halfSize, float radius) {
  vec2 q = abs(p) - halfSize + radius;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
}`;

const MARBLE_FRAG = `
precision highp float;
uniform sampler2D uBase;
uniform vec2 uSize;
uniform vec2 uExtent;
uniform vec3 uDrop[${DROPS}];
uniform vec3 uDye[${DROPS}];
uniform vec4 uPull;

vec4 cubic(float v) {
  vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
  vec4 s = n * n * n;
  float x = s.x;
  float y = s.y - 4.0 * s.x;
  float z = s.z - 4.0 * s.y + 6.0 * s.x;
  float w = 6.0 - x - y - z;
  return vec4(x, y, z, w) / 6.0;
}

vec4 sampleCubic(sampler2D tex, vec2 uv, vec2 size) {
  vec2 tc = uv * size - 0.5;
  vec2 f = fract(tc);
  tc -= f;
  vec4 xc = cubic(f.x);
  vec4 yc = cubic(f.y);
  vec4 c = tc.xxyy + vec2(-0.5, 1.5).xyxy;
  vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
  vec4 offset = c + vec4(xc.yw, yc.yw) / s;
  offset *= (1.0 / size).xxyy;
  vec4 s0 = texture2D(tex, offset.xz);
  vec4 s1 = texture2D(tex, offset.yz);
  vec4 s2 = texture2D(tex, offset.xw);
  vec4 s3 = texture2D(tex, offset.yw);
  float sx = s.x / (s.x + s.y);
  float sy = s.z / (s.z + s.w);
  return mix(mix(s3, s2, sx), mix(s1, s0, sx), sy);
}

void main() {
  vec2 p = (gl_FragCoord.xy / uSize - 0.5) * 2.0 * uExtent;
  vec3 colour = vec3(0.0);
  float remain = 1.0;

  // Newest ink pushes every older ring outward; nothing is painted over twice.
  for (int i = ${DROPS - 1}; i >= 0; i--) {
    float r = uDrop[i].z;
    if (r <= 0.0) continue;
    vec2 to = p - uDrop[i].xy;
    float dist = length(to);
    float inside = smoothstep(r + 0.0035, r - 0.0035, dist);
    colour += remain * inside * uDye[i];
    remain *= (1.0 - inside);
    float k = sqrt(max(1.0 - (r * r) / max(dist * dist, 1e-6), 0.0));
    p = uDrop[i].xy + to * k;
  }

  // A moving finger drags and curls the ink beneath it.
  vec2 off = p - uPull.xy;
  float halo = exp(-dot(off, off) * 38.0);
  p -= uPull.zw * halo;
  p += vec2(-off.y, off.x) * uPull.z * 0.32 * halo;

  vec2 uv = clamp(p / (2.0 * uExtent) + 0.5, 0.002, 0.998);
  vec3 base = sampleCubic(uBase, uv, uSize).rgb;
  gl_FragColor = vec4(colour + remain * base, 1.0);
}`;

const SOFT_FRAG = `
precision highp float;
uniform sampler2D uBase;
uniform vec2 uSize;
void main() {
  vec3 sum = vec3(0.0);
  for (int x = 0; x < 6; x++) {
    for (int y = 0; y < 6; y++) {
      sum += texture2D(uBase, (gl_FragCoord.xy + (vec2(x, y) - 2.5) * 0.5) / uSize).rgb;
    }
  }
  gl_FragColor = vec4(sum / 36.0, 1.0);
}`;

const GLASS_FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uSharp;
uniform float uUnit;
uniform vec2 uHalf;
uniform vec2 uStand;
uniform vec2 uLean;
uniform vec2 uHand;
uniform float uLight;
uniform float uGrown;
uniform float uWave[${MODES}];
uniform vec3 uPoke;
uniform vec4 uViewport;
uniform vec3 uShadeA;
uniform vec3 uShadeB;
uniform vec3 uShadeC;
uniform vec3 uShadeD;
uniform sampler2D uInk;
uniform sampler2D uSoft;

${CAMERA_GLSL}
vec3 pageShade(vec2 uv) {
  vec2 q = (uv - vec2(0.5, 0.36)) / vec2(1.25, 0.9);
  float t = clamp(length(q), 0.0, 1.0);
  vec3 c = uShadeA;
  c = mix(c, uShadeB, clamp(t / 0.38, 0.0, 1.0));
  c = mix(c, uShadeC, clamp((t - 0.38) / 0.30, 0.0, 1.0));
  c = mix(c, uShadeD, clamp((t - 0.68) / 0.32, 0.0, 1.0));
  return c;
}
const float ROUND = 0.16;

float riseAt(float x) {
  float s = clamp(x / (2.0 * uHalf.x) + 0.5, 0.0, 1.0);
  float v = 0.0;
  for (int k = 0; k < ${MODES}; k++) {
    v += uWave[k] * cos(float(k) * 3.14159265 * s);
  }
  return clamp(v, 0.12, 1.55);
}

float barSDF(vec3 p) {
  float r = riseAt(p.x);
  float h = BAR_HEIGHT * r * max(uGrown, 0.04);
  float t = clamp(p.y / max(h, 1e-4), 0.0, 1.0);
  p.xz -= uLean * t * t;
  float inset = 0.07 * t * t - 0.02 * sin(3.14159 * t) - 0.11 * (inversesqrt(0.8 * r * r + 0.2) - 1.0);
  vec2 hsize = vec2(max(uHalf.x - inset, 0.2), max(uHalf.y - inset, 0.07));
  float edge = sdRounded2(p.xz, hsize, 0.2 - min(inset, 0.0));
  vec2 dp = p.xz - uPoke.xy;
  float dish = (uPoke.z * exp(-dot(dp, dp) * 9.0) + 0.3 * p.z * p.z) * smoothstep(0.2, 1.0, t);
  vec2 w = vec2(edge, abs(p.y + dish - 0.5 * h) - 0.5 * h) + ROUND;
  return (min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - ROUND) * 0.8;
}

vec3 barNormal(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0015;
  return normalize(
    e.xyy * barSDF(p + e.xyy) +
    e.yyx * barSDF(p + e.yyx) +
    e.yxy * barSDF(p + e.yxy) +
    e.xxx * barSDF(p + e.xxx)
  );
}

vec3 inkAt(vec2 at, vec2 slip) {
  vec2 uv = clamp((at + slip) / (2.0 * uHalf) + 0.5, 0.002, 0.998);
  return pow(texture2D(uInk, uv).rgb, vec3(2.2));
}

vec3 insideBar(vec3 p, vec3 d) {
  float through = 1.0;
  float went = 0.0;
  for (int bounce = 0; bounce < 4; bounce++) {
    float far = 0.0;
    for (int i = 0; i < 28; i++) {
      float s = -barSDF(p + d * far);
      if (s < 0.0006 && far > 0.006) break;
      far += max(s * 1.18, 0.0008);
    }
    p += d * far;
    went += far;
    if (p.y < 0.045) break;
    vec3 n = -barNormal(p);
    through = max(through * 0.84, 0.8);
    d = reflect(d, n);
    p += n * 0.004;
  }
  vec2 slip = d.xz * 0.010;
  vec3 c = vec3(
    inkAt(p.xz, slip).r,
    inkAt(p.xz, vec2(0.0)).g,
    inkAt(p.xz, -slip).b
  );
  float gather = (2.0 * riseAt(p.x) - riseAt(p.x - 0.07) - riseAt(p.x + 0.07)) * 7.0;
  float rim = p.y > 0.045 ? 0.25 : -sdRounded2(p.xz, uHalf, 0.2);
  float lit = 1.02 + clamp(gather, -0.3, 0.7) + 0.5 * exp(-pow((rim - 0.1) * 26.0, 2.0)) - 0.42 * exp(-max(rim, 0.0) * 24.0);
  return through * c * lit * (1.0 + uLight * 0.2) * exp(-min(went, 1.2) * 0.16);
}

vec3 stripLight(vec3 r) {
  if (r.y < 0.02) return vec3(0.0);
  vec2 q = r.xz / r.y;
  return vec3(5.4) * softBox(q, vec2(0.1, -2.3), vec2(1.5, 0.34), 0.16);
}

vec4 lookBar(vec2 at) {
  vec3 from = vec3(at.x, 0.0, 0.0) - at.y * vec3(0.0, CAM_S, -CAM_C) - VIEW_DIR * 1.3;
  float t = 0.3;
  float s = 1.0;
  for (int i = 0; i < 44; i++) {
    s = barSDF(from + VIEW_DIR * t);
    if (s < 0.0008 || t > 2.2) break;
    t += s * 1.12;
  }
  vec3 p = from + VIEW_DIR * t;
  if (t > 2.2 || p.y < -0.01) return vec4(0.0);
  vec3 n = barNormal(p);
  float fresnel = pow(1.0 - max(dot(-VIEW_DIR, n), 0.0), 4.0);
  vec3 mirrored = reflect(VIEW_DIR, n);
  vec3 c = insideBar(p - n * 0.006, refract(VIEW_DIR, n, 1.0 / IOR));
  c = mix(c, backdrop(mirrored), 0.012 + 0.8 * fresnel) + (studioLights(mirrored) + stripLight(mirrored)) * (0.07 + 0.36 * fresnel);
  return vec4(grade(c), 1.0);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y * uSharp - gl_FragCoord.y) / uSharp;
  vec2 pageUv = (uViewport.xy + px) / uViewport.zw;
  vec3 page = pageShade(pageUv);
  vec2 at = (px - uStand) / uUnit;
  vec2 table = vec2(at.x, at.y / CAM_C);
  float close = sdRounded2(table - vec2(0.01, 0.02), uHalf, 0.2);
  float thrown = sdRounded2(table - vec2(0.07, 0.12) * uGrown - uLean * 0.4, uHalf - 0.04, 0.2);
  vec2 softUv = clamp((table - vec2(0.07, 0.16)) / uHalf * 0.5 + 0.5, 0.02, 0.98);
  vec3 through = pow(texture2D(uSoft, softUv).rgb, vec3(2.2));
  vec3 ground = pow(page, vec3(2.2));
  ground *= 1.0 - uGrown * 0.62 * exp(-max(close, 0.0) * 26.0) * (1.0 - through * 0.5);
  float spill = uGrown * (0.45 + 0.3 * uLight) * smoothstep(0.3, -0.14, thrown);
  ground += through * spill * 0.08;
  vec3 colour = pow(ground, vec3(0.4545));

  vec2 bounds = uHalf * vec2(1.0, CAM_C) + vec2(0.2, 0.32);
  if (uGrown > 0.02 && sdRounded2(at + vec2(0.0, 0.5 * BAR_HEIGHT * CAM_S), bounds, 0.1) < 0.0) {
    vec2 nudge = vec2(0.27, 0.23) / (uUnit * uSharp);
    vec4 sum = lookBar(at + nudge) + lookBar(at - nudge);
    colour = colour * (1.0 - sum.a * 0.5) + sum.rgb * 0.5;
  }
  colour += (hash12(px) - 0.5) / 255.0 * smoothstep(0.0, 0.004, distance(colour, pow(page, vec3(0.4545))));
  gl_FragColor = vec4(colour, 1.0);
}`;

interface Drop {
  x: number;
  z: number;
  size: number;
  more: number;
  age: number;
  held: boolean;
  ink: [number, number, number];
}

interface Finger {
  x: number;
  z: number;
  fromX: number;
  fromZ: number;
  wasX: number;
  wasZ: number;
  key: number;
  drop: Drop;
  stirs: boolean;
}

interface WaveMode {
  at: number;
  fast: number;
  stiff: number;
  drag: number;
}

interface IntroDrop {
  x: number;
  z: number;
  size: number;
  time: number;
}

export interface SpaceBarRendererOptions {
  button: HTMLButtonElement;
  countEl: HTMLElement;
  calm: () => boolean;
  onNudge?: (x: number, power: number) => void;
  onContextLost: () => void;
  onFirstFrame?: () => void;
}

const ZERO_PULL = new Float32Array(4);
const MODE_WIDTH = 0.09;
const INTRO_DROPS: IntroDrop[] = [
  [-0.84, 0.1, 0.3, 0.24],
  [-0.5, -0.12, 0.3, 0.3],
  [-0.12, 0.1, 0.3, 0.36],
  [0.24, -0.1, 0.3, 0.42],
  [0.56, 0.1, 0.3, 0.48],
  [0.86, -0.08, 0.26, 0.54],
  [-0.66, 0.02, 0.16, 0.6],
  [-0.28, -0.02, 0.17, 0.65],
  [0.1, 0.04, 0.16, 0.7],
  [0.44, 0.0, 0.17, 0.75],
  [0.72, 0.0, 0.15, 0.8],
].map(([x, z, size, time]) => ({ x, z, size, time }));

export class SpaceBarRenderer {
  private button: HTMLButtonElement;
  private countEl: HTMLElement;
  private calm: () => boolean;
  private onContextLost: () => void;
  private onFirstFrame?: () => void;

  private canvas: HTMLCanvasElement;
  private kit: GLKit | null = null;
  private gl: GL | null = null;
  private marbleProgram: CompiledProgram | null = null;
  private blurProgram: CompiledProgram | null = null;
  private glassProgram: CompiledProgram | null = null;

  private settled: RenderTarget | null = null;
  private spare: RenderTarget | null = null;
  private seen: RenderTarget | null = null;
  private small: RenderTarget | null = null;
  private uniforms = {
    drop: new Float32Array(DROPS * 3),
    dye: new Float32Array(DROPS * 3),
  };

  private drops: Drop[] = [];
  private inkIndex = 0;
  private count = 0;
  private halfW = 1.6;
  private unit = 1;
  private sharp = 1.5;
  private slow = 0;
  private slowMark: number | undefined;
  private area = { x: 0, y: 0, width: 1, height: 1 };
  private stand = [0, 0];
  private viewport: [number, number, number, number] = [0, 0, 1, 1];

  private wave: WaveMode[] = [];
  private side = { x: 0, vx: 0, z: 0, vz: 0 };
  private dent = { x: 0, z: 0, y: 0, vy: 0 };
  private fingers = new Map<number | string, Finger>();
  private lit = { hx: -0.2, hy: -2.4, light: 0 };
  private over = false;
  private heat = 0;
  private up = false;
  private grown = 0;
  private turn = 0.5;

  private introActive = false;
  private introStart = 0;
  private introQueue: IntroDrop[] = [];
  private introSwirl = 0;
  private userTouched = false;

  private ready = false;
  private shown = false;
  private dirty = true;
  private needsDraw = true;
  private lastNow = 0;
  private destroyed = false;
  private abort = new AbortController();
  private timers = new Set<number>();

  onNudge: ((x: number, power: number) => void) | null = null;

  constructor(options: SpaceBarRendererOptions) {
    this.button = options.button;
    this.countEl = options.countEl;
    this.calm = options.calm;
    this.onContextLost = options.onContextLost;
    this.onFirstFrame = options.onFirstFrame;

    this.wave = Array.from({ length: MODES }, (_, k) => ({
      at: k === 0 ? 0.02 : 0,
      fast: 0,
      stiff: 560 * (1 + 0.62 * k),
      drag: 10 + 2.6 * k,
    }));

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'space-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.button.before(this.canvas);

    this.kit = openGL(this.canvas);
    if (this.kit) {
      this.gl = this.kit.gl;
      this.marbleProgram = this.kit.link(MARBLE_FRAG);
      this.blurProgram = this.kit.link(SOFT_FRAG);
      this.glassProgram = this.kit.link(GLASS_FRAG);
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

  async init(): Promise<boolean> {
    const gl = this.gl;
    if (!gl || !this.marbleProgram || !this.blurProgram || !this.glassProgram || this.destroyed) {
      this.fail();
      return false;
    }
    this.sharp = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    this.settled = createTarget(gl, SIM_W, SIM_H, PAPER);
    this.spare = createTarget(gl, SIM_W, SIM_H, PAPER);
    this.seen = createTarget(gl, SIM_W, SIM_H, PAPER);
    this.small = createTarget(gl, BLUR_W, BLUR_H, PAPER);

    const shadeA = cssColor('--shade-a', [0.149, 0.149, 0.149]);
    const shadeB = cssColor('--shade-b', [0.106, 0.106, 0.106]);
    const shadeC = cssColor('--shade-c', [0.067, 0.067, 0.067]);
    const shadeD = cssColor('--shade-d', [0.031, 0.031, 0.031]);
    gl.useProgram(this.glassProgram.program);
    gl.uniform3f(this.glassProgram.at('uShadeA'), shadeA[0], shadeA[1], shadeA[2]);
    gl.uniform3f(this.glassProgram.at('uShadeB'), shadeB[0], shadeB[1], shadeB[2]);
    gl.uniform3f(this.glassProgram.at('uShadeC'), shadeC[0], shadeC[1], shadeC[2]);
    gl.uniform3f(this.glassProgram.at('uShadeD'), shadeD[0], shadeD[1], shadeD[2]);

    this.measure();
    this.bind();
    this.ready = true;
    this.dirty = true;
    this.needsDraw = true;
    return true;
  }

  private bind() {
    const signal = this.abort.signal;
    const button = this.button;

    button.addEventListener(
      'pointerenter',
      (event) => {
        this.over = (event as PointerEvent).pointerType !== 'touch';
        this.needsDraw = true;
      },
      { signal },
    );
    button.addEventListener(
      'pointerleave',
      () => {
        this.over = false;
        this.needsDraw = true;
      },
      { signal },
    );
    button.addEventListener(
      'pointerdown',
      (event) => {
        if (event.button !== 0) return;
        try {
          button.setPointerCapture(event.pointerId);
        } catch {
          // ignore browsers that can't capture this pointer
        }
        const [x, z] = this.place(event);
        this.pressAt(event.pointerId, x, z);
      },
      { signal },
    );
    button.addEventListener(
      'pointermove',
      (event) => {
        if (!this.fingers.has(event.pointerId)) return;
        const [x, z] = this.place(event);
        this.moveTo(event.pointerId, x, z);
      },
      { signal },
    );
    const lift = (event: PointerEvent) => this.lift(event.pointerId);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      button.addEventListener(name, lift, { signal });
    }
    button.addEventListener(
      'contextmenu',
      (event) => event.preventDefault(),
      { signal },
    );
    button.addEventListener(
      'click',
      (event) => {
        if (event.detail !== 0 || this.fingers.size > 0) return;
        this.typeFromKeyboard();
      },
      { signal },
    );
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.buttons || !this.fingers.has(event.pointerId)) return;
        if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
        this.lift(event.pointerId);
      },
      { passive: true, signal },
    );
    window.addEventListener(
      'blur',
      () => {
        [...this.fingers.keys()].forEach((id) => this.lift(id, false));
        button.blur();
      },
      { signal },
    );
  }

  private place(event: PointerEvent): [number, number] {
    const own = this.button.getBoundingClientRect();
    const nx = (event.clientX - own.left) / Math.max(own.width, 1) - 0.5;
    const nz = (event.clientY - own.top) / Math.max(own.height, 1) - 0.5;
    const x = Math.max(-this.halfW + 0.04, Math.min(this.halfW - 0.04, nx * 2 * this.halfW));
    const z = Math.max(-HALF_DEPTH + 0.02, Math.min(HALF_DEPTH - 0.02, nz * 2 * HALF_DEPTH));
    return [x, z];
  }

  private noteAt(x: number): number {
    const along = Math.max(0, Math.min(1, x / (2 * this.halfW) + 0.5));
    return Math.min(6, Math.floor(along * 7));
  }

  private setCount(value: number) {
    this.count = value;
    this.countEl.textContent = `${value.toLocaleString('en-GB')} ${value === 1 ? 'press' : 'presses'}`;
  }

  private pour(x: number, z: number, size = 0.13 + Math.random() * 0.1): Drop {
    if (this.drops.length >= DROPS) this.settleAll();
    const ink = INKS[this.inkIndex % INKS.length];
    this.inkIndex += 1;
    const drop: Drop = { x, z, size, more: 0, age: 0, held: false, ink };
    this.drops.push(drop);
    return drop;
  }

  private takeOverIntro() {
    this.userTouched = true;
    this.introActive = false;
    this.introQueue = [];
    if (!this.up) this.up = true;
  }

  private pressAt(id: number | string, x: number, z: number) {
    this.takeOverIntro();
    this.heat = Math.min(1, this.heat + 0.13);
    this.setCount(this.count + 1);
    const drop = this.pour(x, z);
    drop.held = true;
    const key = this.noteAt(x);
    const finger: Finger = {
      x,
      z,
      fromX: x,
      fromZ: z,
      wasX: x,
      wasZ: z,
      key,
      drop,
      stirs: false,
    };
    this.fingers.set(id, finger);
    if (this.fingers.size === 1 && this.dent.y < 0.02) {
      this.dent.x = x;
      this.dent.z = z;
    }
    this.kick(x, -2.4);
    playBarChime(key, 1);
    this.onNudge?.(x, 3.4 + this.heat * 8);
    this.needsDraw = true;
  }

  private moveTo(id: number | string, x: number, z: number) {
    const finger = this.fingers.get(id);
    if (!finger) return;
    finger.x = x;
    finger.z = z;
    const key = this.noteAt(x);
    if (key !== finger.key) {
      finger.key = key;
      playBarChime(key, 0.55);
      this.kick(x, -4.5);
    }
    if (finger.stirs) finger.drop.held = false;
    this.needsDraw = true;
  }

  private lift(id: number | string, withKick = true) {
    const finger = this.fingers.get(id);
    if (!finger) return;
    finger.drop.held = false;
    this.fingers.delete(id);
    if (withKick) this.kick(finger.x, 9 + this.heat * 9);
    this.needsDraw = true;
  }

  private typeFromKeyboard() {
    if (this.fingers.has('key')) return;
    this.turn = (this.turn + 0.382) % 1;
    const x = (this.turn - 0.5) * 1.6 * this.halfW;
    const z = (Math.random() - 0.5) * 1.1 * HALF_DEPTH;
    this.pressAt('key', x, z);
    const timeout = window.setTimeout(() => {
      this.timers.delete(timeout);
      this.lift('key');
    }, 100);
    this.timers.add(timeout);
  }

  pressKeyboard() {
    if (this.fingers.has('key')) return;
    this.typeFromKeyboard();
  }

  releaseKeyboard() {
    this.lift('key');
  }

  /** Ripple the bar from a nearby key press without depositing ink. */
  pulse(x: number, power: number) {
    if (!this.ready || this.destroyed) return;
    if (!this.up) this.rise();
    this.kick(x, power);
    this.needsDraw = true;
  }

  splash() {
    if (!this.ready) return;
    const x = (Math.random() - 0.5) * 1.5 * this.halfW;
    const z = (Math.random() - 0.5) * HALF_DEPTH;
    this.pour(x, z);
    this.kick(x, 12);
    this.wave[0].fast += this.calm() ? 0 : 7;
    this.needsDraw = true;
  }

  private kick(x: number, power: number) {
    if (this.calm()) return;
    const s = Math.max(0, Math.min(1, x / (2 * this.halfW) + 0.5));
    for (let k = 0; k < MODES; k += 1) {
      this.wave[k].fast += this.coeff(k, s) * power;
    }
  }

  /** Modal projection of a narrow dent centred at s (0..1) along the bar. */
  private coeff(k: number, s: number): number {
    const spatial = Math.exp(-0.5 * Math.pow(k * Math.PI * MODE_WIDTH, 2)) * Math.cos(k * Math.PI * s);
    const norm = k === 0 ? 1 : 2;
    return norm * MODE_WIDTH * Math.sqrt(2 * Math.PI) * spatial;
  }

  private riseFromModes(): number {
    // Only used for quick JS-side checks; the GPU evaluates the same sum in riseAt.
    let total = 0;
    const s = 0.5;
    for (let k = 0; k < MODES; k += 1) total += this.wave[k].at * Math.cos(k * Math.PI * s);
    return Math.max(0.12, Math.min(1.55, total));
  }

  rise() {
    if (this.up || this.destroyed) return;
    this.up = true;
    this.userTouched = false;
    this.introActive = true;
    this.introSwirl = 0;
    this.introStart = performance.now() / 1000;
    this.introQueue = INTRO_DROPS.map((item) => ({ ...item }));
    this.needsDraw = true;

    if (this.calm()) {
      // A still, reduced-motion version of the intro: all the ink, already swirled.
      this.introActive = false;
      for (const item of this.introQueue) {
        const drop = this.pour(item.x * this.halfW, item.z, item.size);
        drop.age = 1;
      }
      this.settleAll();
      const run = (from: number, to: number) => {
        const [ax, az] = this.swirlPoint(from);
        const [bx, bz] = this.swirlPoint(to);
        this.stir(bx, bz, bx - ax, bz - az);
      };
      for (let i = 0; i < 30; i += 1) run(i / 30, (i + 1) / 30);
      this.wave[0].at = 1;
      this.grown = 1;
      this.introQueue = [];
    }
  }

  private swirlPoint(t: number): [number, number] {
    return [(t * 1.8 - 0.9) * this.halfW, Math.sin(t * 15) * 0.17];
  }

  private updateIntro(now: number) {
    if (!this.introActive || this.userTouched) return;
    const time = now / 1000 - this.introStart;
    while (this.introQueue.length && time >= this.introQueue[0].time) {
      const item = this.introQueue.shift() as IntroDrop;
      this.pour(item.x * this.halfW, item.z, item.size);
      this.kick(item.x * this.halfW, -2.5);
    }
    const swirl = Math.max(0, Math.min(1, (time - 0.95) / 1.0));
    if (swirl > this.introSwirl) {
      let fromT = this.introSwirl;
      const steps = 5;
      for (let i = 0; i < steps && fromT < swirl; i += 1) {
        const toT = Math.min(swirl, fromT + (swirl - this.introSwirl) / steps);
        const [ax, az] = this.swirlPoint(fromT);
        const [bx, bz] = this.swirlPoint(toT);
        this.stir(bx, bz, bx - ax, bz - az);
        this.kick(bx, -1.2);
        fromT = toT;
      }
      this.introSwirl = swirl;
    }
    if (time > 2.1) this.introActive = false;
  }

  measure() {
    if (!this.gl || !this.glassProgram || this.destroyed) return;
    const area = this.canvas.getBoundingClientRect();
    const own = this.button.getBoundingClientRect();
    if (area.width < 1 || area.height < 1 || own.width < 1) return;
    this.area = { x: area.x, y: area.y, width: area.width, height: area.height };
    const bodyBox = document.body.getBoundingClientRect();
    this.viewport = [
      area.x + window.scrollX,
      area.y + window.scrollY,
      Math.max(bodyBox.width, 1),
      Math.max(bodyBox.height, 1),
    ];
    this.unit = own.height / BAR_SCREEN_HEIGHT;
    this.halfW = own.width / this.unit / 2;
    this.stand = [own.x - area.x + own.width / 2, own.bottom - area.y - this.unit * HALF_DEPTH * CAM_C];
    this.canvas.width = Math.max(1, Math.round(area.width * this.sharp));
    this.canvas.height = Math.max(1, Math.round(area.height * this.sharp));
    this.needsDraw = true;
  }

  private paint(
    program: CompiledProgram,
    source: WebGLTexture,
    target: RenderTarget,
    setup?: () => void,
  ) {
    const gl = this.gl;
    if (!gl) return;
    gl.useProgram(program.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, target.width, target.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, source);
    gl.uniform1i(program.at('uBase'), 0);
    setup?.();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private dropUniforms(drops: Drop[]) {
    const { drop, dye } = this.uniforms;
    drop.fill(0);
    dye.fill(0);
    drops.forEach((item, index) => {
      const t = this.calm() ? 1 : Math.min(1, item.age / 0.55);
      const radius = item.size * (1 - Math.pow(1 - t, 4)) + item.more;
      drop.set([item.x, item.z, radius], index * 3);
      dye.set(item.ink, index * 3);
    });
    return { drop, dye };
  }

  private compositeDrops(source: WebGLTexture, target: RenderTarget, drops: Drop[], pull: Float32Array) {
    const gl = this.gl;
    const marble = this.marbleProgram;
    if (!gl || !marble) return;
    const { drop, dye } = this.dropUniforms(drops);
    this.paint(marble, source, target, () => {
      gl.uniform2f(marble.at('uSize'), target.width, target.height);
      gl.uniform2f(marble.at('uExtent'), this.halfW, HALF_DEPTH);
      gl.uniform3fv(marble.at('uDrop'), drop);
      gl.uniform3fv(marble.at('uDye'), dye);
      gl.uniform4fv(marble.at('uPull'), pull);
    });
  }

  private updateBlur(source: WebGLTexture) {
    const blur = this.blurProgram;
    if (!blur || !this.small) return;
    this.paint(blur, source, this.small, () => {
      this.gl?.uniform2f(blur.at('uSize'), this.small?.width ?? BLUR_W, this.small?.height ?? BLUR_H);
    });
  }

  private settleAll() {
    if (!this.drops.length || !this.settled || !this.spare) return;
    this.compositeDrops(this.settled.texture, this.spare, this.drops, ZERO_PULL);
    [this.settled, this.spare] = [this.spare, this.settled];
    this.drops = [];
    this.dirty = true;
    this.needsDraw = true;
  }

  private stir(x: number, z: number, dx: number, dz: number) {
    if (this.drops.length) this.settleAll();
    if (!this.settled || !this.spare) return;
    const steps = Math.min(7, Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.045)));
    for (let i = 1; i <= steps; i += 1) {
      const pull = new Float32Array([
        x - dx * (1 - i / steps),
        z - dz * (1 - i / steps),
        dx / steps,
        dz / steps,
      ]);
      this.compositeDrops(this.settled.texture, this.spare, [], pull);
      [this.settled, this.spare] = [this.spare, this.settled];
    }
    this.dirty = true;
    this.needsDraw = true;
  }

  private stepPhysics(dt: number): boolean {
    const calm = this.calm();
    const want = new Array<number>(MODES).fill(0);
    want[0] = this.up ? (this.over ? 1.035 : 1) : 0.02;
    for (const finger of this.fingers.values()) {
      const s = Math.max(0, Math.min(1, finger.x / (2 * this.halfW) + 0.5));
      for (let k = 0; k < MODES; k += 1) want[k] -= this.coeff(k, s) * 0.86;
    }

    let moving = false;
    this.wave.forEach((mode, k) => {
      if (calm) {
        mode.at = want[k];
        mode.fast = 0;
        return;
      }
      const accel = (want[k] - mode.at) * mode.stiff - mode.fast * mode.drag;
      mode.fast += accel * dt;
      mode.at += mode.fast * dt;
      if (Math.abs(mode.fast) > 0.0004 || Math.abs(mode.at - want[k]) > 0.0006) moving = true;
    });

    const finger = [...this.fingers.values()].pop();
    const pulledX = finger ? Math.tanh((finger.x - finger.fromX) * 1.6) * 0.16 : 0;
    const pulledZ = finger ? Math.tanh((finger.z - finger.fromZ) * 1.6) * 0.1 : 0;
    if (calm) {
      this.side.x = 0;
      this.side.z = 0;
      this.side.vx = 0;
      this.side.vz = 0;
    } else {
      this.side.vx += ((pulledX - this.side.x) * 420 - this.side.vx * 9) * dt;
      this.side.vz += ((pulledZ - this.side.z) * 420 - this.side.vz * 9) * dt;
      this.side.x += this.side.vx * dt;
      this.side.z += this.side.vz * dt;
      if (Math.abs(this.side.x) + Math.abs(this.side.vx) + Math.abs(this.side.z) + Math.abs(this.side.vz) > 0.004) moving = true;
    }

    if (finger) {
      this.dent.x += (finger.x - this.dent.x) * Math.min(1, dt * 40);
      this.dent.z += (finger.z - this.dent.z) * Math.min(1, dt * 40);
    }
    if (calm) {
      this.dent.y = finger ? 0.1 : 0;
      this.dent.vy = 0;
    } else {
      this.dent.vy += ((finger ? 0.1 : 0) - this.dent.y) * 700 * dt - this.dent.vy * 22 * dt;
      this.dent.y += this.dent.vy * dt;
      if (Math.abs(this.dent.y) > 0.0005 || Math.abs(this.dent.vy) > 0.0005) moving = true;
    }

    const grownWant = this.up ? 1 : 0;
    const beforeGrown = this.grown;
    this.grown += (grownWant - this.grown) * Math.min(1, calm ? 1 : dt * 16);
    if (Math.abs(this.grown - beforeGrown) > 0.0002) moving = true;

    const lightWant = finger ? 1 : this.over ? 0.4 : 0;
    this.lit.light += (lightWant - this.lit.light) * Math.min(1, dt * 14);
    if (Math.abs(lightWant - this.lit.light) > 0.003) moving = true;

    this.heat *= Math.exp(-dt * 1.1);
    if (this.fingers.size) moving = true;
    return moving;
  }

  frame(now: number): boolean {
    const gl = this.gl;
    if (!this.ready || !gl || !this.glassProgram || !this.marbleProgram || !this.settled || !this.seen || !this.small || this.destroyed) {
      return false;
    }
    const past = this.lastNow ? Math.min(0.05, (now - this.lastNow) / 1000) : 0;
    this.lastNow = now;

    this.updateIntro(now);

    for (const drop of this.drops) {
      drop.age += past;
      if (drop.held && drop.age > 0.3) drop.more = Math.min(1.2, drop.more + past * 0.32);
    }

    // Fingers stretch and stir the settled ink as they move.
    for (const finger of this.fingers.values()) {
      if (!finger.stirs && Math.hypot(finger.x - finger.fromX, finger.z - finger.fromZ) > 0.06) {
        finger.stirs = true;
        finger.drop.held = false;
      }
      if (!finger.stirs) continue;
      const dx = finger.x - finger.wasX;
      const dz = finger.z - finger.wasZ;
      if (Math.hypot(dx, dz) < 0.002) continue;
      this.stir(finger.x, finger.z, dx, dz);
      finger.wasX = finger.x;
      finger.wasZ = finger.z;
    }

    // All drops have finished spreading: bake them into the permanent ink layer.
    if (
      this.drops.length &&
      !this.drops.some((drop) => drop.held) &&
      this.drops.every((drop) => drop.age >= 0.58)
    ) {
      this.settleAll();
    }

    const physicsMoving = this.stepPhysics(past);

    const activeDrops = this.drops.length > 0;
    if (activeDrops) {
      this.compositeDrops(this.settled.texture, this.seen, this.drops, ZERO_PULL);
      this.updateBlur(this.seen.texture);
      this.dirty = false;
    } else if (this.dirty) {
      this.updateBlur(this.settled.texture);
      this.dirty = false;
    }

    const area = this.canvas.getBoundingClientRect();
    const hx = this.over ? ((this.lit.hx + 0.2) * 0.2) : -0.2;
    void hx;
    // Pointer light follows the pointer when it is over the bar; otherwise it rests off to one side.
    let targetHx = -0.2;
    let targetHy = -2.4;
    if (this.fingers.size) {
      const last = [...this.fingers.values()].pop() as Finger;
      targetHx = (last.x / Math.max(this.halfW, 0.1)) * 1.4;
      targetHy = (last.z / HALF_DEPTH) * 0.5 - 0.8;
    } else if (this.over) {
      const own = this.button.getBoundingClientRect();
      targetHx = (((own.left + own.width / 2 - area.x) / area.width) - 0.5) * 2.4;
      targetHy = -0.9;
    }
    const beforeHx = this.lit.hx;
    const beforeHy = this.lit.hy;
    const blend = Math.min(1, past * 9);
    this.lit.hx += (targetHx - this.lit.hx) * blend;
    this.lit.hy += (targetHy - this.lit.hy) * blend;
    const lightMoving =
      Math.abs(this.lit.hx - beforeHx) > 0.0005 || Math.abs(this.lit.hy - beforeHy) > 0.0005;

    const still = !physicsMoving && !activeDrops && !lightMoving;
    if (still && !this.needsDraw) {
      this.slow = Math.max(0, this.slow - 0.25);
      return false;
    }

    gl.useProgram(this.glassProgram.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const display = activeDrops ? this.seen : this.settled;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, display.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.small.texture);
    const g = this.glassProgram;
    gl.uniform1i(g.at('uInk'), 0);
    gl.uniform1i(g.at('uSoft'), 1);
    gl.uniform2f(g.at('uRes'), this.area.width, this.area.height);
    gl.uniform1f(g.at('uSharp'), this.sharp);
    gl.uniform1f(g.at('uUnit'), this.unit);
    gl.uniform2f(g.at('uHalf'), this.halfW, HALF_DEPTH);
    gl.uniform2f(g.at('uStand'), this.stand[0], this.stand[1]);
    gl.uniform2f(g.at('uLean'), this.side.x, this.side.z);
    gl.uniform2f(g.at('uHand'), this.lit.hx, this.lit.hy);
    gl.uniform1f(g.at('uLight'), this.lit.light);
    gl.uniform1f(g.at('uGrown'), this.grown);
    gl.uniform1fv(
      g.at('uWave'),
      new Float32Array(this.wave.map((mode) => mode.at)),
    );
    gl.uniform3f(g.at('uPoke'), this.dent.x, this.dent.z, this.dent.y);
    gl.uniform4f(g.at('uViewport'), this.viewport[0], this.viewport[1], this.viewport[2], this.viewport[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.needsDraw = false;
    if (!this.shown) {
      this.shown = true;
      this.onFirstFrame?.();
    }

    if (now - (this.slowMark ?? now) > 26 && (physicsMoving || activeDrops)) this.slow += 1;
    this.slowMark = now;
    if (this.slow > 18 && this.sharp > 1) {
      this.sharp = Math.max(1, this.sharp - 0.3);
      this.slow = 0;
      this.measure();
    } else if (still) {
      this.slow = Math.max(0, this.slow - 0.25);
    }
    // Keep the helper referenced so it remains available for diagnostics.
    void this.riseFromModes;
    return true;
  }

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
  }
}

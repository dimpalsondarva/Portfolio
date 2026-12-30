export type GL = WebGLRenderingContext;

export interface CompiledProgram {
  program: WebGLProgram;
  at(name: string): WebGLUniformLocation | null;
}

export interface GLKit {
  gl: GL;
  link(fragmentSource: string): CompiledProgram | null;
}

const VERTEX_SOURCE = `
attribute vec2 aVertex;
void main() {
  gl_Position = vec4(aVertex, 0.0, 1.0);
}`;

/** Opens a WebGL context on a canvas and returns a minimal shader-program helper. */
export function openGL(canvas: HTMLCanvasElement): GLKit | null {
  let gl: GL | null = null;
  try {
    gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    }) as GL | null;
  } catch {
    gl = null;
  }
  if (!gl) return null;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const kits = new Map<GL, GLKit>();

  const link = (fragmentSource: string): CompiledProgram | null => {
    const program = gl.createProgram();
    if (!program) return null;
    const pair: Array<[number, string]> = [
      [gl.VERTEX_SHADER, VERTEX_SOURCE],
      [gl.FRAGMENT_SHADER, fragmentSource],
    ];
    for (const [type, source] of pair) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('[glass] shader compile failed:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'aVertex');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('[glass] program link failed:', gl.getProgramInfoLog(program));
      return null;
    }
    const cache: Record<string, WebGLUniformLocation | null> = {};
    return {
      program,
      at(name: string) {
        if (!(name in cache)) cache[name] = gl.getUniformLocation(program, name);
        return cache[name];
      },
    };
  };

  if (!kits.has(gl)) kits.set(gl, { gl, link });
  return kits.get(gl) ?? null;
}

export interface RenderTarget {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
}

/** Reads a CSS custom property colour as normalized RGB, with a fallback. */
export function cssColor(variable: string, fallback: [number, number, number]): [number, number, number] {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
  if (hex) {
    const value =
      hex[1].length === 3
        ? hex[1]
            .split('')
            .map((part) => part + part)
            .join('')
        : hex[1];
    return [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16) / 255) as [number, number, number];
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(raw);
  if (rgb) {
    const parts = rgb[1].split(/[\s,/]+/).map(Number);
    if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) {
      return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
    }
  }
  return fallback;
}

/** Creates an off-screen RGBA8 texture and framebuffer of the given pixel size. */
export function createTarget(gl: GL, width: number, height: number, clear?: number[]): RenderTarget {
  const texture = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const framebuffer = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (clear) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.clearColor(clear[0], clear[1], clear[2], clear[3]);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  return { texture, framebuffer, width, height };
}

export interface ImageTextureOptions {
  unit: number;
  uniform: WebGLUniformLocation | null;
  wrap?: boolean;
  filter?: number;
}

export function uploadImageTexture(gl: GL, source: TexImageSource, options: ImageTextureOptions): WebGLTexture {
  const { unit, uniform, wrap = false, filter } = options;
  const texture = gl.createTexture() as WebGLTexture;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter ?? gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter ?? gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, source instanceof HTMLCanvasElement || source instanceof ImageBitmap ? 0 : 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  if (uniform) gl.uniform1i(uniform, unit);
  return texture;
}

export function blankTexture(
  gl: GL,
  unit: number,
  uniform: WebGLUniformLocation | null,
  width = 1,
  height = 1,
  rgba: [number, number, number, number] = [10, 10, 14, 255],
): WebGLTexture {
  const texture = gl.createTexture() as WebGLTexture;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    width,
    height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(width * height * 4).fill(0).map((_, index) => rgba[index % 4]),
  );
  if (uniform) gl.uniform1i(uniform, unit);
  return texture;
}

// The pipe to the shader: one hidden WebGL2 canvas for all pictures, small and large. A picture is drawn on it and copied at once. The film
// that plays comes from such a glass in a worker (stream.ts); the page has its own for a picture that stands, for Keep and for the export.
import { Pass } from '../effects/pass.ts';
import { FEEL, HANDS } from './feel.ts';
import type { Frame, Theme } from './types.ts';

export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const NONE = new Float32Array(HANDS * 4);
const VERT = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}';
const GIVEN = (t: Theme) => `#version 300 es\nprecision highp float;precision highp int;\nuniform vec2 res,corner;uniform vec3 ground;uniform int count;uniform highp sampler2D T;uniform vec4 L[${t.size * t.layers}];\n#define SIZE ${t.size}\n${t.bodies ? '' : FEEL}`;
const HEAD = (t: Theme) => `${GIVEN(t)}out vec4 o;\n`;
/** A theme of bodies: two triangles for each, one after the other, the last one over those before it. */
const BODY = (t: Theme) => `${GIVEN(t)}#define BODY (gl_VertexID/6)\nconst vec2 AT[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(-1,1),vec2(1,-1),vec2(1,1));\n#define CORNER AT[gl_VertexID%6]\n${t.bodies}`;
/** Draws many small pictures on the canvas of a glass and reads it once. */
export function sheet(glass: { canvas: HTMLCanvasElement | OffscreenCanvas; draw(w: number, h: number, f: Frame, x: number, y: number): boolean }, gl: WebGL2RenderingContext | null, w: number, h: number, cols: number, list: Frame[]): Uint8Array<ArrayBuffer> {
  const W = w * cols, H = h * Math.ceil(list.length / cols), o = new Uint8Array(W * H * 4), c = glass.canvas; if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); }
  list.forEach((f, n) => glass.draw(w, h, f, n % cols * w, Math.floor(n / cols) * h)); gl?.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, o); return o;
}
export class Glass {
  /** For a theme that paints: its picture before the shader. */ private paper: Pen | null = null;
  readonly canvas: HTMLCanvasElement | OffscreenCanvas; private pass: Pass | null = null; private mine: WebGLProgram | null = null; private gl: WebGL2RenderingContext | null = null; private theme: Theme; private at: Record<string, WebGLUniformLocation | null> = {}; private data: Float32Array; private table = new Float32Array(0); private wide = 0; /** The shader knows that no hand is there. */ private free = true; private over = false; private high = 0;
  constructor(theme: Theme) {
    this.theme = theme; this.data = new Float32Array(theme.size * theme.layers * 4); this.canvas = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas'); this.canvas.width = this.canvas.height = 1;
    // a phone may take the context away and give it back
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; }); this.canvas.addEventListener('webglcontextrestored', () => { if (!this.over) this.open(); }); this.open();
  }
  /** False: this browser cannot draw it, or not now. */ get ready() { return !!this.gl; }
  private open() {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null; if (!gl) return;
    const t = this.theme, make = (kind: number, text: string) => { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; }, p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, t.bodies ? BODY(t) : VERT)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, HEAD(t) + (t.play?.shade?.(t.shader) ?? t.shader))); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (gl.isContextLost()) return; throw new Error(gl.getProgramInfoLog(p) ?? 'program'); }
    gl.useProgram(p); for (const n of ['res', 'corner', 'ground', 'count', 'L', 'F', 'A']) this.at[n] = gl.getUniformLocation(p, n); gl.disable(gl.DEPTH_TEST); if (t.bodies) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (t.paint) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(this.at.A, 6); gl.activeTexture(gl.TEXTURE0); } this.wide = this.high = 0; this.pass = null; this.free = true; this.mine = p; this.gl = gl;
  }
  /** The tables of all layers, one under the other in one texture. */
  private tables(gl: WebGL2RenderingContext, f: Frame) {
    const wide = Math.max(1, ...f.layers.map(l => l.cols * 2)), high = f.layers.reduce((n, l) => n + l.rows, 0) || 1; if (wide > this.wide || high > this.high) { this.wide = Math.max(this.wide, wide + 16 & ~15); this.high = Math.max(this.high, high + 16 & ~15); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, this.wide, this.high, 0, gl.RGBA, gl.FLOAT, null); }
    if (this.table.length < wide * high * 4) this.table = new Float32Array(wide * high * 4); let row = 0; for (const l of f.layers) { l.numbers[l.row] = row; for (let j = 0; j < l.rows; j++) this.table.set(l.table.subarray(j * l.cols * 8, (j + 1) * l.cols * 8), (row + j) * wide * 4); row += l.rows; }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, wide, high, gl.RGBA, gl.FLOAT, this.table);
  }
  /** The 2d picture as the texture `A`. It is read by the processor and not by the graphics chip: the drawings write pixels. */
  private painted(gl: WebGL2RenderingContext, w: number, h: number, f: Frame) {
    if (!this.paper) { const c = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas'); this.paper = c.getContext('2d', { alpha: false, willReadFrequently: true }) as Pen; } const c = this.paper.canvas; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.theme.paint!(this.paper, w, h, f.drawn!); gl.activeTexture(gl.TEXTURE6); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.activeTexture(gl.TEXTURE0);
  }
  /** Draws w x h px in the lower left corner of the canvas. It stands there until the task ends. */
  draw(w: number, h: number, f: Frame, x = 0, y = 0): boolean {
    const gl = this.gl, c = this.canvas; if (!gl || gl.isContextLost()) return false; if (c.width < x + w || c.height < y + h) { c.width = Math.max(c.width, x + w); c.height = Math.max(c.height, y + h); }
    if (f.drawn) this.painted(gl, w, h, f); gl.viewport(x, y, w, h); gl.uniform2f(this.at.res, w, h); gl.uniform2f(this.at.corner, x, y); gl.uniform3fv(this.at.ground, f.ground); this.tables(gl, f); gl.uniform1i(this.at.count, f.layers.length);
    f.layers.forEach((l, i) => this.data.set(l.numbers, i * this.theme.size * 4)); gl.uniform4fv(this.at.L, this.data); if (this.at.F && (f.hand || !this.free)) { gl.uniform4fv(this.at.F, f.hand ?? NONE); this.free = !f.hand; }
    if (this.theme.bodies) { gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.clearColor(...f.ground, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.drawArrays(gl.TRIANGLES, 0, 6 * f.layers[0].cols); } else gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (f.over) { (this.pass ??= new Pass(gl)).draw(w, h, f.over, x, y); gl.useProgram(this.mine); if (this.theme.bodies) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } } return true;
  }
  /** Many small pictures side by side, read once: the pixels of all, the lowest line first. */
  sheet(w: number, h: number, cols: number, list: Frame[]) { return sheet(this, this.gl, w, h, cols, list); }
  /** It is not needed any more. */
  end() { this.over = true; this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
  /** The canvas has just this size: copying a large one for a small picture costs as much as a large picture. */
  fit(w: number, h: number) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  /** The picture on another canvas, at once. */
  copy(g: Pen, w: number, h: number, f: Frame): boolean { const ok = this.draw(w, h, f); if (ok) g.drawImage(this.canvas, 0, this.canvas.height - h, w, h, 0, 0, w, h); return ok; }
}

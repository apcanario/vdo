// The pipe to the shader: one hidden WebGL2 canvas for all pictures, small and large. A picture is drawn on it and copied at once.
import type { Ears, Frame, Theme } from './types.ts';

const VERT = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}';
const HEAD = (t: Theme) => `#version 300 es\nprecision highp float;precision highp int;\nuniform vec2 res;uniform vec3 ground;uniform vec2 ears;uniform int count;uniform vec4 L[${t.size * t.layers}];out vec4 o;\n#define SIZE ${t.size}\n`;
export class Glass {
  readonly canvas: HTMLCanvasElement; private gl: WebGL2RenderingContext | null = null; private theme: Theme; private at: Record<string, WebGLUniformLocation | null> = {}; private data: Float32Array;
  constructor(theme: Theme) {
    this.theme = theme; this.data = new Float32Array(theme.size * theme.layers * 4); this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = 1;
    // a phone may take the context away and give it back
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; }); this.canvas.addEventListener('webglcontextrestored', () => this.open()); this.open();
  }
  /** False: this browser cannot draw it, or not now. */ get ready() { return !!this.gl; }
  private open() {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return;
    const make = (kind: number, text: string) => { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; }, p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, HEAD(this.theme) + this.theme.shader)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (gl.isContextLost()) return; throw new Error(gl.getProgramInfoLog(p) ?? 'program'); }
    gl.useProgram(p); for (const n of ['res', 'ground', 'ears', 'count', 'L']) this.at[n] = gl.getUniformLocation(p, n); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); this.gl = gl;
  }
  /** Draws w x h px in the lower left corner of the canvas. It stands there until the task ends. */
  draw(w: number, h: number, f: Frame, ears: Ears): boolean {
    const gl = this.gl, c = this.canvas; if (!gl || gl.isContextLost()) return false; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
    gl.viewport(0, 0, w, h); gl.uniform2f(this.at.res, w, h); gl.uniform3fv(this.at.ground, f.ground); gl.uniform2f(this.at.ears, ears.bass, ears.high); gl.uniform1i(this.at.count, f.layers.length);
    f.layers.forEach((l, i) => this.data.set(l, i * this.theme.size * 4)); gl.uniform4fv(this.at.L, this.data); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
  }
  /** The picture on another canvas. */
  copy(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, w: number, h: number, f: Frame, ears: Ears): boolean { const ok = this.draw(w, h, f, ears); if (ok) g.drawImage(this.canvas, 0, this.canvas.height - h, w, h, 0, 0, w, h); return ok; }
}

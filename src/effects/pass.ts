// The last pass: the picture that a theme has drawn is copied, and drawn again with the effects over it. It works on the canvas of any glass.
import { chance } from '../engine/chance.ts';
import type { Over } from '../engine/types.ts';
import { BLUR, DISC, DISCS, HAZE, haze, laid, MARK, MARKS, SOFT, VERT, whole } from './shader.ts';

const WIDE = 256;
/** Chance as a picture that can be laid beside itself. */
function noise(): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(WIDE * WIDE * 4), n = WIDE * WIDE, at = (x: number, y: number) => (y + WIDE) % WIDE * WIDE + (x + WIDE) % WIDE; let hills = Float32Array.from({ length: n }, (_, i) => chance(5, i) - .5);
  // soft in both directions, twice: hills some twelve points wide
  for (let k = 0; k < 2; k++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const q = new Float32Array(n); for (let y = 0; y < WIDE; y++) for (let x = 0; x < WIDE; x++) { let s = 0; for (let d = -5; d <= 5; d++) s += hills[at(x + d * dx, y + d * dy)]; q[y * WIDE + x] = s; } hills = q; }
  let far = 0; for (const v of hills) far += v * v; far = Math.sqrt(far / n); const bell = (i: number, k: number) => (chance(k, i, 1) + chance(k, i, 2) + chance(k, i, 3) + chance(k, i, 4)) / 4;
  for (let i = 0; i < n; i++) { o[i * 4] = Math.round(bell(i, 6) * 255); o[i * 4 + 1] = Math.round(bell(i, 7) * 255); o[i * 4 + 2] = Math.max(0, Math.min(255, Math.round((.5 + hills[i] / far * .2) * 255))); o[i * 4 + 3] = Math.floor(chance(8, i) * 256); } return o;
}
type Tool = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
export class Pass {
  private gl: WebGL2RenderingContext; private tools = new Map<string, Tool>(); private picture: WebGLTexture; private chance: WebGLTexture; private small: WebGLTexture; private frame: WebGLFramebuffer; private half: [number, number] = [0, 0]; private wide = 0; private high = 0; private none = 0;
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl; gl.activeTexture(gl.TEXTURE3); this.chance = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.chance); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, WIDE, WIDE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise()); this.shape(gl.LINEAR, gl.REPEAT);
    gl.activeTexture(gl.TEXTURE8); this.picture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.picture); this.shape(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE4); this.small = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.small); this.shape(gl.LINEAR, gl.CLAMP_TO_EDGE); this.frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0);
  }
  private shape(small: number, edge: number) { const gl = this.gl; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, edge], [gl.TEXTURE_WRAP_T, edge]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  private tool(key: string, vert: string, frag: string): Tool {
    let t = this.tools.get(key); if (t) return t; const gl = this.gl, make = (kind: number, text: string) => { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; }, p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, vert)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'program');
    t = { p, at: Object.fromEntries(['P', 'N', 'S', 'res', 'corner', 'O', 'small', 'want'].map(n => [n, gl.getUniformLocation(p, n)])) }; this.tools.set(key, t); return t;
  }
  /** The picture of now as a texture, and small copies of it when an effect is soft. */
  private take(x: number, y: number, w: number, h: number, soft: boolean) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, this.picture); if (this.wide !== w || this.high !== h) { this.wide = w; this.high = h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, null); } // the canvas has no alpha, so its copy may have none
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, x, y, w, h); const small = soft ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR; if (this.none !== small) { this.none = small; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small); } if (soft) gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
  }
  private use(t: Tool, x: number, y: number, w: number, h: number, f: Over) { const gl = this.gl; gl.useProgram(t.p); gl.uniform1i(t.at.P, 8); gl.uniform1i(t.at.N, 3); gl.uniform1i(t.at.S, 4); gl.uniform2f(t.at.res, w, h); gl.uniform2f(t.at.corner, x, y); gl.uniform4fv(t.at.O, f.numbers); }
  /** The small copies that are out of focus. */
  private blur(on: string[], w: number, h: number, f: Over) {
    const gl = this.gl, k = Math.min(1, HAZE / Math.min(w, h)), a = Math.max(2, Math.round(w * k)), b = Math.max(2, Math.round(h * k)); if (this.half[0] !== a || this.half[1] !== b) { this.half = [a, b]; gl.activeTexture(gl.TEXTURE4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, a * 2, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.small, 0); }
    const t = this.tool('haze', VERT, haze); this.use(t, 0, 0, w, h, f); gl.uniform1i(t.at.S, 5); gl.uniform2f(t.at.small, a, b); gl.uniform2i(t.at.want, +on.includes('tape'), +on.includes('glow')); gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.viewport(0, 0, a * 2, b); const tape = on.includes('tape'), glow = on.includes('glow'); gl.enable(gl.SCISSOR_TEST); gl.scissor(tape ? 0 : a, 0, tape && glow ? a * 2 : a, b); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** Over the picture of w x h px that stands at x, y of the canvas. The caller takes its own program again. */
  draw(w: number, h: number, f: Over, x = 0, y = 0) {
    const gl = this.gl, on = f.on.split(','), rest = laid(on), soft = (l: readonly string[]) => l.some(id => SOFT.includes(id)); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(x, y, w, h);
    // small pieces first, each over what is there: they take their colours from a small copy of the picture
    if (on.includes('bokeh') || on.includes('film')) {
      this.take(x, y, w, h, true); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const [id, s, n] of [['bokeh', DISC, DISCS], ['film', MARK, MARKS]] as const) if (on.includes(id)) { this.use(this.tool(`pieces of ${id}`, s.vert, s.frag), x, y, w, h, f); gl.drawArrays(gl.TRIANGLES, 0, n * 6); } gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    }
    if (rest.length) { this.take(x, y, w, h, soft(rest)); if (rest.some(id => BLUR.includes(id))) this.blur(rest, w, h, f); gl.viewport(x, y, w, h); this.use(this.tool(rest.join(), VERT, whole(rest)), x, y, w, h, f); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  }
}

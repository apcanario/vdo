// Own writer for one static TrueType file: outlines, widths, cmap, kerning (GPOS), names.
import type { Contour, Seg } from '../engine/types.ts';
import { hyp } from '../engine/union.ts';

/** One outline in points of TrueType: x, y and 1 (on the line) or 0 (a handle), again and again. */
export type Outline = number[];
export interface Glyph { cps?: number[]; adv: number; q: Outline[] }
export interface FontFile { family: string; glyphs: Glyph[]; kern?: [number, number, number][]; overlap?: boolean; upm: number; asc: number; desc: number; xh: number; cap: number } // upm: units of the em. asc and desc: how far a line reaches up and down

// The grid of the font file is 2 times finer than the drawing, so that a curve keeps its direction after rounding. `points` uses it; widths and heights must be given on it.
export const FINE = 2;

class B { a: Uint8Array<ArrayBuffer>; n = 0; constructor(n = 256) { this.a = new Uint8Array(n); } need(k: number) { if (this.n + k > this.a.length) { const b = new Uint8Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a.subarray(0, this.n)); this.a = b; } }
  u8(v: number) { this.need(1); this.a[this.n++] = v; return this; } u16(...l: number[]) { this.need(2 * l.length); for (const v of l) { this.a[this.n++] = v >> 8; this.a[this.n++] = v; } return this; } u32(...l: number[]) { for (const v of l) this.u16(v >>> 16, v & 65535); return this; }
  tag(s: string) { for (let i = 0; i < s.length; i++) this.u8(s.charCodeAt(i)); return this; } add(b: B | Uint8Array) { const v = b instanceof B ? b.a.subarray(0, b.n) : b; this.need(v.length); this.a.set(v, this.n); this.n += v.length; return this; } pad() { while (this.n % 4) this.u8(0); return this; } }
export function points(cs: Contour[], dx = 0): Outline[] { // cubic curves -> quadratic ones; TrueType turns the other way
  return cs.map(c => { const P: Outline = []; let x = c.x, y = c.y; const put = (a: number, b: number, on: 0 | 1) => { const X = Math.round((a + dx) * FINE), Y = Math.round(b * FINE), l = P.length; if (on && l && P[l - 1] === 1 && P[l - 3] === X && P[l - 2] === Y) return; P.push(X, Y, on); }; put(x, y, 1);
    for (const s of c.segs) { if (s[0] === 'L') { put(s[1], s[2], 1); x = s[1]; y = s[2]; continue; } const [, a, b, d, e, X, Y]: Seg = s, D = hyp(x - 3 * a + 3 * d - X, y - 3 * b + 3 * e - Y), n = Math.max(1, Math.min(8, Math.ceil(Math.cbrt(D / 20.8 / 0.15))));
      const at = (t: number) => { const u = 1 - t, i = u * u * u, j = 3 * u * u * t, k = 3 * u * t * t, l = t * t * t; return [i * x + j * a + k * d + l * X, i * y + j * b + k * e + l * Y]; }, der = (t: number) => { const u = 1 - t, i = 3 * u * u, j = 6 * u * t, k = 3 * t * t; return [i * (a - x) + j * (d - a) + k * (X - d), i * (b - y) + j * (e - b) + k * (Y - e)]; };
      let p = [x, y], v = der(0); for (let i = 1; i <= n; i++) { const q = i === n ? [X, Y] : at(i / n), w = der(i / n), h = 1 / n / 4, g = v[0] * w[1] - v[1] * w[0], X1 = q[0] - p[0], Y1 = q[1] - p[1], f = (X1 * w[1] - Y1 * w[0]) / g, r = (v[0] * Y1 - v[1] * X1) / g, m = 0.95 / n; // the middle point is where the two directions meet: so the next piece goes on without a corner
        if (Math.abs(g) > 0.02 * hyp(v[0], v[1]) * hyp(w[0], w[1]) && f > 0 && r > 0 && f < m && r < m) put(p[0] + v[0] * f, p[1] + v[1] * f, 0); else put((p[0] + q[0]) / 2 + (v[0] - w[0]) * h, (p[1] + q[1]) / 2 + (v[1] - w[1]) * h, 0); put(q[0], q[1], 1); p = q; v = w; } x = X; y = Y; }
    let l = P.length; if (l > 3 && P[l - 1] === 1 && P[l - 3] === P[0] && P[l - 2] === P[1]) l -= 3; const R: Outline = []; for (let i = l - 3; i >= 0; i -= 3) R.push(P[i], P[i + 1], P[i + 2]); return R; }).filter(R => R.length >= 9);
}
export function writeTTF({ family, glyphs, kern = [], overlap = false, upm, asc, desc, xh, cap }: FontFile) { const weight = 400, em = (v: number) => Math.round(v * upm / 1000); // glyphs: [{cps: [..], adv, q: points()}], the first one is .notdef
  const G = glyphs, glyf = new B(65536), loca = new B(G.length * 4 + 8), hm = new B(G.length * 4); let bx = [1e4, 1e4, -1e4, -1e4], mp = 0, mc = 0, minL = 1e4, minR = 1e4, ext = -1e4, mxA = 0;
  for (const g of G) { loca.u32(glyf.n); const adv = Math.round(g.adv); mxA = Math.max(mxA, adv); let a = 1e4, b = 1e4, c = -1e4, d = -1e4, n = 0; for (const p of g.q) { n += p.length / 3; for (let i = 0; i < p.length; i += 3) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } }
    if (!n) { hm.u16(adv, 0); continue; } mp = Math.max(mp, n); mc = Math.max(mc, g.q.length); bx = [Math.min(bx[0], a), Math.min(bx[1], b), Math.max(bx[2], c), Math.max(bx[3], d)]; minL = Math.min(minL, a); minR = Math.min(minR, adv - c); ext = Math.max(ext, c); hm.u16(adv, a);
    glyf.u16(g.q.length, a, b, c, d); let e = -1; for (const p of g.q) glyf.u16(e += p.length / 3); glyf.u16(0); const X = new B(n * 2), Y = new B(n * 2); let px = 0, py = 0, first = true;
    for (const p of g.q) for (let i = 0; i < p.length; i += 3) { const dx = p[i] - px, dy = p[i + 1] - py; let f = p[i + 2] | (first && overlap ? 64 : 0); first = false; if (!dx) f |= 16; else if (dx > -256 && dx < 256) { f |= 2 | (dx > 0 ? 16 : 0); X.u8(Math.abs(dx)); } else X.u16(dx); if (!dy) f |= 32; else if (dy > -256 && dy < 256) { f |= 4 | (dy > 0 ? 32 : 0); Y.u8(Math.abs(dy)); } else Y.u16(dy); glyf.u8(f); px = p[i]; py = p[i + 1]; }
    glyf.add(X).add(Y).pad(); }
  loca.u32(glyf.n); const T: Record<string, B> = { glyf, loca, hmtx: hm };
  T.maxp = new B().u32(0x10000).u16(G.length, mp, mc, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0);
  T.head = new B().u32(0x10000, 0x10000, 0, 0x5F0F3CF5).u16(3, upm).u32(0, 3.8e9, 0, 3.8e9).u16(...bx, 0, 6, 2, 1, 0);
  T.hhea = new B().u32(0x10000).u16(asc, desc, 0, mxA, minL, minR, ext, 1, 0, 0, 0, 0, 0, 0, 0, G.length);
  const cps: [number, number][] = []; G.forEach((g, i) => { for (const c of g.cps ?? []) if (c < 65535) cps.push([c, i]); }); cps.sort((a, b) => a[0] - b[0]);
  T['OS/2'] = new B().u16(4, em(500), weight, 5, 0, em(650), em(600), 0, em(75), em(650), em(600), 0, em(350), em(50), em(300), 0).add(new Uint8Array(10)).u32(3, 0, 0, 0).tag('NONE').u16(64 | 128, cps[0][0], cps[cps.length - 1][0], asc, desc, 0, Math.max(asc, bx[3]), Math.max(-desc, -bx[1])).u32(1, 0).u16(xh, cap, 0, 32, 2);
  const seg: [number, number, number][] = []; for (const [c, i] of cps) { const l = seg.at(-1); if (l && l[1] === c - 1 && l[2] === i - c) l[1] = c; else seg.push([c, c, i - c]); } seg.push([65535, 65535, 1]); const sc = seg.length, es = Math.floor(Math.log2(sc)), sr = 2 * 2 ** es;
  T.cmap = new B().u16(0, 2, 0, 3).u32(20).u16(3, 1).u32(20).u16(4, 16 + 8 * sc, 0, sc * 2, sr, es, sc * 2 - sr, ...seg.map(s => s[1]), 0, ...seg.map(s => s[0]), ...seg.map(s => s[2]), ...seg.map(() => 0));
  const names: [number, string][] = [[1, family], [2, 'Regular'], [3, family + ' 1.000'], [4, family], [5, 'Version 1.000'], [6, family.replace(/[^A-Za-z0-9]/g, '')]], st = new B(), nr = new B(); for (const [i, s] of names) { nr.u16(3, 1, 0x409, i, s.length * 2, st.n); for (const c of s) st.u16(c.charCodeAt(0)); } T.name = new B().u16(0, names.length, 6 + nr.n).add(nr).add(st);
  T.post = new B().u32(0x30000, 0).u16(em(-100), em(50)).u32(0, 0, 0, 0, 0);
  if (kern.length) { const L = new Map<number, [number, number][]>(); for (const [a, b, v] of kern) { let r = L.get(a); if (!r) L.set(a, r = []); r.push([b, v]); } const ls = [...L.keys()].sort((a, b) => a - b), sets = new B(4096), off: number[] = [], head = 10 + 2 * ls.length; for (const l of ls) { off.push(head + sets.n); const r = L.get(l)!.sort((a, b) => a[0] - b[0]); sets.u16(r.length); for (const [b, v] of r) sets.u16(b, v); }
    const sub = new B(4096).u16(1, head + sets.n, 4, 0, ls.length, ...off).add(sets).u16(1, ls.length, ...ls), scr = new B(); for (const t of ['DFLT', 'latn']) scr.tag(t).u16(14); const script = new B().u16(2).add(scr).u16(4, 0).u16(0, 65535, 1, 0), feat = new B().u16(1).tag('kern').u16(8).u16(0, 1, 0), look = new B().u16(1, 4).u16(9, 0, 1, 8).u16(1, 2).u32(8); // type 9: a long offset, so the table may be large
    T.GPOS = new B().u16(1, 0, 10, 10 + script.n, 10 + script.n + feat.n).add(script).add(feat).add(look).add(sub); }
  const tags = Object.keys(T).sort(), n = tags.length, k = Math.floor(Math.log2(n)), h = new B().u32(0x10000).u16(n, 16 * 2 ** k, k, 16 * n - 16 * 2 ** k), body = new B(131072), base = 12 + 16 * n, sum = (a: Uint8Array, m: number) => { let s = 0; for (let i = 0; i < m; i += 4) s = s + ((a[i] << 24 | a[i + 1] << 16 | a[i + 2] << 8 | a[i + 3]) >>> 0) >>> 0; return s; }; let ho = 0;
  for (const t of tags) { const L = T[t].n; T[t].pad(); h.tag(t).u32(sum(T[t].a, T[t].n), base + body.n, L); if (t === 'head') ho = base + body.n; body.add(T[t]); }
  const f = new Uint8Array(base + body.n); f.set(h.a.subarray(0, h.n)); f.set(body.a.subarray(0, body.n), h.n); new DataView(f.buffer).setUint32(ho + 8, 0xB1B0AFBA - sum(f, f.length) >>> 0); return f;
}

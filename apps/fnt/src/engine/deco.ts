// The decorative forms: one change at one place of a letter; every other stroke stays as `letter` drew it.
// They are drawn for letters without serifs. All forms are own drawings on our own skeleton.
import { bends, letter } from './bends.ts';
import type { Shape } from './letters.ts';
import type { Contour, Letter, Point, Seg } from './types.ts';
import { area, hyp, union } from './union.ts';

export type Form = 'none' | 'low' | 'bent' | 'dot' | 'arch' | 'cut' | 'fill' | 'bars' | 'line' | 'feet' | 'second' | 'slash' | 'diamond' | 'six' | 'notch' | 'closed';
/** What a person has chosen: a form for each changed letter, and `two`: a small letter gives the plain capital, a capital the changed one. */
export interface Deco { forms: Record<string, Form>; two: boolean }
/** The forms that each letter can take. */
export const FORMS: Record<string, Form[]> = {
  A: ['none', 'low', 'bent', 'dot', 'arch', 'cut'], B: ['cut', 'fill'], C: ['dot'], D: ['cut', 'fill'], E: ['bars', 'arch'], F: ['bars'], H: ['line', 'cut'], I: ['feet'], J: ['feet'], K: ['cut'], M: ['line', 'arch', 'cut'], N: ['second', 'arch', 'cut'],
  O: ['line', 'slash', 'dot', 'diamond', 'six', 'fill'], P: ['notch', 'cut', 'fill'], Q: ['slash', 'fill'], R: ['notch', 'cut', 'fill'], S: ['cut'], T: ['feet'], U: ['closed'], V: ['closed'], W: ['closed', 'arch'], X: ['closed', 'cut'], Y: ['closed'], 0: ['slash', 'dot'],
  a: ['cut', 'fill'], b: ['cut', 'fill'], d: ['cut', 'fill'], h: ['cut'], m: ['cut'], n: ['cut'], o: ['line', 'dot', 'diamond', 'fill'], p: ['cut', 'fill'], q: ['cut', 'fill'], r: ['cut'], u: ['cut'],
};
/** A family gives the same idea to all its letters: one box. Small letters stay plain; they have forms of their own, letter by letter. */
export const FAMILIES: { form: Form; name: string; of: string }[] = [
  { form: 'closed', name: 'Closed tops', of: 'UVWY' }, { form: 'slash', name: 'A slash through', of: 'OQ0' }, { form: 'line', name: 'Raised on a line', of: 'HMO' }, { form: 'notch', name: 'Notched stem', of: 'PR' }, { form: 'feet', name: 'Feet', of: 'IJ' },
  { form: 'bars', name: 'Bars, no stem', of: 'EF' }, { form: 'dot', name: 'Dot inside', of: 'ACO0' }, { form: 'arch', name: 'Arches', of: 'AEMNW' }, { form: 'cut', name: 'One cut', of: 'ABDHKMNPRSX' }, { form: 'fill', name: 'Filled', of: 'BDOPQR' },
];
/** The name of each form. */
export const NAME: Record<Form, string> = { none: 'No bar', low: 'Low bar', bent: 'Bent bar', dot: 'Dot', arch: 'Arch', cut: 'Cut', fill: 'Filled', bars: 'Bars', line: 'On a line', feet: 'Feet', second: 'Second stroke', slash: 'Slash', diamond: 'Diamond', six: 'Six sides', notch: 'Notch', closed: 'Closed' };
/** The forms of a setting in words, for the line that a person copies. */
export function sayDeco(d?: Deco) {
  if (!d) return ''; const by: Record<string, string> = {}; for (const [c, f] of Object.entries(d.forms).sort()) by[f] = (by[f] ?? '') + ' ' + c;
  return Object.entries(by).map(([f, l]) => `, ${NAME[f as Form].toLowerCase()}${l}`).join('') + (d.two ? ', plain and changed in one word' : '');
}

// ---- small tools ----
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const last = (s: Seg): Point => s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]];
const poly = (...p: Point[]): Contour => { let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }); const q = s < 0 ? p.toReversed() : p; return { x: q[0][0], y: q[0][1], segs: [...q.slice(1), q[0]].map((a): Seg => ['L', ...a]) }; }; // ink always turns the same way
const rect = (x0: number, y0: number, x1: number, y1: number) => poly([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
const map = (c: Contour, f: (x: number, y: number) => Point): Contour => { const [x, y] = f(c.x, c.y); return { ...c, x, y, segs: c.segs.map((s): Seg => s[0] === 'L' ? ['L', ...f(s[1], s[2])] : ['C', ...f(s[1], s[2]), ...f(s[3], s[4]), ...f(s[5], s[6])]), bends: c.bends?.map(p => f(...p)) }; };
const move = (c: Contour, dx: number) => map(c, (x, y) => [x + dx, y]);
const ends = (c: Contour): Point[] => [[c.x, c.y], ...c.segs.map(last)];
const box = (c: Contour) => { const P = ends(c), X = P.map(p => p[0]), Y = P.map(p => p[1]); return { x0: Math.min(...X), y0: Math.min(...Y), x1: Math.max(...X), y1: Math.max(...Y) }; };
const across = (t: number, dx: number, dy: number) => t * hyp(dx, dy) / Math.abs(dy); // a slanted stroke of the thickness t, measured level
function oval(x0: number, x1: number, y0: number, y1: number, k = 0.5523, hole = false): Contour { const x = (x0 + x1) / 2, y = (y0 + y1) / 2, a = (x1 - x0) / 2 * (hole ? -1 : 1), b = (y1 - y0) / 2, s = x + a, t = x - a; return { x: s, y, segs: [['C', s, y + b * k, x + a * k, y1, x, y1], ['C', x - a * k, y1, t, y + b * k, t, y], ['C', t, y - b * k, x - a * k, y0, x, y0], ['C', x + a * k, y0, s, y - b * k, s, y]] }; }
const disc = (x: number, y: number, r: number) => oval(x - r, x + r, y - r, y + r);
function archway(x0: number, x1: number, h: number, v: number, u: number, k: number): Contour { const m = (x0 + x1) / 2, r = Math.min(h * 0.62, (x1 - x0) / 2), a = h - r; return { x: x0, y: 0, segs: [['L', x0, 0], ['L', x0 + v, 0], ['L', x0 + v, a], ['C', x0 + v, a + (r - u) * k, m - (m - x0 - v) * k, h - u, m, h - u], ['C', m + (x1 - v - m) * k, h - u, x1 - v, a + (r - u) * k, x1 - v, a], ['L', x1 - v, 0], ['L', x1, 0], ['L', x1, a], ['C', x1, a + r * k, m + (x1 - m) * k, h, m, h], ['C', m - (m - x0) * k, h, x0, a + r * k, x0, a], ['L', x0, 0]].slice(1) as Seg[] }; }

/** An outline as many points. */
const dots = (c: Contour) => { const P: Point[] = []; let a: Point = [c.x, c.y]; for (const s of c.segs) { const n = s[0] === 'L' ? 1 : 12; for (let i = 0; i < n; i++) P.push(last(part(a, s, 0, i / n).s)); a = last(s); } return P; };
/** The ink on a level line, from left to right. */
function level(cs: Contour[], y: number) { const R: Point[] = []; for (const c of cs) { const P = dots(c), X: number[] = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (p[1] > y !== q[1] > y) X.push(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); }); X.sort((a, b) => a - b); for (let i = 1; i < X.length; i += 2) R.push([X[i - 1], X[i]]); } R.sort((a, b) => a[0] - b[0]); const out: Point[] = []; for (const q of R) { const l = out.at(-1); if (l && q[0] < l[1] + 1) l[1] = Math.max(l[1], q[1]); else out.push([...q]); } return out; }

// ---- cuts: an outline loses a part, and its curves stay curves ----
type Side = (x: number, y: number) => number; // over 0: this place stays
const part = (a: Point, s: Seg, t0: number, t1: number): { a: Point; s: Seg } => {
  if (s[0] === 'L') { const at = (t: number): Point => [lerp(a[0], s[1], t), lerp(a[1], s[2], t)]; return { a: at(t0), s: ['L', ...at(t1)] }; }
  const P: Point[] = [a, [s[1], s[2]], [s[3], s[4]], [s[5], s[6]]], cast = (u: number, v: number, w: number): Point => { let q = P; for (const t of [u, v, w]) q = q.slice(1).map((p, i): Point => [lerp(q[i][0], p[0], t), lerp(q[i][1], p[1], t)]); return q[0]; };
  return { a: cast(t0, t0, t0), s: ['C', ...cast(t0, t0, t1), ...cast(t0, t1, t1), ...cast(t1, t1, t1)] };
};
/** The parts of an outline, split where one of the lines crosses it. */
function split(c: Contour, sides: Side[]) {
  const out: { a: Point; s: Seg; m: Point }[] = []; let a: Point = [c.x, c.y];
  for (const s of c.segs) {
    const at = (t: number) => last(part(a, s, 0, t).s), T = [0, 1], n = s[0] === 'L' ? 1 : 12;
    for (const f of sides) for (let i = 0; i < n; i++) { let lo = i / n, hi = (i + 1) / n; const u = f(...at(lo)), v = f(...at(hi)); if (u > 0 === v > 0) continue; for (let k = 0; k < 40; k++) { const t = (lo + hi) / 2; if (f(...at(t)) > 0 === u > 0) lo = t; else hi = t; } T.push((lo + hi) / 2); }
    T.sort((x, y) => x - y); for (let i = 1; i < T.length; i++) if (T[i] - T[i - 1] > 1e-6) out.push({ ...part(a, s, T[i - 1], T[i]), m: at((T[i - 1] + T[i]) / 2) }); a = last(s);
  }
  return out;
}
/** What lies on the side of a line. `where`: only there something goes; then both lines are level or upright, and the new edge turns where they meet. */
function clip(c: Contour, f: Side, where: Side = () => 1): Contour[] {
  const P = split(c, [f, where]), go = P.map(p => f(...p.m) < 0 && where(...p.m) > 0); if (!go.includes(true)) return [c]; const i0 = go.findIndex((g, i) => !g && go[(i - 1 + P.length) % P.length]); if (i0 < 0) return [];
  const segs: Seg[] = [], [x, y] = P[i0].a; let q: Point = [x, y]; const line = (p: Point) => { if (hyp(p[0] - q[0], p[1] - q[1]) > 0.01) segs.push(['L', ...p]); };
  for (let i = 0; i < P.length; i++) { const j = (i0 + i) % P.length; if (go[j]) continue; const a = P[j].a; if (go[(j - 1 + P.length) % P.length] && segs.length) { const u = Math.abs(f(...q)) < 0.5, v = Math.abs(f(...a)) < 0.5; if (u !== v) line(u ? [q[0], a[1]] : [a[0], q[1]]); } line(a); segs.push(P[j].s); q = last(P[j].s); } { const u = Math.abs(f(...q)) < 0.5, v = Math.abs(f(x, y)) < 0.5; if (go[(i0 - 1 + P.length) % P.length] && u !== v) line(u ? [q[0], y] : [x, q[1]]); } line([x, y]); return [{ ...c, x, y, segs }];
}
/** A white band goes through a stroke, `gap` wide, at right angles to it. p: a point on one edge of the stroke, n: the way to the other edge, t: how far that is. end: how far the band goes, when the next stroke is near. */
function slit(c: Contour, bands: { p: Point; n: Point; t: number; end?: number }[], gap: number): Contour[] {
  const along = (b: { p: Point; n: Point }) => (x: number, y: number) => (x - b.p[0]) * -b.n[1] + (y - b.p[1]) * b.n[0], near = bands.map(b => ([x, y]: Point) => { const d = (x - b.p[0]) * b.n[0] + (y - b.p[1]) * b.n[1]; return d > -b.t * 0.45 && d < (b.end ?? b.t * 1.45) && Math.abs(along(b)(x, y)) < gap; });
  const P = split(c, bands.flatMap(b => { const f = along(b); return [(x: number, y: number) => f(x, y) - gap / 2, (x: number, y: number) => f(x, y) + gap / 2]; })), gone = P.map(p => bands.some((b, i) => near[i](p.m) && Math.abs(along(b)(...p.m)) < gap / 2)), n = P.length;
  const side = (p: Point) => { for (const [i, b] of bands.entries()) if (near[i](p)) return `${i}${along(b)(...p) > 0}`; return ''; }, runs: { segs: Seg[]; a: Point; z: Point }[] = [];
  const i0 = gone.findIndex((g, i) => !g && gone[(i - 1 + n) % n]); if (i0 < 0) return [c]; for (let i = 0; i < n; i++) { const j = (i0 + i) % n; if (gone[j]) continue; if (!runs.length || gone[(j - 1 + n) % n]) runs.push({ segs: [], a: P[j].a, z: P[j].a }); const r = runs.at(-1)!; r.segs.push(P[j].s); r.z = last(P[j].s); }
  const out: Contour[] = []; while (runs.length) { const r = runs.shift()!; for (let k = 0; k < 9 && side(r.z) !== side(r.a); k++) { const i = runs.findIndex(q => side(q.a) === side(r.z)); if (i < 0) return [c]; const [q] = runs.splice(i, 1); r.segs.push(['L', ...q.a], ...q.segs); r.z = q.z; } out.push({ ...c, x: r.a[0], y: r.a[1], segs: [...r.segs, ['L', ...r.a]] }); }
  return out;
}

// where the two cuts of S stand: a quarter of its width along the stroke, away from its top and from its foot. The middle stays whole
function sCuts(c: Contour, w: number, g: Shape, far: number) {
  const Q: Point[] = []; let a: Point = [c.x, c.y]; for (const s of c.segs) { const n = s[0] === 'L' ? Math.max(1, Math.round(hyp(s[1] - a[0], s[2] - a[1]) / 6)) : 24; for (let i = 0; i < n; i++) Q.push(last(part(a, s, 0, i / n).s)); a = last(s); if (s[0] === 'L') Q.push(a); }
  const P = Q.filter((p, i) => { const q = Q[(i + 1) % Q.length]; return hyp(q[0] - p[0], q[1] - p[1]) > 0.01; }), n = P.length, hv = clamp((g.V - 46) / 110, 0, 1), way = far * w * 0.27 * (1 - 0.14 * hv) + g.Uc * 0.2, y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
  return [{ y: y1, x: w * 0.51, s: -1 }, { y: y0, x: w * 0.49, s: 1 }].map(({ y, x, s }) => {
    let i = 0, best = 1e9; P.forEach((p, j) => { const d = Math.abs(p[1] - y) * 20 + Math.abs(p[0] - x); if (d < best) { best = d; i = j; } }); const dir = (P[(i + 3) % n][0] - P[i][0]) * s > 0 ? 1 : n - 1; let len = 0; while (len < way) { const j = (i + dir) % n; len += hyp(P[j][0] - P[i][0], P[j][1] - P[i][1]); i = j; }
    const at = (d: number, dd: number) => { let j = i, l = 0; while (l < d) { const k = (j + dd) % n; l += hyp(P[k][0] - P[j][0], P[k][1] - P[j][1]); j = k; } return P[j]; }, b = at(g.V * 0.22, dir), e = at(g.V * 0.22, n - dir), l = hyp(b[0] - e[0], b[1] - e[1]), mid: Point = [w / 2, (y0 + y1) / 2]; let p = P[i]; let N: Point = [-(b[1] - e[1]) / l, (b[0] - e[0]) / l];
    if (g.bends) { let a: Point = [c.x, c.y], near = 1e9; for (const s of c.segs) { const z = last(s), L = hyp(z[0] - a[0], z[1] - a[1]), t = ((P[i][0] - a[0]) * (z[0] - a[0]) + (P[i][1] - a[1]) * (z[1] - a[1])) / (L * L || 1), h = clamp(t, 0, 1), d = hyp(a[0] + (z[0] - a[0]) * h - P[i][0], a[1] + (z[1] - a[1]) * h - P[i][1]); if (d < near - 0.01 && L > g.Uc) { near = d; const m = Math.min(0.5, (gapOf(g) * 0.5 + g.Vc * 0.45) / L), k = clamp(h, m, 1 - m); p = [a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k]; N = [-(z[1] - a[1]) / L, (z[0] - a[0]) / L]; } a = z; } } // straight pieces: the cut stands on one of them, away from its corners
    if ((mid[0] - p[0]) * N[0] + (mid[1] - p[1]) * N[1] < 0) N = [-N[0], -N[1]];
    let t = 1e9; for (let j = 0; j < n; j++) { const q = P[j], r = P[(j + 1) % n], f = (z: Point) => (z[0] - p[0]) * -N[1] + (z[1] - p[1]) * N[0], u = f(q), v = f(r); if (u > 0 === v > 0) continue; const h = u / (u - v), d = (lerp(q[0], r[0], h) - p[0]) * N[0] + (lerp(q[1], r[1], h) - p[1]) * N[1]; if (d > g.Uc * 0.35 && d < t) t = d; } return { p, n: N, t };
  });
}

// ---- one form of one letter ----
// Four rules. The strokes and the outer width of a letter stay as they are without the form. What is added is as thick as the level strokes of the
// letter. What belongs to the whole letter is as wide as the letter. Where the white is not enough, the letter gets wider, and no stroke thinner.
const outer = (cs: Contour[]) => { const u = union(cs); return u && u.filter(c => area(c) > 0); };
/** The white of a cut: one rule for all. A thick stroke needs a larger one, or it looks closed. */
const gapOf = (g: Shape) => 0.085 * g.cap + 0.33 * g.V;
/** The radius of a dot at a place: it takes its room from the white around it. `least`: a smaller dot is none. 0: no room. */
function dotOf(at: Point, cs: Contour[], V: number, cap: number, least: number) { const near = Math.min(...cs.flatMap(c => { const P = dots(c); return P.map((p, i) => { const q = P[(i + 1) % P.length], x = q[0] - p[0], y = q[1] - p[1], t = clamp(((at[0] - p[0]) * x + (at[1] - p[1]) * y) / (x * x + y * y || 1), 0, 1); return hyp(p[0] + x * t - at[0], p[1] + y * t - at[1]); }); })), r = Math.min(0.72 * V, 0.145 * cap, near - Math.max(0.32 * V, 0.045 * cap)); return r < Math.min(least * V, 0.145 * cap) ? 0 : r; }
/** The contours of a form, and its width. d: the plain letter. null: there is no room for it at this width. tight: no width helped, so a smaller dot will do. */
function drawn(ch: string, f: Form, g: Shape, d: Letter, tight: boolean, wider: boolean): Letter | null {
  const low = ch >= 'a', V = low ? g.V : g.Vc, U = low ? g.U : g.Uc, H = low ? g.xh : g.cap, { cap, k } = g, cs = d.contours, w = d.width, gap = gapOf(g), sq = g.bends ? 0.87 : 1, dot = tight ? 0.3 : 0.55, white = Math.max(0.3 * V, 0.05 * cap), as = (contours: Contour[], width = w): Letter => ({ contours, width }); // sq: a dot with corners reaches farther than a round one. white: the least white between two strokes
  /** The left or the right edge of a slanted stroke, from its top to its foot. */
  const edge = (c: Contour, right: boolean) => { const P = ends(c), pick = (y: number) => { const X = P.filter(p => Math.abs(p[1] - y) < 1).map(p => p[0]); return right ? Math.max(...X) : Math.min(...X); }, Y = P.map(p => p[1]), y0 = Math.min(...Y), y1 = Math.max(...Y), a = pick(y0), b = pick(y1), m = (b - a) / (y1 - y0); return { at: (y: number) => a + m * (y - y0), far: gap * hyp(m, 1) }; };
  switch (f) {
    case 'closed': { // the ends of the bar lie inside the two outer strokes, whatever their thickness and slant
      if (ch === 'U' && g.bends > 3) return null; // at Square it would be an O
      const body = ch === 'W' ? cs.flatMap(c => clip(c, (_, y) => cap - y)) : cs, bar = (y0: number, y1: number) => { const [a, b] = [y0, y1].map(y => level(body, y)), n = a.length - 1, m = b.length - 1; return poly([a[0][0], y0], [a[n][1], y0], [(b[m][0] + b[m][1]) / 2, y1], [(b[0][0] + b[0][1]) / 2, y1]); };
      return as([...body, bar(cap - 0.1, cap - U), ...(ch === 'X' ? [bar(0.1, U)] : [])]); }
    case 'slash': { // its two edges and its middle line end inside the ring, also in a corner of it
      const i = box(cs[1]), o = box(cs[0]), c: Point = [(i.x0 + i.x1) / 2, (i.y0 + i.y1) / 2], rx = (i.x1 - i.x0) / 2 + V * 0.4, ry = (i.y1 - i.y0) / 2 + U * 0.4, d: Point = ch === '0' ? [rx * 0.6, ry * 0.82] : [-rx, ry], l = hyp(...d), n: Point = [-d[1] / l * U / 2, d[0] / l * U / 2];
      const to = (k: number, side: number): Point => { const p: Point = [c[0] + n[0] * side, c[1] + n[1] * side], [a, b] = [cs[1], cs[0]].map(o => { let h = 1; const P = dots(o); P.forEach((q, i) => { const w = P[(i + 1) % P.length], z = (w: Point) => (w[0] - p[0]) * d[1] - (w[1] - p[1]) * d[0], u = z(q), v = z(w); if (u > 0 === v > 0) return; const t = u / (u - v), m = ((lerp(q[0], w[0], t) - p[0]) * d[0] + (lerp(q[1], w[1], t) - p[1]) * d[1]) * k / (l * l); if (m > 0) h = m; }); return h; }), h = k * lerp(a, b, 0.55); return [p[0] + d[0] * h, p[1] + d[1] * h]; };
      const y = -0.1 * cap, e = hyp(o.x1 - c[0], y - c[1]), m: Point = [(y - c[1]) / e * U / 2, -(o.x1 - c[0]) / e * U / 2], foot: Point = [o.x1 - Math.abs(m[0]), y + Math.abs(m[1])]; // the tail of Q ends under the right edge of its ring
      return as([cs[0], cs[1], ch === 'Q' ? poly(to(1, 1), to(1, 0), to(1, -1), [foot[0] - m[0], foot[1] - m[1]], [foot[0] + m[0], foot[1] + m[1]]) : poly(to(1, 1), to(1, 0), to(1, -1), to(-1, -1), to(-1, 0), to(-1, 1))]); }
    case 'line': { // the letter itself, drawn lower, stands over a line of its own width. It keeps four fifths of the capital height: where that leaves no room, the line goes below the foot of the other letters
      const dip = Math.max(0, -Math.min(...cs.map(c => box(c).y0))), space = Math.max(0.085 * cap, 0.2 * V) + dip, y0 = Math.min(U + space, 0.2 * cap), foot = y0 - space - U; if (H - y0 - 2 * U < 0.06 * cap) return null; const up = letter(ch, low ? { ...g, xh: H - y0 } : { ...g, cap: H - y0 }).contours.map(c => map(c, (x, y) => [x, y + y0])), b = up.map(box); return as([...up, rect(Math.min(...b.map(q => q.x0)), foot, Math.max(...b.map(q => q.x1)), foot + U)]); }
    case 'notch': { const q = cs.slice(1), b = box(q[0]), y1 = ends(q[0]).filter(p => p[0] < b.x0 + 1).map(p => p[1]).sort((m, n) => m - n).find(y => y > b.y0 + 0.4 * U) ?? b.y0 + U, h0 = Math.max(0.24 * cap, V * 1.1), h = cap - U - y1 - h0 < 0.1 * cap ? cap - U - y1 : h0, // no short upright piece stays over the slant
      e = Math.min(V * 0.95, h * 0.85, 0.11 * cap + 0.35 * V) * (1 + U * 0.4 / h), y2 = y1 + h, a = across(V, e, h + U * 0.4); return h < 0.4 * U ? null : as([rect(0, 0, V, y1), rect(0, y2 - 1, V, cap), poly([0, y2], [V, y2], [a + e, y1 - U * 0.4], [e, y1 - U * 0.4]), ...q]); } // the stem steps aside: a slanted piece of the same thickness goes into the bowl and leaves a notch at the left
    case 'feet': {
      if (ch === 'I') { const e = 0.35 * V + 0.075 * cap, W = V + 2 * e; return as([rect(e, 0, e + V, cap), rect(0, 0, W, U), rect(0, cap - U, W, cap)], W); } // the one letter that must get wider: it is only a stem
      if (ch === 'J') return as([...cs, rect(w - V - Math.min(w - V, 0.3 * V + 0.12 * cap), cap - U, w, cap)]);
      if ((w - V) / 2 - U < white) return null; const h = Math.max(U + 0.07 * cap, 0.19 * cap); return as([...cs, rect(0, cap - h, U, cap), rect(w - U, cap - h, w, cap)]); }
    case 'bars': { const b = cs.map(box), bar = (q: typeof b[0]) => rect(0, q.y0, q.x1, q.y1); return ch === 'E' ? as([bar(b[1]), bar(b[2]), bar(b[3])]) : as([bar(b[1]), bar(b[2]), rect(0, 0, V, b[2].y1)]); }
    case 'none': return as([cs[0]]);
    case 'arch': {
      const h = cap + g.os * 0.5; if (ch === 'N') return as([archway(0, w, h, V, U, k)]);
      if (ch === 'A') { const y = cap * 0.36 - U / 2; return as([archway(0, w, h, V, U, k), rect(V * 0.5, y, w - V * 0.5, y + U)]); }
      if (ch === 'E') { const wide = letter('C', g).width, c = letter('C', { ...g, ap: Math.max(g.ap, 0.4), Hw: g.Hw * w / wide }), y = cap * 0.515; return as([...c.contours, rect(V * 0.5, y - U / 2, c.width * 0.82, y + U / 2)], c.width); }
      if ((w - 3 * V) / 2 < 0.4 * V) return null; const two = [archway(0, w / 2 + V / 2, h, V, U, k), archway(w / 2 - V / 2, w, h, V, U, k)]; return as(ch === 'M' ? two : two.map(c => map(c, (x, y) => [w - x, cap - y]))); }
    case 'second': { // from the left foot to the middle of the diagonal, and it ends inside of it
      const v = box(cs[0]).x1, z0 = across(U, w - U, cap), z = Math.abs(z0 - v) < 0.3 * v ? v : z0, m = (w - z) / cap, h = 0.75 * cap, l = edge(cs[2], false), r = edge(cs[2], true); return as([...cs, ...clip(poly([0, 0], [z, 0], [z + m * h, h], [m * h, h]), (x, y) => (l.at(y) + r.at(y)) / 2 - x)]); }
    case 'six': { const m = w * 0.27, P: Point[] = [[0, cap / 2], [m, 0], [w - m, 0], [w, cap / 2], [w - m, cap], [m, cap]], t = [V, V, U, V, V, U], I = P.map((p, i): Point => { const a = P[(i + 5) % 6], b = P[(i + 1) % 6], n = [a, p].map((q, j) => { const r = j ? b : p, l = hyp(r[0] - q[0], r[1] - q[1]); return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }), [u, v] = [t[i], t[(i + 1) % 6]], det = n[0][0] * n[1][1] - n[0][1] * n[1][0]; return [p[0] + (u * n[1][1] - v * n[0][1]) / det, p[1] + (n[0][0] * v - n[1][0] * u) / det]; }), R = I.toReversed(); return as([poly(...P), { x: R[0][0], y: R[0][1], segs: [...R.slice(1), R[0]].map((p): Seg => ['L', ...p]) }]); } // t: the thickness of the side that ends at each corner
    case 'fill': { const u = outer(cs); return u && as(u); }
  }
  if (ch === 'A') { // its bar, between the legs
    const b = box(cs[1]), P = ends(cs[0]), feet = P.filter(p => Math.abs(p[1]) < 0.5).map(p => p[0]).sort((m, n) => m - n), inn = P.filter(p => p[1] > 1 && p[1] < cap - 1).sort((m, n) => m[1] - n[1])[0]; if (!inn || feet.length < 4) return null;
    const L = (x: number) => (y: number) => x + (inn[0] - x) * y / inn[1], l = L(feet[1]), r = L(feet[2]), in0 = 0.45 * (feet[1] - feet[0]), in1 = 0.45 * (feet[3] - feet[2]); // in0, in1: how far a bar may go into a leg
    if (f === 'dot') { let y = 0, x = 0, R = 0; for (const k of [1, 0.85, 0.7, 0.55]) { y = ((b.y0 + b.y1) / 2 - 0.12 * V) * k; x = (l(y) + r(y)) / 2; R = dotOf([x, y], [cs[0]], V, cap, dot) * sq; if (R) break; } return R ? as([cs[0], disc(x, y, R)]) : null; }
    if (f === 'bent') { const h = cap * 0.36, e0 = Math.min(V * 0.2, in0), e1 = Math.min(V * 0.2, in1), m = (l(h) + r(h)) / 2, j = Math.max((r(h) - l(h)) / 2 / h, 0.75), x0 = l(h) - e0, x1 = r(h) + e1, tip = Math.max(0, h - (m - l(h)) / j), t = U * hyp(1, (h - tip) / (m - l(h))); return h + t > inn[1] ? null : as([cs[0], poly([x0, h + e0 / j], [m, tip], [x1, h + e1 / j], [x1, h + e1 / j + t], [m, tip + t], [x0, h + e0 / j + t])]); } // a flat V between the legs
    if (f === 'low') { const e = Math.min(V * 0.5, in0), z = Math.min(V * 0.5, in1); return as([cs[0], poly([l(0) - e, 0], [r(0) + z, 0], [r(U) + z, U], [l(U) - e, U])]); }
    const m = hyp(l(1) - l(0), 1), y = b.y1; if (tight) return as([...clip(cs[0], (x, y) => l(y) - x), ...[...cs, poly([l(y - 1), y - 1], [r(y - 1), y - 1], inn)].flatMap(c => clip(c, (x, y) => x - l(y) - gap * m))]); /* no room beside the bar: the cut goes along the whole left leg, and the rest of the small white closes */ return r(y) - l(y) < gap * m + 0.5 * V ? null : as([cs[0], ...clip(cs[1], (x, y) => x - l(y) - gap * m)]);
  }
  if (f === 'dot' || f === 'diamond') {
    if (ch === 'C') { const x = w * 0.52, r = dotOf([x, cap / 2], cs, V, cap, dot) * sq; return r ? as([...cs, disc(x, cap / 2, r)]) : null; }
    const i = box(cs[1]), x = (i.x0 + i.x1) / 2, y = (i.y0 + i.y1) / 2, r = dotOf([x, y], cs, V, cap, dot) * sq, q = r * 1.18; if (!r) return null;
    return as([...cs, f === 'dot' ? disc(x, y, r) : poly([x + q, y], [x, y + q], [x - q, y], [x, y - q])]);
  }
  // one cut: the plain letter loses a piece, and nothing else moves
  const arm = (c: Contour[], x: Side, y: Side) => c.flatMap(q => clip(q, x, y)), beside = (c: Contour[]) => arm(c, x => x - V - gap, () => 1);
  switch (ch) {
    case 'H': return as([cs[0], cs[1], ...beside(cs.slice(2))]);
    case 'B': { const [, a, b] = cs.map(box), hi = (a.y0 + a.y1) / 2, lo = (b.y0 + b.y1) / 2; return as([cs[0], ...arm(cs.slice(1), x => x - V - gap, (_, y) => Math.min(hi - y, y - lo))]); } // B: the middle leaves the stem. P R D: the lower end of the bowl
    case 'P': case 'R': case 'D': { const b = box(cs[1]), hi = (b.y0 + b.y1) / 2; return as([cs[0], ...arm(cs.slice(1), x => x - V - gap, (_, y) => hi - y)]); }
    case 'K': { const m = 0.5 * gap, [arm, leg] = cs.slice(1).map(c => move(c, m)), P = ends(leg), f = P.filter(q => q[1] < 1).sort((a, b) => a[0] - b[0])[0], t = P.reduce((a, b) => b[0] < a[0] || b[0] === a[0] && b[1] < a[1] ? b : a), l = (y: number) => f[0] + (t[0] - f[0]) * (y - f[1]) / (t[1] - f[1]); return as([cs[0], ...beside(clip(arm, (x, y) => x - l(y))), ...beside([leg])], w + m); } // the arm ends where the left edge of the leg goes on. Both move a little to the right, or the cut takes their white
    case 'S': { const c = cs.length === 1 ? cs[0] : null; if (!c) return null; for (const far of wider ? [] : [1, 0.85, 1.15, 0.7]) { const s = slit(c, sCuts(c, w, g, far), gap); if (s.length === 3) return as(s); } const o = box(c), lie = [map(c, (x, y) => [y, x])]; // lie: to read it from the foot to the top
      const band = (x: number, top: boolean) => { const R = [x - gap / 2, x, x + gap / 2].map(x => level(lie, x).map(r => top ? [o.y1 - r[1], o.y1 - r[0]] : [r[0] - o.y0, r[1] - o.y0])).map(r => top ? r.toReversed() : r); if (R.some(r => r.length < 2)) return null; const a = Math.max(...R.map(r => r[0][1])), b = Math.min(...R.map(r => r[1][0])); return a < b ? { p: [x, top ? o.y1 : o.y0] as Point, n: [0, top ? -1 : 1] as Point, t: a, end: (a + b) / 2 } : null; };
      for (const x of [0.5, 0.53, 0.47, 0.56, 0.44, 0.6]) { const a = band(w * x, true), b = band(w * (1 - x), false), s = a && b ? slit(c, [a, b], gap) : []; if (s.length === 3) return as(s); } return null; } // a black S has no room for a cut across its bends: there it goes straight through the top and the foot
    case 'X': { const a = edge(cs[0], false), b = edge(cs[0], true); return as([cs[0], ...cs.slice(1).flatMap(c => (box(c).y0 < 1 ? clip(c, (x, y) => a.at(y) - x - a.far) : clip(c, (x, y) => x - b.at(y) - b.far)))]); }
    case 'N': case 'M': { if (tight && ch === 'M') { // no room for that: the right half stands beside the left slanted stroke
        const P = ends(cs[2]), n = P.filter(p => p[1] > 1 && p[1] < cap - 1).sort((a, b) => a[1] - b[1])[0], T = [...new Set(P.filter(p => p[1] > cap - 1).map(p => p[0]))].sort((a, b) => a - b); if (!n || T.length < 4) return null; const F = P.filter(p => p[1] < 1).map(p => p[0]);
        const m = (T[1] - n[0]) / (cap - n[1]), l = (y: number) => n[0] + m * (y - n[1]), far = gap * hyp(m, 1); return l(0) + far > w - V + 1 ? null : as([cs[0], cs[1], poly([T[0], cap], [T[1], cap], n, [Math.max(...F), 0], [Math.min(...F), 0]), ...clip(cs[2], (x, y) => x - l(y) - far)]); }
      const e = edge(cs[2], false), s = clip(cs[0], (x, y) => e.at(y) - x - e.far); return s.length && level(s, cap * 0.28).length && level(s, cap * 0.28)[0][1] - level(s, cap * 0.28)[0][0] > 0.9 * (box(cs[0]).x1 - box(cs[0]).x0) ? as([...s, cs[1], cs[2]]) : null; } // the left stem ends under the slanted stroke
  }
  // small letters: the bowl or the arch stops before the stem. A bowl opens at its upper join only, the lower one holds the letter together
  const s = cs.map(c => ({ c, b: box(c) })).filter(q => q.c.segs.every(t => t[0] === 'L') && q.b.x1 - q.b.x0 < 1.1 * V && q.b.y1 - q.b.y0 > 0.6 * H).sort((p, q) => q.b.y1 - q.b.y0 - p.b.y1 + p.b.y0)[0]; if (!s) return null;
  const rest = cs.filter(c => c !== s.c), B = rest.map(box), left = (Math.min(...B.map(b => b.x0)) + Math.max(...B.map(b => b.x1))) / 2 > (s.b.x0 + s.b.x1) / 2, far: Side = left ? x => x - s.b.x1 - gap : x => s.b.x0 - gap - x;
  if (ch === 'r') { return as([s.c, ...arm(rest.map(c => move(c, gap)), far, () => 1)], w + gap); } // its arm is short: it moves by the whole cut, or nothing of it is left
  return as([s.c, ...arm(rest, far, 'bdpqa'.includes(ch) ? (_, y) => y - H / 2 : () => 1)]);
}

// how many closed whites a form must have, and how large each one at the least: in a black letter it fills up, and the letter cannot be read
const WHITES: Record<string, number> = { closedU: 1, closedV: 1, closedW: 2, closedX: 2, closedY: 1, slashO: 2, slashQ: 2, slash0: 2, lowA: 1, bentA: 1, archA: 1, notchP: 1, notchR: 1, lineO: 1, lineo: 1, secondN: 1, sixO: 1 }, LEAST = 0.009;
// for the spacing: a form that has another outline than its letter keeps the habits of a letter with such sides
const LIKE: Record<string, string> = { closedU: 'H', closedV: 'Z', closedW: 'Z', closedX: 'Z', closedY: 'Z', archA: 'H', archE: 'C', archM: 'H', archN: 'H', archW: 'U', lineO: 'Z' };
/** The white beside the stem takes the cut, and a piece of the stroke that was cut stays to be seen. */
function roomy(ch: string, g: Shape, d: Letter, tight: boolean) {
  if (!'HBDPRabdpqhnmu'.includes(ch)) return true; const H = ch >= 'a' ? g.xh : g.cap, flat = d.contours.map(c => poly(...dots(c))), need = gapOf(g) + (tight ? 0.1 : 0.25) * g.V;
  for (let i = 0; i < 36; i++) { const R = level(flat, (0.13 + 0.02 * (i * 7 % 36)) * H), n = R.length; if (n > 1 && ('adqu'.includes(ch) ? R[n - 1][0] - R[n - 2][1] : R[1][0] - R[0][1]) > need) return true; } return false; // the heights in leaps: one with room comes soon
}
/** One form of a letter; null when it does not work with this setting: then the letter stays plain. */
export function formed(ch: string, f: Form, g: Shape): Letter | null {
  if (g.sL > 0 || f === 'cut' && ch === 'a' && g.aForm < 0.5) return null; const need = WHITES[f + ch] ?? 0;
  for (const tight of [false, true]) for (const more of tight ? [0, 0.06, 0.13, 0.2, ...(f === 'cut' ? [0.27, 0.42] : [])] : [0, 0.03, 0.06, 0.09, 0.13]) { // the letter gets wider until its whites are large enough, by about a fifth at most, and a cut M by two fifths: then smaller whites must do
    const e = more * g.cap, p = more ? { ...g, Hw: g.Hw + e, cF: g.cF + e, cO: g.cO + e, cN: g.cN + e, nW: g.nW + e } : g, q = letter(ch, p), d = f === 'cut' && !roomy(ch, p, q, tight) ? null : drawn(ch, f, p, q, tight, more > 0); if (!d || !d.contours.length) continue;
    if (f === 'cut' && 'MNSXr'.includes(ch) && d.contours.some(c => area(c) < (tight ? 0.6 : 0.9) * g.V * g.U)) continue; // a rest that is too small to be a part of its letter
    const l: Letter = g.bends ? { ...d, contours: d.contours.flatMap(c => c.segs.some(s => s[0] === 'C') ? bends([c], g, '\u00b0', g.bends) : [c]) } : d; // the curves that a form brings with it
    if (need && g.V > 60) { const u = union(l.contours); if (u && u.filter(c => area(c) < -(f === 'notch' ? 1.5 : 1) * LEAST * (tight ? 0.4 : 1) * g.cap ** 2).length < need) continue; } return l;
  }
  return null;
}
/** What a place of the font shows. as: the character that it looks like, for its spacing. own: it is another letter than without the boxes. changed: it has a decorative form. */
export function look(ch: string, g: Shape, deco: Deco): Letter & { as: string; own: boolean; changed: boolean } {
  const up = ch.toUpperCase(); if (deco.two && ch !== up && up.length === 1) return { ...letter(up, g), as: up, own: true, changed: false };
  const all = letter(ch, g), [base, mark] = ch.normalize('NFD'), f = deco.forms[base], d = f && formed(base, f, g); if (!d) return { ...all, as: ch, own: false, changed: false }; const as = LIKE[f + base] ?? ch; if (!mark) return { ...d, as, own: true, changed: true };
  const plain = letter(base, g), dx = (d.width - plain.width) / 2; return { contours: [...d.contours, ...all.contours.slice(plain.contours.length).map(c => move(c, dx))], width: d.width, as, own: true, changed: true };
}

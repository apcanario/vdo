// For the tests: does each letter hold together at random settings inside the limits, and does `union` keep the ink?
// The ink is counted here on a grid of its own, with the winding number. So the check does not use the code that it checks.
import { rng } from '../../engines/random.js';
import { finish } from './finish.ts';
import { GLYPHS } from './glyphs.ts';
import { letter } from './bends.ts';
import { plan, type Shape } from './letters.ts';
import { ALL, ends, START, values } from './sliders.ts';
import type { Found } from './known.ts';
import { range9 } from './old-range.ts';
import type { Contour, Letter, Point, Setting, SliderKey } from './types.ts';
import { area as signed, union, type Info } from './union.ts';

const PARTS: Record<string, number> = { i: 2, j: 2, ':': 2, ';': 2, '!': 2, '?': 2, '"': 2, '\u201C': 2, '\u201D': 2, '%': 3, '¿': 2, '¡': 2, '«': 2, '»': 2, '=': 2 };
const HOLES: Record<string, number> = { a: 1, b: 1, d: 1, e: 1, g: 1, o: 1, p: 1, q: 1, A: 1, B: 2, D: 1, O: 1, P: 1, Q: 1, R: 1, 4: 1, 6: 1, 8: 2, 9: 1, 0: 1, æ: 2, œ: 2, ø: 2, Æ: 1, Œ: 1, Ø: 2, '&': 2, '%': 2, '@': 1, '#': 1 };

function polygon(c: Contour) {
  const P: Point[] = [[c.x, c.y]]; let [x, y] = P[0];
  for (const s of c.segs) {
    if (s[0] === 'L') { [, x, y] = s; P.push([x, y]); continue; }
    for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; P.push([a * x + b * s[1] + d * s[3] + e * s[5], a * y + b * s[2] + d * s[4] + e * s[6]]); }
    x = s[5]; y = s[6];
  }
  return P;
}
// where a level line crosses the outlines, from left to right: [x, up or down]
function crossings(F: Point[][], y: number) {
  const X: Point[] = [];
  for (const P of F) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[1] > y !== b[1] > y) X.push([a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]), b[1] > a[1] ? 1 : -1]); }
  return X.sort((a, b) => a[0] - b[0]);
}
/** The area of the ink, from level lines that are `gap` apart. */
function area(cs: Contour[], gap: number) {
  const F = cs.map(polygon), Y = F.flat().map(q => q[1]), top = Math.max(...Y); let sum = 0;
  for (let y = Math.min(...Y) + gap * 0.342; y < top; y += gap) { let w = 0, from = 0; for (const [x, d] of crossings(F, y)) { if (!w) from = x; w += d; if (!w) sum += (x - from) * gap; } }
  return sum;
}
const offBy = (a: Contour[], b: Contour[], gap: number) => { const A = area(a, gap); return Math.abs(A - area(b, gap)) / A; };
/** On a grid of `step` units: the parts that hang together, and the holes. Ink also hangs together over a corner, white does not. */
function count(cs: Contour[], step: number) {
  const F = cs.map(polygon); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const P of F) for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const W = Math.ceil((x1 - x0) / step) + 3, H = Math.ceil((y1 - y0) / step) + 3, root: number[] = [], cells: number[] = [], inked: boolean[] = [];
  const top = (k: number) => { while (root[k] !== k) k = root[k] = root[root[k]]; return k; };
  type Run = { from: number; to: number; k: number }; let above: Run[] = []; // the cells of one line that are all ink or all white, `to` not included
  for (let j = 0; j < H; j++) {
    const row: Run[] = [], run = (from: number, to: number, ink: boolean) => { const last = row.at(-1); if (to <= from) return; if (last && inked[last.k] === ink) { last.to = to; cells[last.k] += to - from; } else { row.push({ from, to, k: root.length }); root.push(root.length); cells.push(to - from); inked.push(ink); } };
    let w = 0, at = 0; for (const [x, d] of crossings(F, y0 + (j - 0.5) * step + 0.013)) { const was = w !== 0; w += d; if (was === (w !== 0)) continue; const c = Math.min(W, Math.ceil((x - x0) / step + 0.5)); run(at, c, was); at = c; } run(at, W, w !== 0);
    let n = 0; for (const b of row) { while (n < above.length && above[n].to < b.from) n++; for (let m = n; m < above.length && above[m].from <= b.to; m++) { const a = above[m], ink = inked[b.k]; if (inked[a.k] !== ink || !ink && (a.from >= b.to || b.from >= a.to)) continue; const p = top(a.k), q = top(b.k); if (p !== q) { root[q] = p; cells[p] += cells[q]; } } }
    above = row;
  }
  let parts = 0, holes = -1; // the white around the letter is not a hole
  root.forEach((r, k) => { if (r !== k) return; const n = cells[k]; if (inked[k]) { if (n > 1) parts++; } else if (n > 2 && n * step * step > 20) holes++; }); // the tip of an ink trap is narrower than the grid: a few cells of white are no hole
  return { parts, holes };
}

const ink = (cs: Contour[]) => cs.reduce((t, c) => t + signed(c), 0); // when no outline lies over another one

/** What is wrong with the letters at these settings, one line for each. sharp: the part of the letters where `union` gave up. fine: for the new ends. A letter that looks wrong on the coarse grid is counted again on a fine one, for hairlines, and where `union` gives up that is a fault too. */
export function look(settings: Iterable<Setting>, chars = GLYPHS, fine = false) {
  const found: Found[] = []; let gaveUp = 0;
  for (const s of settings) { const f = faults(s, chars, fine); found.push({ s, asked: [...chars], bad: f.bad }); gaveUp += f.gaveUp; }
  return { found, bad: found.flatMap(({ s, bad }) => bad.map(b => `${b.c}: ${b.why} at ${JSON.stringify(s)}`)), sharp: gaveUp / found.length / chars.length };
}
function faults(s: Setting, chars: string, fine: boolean) {
  const g = plan(values(s)), bad: Found['bad'] = []; let gaveUp = 0;
  for (const c of chars) {
    const [base, mark] = c.normalize('NFD'), parts = mark ? 1 + (mark === '\u0308' ? 2 : mark === '\u0327' ? 0 : 1) : PARTS[c] ?? 1, holes = (base === 'g' && g.gForm ? 2 : HOLES[base] ?? 0) + (mark === '\u030A' ? 1 : 0); // a letter with a mark: the parts and holes of both
    const { why, u } = holds(c, letter(c, g), g, parts, holes, fine); if (!u) gaveUp++;
    if (why.length) bad.push({ c, why: why.join(', ') });
  }
  return { bad, gaveUp };
}
/** Has this drawing the parts and the holes that it should have, before and after `finish`, and does `union` keep its ink? */
export function holds(c: string, d: Letter, g: Shape, parts: number, holes: number, fine = false) {
  const step = Math.max(2.5, Math.min(7, Math.min(g.U, g.V) * 0.3)), most = Math.min(g.U, g.V) < 30 ? 0.02 : 0.01; // most: the union moves an edge by a part of a unit, and a hairline feels it more
    let A = count(d.contours, step); if (fine && (A.parts !== parts || A.holes !== holes)) A = count(d.contours, 0.5); // a neck or a white that is narrower than the grid
    const info: Info = {}, u = union(d.contours, info), why: string[] = [];
    if (!d.contours.every(c => [c.x, c.y, ...c.segs.flatMap(([, ...n]) => n)].every(Number.isFinite))) why.push('a place that is no number');
    if (A.parts !== parts) why.push(`${A.parts} parts`);
    if (A.holes !== holes) why.push(`${A.holes} holes`);
    if (u) // without one the page then shows the letter with its overlaps: the ink is right, only its corners stay sharp
    {
      let off = offBy(d.contours, u, 1.5); if (off > most) off = offBy(d.contours, u, 0.1); // level strokes need finer lines
      if (off > most) why.push(`union: ${(100 * off).toFixed(1)} % of the ink`);
      const wrong = (f: typeof A) => f.parts !== A.parts || f.holes !== A.holes; let B = count(u, step); if (wrong(B)) B = count(u, 0.5); if (wrong(B)) why.push(`union: ${B.parts} parts, ${B.holes} holes`); // a lost dot is a small part of the ink
      if (g.round > 0.3 || g.wear > 0.01 || g.trapT > 0.01) { const cs = finish(d.contours, g, c.charCodeAt(0)); let f = count(cs, g.trapT > 0.01 ? 2 : step); if (wrong(f)) f = count(cs, 0.5); // the tip of a trap is thinner than a coarse grid
      if (wrong(f)) why.push(`corners, wear and traps: ${f.parts} parts, ${f.holes} holes`);
      if (g.trapT > 0.01) { const now = ink(cs) / ink(finish(d.contours, { ...g, trapT: 0 }, c.charCodeAt(0))); if (now < 0.85 || now > 1.1) why.push(`traps: ${now.toFixed(2)} times the ink`); } } // a lost arm of V leaves one part
    }
    else if (fine) why.push('its outlines do not go together'); // the old half counts these in `sharp`
  return { why, u };
}

/** The nightly run on GitHub sets GATE_TIER to "full". It takes many more settings than a pull request. */
export const FULL = import.meta.env?.GATE_TIER === 'full';
/** The quick run takes each letter with an accent in one of three parts, and all other letters in each part. */
export const part = (k: number) => FULL ? GLYPHS : [...GLYPHS].filter((c, i) => c.normalize('NFD').length === 1 || i % 3 === k % 3).join('');

/**
 * Settings that a person can reach. `old`: inside the limits of letters 9, where each slider goes two times to a random place in its free part.
 * Else each slider at any place of its whole way. Smooth to square stays at Smooth, it has a test of its own: bends.test.ts.
 */
export function* anywhere(seed: number, runs: number, old = false): Generator<Setting> {
  const random = rng(seed).next;
  for (let i = 0; i < runs; i++) {
    const s = { ...START, a: random() < 0.5 ? 0 : 100, g: random() < 0.5 ? 0 : 100 };
    if (!old) { for (const [k] of ALL) if (k !== 'bends') { const [lo, hi] = ends(k); s[k] = Math.round(lo + random() * (hi - lo)); } yield s; continue; }
    const keys = ALL.filter(([k]) => k !== 'bends').map(([k]) => ({ k, at: random() })).sort((a, b) => a.at - b.at);
    for (const { k } of [...keys, ...keys]) { const { lo, hi } = range9(s, k); s[k] = Math.round(lo + random() * (hi - lo)); }
    yield s;
  }
}

/** The darkest letters, with the ends as near as they go: an opening that closes counts as a hole. `old`: as dark as the limits of letters 9 let them be. */
export function* darkest(old = false): Generator<Setting> {
  const most = (s: Setting, k: SliderKey) => old ? range9(s, k).hi : ends(k)[1];
  for (const contrast of [40, 65, 95]) for (const [serifs, thick, curve] of [[0, START.thick, START.curve], [40, 8, 95], [40, 55, 0]]) for (const shape of [0, 100]) {
    const s = { ...START, contrast, shape, ap: 0 }; s.weight = most(s, 'weight'); s.serifs = Math.min(serifs, most(s, 'serifs')); s.curve = curve; s.thick = Math.min(thick, most(s, 'thick')); yield s;
  }
  for (const shape of [0, 100]) for (const ap of [0, 15]) { const s = { ...START, weight: 100, contrast: 95, shape, thick: 52, curve: 0, ap }; s.serifs = most(s, 'serifs'); yield s; } // the post at the end of s may not touch the spine
}

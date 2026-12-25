// The grid, its shades, the states that all scenes share, and how one grid becomes another: every cell that is on walks, in whole cells, to a
// place that is on in the other one. Nothing fades. 0, 0 is the lower left cell.
import type { Ctx, Door, Frame } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { SIZE } from './shader.ts';

const { floor, round, min, max, hypot, abs } = Math;
/** Cells across and up, and in a shorter side: always even, so there is a middle. */
export interface Grid { x: number; y: number; n: number }
export const gridOf = (c: Ctx): Grid => { const n = 2 * round(21 * 2 ** ((c.density - .5) * 1.6)), even = (v: number) => 2 * Math.ceil(v * n / 2 - 1e-6); return { x: even(c.w), y: even(c.h), n }; };
/** One picture: 0 the ground, 1 the form, 2 the accent, row by row from below. */
export type Cells = Uint8Array;
export const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const scale = (c: Ctx, power = 1) => 2 ** ((c.size - .5) * power * 1.4);
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), bare = (c: Ctx) => c.ink[2].join() === c.ink[1].join();
/** A shade out of whole cells. 0: ground, 1: form, 2: accent; between them a pattern of both. */
export const shade = (v: number, x: number, y: number) => { const b = B[(y & 3) * 4 + (x & 3)]; return v > 1 ? (v - 1 > b ? 2 : 1) : v > b ? 1 : 0; };
/** Each cell from a shade. With one ink there are only the shades from the ground to it. `x0`, `y0`: where the pattern hangs. */
export function paint(c: Ctx, g: Grid, f: (x: number, y: number) => number, x0 = 0, y0 = 0): Cells { const o = new Uint8Array(g.x * g.y), k = bare(c) ? .62 : 1; for (let y = 0; y < g.y; y++) for (let x = 0; x < g.x; x++) o[y * g.x + x] = shade(f(x, y) * k, x + x0 + 4096, y + y0 + 4096); return o; }

export function frame(c: Ctx, g: Grid, cells: Cells, step: number, k: number): Frame {
  const { high, middle = 0, beat = 0, age = 9 } = c.ears, n = g.x * g.y, rows = Math.ceil(n / 512), table = new Float32Array(rows * 512), d = new Float32Array(SIZE * 4); table.set(cells);
  d.set([0, g.x, g.y, g.n, floor(age * 1.5 * g.n), beat > .02 && age < 1.2 ? round(beat * k * .09 * g.n * (1 - age / 1.2)) : 0, round(middle * k * .062 * g.n), step, high * k * .055, 0, 0, 0, ...c.ink[0], 0, ...c.ink[1], 0, ...c.ink[2], 0]);
  return { ground: c.ink[0], layers: [{ numbers: d, row: 0, cols: 64, rows, table }] };
}

// ---- the states ----
/** Unequal parts of a row of cells, the same ones for each scene: which part a cell is in, and how far from its end. */
function parts(n: number, about: number, nr: number): { id: number; left: number }[] { const o: { id: number; left: number }[] = []; for (let id = 0; o.length < n; id++) { const w = max(3, round(about * (.45 + 1.1 * chance(nr, id)))); for (let i = w; i > 0 && o.length < n; i--) o.push({ id, left: i }); } return o; }
function state(c: Ctx, g: Grid, d: Door): Cells {
  const o = new Uint8Array(g.x * g.y); if (d === 'clear') return o; if (d === 'cover') return o.fill(1);
  // one: a large disc in steps. lines: bars of unequal width. dots: blocks of unequal size
  const p = g.n / 5.5 * scale(c, .6), r = g.n * min(.47, .34 * scale(c)), xs = parts(g.x, p, 3), ys = parts(g.y, p, 4), gap = (id: number, nr: number) => max(1, round(p * (.2 + .3 * chance(nr, id))));
  for (let y = 0; y < g.y; y++) for (let x = 0; x < g.x; x++) { const a = xs[x].left > gap(xs[x].id, 6), b = ys[y].left > gap(ys[y].id, 7); o[y * g.x + x] = +(d === 'one' ? hypot(x + .5 - g.x / 2, y + .5 - g.y / 2) < r : d === 'dots' ? a && b : a); } return o;
}
/** The places that are on, from the left to the right and in each column from below. */
const list = (g: Grid, cells: Cells) => { const l: number[] = []; for (let x = 0; x < g.x; x++) for (let y = 0; y < g.y; y++) if (cells[y * g.x + x]) l.push(y * g.x + x); return l; };
const STEPS = 28;
/** The grid on its way from a scene to a state. A cell goes along its row first and then up or down, or the other way round. */
export function walk(c: Ctx, g: Grid, home: Cells, d: Door, e: number): Cells {
  const t = floor(e * STEPS + 1e-6) / STEPS; if (t <= 0) return home; const end = state(c, g, d); if (t >= 1) return end; const o = new Uint8Array(home.length), from = list(g, home), to = list(g, end), n = from.length, m = to.length;
  if (!m || !n) { for (const i of n ? from : to) { const x = i % g.x, y = floor(i / g.x), k = clamp((n ? t : 1 - t) * 1.7 - .7 * (y / g.y * .7 + chance(9, x) * .3)), Y = y - round(k * k * g.y * 1.1); if (Y >= 0) o[Y * g.x + x] = max(o[Y * g.x + x], n ? home[i] : 1); } return o; }
  const all = max(n, m); for (let k = 0; k < all; k++) {
    const a = from[floor(k * n / all)], b = to[floor(k * m / all)], ax = a % g.x, ay = floor(a / g.x), bx = b % g.x, by = floor(b / g.x), late = abs(ax / g.x - .5) * .5 + chance(5, ay >> 2, ax >> 2) * .22, q = clamp(t * 1.6 - late * .86), s = q * q * (3 - 2 * q) * .4 + (1 - (1 - q) ** 1.6) * .6, first = (ax >> 2) + (ay >> 2) & 1, u = clamp(s * 2), w = clamp(s * 2 - 1), x = round(mix(ax, bx, first ? u : w)), y = round(mix(ay, by, first ? w : u)), i = y * g.x + x; o[i] = max(o[i], s > .5 ? 1 : home[a]);
  } return o;
}
/** What is worked out once and asked for again in the next pictures. The key says all that it depends on. */
const known = new Map<string, unknown>(); export function once<T>(key: string, make: () => T): T { let v = known.get(key) as T | undefined; if (v === undefined) { if (known.size > 90) known.clear(); known.set(key, v = make()); } return v; }

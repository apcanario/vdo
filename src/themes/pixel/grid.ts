// The grid, its shades, the states that all scenes share, and how one grid becomes another: strips of it travel up and down in
// whole cells, and each brings the next picture behind it. Nothing fades. 0, 0 is the lower left cell.
import type { Ctx, Door, Frame } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { SIZE } from './shader.ts';

const { floor, round, min, max, abs } = Math;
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
  d.set([0, g.x, g.y, g.n, floor(age * 1.5 * g.n), beat > .02 && age < 1.2 ? round(beat * k * .065 * g.n * (1 - age / 1.2)) : 0, round(middle * k * .045 * g.n), step, high * k * .05, 0, 0, 0, ...c.ink[0], 0, ...c.ink[1], 0, ...c.ink[2], 0]);
  return { ground: c.ink[0], layers: [{ numbers: d, row: 0, cols: 64, rows, table }] };
}

// ---- the states ----
function state(c: Ctx, g: Grid, d: Door): Cells {
  const o = new Uint8Array(g.x * g.y); if (d === 'clear') return o; if (d === 'cover') return o.fill(1);
  // one: a staircase that fills half of the picture. dots: blocks of every size, one of them hot. lines: bars of unequal width, one of them hot
  const p = max(3, round(g.n / 6 * scale(c, .6))), big = 2 * p, wide = (x: number) => { let at = 0, id = 0; for (;; id++) { const w = max(3, round(p * (.4 + 1.3 * chance(3, id)))); if (x < at + w) return { id, gap: at + w - x <= max(1, round(p * .22)) }; at += w; } }, cols = Array.from({ length: g.x }, (_, x) => wide(x));
  for (let y = 0; y < g.y; y++) for (let x = 0; x < g.x; x++) {
    if (d === 'one') { const step = floor(x / p), top = (step + 1.5) * p * g.y / g.x; o[y * g.x + x] = y < top ? (y > top - max(2, p / 3) ? 2 : 1) : 0; }
    else if (d === 'lines') o[y * g.x + x] = cols[x].gap ? 0 : cols[x].id === 2 ? 2 : 1;
    else { const i = floor(x / big), j = floor(y / big), k = chance(8, i, j), n = k < .3 ? 1 : k < .7 ? 2 : 4, q = big / n, u = x % big % q, v = y % big % q, a = floor(x % big / q), h = floor(y % big / q); o[y * g.x + x] = u >= q - 1 || v >= q - 1 || (n > 1 && (a + h) & 1) ? 0 : i === 1 && j === 2 ? 2 : 1; }
  } return o;
}
export const STEPS = 64;
/** The grid on its way from a scene to a state: strips a few cells wide, one up and the next one down, half of it whole at any time. Which way they run and
 *  where they begin is another thing at each visit. The bars come from the side, else nobody would see them move. */
export function walk(c: Ctx, g: Grid, home: Cells, d: Door, e: number): Cells {
  const t = floor(e * STEPS + 1e-6) / STEPS; if (t <= 0) return home; const end = state(c, g, d); if (t >= 1) return end; const o = new Uint8Array(home.length);
  const kind = floor(c.v[1] * 997), flat = d === 'lines' || (d === 'dots' && (kind & 1) > 0), first = (kind >> 1) % 3, across = flat ? g.y : g.x, along = flat ? g.x : g.y, w = max(3, round(g.n / 5)), parts = Math.ceil(across / w), run = flat ? 2.6 : 2.2;
  for (let a = 0; a < across; a++) {
    const i = floor(a / w), at = parts < 2 ? 0 : first === 0 ? abs(i * 2 - parts + 1) / (parts - 1) : first === 1 ? i / (parts - 1) : 1 - i / (parts - 1), q = clamp(t * run - at * (run - 1)), by = round(q * along), up = first ? kind >> 4 & 1 : i & 1;
    for (let b = 0; b < along; b++) { const from = up ? b - by : b + by, old = from >= 0 && from < along, z = old ? from : up ? from + along : from - along; o[flat ? a * g.x + b : b * g.x + a] = (old ? home : end)[flat ? a * g.x + z : z * g.x + a]; }
  } return o;
}
/** What is worked out once and asked for again in the next pictures. The key says all that it depends on. */
const known = new Map<string, unknown>(); export function once<T>(key: string, make: () => T): T { let v = known.get(key) as T | undefined; if (v === undefined) { if (known.size > 60) known.clear(); known.set(key, v = make()); } return v; }

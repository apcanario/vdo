// Slabs in words, the states that all scenes share, and how the slabs of a scene go over into a state. Every picture of the theme is the same
// 48 slabs, so a scene becomes a state when each slab goes to its new place. Lengths are in shorter sides of the picture, the middle is 0.
import { chance } from '../../engine/chance.ts';
import type { Ctx, Door, Frame } from '../../engine/types.ts';
import { SIZE } from './shader.ts';

export const MOST = 48;
export type Vec = [number, number, number];
/** 0 the ground, 1 the ink, 2 the accent. */
export type Tone = 0 | 1 | 2;
export interface Look {
  /** Round corners: lower left, lower right, upper right, upper left. 1: half of the short side, 2: all of it. */ round?: [number, number, number, number];
  /** How thick it is round a hole, as a share of half the short side. */ wall?: number; /** 1: the hole goes out at the right. */ open?: number;
  tone?: Tone; /** The other colour, for lines and the circle. */ with?: Tone; /** The share of the lines, 0 to 1. */ hatch?: number; pitch?: number; lean?: number; slid?: number;
  /** A circle in the other colour: middle, radius. */ disc?: Vec;
}
export interface Slab extends Look { at: Vec; u: Vec; v: Vec }
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (t: number) => t * t * (3 - 2 * t), part = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
/** A heavy thing that is let go: it gets faster, hits, and stands after one small recoil. */
export const slam = (t: number, hard = 3) => { const h = .62; if (t <= 0) return 0; if (t >= 1) return 1; if (t < h) return (t / h) ** hard; const k = (t - h) / (1 - h); return 1 - .06 * Math.sin(k * Math.PI * 2) * (1 - k); };
/** It is pushed: slow, then quick, then it stands. */
export const shove = (t: number) => { t = clamp(t); return t < .5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4; };
/** A flat slab: middle, width, height, turned. */
export const slab = (x: number, y: number, w: number, h: number, look: Look = {}, turn = 0): Slab => { const c = Math.cos(turn), s = Math.sin(turn); return { at: [x, y, 1], u: [c * w / 2, s * w / 2, 0], v: [-s * h / 2, c * h / 2, 0], ...look }; };
/** A flat slab from edge to edge. */
export const from = (x0: number, y0: number, x1: number, y1: number, look: Look = {}): Slab => slab((x0 + x1) / 2, (y0 + y1) / 2, Math.max(0, x1 - x0), Math.max(0, y1 - y0), look);
/** With one ink the accent is the ink: then the slab is a heavy frame, so it is still another one. */
export const accent = (c: Ctx, look: Look = {}, alone: Look = { wall: .45 }): Look => bare(c) ? alone : { tone: 2, ...look };
/** One ink. */
export const bare = (c: Ctx) => c.ink[2].join() === c.ink[1].join();
export const hatched = (hatch = .5, pitch = .06, lean = Math.PI / 4, look: Look = {}): Look => ({ tone: 0, with: 1, hatch, pitch, lean, ...look });
/** How many, from Density: .5 gives n. */
export const count = (c: Ctx, n: number, least = 2, most = 48) => Math.max(least, Math.min(most, Math.round(n * 2 ** ((c.density - .5) * 2))));
/** The weight of things, from Size: .5 gives 1. */
export const weight = (c: Ctx, power = 1) => 2 ** ((c.size - .5) * power * 1.5);

/** What the whole picture does: aside, turned, nearer. */
export interface Camera { x?: number; y?: number; turn?: number; zoom?: number }
export interface Picture { slabs: Slab[]; camera?: Camera }
const NONE: [number, number, number, number] = [0, 0, 0, 0];
export function frame(c: Ctx, p: Picture): Frame {
  const table = new Float32Array(MOST * 24), put = (i: number, k: number, l: number[]) => { for (let n = 0; n < l.length; n++) { const at = k + n; table[(at >> 3) * MOST * 8 + i * 8 + (at & 7)] = l[n]; } };
  p.slabs.slice(0, MOST).forEach((s, i) => put(i, 0, [...s.at, ...s.u, ...s.v, ...(s.round ?? NONE), s.wall ?? 1, s.open ?? 0, s.tone ?? 1, s.with ?? 1, s.hatch ?? 0, s.pitch ?? .06, s.lean ?? 0, s.slid ?? 0, ...(s.disc ?? [0, 0, 0])]));
  const a = p.camera ?? {}, d = new Float32Array(SIZE * 4); d.set([0, 0, 0, 0, a.x ?? 0, a.y ?? 0, a.turn ?? 0, a.zoom ?? 1, ...c.ink[0], 0, ...c.ink[1], 0, ...c.ink[2], 0]);
  return { ground: c.ink[0], layers: [{ numbers: d, row: 0, cols: MOST, rows: 3, table }] };
}

// ---- the states: where the slabs are. All of one colour, so no slab is over another one ----
interface Place { x: number; y: number; w: number; h: number }
const swell = (c: Ctx) => 1 + .1 * c.ears.bass;
/** Unequal parts of a length with a gap between them, the same ones for each scene. */
const parts = (long: number, n: number, gap: number, nr: number): [number, number][] => { const w = Array.from({ length: n }, (_, i) => .35 + 1.5 * chance(nr, i, n) ** 1.5), all = w.reduce((a, v) => a + v, 0), room = long - gap * (n - 1); let x = -long / 2; return w.map(v => { const a = x; x += v / all * room + gap; return [a, x - gap]; }); };
function places(c: Ctx, state: Door): Place[] {
  const out: Place[] = [], gap = .034 / weight(c, .8) / swell(c), long = c.w + .06, high = c.h + .06;
  // one: a block that is too large for the picture. lines: bars of unequal weight. dots: a wall of unequal blocks
  if (state === 'one') { const w = Math.min(1.04, .8 * weight(c, .5) * swell(c)) * c.w, h = Math.min(.92, .72 * weight(c, .5) * swell(c)) * c.h; return [{ x: c.w * .54 - w / 2, y: h / 2 - c.h * .54, w, h }]; }
  if (state === 'lines') return parts(long, count(c, 4 * Math.max(1, c.w * .8), 2, 14), gap * 1.7, 11).map(([a, b]) => ({ x: (a + b) / 2, y: 0, w: b - a, h: c.h * 1.1 }));
  if (state === 'dots') { const rows = count(c, 3.4 * Math.max(1, c.h * .8), 2, 7), cols = count(c, 3 * Math.max(1, c.w * .8), 2, 6); parts(high, rows, gap, 5).forEach(([y0, y1], j) => parts(long, Math.max(2, cols - j % 2), gap, 20 + j).forEach(([x0, x1]) => out.push({ x: (x0 + x1) / 2, y: -(y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }))); return out; }
  // clear: they have fallen out of the picture
  const n = 6; for (let i = 0; i < n; i++) out.push({ x: (i - (n - 1) / 2) * c.w / n, y: -c.h * .5 - c.h * .17, w: c.w / n * .8, h: c.h * .3 }); return out;
}
const dist = (a: Vec, x: number, y: number) => { const z = Math.max(.3, a[2]); return Math.hypot(a[0] / z - x, a[1] / z - y); };
/** Which slab goes to which place: the nearest one that is free. Slabs that are left go into one that is there; what is missing is cut out of a neighbour: it begins as a line in it. */
function targets(c: Ctx, home: Slab[], l: Place[]): { place: Place; inside: boolean }[] {
  const out: { place: Place; inside: boolean }[] = new Array(MOST), free = new Set(l.keys()), n = home.length, near = (s: Slab, k: Iterable<number>) => { let best = 0, d = Infinity; for (const i of k) { const q = dist(s.at, l[i].x, l[i].y); if (q < d - 1e-6) { d = q; best = i; } } return best; };
  // large ones first: they have the least time to go far
  for (const i of [...home.keys()].sort((a, b) => size(home[b]) - size(home[a]) || a - b)) if (free.size) { const k = near(home[i], free); free.delete(k); out[i] = { place: l[k], inside: false }; } else out[i] = { place: l[near(home[i], l.keys())], inside: true };
  const rest = [...free]; for (let i = n; i < MOST; i++) { const k = rest.shift(); out[i] = k === undefined ? { place: l[i % l.length], inside: true } : { place: l[k], inside: false }; } return out;
}
const size = (s: Slab) => Math.hypot(...s.u) * Math.hypot(...s.v) / Math.max(.2, s.at[2]) ** 2, line = (a: Vec, b: Vec, t: number): Vec => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** How far a slab has come when the door stands at e: it leaves its home as from a blow, and goes through the state without a rest. Played backwards it strikes its home. */
const way = (e: number, late: number) => { const t = clamp(e * 1.4 - late * .4); return 1 - (1 - t) ** 1.7 * (1 + .5 * t); };
/** The slabs of a scene on their way into a state. `quiet`: the home as it is with no sound, so that a sound changes no way. */
export function toState(c: Ctx, home: Slab[], quiet: Slab[], state: Door, e: number, order: (s: Slab, i: number) => number): Slab[] {
  const l = places(c, state), to = targets(c, quiet, l), bare = home.length;
  const all = home.slice(0, MOST); for (let i = bare; i < MOST; i++) { const p = to[i].place; let b = 0, d = Infinity; quiet.forEach((s, k) => { const q = dist(s.at, p.x, p.y); if (q < d) { d = q; b = k; } }); const s = home[b]; all.push({ at: [...s.at], u: s.u, v: [s.v[0] * 1e-6, s.v[1] * 1e-6, s.v[2] * 1e-6] }); }
  return all.map((s, i) => {
    const { place: p, inside } = to[i]; if (inside && i >= bare) return s; const t = way(e, clamp(order(quiet[i] ?? s, i))); if (t <= 0) return s;
    const k = inside ? 0 : 1, g: Slab = slab(p.x, p.y, p.w * k, p.h * k), far = (u: Vec, v: Vec) => dot(s.u, u) + dot(s.v, v), neg = (v: Vec): Vec => [-v[0], -v[1], -v[2]]; let u = g.u, v = g.v;
    for (const [a, b] of [[g.u, neg(g.v)], [neg(g.u), g.v], [neg(g.u), neg(g.v)], [g.v, g.u], [neg(g.v), g.u], [g.v, neg(g.u)], [neg(g.v), neg(g.u)]] as [Vec, Vec][]) if (far(a, b) > far(u, v) + 1e-6) { u = a; v = b; }
    // the colours: all to ink. What has no ink in it first loses its lines, then gets lines of ink, and they close
    const tone = s.tone ?? 1, other = s.with ?? 1, h = s.hatch ?? 0, disc = s.disc, q = clamp(t * 1.25); let paint: Look;
    if (tone === 1) paint = { tone, with: other, hatch: h * (1 - q), disc: disc && [disc[0], disc[1], disc[2] * (1 - q)] }; else if (other === 1 && (h > 0 || (disc && disc[2] > 0))) paint = { tone, with: 1, hatch: mix(h, 1, q), disc: q < 1 ? disc : undefined };
    else if (q < .4) paint = { tone, with: other, hatch: h * (1 - q / .4), disc: disc && [disc[0], disc[1], disc[2] * (1 - q / .4)] }; else paint = q < 1 ? { tone, with: 1, hatch: (q - .4) / .6 } : { tone: 1 };
    const r = s.round ?? NONE; return { at: line(s.at, g.at, t), u: line(s.u, u, t), v: line(s.v, v, t), round: r.map(x => x * (1 - t)) as typeof NONE, wall: mix(s.wall ?? 1, 1, t), open: s.open ?? 0, pitch: s.pitch ?? .07, lean: s.lean ?? 0, slid: s.slid ?? 0, ...paint };
  });
}

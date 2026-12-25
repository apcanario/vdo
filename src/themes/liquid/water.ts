// The water in words: what lies on it, what has been done to it, and how one picture goes over into another: a drop falls and pushes the old picture
// out. Lengths are in shorter sides of the picture, up is more.
import { chance } from '../../engine/chance.ts';
import type { Ctx, Door, Frame } from '../../engine/types.ts';
import { ACTS, HEAD, HILLS, SIZE } from './shader.ts';

/** 0: clear water, 1: ink, 2: the other ink. */
export type Tone = 0 | 1 | 2;
export type Act = { do: 'drop'; x: number; y: number; r: number; tone: Tone }
  /** Teeth `apart` from each other, drawn `far` along `way` (radians). `both`: every other one goes back. */
  | { do: 'comb'; way: number; at: number; apart: number; sharp: number; far: number; both?: boolean }
  | { do: 'eddy'; x: number; y: number; ring: number; wide: number; turn: number };
export interface Hill { x: number; y: number; r: number; hue: number }
export interface Water {
  /** From the first to the last. */ acts: Act[]; hills?: Hill[]; /** Lines on the water: so many, across this way. */ lines?: { many: number; way: number; place: number; gaps?: boolean };
  /** Another thing on the water, from 3 on, and its 16 numbers (more.ts). They stand where the hills do. */ thing?: { kind: number; n: number[] };
  /** The current that bends what lies there. */ warp?: number; fine?: number; round?: number;
  /** Lines of height: how many in a hill, where, how wide inside and outside. For lines on the water: how wide a fine and a broad one is. */ bands?: number; at?: number; inside?: number; outside?: number;
}
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const count = (c: Ctx, n: number, least = 2, most = 30) => Math.max(least, Math.min(most, Math.round(n * 2 ** ((c.density - .5) * 2)))), scale = (c: Ctx, power = 1) => 2 ** ((c.size - .5) * power);
/** What a sound does to every scene, as long as it is more than nothing: `k`. Bass is in the scenes: it feeds the newest drops. */
export function frame(c: Ctx, w: Water, k: number): Frame {
  const { high, middle = 0, beat = 0, age = 9 } = c.ears, d = new Float32Array(SIZE * 4), acts = w.acts.filter(a => a.do === 'drop' ? a.r > 1e-4 : a.do === 'comb' ? Math.abs(a.far) > 1e-5 : Math.abs(a.turn) > 1e-5); if (middle * k > .002) acts.push({ do: 'eddy', x: 0, y: 0, ring: .3, wide: .22, turn: .14 * middle * k });
  const list = acts.slice(-ACTS), hills = w.hills ?? [], line = w.lines;
  d.set([list.length, hills.length, age * .9, .07 * k * beat * 1.5 * Math.min(1, age * 8) * Math.exp(-age * 5.5), w.warp ?? 0, w.fine ?? 3, w.round ?? 0, .0024 * high * k, w.bands ?? 0, w.at ?? 0, w.inside ?? 0, w.outside ?? 0, line ? line.gaps ? 2 : 1 : w.thing?.kind ?? 0, line ? Math.cos(line.way) * line.many : 0, line ? Math.sin(line.way) * line.many : 0, line?.place ?? 0, ...c.ink[1], 0, ...c.ink[2], 0]);
  for (let i = 0; i < HILLS; i++) { const h = hills[i]; d.set(h ? [h.x, h.y, 1 / h.r, h.hue] : [99, 99, 1, 0], (HEAD + i) * 4); }
  if (w.thing) d.set(w.thing.n, HEAD * 4);
  list.forEach((a, i) => d.set(a.do === 'drop' ? [a.x, a.y, a.r, 0, 0, 0, 0, a.tone] : a.do === 'comb' ? [Math.cos(a.way), Math.sin(a.way), a.at, 1, a.apart, a.sharp, a.far, a.both ? 1 : 0] : [a.x, a.y, a.ring, 2, 0, a.wide, a.turn, 0], (HEAD + HILLS + i * 2) * 4));
  return { ground: c.ink[0], layers: [{ numbers: d, row: 5 * 4 + 3, cols: 0, rows: 0, table: new Float32Array(0) }] };
}
// ---- the states: a drop so large that it has pushed all else out, and what lies on it then: a swirl of rings, or blots with a tail ----
export function into(c: Ctx, d: Door, e: number): Act[] {
  // the great drop falls in a place of its own in each scene; two smaller ones go before it, and a pull bends its edge while it grows
  const away = 1 + Math.floor(c.v[2] * 900), at = (i: number, k: number) => (chance(away, i, k) - .5) * .62, tone: Tone = d === 'cover' ? 1 : 0, X = at(2, 1) * c.w, Y = at(2, 2) * c.h, all = Math.hypot(Math.abs(X) + c.w / 2, Math.abs(Y) + c.h / 2) + (d === 'one' || d === 'dots' ? .34 : .04), out: Act[] = [];
  for (const i of [0, 1]) out.push({ do: 'drop', x: at(i, 1) * c.w * 1.3, y: (at(i, 2) + (i - .5) * .7) * c.h, r: .34 * Math.sqrt(soft(e * 2.6 - i * .5)), tone });
  out.push({ do: 'drop', x: X, y: Y, r: all * clamp(e * 1.2 - .2) ** .85, tone });
  const bend = Math.sin(Math.PI * clamp(e)) ** 2, rise = (from: number) => Math.sqrt(soft((e - from) / (1 - from))); out.push({ do: 'comb', way: at(3, 1) * 9, at: at(3, 2), apart: .9, sharp: 2, far: .2 * bend });
  if (d === 'one') {
    // rings that fell a little beside each other, and an eddy that has wound them up
    const r = Math.min(.5, .36 * scale(c)), x = .05 * c.w, y = -.04 * c.h; [1, .8, .62, .46, .27].forEach((q, i) => out.push({ do: 'drop', x: x + r * .22 * Math.cos(i * 2.2), y: y + r * .22 * Math.sin(i * 2.2), r: r * Math.sqrt(q * q - ([.8, .62, .46, .27, 0][i]) ** 2) * rise(.02 + .06 * i), tone: i === 2 ? 2 : i % 2 ? 0 : 1 }));
    out.push({ do: 'eddy', x: x + r * .5, y: y + r * .2, ring: 0, wide: r * .42, turn: 3.4 * soft(e) });
  } else if (d === 'dots') {
    const n = count(c, 7, 4, 8), turn = soft(e); for (let i = 0; i < n; i++) { const w = i * 2.4 + 1, r = Math.sqrt((i + .5) / n) * .47; out.push({ do: 'drop', x: r * c.w * Math.cos(w), y: r * c.h * Math.sin(w), r: scale(c) * mix(.07, .17, chance(5, i)) * rise(.02 + .4 * i / n), tone: i % 4 === 2 ? 2 : 1 }); }
    out.push({ do: 'comb', way: 1.1, at: .1, apart: .42, sharp: 2, far: .24 * turn, both: true });
  } return out;
}

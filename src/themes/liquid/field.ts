// The field in words, the states that all scenes share, and how one field flows into another. Lengths are in shorter sides of the picture, up is more.
import type { Ctx, Door, Frame } from '../../engine/types.ts';
import { DROPS, SIZE } from './shader.ts';

const TAU = Math.PI * 2;
/** A drop. `tall`: how long it is upwards, 1 is round. `hue`: from the form, 0, to the accent, 1. */
export interface Drop { x: number; y: number; r: number; tall?: number; hue?: number }
export interface Skin {
  /** The surface of the pool below and of the one above. */ low: number; top: number; thick: number;
  /** The current. */ warp: number; fine: number; round: number; shiver: number;
  /** Bands of the height: how many in a radius, where they are, how wide inside of the forms and outside, 0 to 1. */ bands: number; at: number; inside: number; outside: number;
  /** Bands along a line in place of the height. */ line: number; dx: number; dy: number; place: number;
  soft: number; depth: number; tint: number; gloss: number; /** A wave from the middle. */ wave: number; high: number; /** The colour goes over from below to above. */ rise: number; /** The colour begins again at each band, as on cloth that is folded. */ fold: number;
}
export interface Field { drops: Drop[]; skin: Skin }
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (t: number) => t * t * (3 - 2 * t), part = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
export const count = (c: Ctx, n: number, least = 2, most = DROPS) => Math.max(least, Math.min(most, Math.round(n * 2 ** ((c.density - .5) * 2)))), scale = (c: Ctx, power = 1) => 2 ** ((c.size - .5) * power);
/** Forms with nothing round them. */
export const still = (c: Ctx, more: Partial<Skin> = {}): Skin => ({ low: -c.h / 2 - 1.2, top: c.h / 2 + 1.2, thick: .2, warp: 0, fine: 3, round: 0, shiver: 0, bands: 2, at: 0, inside: 1, outside: 0, line: 0, dx: 1, dy: 0, place: 0, soft: 0, depth: 0, tint: 0, gloss: 0, wave: 0, high: 0, rise: 0, fold: 0, ...more });
const light = (c: Ctx): number[] => { const [a, b] = [c.ink[1], c.ink[2]].map(q => q[0] * .3 + q[1] * .59 + q[2] * .11), q = a > b ? c.ink[1] : c.ink[2]; return q.map(v => .25 * v + .75); };
export function frame(c: Ctx, f: Field): Frame {
  const s = f.skin, d = new Float32Array(SIZE * 4), n = Math.min(DROPS, f.drops.length); d.set([n, s.low, s.top, s.thick, s.warp, s.fine, s.round, s.shiver, s.bands, s.at, s.inside, s.outside, s.line, s.dx, s.dy, s.place, s.soft, s.depth, s.tint, s.gloss, s.wave, s.high, s.rise, s.fold, ...c.ink[1], 0, ...c.ink[2], 0, ...light(c), 0]);
  f.drops.slice(0, DROPS).forEach((q, i) => { const t = Math.sqrt(q.tall ?? 1), r = Math.max(q.r, 1e-4); d.set([q.x, q.y, t / r, 1 / r / t], (9 + i) * 4); d[(9 + DROPS) * 4 + i] = q.hue ?? 0; });
  return { ground: c.ink[0], layers: [{ numbers: d, row: 6 * 4 + 3, cols: 0, rows: 0, table: new Float32Array(0) }] };
}
/** What a sound does to every scene: bass makes the drops swell, the middle makes the current stronger, high notes make the skin shiver, and a blow is a wave from the middle. */
export function loud(c: Ctx, f: Field, k: number): Field {
  const { bass, high, middle = 0, beat = 0, age = 9 } = c.ears; if (bass + high + middle + beat < 1e-4) return f; const s = f.skin, a = k * beat * Math.exp(-age * 2.2);
  return { drops: f.drops.map(d => ({ ...d, r: d.r * (1 + .26 * bass * k) })), skin: { ...s, warp: s.warp + k * middle * (.03 + s.warp * .5), shiver: s.shiver + .0055 * high * k, wave: age * 1.15, high: .08 * a, place: s.place + (s.fold > 0 ? .3 * bass * k : 0), depth: s.depth + .5 * bass * k * (s.line > .5 ? 0 : 1), inside: s.inside < 1 ? clamp(s.inside + .12 * bass * k, 0, .97) : 1, outside: s.outside > 0 && s.outside < 1 ? clamp(s.outside + .12 * bass * k, 0, .97) : s.outside } };
}

// ---- the states ----
function state(c: Ctx, d: Door): Field {
  if (d === 'one') return { drops: [{ x: 0, y: 0, r: Math.min(.46, .33 * scale(c)) }], skin: still(c, { depth: .5 }) };
  if (d === 'dots') { let n = count(c, 3, 2, 4); while (Math.round(c.w * n) * Math.round(c.h * n) > DROPS) n--; const a = Math.max(1, Math.round(c.w * n)), b = Math.max(1, Math.round(c.h * n)), p = c.w / a, q = c.h / b, r = Math.min(p, q) * Math.min(.4, .29 * scale(c)), drops: Drop[] = []; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) drops.push({ x: (i - (a - 1) / 2) * p, y: (j - (b - 1) / 2) * q, r }); return { drops, skin: still(c, { depth: .5 }) }; }
  if (d === 'lines') return { drops: [], skin: still(c, { line: 1, dx: count(c, 5, 3, 12), warp: .05, fine: 3.4, inside: .56, outside: .56 }) };
  return d === 'cover' ? { drops: [{ x: 0, y: 0, r: .56 * Math.hypot(c.w, c.h) }], skin: still(c) } : { drops: [], skin: still(c, { inside: 1 }) };
}
/** How a scene flows into a state. `home`: the scene at this moment, `quiet`: at rest and with no sound, so nothing else changes which drop goes where. */
export function flow(c: Ctx, home: Field, quiet: Field, d: Door, e: number): Field {
  const to = state(c, d), l = to.drops, free = new Set(l.keys()), n = quiet.drops.length, near = (q: Drop, k: Iterable<number>) => { let b = 0, m = Infinity; for (const i of k) { const x = Math.hypot(l[i].x - q.x, l[i].y - q.y); if (x < m - 1e-6) { m = x; b = i; } } return b; }, goal: Drop[] = [], from = home.drops.slice();
  quiet.drops.forEach((q, i) => { if (free.size) { const k = near(q, free); free.delete(k); goal[i] = l[k]; } else goal[i] = l.length ? { ...l[near(q, l.keys())], r: 0 } : { ...q, r: 0 }; });
  // a drop that is missing parts from the one that is next to its place
  for (const k of free) { if (from.length >= DROPS) break; let b = -1, m = Infinity; quiet.drops.forEach((q, i) => { const x = Math.hypot(l[k].x - q.x, l[k].y - q.y); if (x < m) { m = x; b = i; } }); from.push(b < 0 ? { ...l[k], r: 0 } : { ...home.drops[b], r: 0 }); goal.push(l[k]); }
  const far = Math.hypot(c.w, c.h) / 2, drops = from.map((q, i) => { const g = goal[i], late = clamp(Math.hypot(g.x, g.y) / far), t = soft(clamp(e * 1.4 - late * .4)); return { x: mix(q.x, g.x, t), y: mix(q.y, g.y, t), r: q.r > 1 && d === 'lines' ? q.r : d === 'cover' || (q.r > 1 && g.r > 0) ? Math.max(q.r, 1e-3) ** (1 - t) * Math.max(g.r, 1e-3) ** t * (g.r > 0 ? 1 : 1 - t) : mix(q.r, g.r, t), tall: mix(q.tall ?? 1, g.tall ?? 1, t), hue: mix(q.hue ?? 0, g.hue ?? 0, t) }; }).filter((q, i) => i < n || q.r > 0);
  const a = home.skin, b = to.skin, t = soft(clamp(e)), skin = { ...a }; for (const k of Object.keys(b) as (keyof Skin)[]) skin[k] = mix(a[k], b[k], t);
  // into the lines: the forms are solid, so nobody sees the bands turn; then they open
  if (d === 'lines') { skin.line = mix(a.line, 1, soft(part(e, 0, .3))); const w = soft(part(e, .25, 1)); skin.inside = mix(a.inside, b.inside, w); skin.outside = mix(a.outside, b.outside, w); skin.dx = mix(a.dx, b.dx, a.line > .5 ? t : soft(part(e, 0, .3))); }
  skin.fold = a.fold * (1 - soft(part(e, 0, .6))); // what is not seen any more goes no way: a current that has died away, a wave
  skin.round = a.round * (d === 'lines' ? 1 - t : 1); skin.wave = a.wave; if (d !== 'lines') skin.fine = a.fine; if (d === 'one' || d === 'dots' || d === 'clear') { skin.bands = a.bands; skin.at = a.at; } return { drops, skin };
}
export const turn = TAU;

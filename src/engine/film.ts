// A film: the walk as a picture for each moment. The page plays one that never ends; an export has one with an end.
import { colour, Walk, type Inks, type Piece, type Rules, type Visit } from './walk.ts';
import type { Ctx, Ears, Frame, Rgb, Theme } from './types.ts';

export const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
/** Ground, form, accent. */
export type Triple = [Rgb, Rgb, Rgb];
export interface Look { density: number; size: number; trail?: number; w: number; h: number; ears: Ears; /** The clock of the film (`Walk.t`). */ t?: number }
/** A full screen is a moment and no pause: a door that ends there gets faster towards it, and one that begins there starts fast. */
const HASTE = .5;
/** The colours of a piece: its own, or on the way to them. */
function inks(p: Piece, u: number, ink: (l: Inks) => Triple): Triple { const own = ink(p.visit.inks); if (!p.was) return own; const k = p.kind === 'in' ? u : 1 - u, e = k * k * (3 - 2 * k), was = ink(p.was); return own.map((c, i) => c.map((v, n) => was[i][n] + (v - was[i][n]) * e)) as Triple; }
/** The picture of a piece at u, 0 to 1. `ink`: the colours of a visit. */
export function picture(theme: Theme, p: Piece, u: number, look: Look, ink: (l: Inks) => Triple): Frame {
  const m = Math.min(look.w, look.h), s = theme.scenes[p.visit.scene], flow = p.kind === 'loop' ? u * s.beats : (p.kind === 'in' ? u - 1 : u) * p.beats, c: Ctx = { ink: inks(p, u, ink), w: look.w / m, h: look.h / m, density: look.density, size: look.size, ears: look.ears, v: p.visit.v, flow, trail: look.trail ?? 0, life: look.t ?? 0, then: look.t ?? 0, round: 0 };
  if (p.kind === 'loop') return s.loop(u, c); const to = p.kind === 'out' ? u : 1 - u; return s.doors[p.door!]!(p.door === 'cover' || p.door === 'clear' ? 1 - (1 - to) ** HASTE : to, c);
}
export const inkOf = (theme: Theme, palette: number) => (l: Inks): Triple => l.map(slot => rgb(colour(theme, palette, slot))) as Triple;

const LONG = 4096, /** Beats. */ FAR_OFF = 8;
/** A film of about so many beats from a visit on. `closed`: its end is its beginning, to the pixel; it is as many beats long as that needs. */
export function film(theme: Theme, rules: Rules, from: Visit, beats: number, closed: boolean): { beats: number; start(): Walk } {
  if (!closed) return { beats, start: () => new Walk(theme, () => rules, from) }; const one = theme.scenes[from.scene].beats;
  const start = (after: number, evolve: number, seed: number) => { const steady: Rules = { ...rules, seed, evolve, wander: false }, w = new Walk(theme, () => steady, from); w.home = { after, visit: from }; return w; };
  /** The length when it goes home after so many beats, and if it has been to other scenes. A walk that has not left its first scene by then ends there. */
  const long = (after: number, evolve: number, seed: number): [number, boolean] => { const w = start(after, evolve, seed); for (let n = 0; n < LONG; n++) { w.go(1); if (w.at < 1e-6 && w.piece.kind === 'loop' && w.piece.visit === from && (w.step > 0 || w.total >= after - 1e-6)) return [w.total, w.step > 0]; } return [Infinity, false]; };
  // the nearest length wins; a film that could evolve and does not, or that has to change its pace for it, is a little worse
  let best = [one, rules.evolve, rules.seed], end = Infinity, cost = Infinity; const paces = rules.evolve > 0 ? [0, 12, 24, 40, 100].map(n => Math.min(100, rules.evolve + n)) : [0];
  // where scenes have long loops, the walk of a seed can miss the length by much: then its neighbours are asked too
  for (let seed = rules.seed; seed < rules.seed + 6 && cost > FAR_OFF; seed++) for (const e of new Set(paces)) for (let after = one; after <= Math.max(beats, one); after += 4) { const [l, went] = long(after, e, seed), k = Math.abs(l - beats) + (rules.evolve > 0 && !went ? 10 : 0) + (e - rules.evolve) / 25; if (k < cost) { cost = k; end = l; best = [after, e, seed]; } } return { beats: end, start: () => start(best[0], best[1], best[2]) };
}

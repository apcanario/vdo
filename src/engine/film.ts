// A film: the walk as a picture for each moment. The page plays one that never ends; an export has one with an end.
import { tint } from './tint.ts';
import { colour, lifeOf, Walk, type Inks, type Piece, type Place, type Rules, type Visit } from './walk.ts';
import { energy, kick } from './life.ts';
import { inked, lamp, rgbOf } from './paint.ts';
import type { Ctx, Ears, Frame, Rgb, Run, Theme } from './types.ts';

export const rgb = rgbOf;
/** Ground, form, accent. */
export type Triple = [Rgb, Rgb, Rgb];
export interface Look { density: number; size: number; trail?: number; w: number; h: number; ears: Ears; /** The clock of the film (`Walk.t`). */ t?: number; /** Seconds of a beat. */ long?: number; /** `Walk.run`. */ run?: Run }
/** A full screen is a moment and no pause: a door that ends there gets faster towards it, and one that begins there starts fast. */
const HASTE = .37, /** Light goes out more softly: black is its ground. */ SOFT = .75;
/** The colours of slots, at a time of the film. */
export type Ink = (l: Inks, t: number) => Triple;
/** The colours of a piece: its own, or on the way to them. */
function inks(p: Piece, u: number, t: number, ink: Ink): Triple { const own = ink(p.visit.inks, t); if (!p.was) return own; const k = p.kind === 'in' ? u : 1 - u, e = k * k * (3 - 2 * k), was = ink(p.was, t); return own.map((c, i) => c.map((v, n) => was[i][n] + (v - was[i][n]) * e)) as Triple; }
/** Each scene has the beat in it, also with no sound: as a soft bass, more of it the fuller the scene is. A real sound takes its place; a state has none of it. */
const pulse = (e: Ears, flow: number, life: number, to: number, long = .65): Ears => { /* a fast film breathes on every second beat: more than two swells in a second would be flashes */ const own = kick(long < .52 ? flow / 2 : flow) * (.34 + .3 * energy(life)) * (1 - to) ** 2 * (1 - Math.min(1, (e.beat ?? 0) * 3)); return own < 1e-4 ? e : { ...e, bass: e.bass + (1 - e.bass) * own }; };
/** The loudest sound that the controls give at the start: React 60, with Bass at 100 and High at 60. What is louder moves a theme of light by a tenth of that. */ const LOUD = .6, SHARP = .36;
/** Light that swells over a large part of the picture is a flash. In a theme of light the sound moves it less where a swell weighs more: when many elements are large, on a light ground (`ink`), and in a very fast film (above Speed 70), where the light of the scene's own way changes fast too. At the values of the start nothing changes, but for that ground. */
export function calmer(q: Look, ink: number): Ears {
  const full = Math.max(0, Math.min(1, (q.density + q.size - 1.3) / .7)), fast = Math.max(0, Math.min(1, (.565 - (q.long ?? 1)) / .17)), k = (1 - .25 * ink - .45 * full - .3 * ink * full) * (1 - .7 * fast), e = q.ears; if (k === 1 && e.bass <= LOUD && e.high <= SHARP) return e;
  // a blow is a wave that travels, so only the levels have a cap. First the loud part, then the rest: the other way round a fast film would let a loud sound through
  const less = (v: number, most: number) => (v <= most ? v : most + (v - most) * .1) * k; return { ...e, bass: less(e.bass, LOUD), high: less(e.high, SHARP), ...(e.beat ? { beat: e.beat * k } : {}), ...(e.middle ? { middle: e.middle * k } : {}) };
}
/** The picture of a piece at u, 0 to 1. `ink`: the colours of a visit. */
export function picture(theme: Theme, p: Piece, u: number, look: Look, ink: Ink): Frame {
  const m = Math.min(look.w, look.h), s = theme.scenes[p.visit.scene], t = look.t ?? 0, flow = p.kind === 'loop' ? u * s.beats : p.back ? -u * p.back : (p.since ?? 0) + (p.kind === 'in' ? u - 1 : u) * p.beats, life = lifeOf(p.visit, t), /* what a person has asked for is seen at once: such a door leaves fast */ to = p.kind === 'loop' ? 0 : p.kind === 'out' ? p.brisk ? 1 - (1 - u) ** 1.9 : u : 1 - u, own = inks(p, u, t, ink), ears = theme.paint ? look.ears : pulse(look.ears, flow, life, to, look.long);
  const c: Ctx = { ink: theme.light ? [own[0], lamp(own[1], own[0]), lamp(own[2], own[0])] : own, w: look.w / m, h: look.h / m, density: look.density, size: look.size, ears: theme.light ? calmer({ ...look, ears }, inked(own[0])) : ears, v: p.visit.v, flow, trail: look.trail ?? 0, life, then: p.clock === undefined ? life : lifeOf(p.visit, p.clock), round: p.turn ?? 0, since: p.since ?? 0, ...(look.run ? { run: look.run } : {}) };
  if (p.kind === 'loop') return s.loop(u, c); return s.doors[p.door!]!(p.door === 'cover' || p.door === 'clear' ? 1 - (1 - to) ** (theme.light ? SOFT : HASTE) : to, c);
}
/** `far`: how far the colours go over the minutes, 0 to 1 (tint.ts). */
export const inkOf = (theme: Theme, palette: number, far = 0): Ink => { const own = new Map<number, Rgb>(); return (l, t) => l.map(slot => { if (far > 0) return tint(theme, palette, slot, t, far); let c = own.get(slot); if (!c) own.set(slot, c = rgb(colour(theme, palette, slot))); return c; }) as Triple; };

const LONG = 4096;
/** A film of about so many beats, from a place of the walk or from the home of a visit. `closed`: its end is its beginning, to the pixel; it is as many beats long as that needs. In it the scene lives on, turns round without a stop, and comes back to the age that it had. */
export function film(theme: Theme, rules: Rules, from: Visit | Place, beats: number, closed: boolean): { beats: number; start(): Walk } {
  if (!closed) return { beats, start: () => new Walk(theme, () => rules, from) };
  // a closed one begins in a scene and not in a change: there it begins as soon as the scene stands
  const place: Place = 'row' in from ? from : { row: [{ kind: 'loop', visit: from, beats: theme.scenes[from.scene].beats }], at: 0, step: 0, round: 0 }, loop = place.row.at(-1)!, visit = loop.visit, one = loop.beats, at = place.row.length > 1 ? 0 : place.at, seat: Place = { ...place, row: [loop], at, step: 0, round: 0, stood: 0 }; delete seat.past;
  const start = (after: number, evolve: number, whole = 0) => { const steady: Rules = { ...rules, evolve, wander: false }, w = new Walk(theme, () => steady, seat); w.home = { after, visit, ...(whole ? { whole, t: w.t, first: w.piece } : {}) }; return w; };
  /** The length when a walk goes home after so many beats, and if it has been to other scenes. A walk that has not left its first scene by then ends there. `w`: one that has come close to that moment. */
  const long = (w: Walk, after: number): [number, boolean] => { w.home = { after, visit }; for (let n = 0; n < LONG; n++) { w.go(1); if (Math.abs(w.at - at) < 1e-6 && w.piece.kind === 'loop' && w.piece.visit === visit && (w.step > 0 ? w.total >= after : w.total >= after - 1e-6)) return [w.total, w.step > 0]; } return [Infinity, false]; };
  // the nearest length wins. A scene stays for minutes, so a short film has one; it may go to others when its own Evolve does
  let best = [one, rules.evolve], end = Infinity, cost = Infinity; const paces = rules.evolve > 0 ? [rules.evolve, 0] : [0];
  for (const e of new Set(paces)) { /* until it goes home each of them goes the same way: that is walked once */ const way = start(Infinity, e); for (let after = one; after <= Math.max(beats, one); after += 4) { while (way.total + 1 < after - 1e-3) way.go(1); const [l, went] = long(way.fork(), after), k = Math.abs(l - beats) + (e < rules.evolve ? .5 : 0) - (went ? 8 : 0); if (k < cost) { cost = k; end = l; best = [after, e]; } } } return { beats: end, start: () => start(best[0], best[1], end) };
}

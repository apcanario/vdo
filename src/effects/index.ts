// The effects of film that lie over a finished picture, whatever theme has drawn it. This file says how each stands at a moment: a pure function of
// the seed, the time and the sound. What it looks like is in shader.ts, how it gets onto the picture in pass.ts.
import { chance } from '../engine/chance.ts';
import type { Ears, Over } from '../engine/types.ts';

export const EFFECTS = [
  { id: 'grain', name: 'Grain', does: 'Fine grain, new in each picture' },
  { id: 'glitch', name: 'Glitch', does: 'Now and then parts slip and the colours split, also with a beat' },
  { id: 'bokeh', name: 'Bokeh', does: 'Soft discs of light, in the colours that lie under them' },
  { id: 'film', name: 'Old film', does: 'Dust, scratches, a gate, and a picture that jumps' },
  { id: 'tape', name: 'Tape', does: 'Lines, colours that run, and a band that has lost its track' },
  { id: 'print', name: 'Print', does: 'Three inks that do not quite meet, on paper' },
  { id: 'glow', name: 'Glow', does: 'Light runs over the edges' },
] as const;
export type Effect = typeof EFFECTS[number]['id'];
/** The strength of each, 0 to 1. What is not there is 0. */
export type Strengths = Partial<Record<Effect, number>>;
/** `t`: seconds of the film. `loop`: its length when it closes, so that its effects close too; else 0. `kick`: how much of the sound reaches them, 0 to 1. */
export interface Clock { seed: number; t: number; loop: number; kick: number }

/** vec4 of numbers. 0: where the grain lies, new 24 times and 8 times a second  1: grain, nothing, glow, bokeh  2: glitch: strength, split of the colours, how hard it hits, seed
 *  3: film: moved to the side and up, light, strength  4: two scratches: where, how strong  5: tape: strength, where the band is, how strong it is, a slow sway
 *  6 and 7: print: strength, where red and blue lie; turn, where the paper lies  8 to 13: dust: where, how large (a hair: less than 0), its turn
 *  14: bokeh: its phase, how large, seed  15 and on: parts that slip, two for each: middle, half its size; moved by, what is done to it */
export const DUST = 6, SLIPS = 16, /** The two rows of Play (src/play/mix.ts): the picture turned and nearer, streaks, the negative. */ HAND = 15 + SLIPS * 2, SIZE = HAND + 2;
const TAU = Math.PI * 2, ease = (x: number) => x * x * (3 - 2 * x), clip = (x: number) => Math.max(0, Math.min(1, x));
/** Two swells of a sound are at least .6 s apart (ear.ts). Without a sound a glitch has a place of so many seconds, and at most one in each. */ const SLOT = .75;

export function over(k: Strengths, c: Clock, ears: Ears, w: number, h: number): Over | undefined {
  const on = EFFECTS.map(e => e.id).filter(id => (k[id] ?? 0) > 0); if (!on.length) return undefined;
  const m = Math.min(w, h), W = w / m, H = h / m, n = new Float32Array(SIZE * 4), at = (i: number, ...v: number[]) => n.set(v, i * 4), luck = (...a: number[]) => chance(c.seed, 4711, ...a), side = (...a: number[]) => luck(...a) * 2 - 1, much = (id: Effect) => clip(k[id] ?? 0);
  /** The place in a row of moments, `rate` of them in a second. In a film that closes the row does so too. */
  const place = (rate: number): [i: number, part: number, next: number] => { const all = c.loop > 0 ? Math.max(1, Math.round(c.loop * rate)) : 0, x = all ? c.t / c.loop * all : c.t * rate, i = Math.floor(x + 1e-6), of = (j: number) => all ? ((j % all) + all) % all : j; return [of(i), clip(x - i), of(i + 1)]; };
  /** A number from -1 to 1 that wanders. */ const wander = (id: number, rate: number) => { const [i, p, j] = place(rate), a = side(id, i), b = side(id, j); return a + (b - a) * ease(p); };
  const beat = (ears.beat ?? 0) * c.kick, age = ears.age ?? 9, high = ears.high * c.kick, blow = beat * Math.exp(-age * 7), [frame] = place(24), [sheet] = place(8);
  at(0, luck(1, frame), luck(2, frame), luck(3, sheet), luck(4, sheet)); /* Glow makes each change of light larger: above half strength, and beside Bokeh or Glitch, a blow would be a flash, so there it gives way */ at(1, much('grain'), 0, much('glow') * (1 - Math.max(0, much('glow') * 2 - 1) * (.55 * clip(ears.bass) + .3 * much('glitch'))) * (1 - .5 * much('bokeh') * (1 + .8 * clip(ears.bass))), much('bokeh'));

  if (much('glitch')) {
    const g = much('glitch'), [slot, part] = place(1 / SLOT), sec = part * SLOT, from = .12 * luck(10, slot), long = .14 + .50 * g * (.4 + .6 * luck(11, slot)), own = beat < .1 && luck(12, slot) < .35 + .6 * g && sec >= from && sec < from + long ? .6 + .4 * luck(13, slot) : 0, heard = beat > .12 && age < .10 + .22 * g ? .35 + .65 * beat : 0, hit = Math.max(own, heard), [step] = place(10);
    at(2, g, g * (.0006 + .010 * Math.max(0, g - .6) + .034 * hit * (.5 + .5 * luck(16, step)) + .007 * high), hit * g, luck(14, step));
    const parts = g < .04 ? 0 : hit ? 2 + Math.round((SLIPS - 2) * g * hit) : luck(15, sheet) < g * .6 - .1 ? 1 + Math.round(g * 2 * luck(17, sheet)) : 0;
    // with a beat the scene swells by itself at the same moment, so they go less far then: both together would be a flash
    // many thin ones, one to the left and the next to the right: a hard hit, and the light stays spread over the picture as it was
    for (let i = 0; i < parts; i++) { const q = 20 + i, wide = luck(q, step, 1) < .6, y = luck(q, step, 2) * H, hh = (wide ? .006 + .034 * luck(q, step, 3) ** 2 : .02 + .045 * luck(q, step, 3)) * (.5 + .5 * g), hw = wide ? W : .05 + .22 * luck(q, step, 4), kind = luck(q, step, 5);
      at(15 + i * 2, wide ? W / 2 : luck(q, step, 6) * W, y, hw, hh); at(16 + i * 2, (i % 2 ? 1 : -1) * (.25 + .75 * luck(q, step, 7)) * (heard ? .13 : .24) * g ** .7 * (hit || .35), kind > .8 ? side(q, step, 8) * .2 * g : 0, kind < .6 ? 0 : kind < .7 ? 1 : 2, luck(q, step, 9) * W); }
  }
  if (much('film')) {
    const f = much('film'), [slot, part] = place(1 / 2.6), jump = luck(40, slot) < .55 * f && part * 2.6 < .13 ? (.05 + .10 * luck(41, slot)) * (luck(42, slot) < .5 ? -1 : 1) : 0, kicked = blow > .25 ? -.03 * blow : 0;
    // the light of the lamp: small and never fast, for it is the light of the whole picture
    at(3, f * (.0022 * side(43, frame) + .003 * wander(44, 1.1)), f * (.0030 * side(45, frame) + .003 * wander(46, .8) + jump + kicked), 1 - f * (.03 + .022 * wander(47, 3) + .008 * side(48, frame)), f);
    for (let i = 0; i < 2; i++) { const [s, p] = place(1 / (1.7 + i)); n[16 + i * 2] = W * (.08 + .84 * luck(50 + i, s)) + .008 * wander(52 + i, 2); n[17 + i * 2] = luck(54 + i, s) < .25 + .55 * f ? f * Math.sin(Math.PI * p) ** .4 * (.45 + .55 * luck(56 + i, frame)) : 0; }
    for (let i = 0; i < DUST; i++) { const hair = i === 0, there = luck(60 + i, hair ? sheet : frame) < (hair ? .25 : .12 + .5 * f), z = hair ? sheet : frame; if (there) at(8 + i, luck(70 + i, z) * W, luck(80 + i, z) * H, (hair ? -1 : 1) * (hair ? .03 + .05 * luck(90, z) : .003 + .011 * luck(90 + i, z) ** 3) * (.6 + .4 * f), luck(100 + i, z) * TAU); }
  }
  if (much('tape')) { const [, p] = place(1 / 7.5), lost = clip(.55 + .6 * wander(110, .5)); at(5, much('tape'), p * (H + .5) - .25, clip(lost + blow), .0025 * wander(111, 1.4) + .010 * blow); }
  if (much('print')) { const p = much('print'), far = p * (.0050 + .005 * blow), a = wander(120, .35) * 1.5 + side(121, sheet) * .25 + TAU * luck(122), b = a + 2.2 + .5 * wander(123, .3); at(6, p, 0, Math.cos(a) * far, Math.sin(a) * far); at(7, Math.cos(b) * far, Math.sin(b) * far, p * .0035 * wander(124, .3), luck(125)); }
  if (much('bokeh')) { const all = c.loop > 0 ? Math.max(1, Math.round(c.loop / 14)) / c.loop : 1 / 14; at(14, (c.t * all % 1) * TAU, 1 + .16 * high + .12 * blow, luck(130), clip(.8 + .5 * high)); }
  return { on: on.join(), numbers: n };
}

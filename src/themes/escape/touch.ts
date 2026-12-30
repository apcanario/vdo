// How a drawing answers a hand: the lines are drawn along by the finger, come nearer under it and turn round it, to the right one way and to the left the other. Higher up everything comes nearer.
import type { Answer } from '../../engine/types.ts';
import { behind } from '../../engine/feel.ts';
import { pack } from '../../play/hand.ts';
const mix = (a: number, b: number, k: number) => Math.max(0, Math.min(1, a + (b - a) * k));
export const ANSWER: Answer = {
  shade: behind('p=(q-res*.5)/px,was=p;'),
  look: (l, t) => ({ density: l.density, size: mix(l.size, .25 + .6 * (t.y / t.h * .5 + .5), t.k), trail: l.trail }),
  hand: (f, t) => { f.hand = pack(t, .28, (t.x < 0 ? -1 : 1) * (.9 + 1.5 * Math.min(1, t.held / 4)), .36); return f; },
};

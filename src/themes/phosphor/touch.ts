// How the light answers a hand: the finger is where the eye flies to, and light goes round it. Up: larger; to the right: more of it. The echo gets longer.
import type { Answer } from '../../engine/types.ts';
import { pack } from '../../play/hand.ts';
import { LAST } from './feel.ts';
import { HAND } from './shader.ts';
const mix = (a: number, b: number, k: number) => Math.max(0, Math.min(1, a + (b - a) * k));
export const ANSWER: Answer = {
  look: (l, t) => ({ density: mix(l.density, .3 + .6 * (t.x / t.w * .5 + .5), t.k), size: mix(l.size, .25 + .65 * (t.y / t.h * .5 + .5), t.k), trail: mix(l.trail, .85, Math.max(0, t.k)) }),
  hand: (f, t) => { f.layers[0].numbers.set(pack({ ...t, way: t.way.slice(-LAST) }, .35, 1.1 + 1.4 * Math.min(1, t.held / 4), .34), HAND * 4); return f; },
};

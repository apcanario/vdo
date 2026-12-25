// How the flat forms answer a hand: the sheet swells under the finger and is pulled along like cloth. To the right: more forms; up: heavier ones.
import type { Answer } from '../../engine/types.ts';
import { behind } from '../../engine/feel.ts';
import { pack } from '../../play/hand.ts';
const mix = (a: number, b: number, k: number) => Math.max(0, Math.min(1, a + (b - a) * k));
export const ANSWER: Answer = {
  shade: behind('vec2 p=(gl_FragCoord.xy-corner-res*.5)/px;'),
  look: (l, t) => ({ density: mix(l.density, .22 + .56 * (t.x / t.w * .5 + .5), t.k), size: mix(l.size, .2 + .65 * (t.y / t.h * .5 + .5), t.k), trail: l.trail }),
  hand: (f, t) => { f.hand = pack(t, .66, 0, .3); return f; },
};

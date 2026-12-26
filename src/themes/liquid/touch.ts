// How the water answers a hand: it is drawn along by the finger and turns round it, and ink drops from the finger, one more ring for each beat that it stays.
import type { Answer } from '../../engine/types.ts';
import { behind } from '../../engine/feel.ts';
import { pack } from '../../play/hand.ts';
import { ACTS, HEAD, HILLS } from './shader.ts';
const mix = (a: number, b: number, k: number) => Math.max(0, Math.min(1, a + (b - a) * k)), RINGS = 5, /** Drops that stay behind in the water. */ WAKE = 10;
export const ANSWER: Answer = {
  shade: behind('vec2 p=(gl_FragCoord.xy-corner-res*.5)/px;'),
  look: (l, t) => ({ density: l.density, size: mix(l.size, .15 + .8 * (t.y / t.h * .5 + .5), t.k), trail: l.trail }),
  hand: (f, t) => {
    // to the right it turns one way, to the left the other
    f.hand = pack(t, 0, (t.x < 0 ? -1 : 1) * (1.2 + 1.8 * Math.min(1, t.held / 4)) * (.35 + .65 * Math.min(1, Math.abs(t.x / t.w) * 1.6)), .34);
    const d = f.layers[0].numbers, at = (i: number) => (HEAD + HILLS + i * 2) * 4, wake = t.way.filter(w => w.mark > .03).slice(-WAKE), n = Math.min(RINGS, 1 + Math.floor(t.held)), much = Math.max(0, t.k), size = .6 + .8 * (t.y / t.h * .5 + .5);
    let have = d[0]; const over = have + n + wake.length - ACTS; if (over > 0) { d.copyWithin(at(0), at(over), at(have)); have -= over; }
    wake.forEach((w, i) => d.set([w.x, w.y, .036 * size * Math.sqrt(w.mark), 0, 0, 0, 0, i % 2 ? 1 : 2], at(have + i))); have += wake.length;
    // each new drop pushes the ones before it outwards; the newest is still falling
    for (let i = 0; i < n; i++) { const young = i === n - 1 && n < RINGS ? Math.min(1, (t.held - i) * 1.6 + (i ? 0 : .45)) : 1; d.set([t.x, t.y, (i ? .062 : .085) * size * Math.sqrt(Math.max(0, young) * much), 0, 0, 0, 0, i % 2 ? 0 : i % 4 ? 1 : 2], at(have + i)); }
    d[0] = have + n; return f;
  },
};

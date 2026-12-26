// How the slabs answer a hand: it is a weight that comes down between them. They are shoved away, lean over and go under it, and a drag takes them along.
// To the side: the whole picture leans; up: heavier slabs.
import type { Answer } from '../../engine/types.ts';
import { MOST } from './slab.ts';
const mix = (a: number, b: number, k: number) => Math.max(0, Math.min(1, a + (b - a) * k));
export const ANSWER: Answer = {
  look: (l, t) => ({ density: l.density, size: mix(l.size, .2 + .65 * (t.y / t.h * .5 + .5), t.k), trail: l.trail }),
  hand: (f, t) => {
    const { table, numbers } = f.layers[0], at = (i: number, k: number) => (k >> 3) * MOST * 8 + i * 8 + (k & 7);
    for (let i = 0; i < MOST; i++) {
      const X = at(i, 0), z = Math.max(.2, table[X + 2]); let x = table[X] / z, y = table[X + 1] / z; const dx = x - t.x, dy = y - t.y, d = Math.hypot(dx, dy), e = Math.exp(-d * d * 3.2) * t.k, k = .34 * e / (d + .12); let mx = dx * k, my = dy * k;
      for (const w of t.way) { const p = Math.exp(-((x - w.x) ** 2 + (y - w.y) ** 2) * 5) * 1.5; mx += w.dx * p; my += w.dy * p; }
      // it turns away from the hand, the more so the farther off its middle the hand comes down; so does a drag past it
      const a = (dx * my - dy * mx) * 3 + e * .55 * Math.sin(i * 2.4 + 1), c = Math.cos(a), s = Math.sin(a), q = 1 - .22 * e; x += mx; y += my; table[X] = x * z; table[X + 1] = y * z;
      for (const o of [3, 6]) { const u = table[at(i, o)], v = table[at(i, o + 1)]; table[at(i, o)] = (u * c - v * s) * q; table[at(i, o + 1)] = (u * s + v * c) * q; }
    }
    // where it went stand stamped blocks, in slabs that this scene does not use: the accent, and each third one the ink
    const free = Array.from({ length: MOST }, (_, i) => i).filter(i => Math.hypot(table[at(i, 3)], table[at(i, 4)], table[at(i, 5)]) < 1e-5 || Math.hypot(table[at(i, 6)], table[at(i, 7)], table[at(i, 8)]) < 1e-5);
    t.way.filter(w => w.mark > .03).slice(-free.length || MOST).forEach((w, n, l) => { const i = free[free.length - l.length + n]; if (i === undefined) return; const s = .075 * Math.min(1, w.mark * 1.6), a = Math.atan2(w.dy, w.dx + 1e-9), c = Math.cos(a) * s, d = Math.sin(a) * s, o = [w.x, w.y, 1, c, d, 0, -d * .6, c * .6, 0, 0, 0, 0, 0, 1, 0, n % 3 ? 2 : 1, 1, 0, .06, 0, 0, 0, 0, 0]; o.forEach((v, k) => { table[at(i, k)] = v; }); });
    numbers[4] += .10 * t.x / t.w * t.k; numbers[5] += .06 * t.y / t.h * t.k; numbers[6] -= .10 * t.x / t.w * t.k; numbers[7] *= 1 + .10 * t.k; return f;
  },
};

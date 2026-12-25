// Scenes of Brutalist that have a relative in another theme: Sound bars of Phosphor and Waves of Swiss. Here each is made of weight: a column is
// driven up and its cap falls after it, a wave is a row of walls that go up and down in steps. They wait behind the switch in ../similars.ts.
import type { Entry, Scene } from '../../engine/types.ts';
import { among, energy, tide, wave } from '../../engine/life.ts';
import { eye, fresh, jolt, luck, make, skin } from './scenes.ts';
import { accent, bare, clamp, count, from, hatched, mix, MOST, part, slab, slam, weight, type Look, type Slab } from './slab.ts';

const TAU = Math.PI * 2, { sin, min, max, floor, abs } = Math;

// ---- Bars: heavy columns with a cap. A column drops, its cap stands in the air and falls on it ----
const Bars = make({
  id: 'bars', name: 'Sound bars', beats: 8, states: ['lines', 'dots'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, L = c.life, e = energy(L), E = eye(c, [0, 0, 1, 1, 2, 3], 43, [1.02, 1.2]), n = count(c, 4.7 * max(1, c.w * .8), 3, 9), gap = mix(.012, .05, tide(L, 59, .4)) * weight(c, -.4), { bass, middle = 0, high } = c.ears, hard = mix(.45, 1, energy(c.then)), i = min(3, floor(b / 2)), slabs: Slab[] = [], thick = .075 * weight(c, .8) * mix(.8, 1.7, tide(L, 71)), cuts = min(3, floor(MOST / n) - 2);
    // it stands on the floor, hangs from the ceiling, or grows from the middle to both sides
    const axis = among(L, [0, 0, .5, 1, .5], 53, 5), raw = Array.from({ length: n }, (_, k) => .5 + 1.3 * luck(c, k, 1) ** 1.5 * (1 + .85 * wave(L, 31 + 5 * k, luck(c, k, 2)))), all = raw.reduce((a, v) => a + v, 0), room = E.wide + .06 - gap * (n - 1), red = floor(luck(c, 3) * n); let x = -(E.wide + .06) / 2;
    const level = (k: number, j: number) => { const q = k % 4, own = q ? fresh(c, j, q) : luck(c, j, 4); return clamp(mix(.45, .12 + .88 * own, hard) + .12 * wave(L, 23 + 3 * j, luck(c, j, 5)), .2, .92); };
    for (let j = 0; j < n; j++) {
      const w = raw[j] / all * room, X = x + w / 2, lag = .45 * luck(c, j, 6), at = j / max(1, n - 1), heard = bass * max(0, 1 - 2 * at) + middle * max(0, 1 - abs(2 * at - 1)) + high * max(0, 2 * at - 1), a = level(i, j), z = level(i + 1, j), t = b - i * 2, now = mix(a, z, slam(part(t, .1 + lag, 1.35 + lag))), fall = z < a ? mix(a, z, slam(part(t, .55 + lag, 1.98), 2.4)) : now; x += w + gap;
      const size = (v: number) => min(.94, v + .3 * heard) * E.high * .94, body = size(now), cap = max(body, size(fall)) + gap, base = mix(-E.high / 2 - .03, E.high / 2 + .03, axis), low = base - body * axis, top = base + body * (1 - axis), look: Look = j === red ? accent(c) : skin(c, j, .6), open = clamp(tide(L, 47, luck(c, j, 7)) * 1.6 - .5) * gap * abs(1 - 2 * min(1, axis));
      slabs.push(from(x - w - gap, low, x - gap, top, look)); for (let k = 1; k < cuts; k++) slabs.push(slab(X, mix(low, top, k / cuts), w + .01, open, { tone: 0 }));
      const face: Look = j === red ? {} : bare(c) ? {} : luck(c, j, 8) < .4 ? { tone: 2 } : {}; slabs.push(slab(X, base + cap * (1 - axis) + thick / 2, w, thick, face), slab(X, base - cap * axis - thick / 2, w, thick, face));
    }
    return { slabs, camera: E.on(jolt(b, [1.1, 3.1, 5.1, 7.1], .002, .016 * hard * (.4 + .6 * e))) };
  },
});

// ---- Swell: walls that stand one behind the other, as the waves on an old stage. The top of each is a wave in steps, and it goes on by jerks ----
const Swell = make({
  id: 'swell', name: 'Waves', beats: 8, states: ['dots', 'lines'], order: (s, _, c) => part(-s.at[1], -c.h / 2, c.h / 2),
  at(u, c) {
    const b = u * 8, L = c.life, e = energy(L), E = eye(c, [0, 0, 0, 1, 1, 0, 3], 47, [1.02, 1.22], { lean: .1 }), rows = 6, cols = min(floor(MOST / rows), count(c, 8 * max(1, c.w * .8), 3, 8)), wide = E.wide * 1.1, W = wide / cols, gap = W * .5 * clamp(tide(L, 59, .5) * 1.7 - .8) * 2 ** ((.5 - c.size) * 1.2), pace = E.high / (rows - 2.1), on = L / 17, k0 = floor(on), slabs: Slab[] = [];
    // four jerks bring each wave on by its own length: then it stands as before. A wall goes the other way than the one behind it
    const i = min(3, floor(b / 2)), high = pace * mix(.45, 1.15, e) * weight(c, .5) * (1 + .28 * c.ears.bass) * mix(.75, 1.15, tide(L, 37)), long = among(L, [7, 5, 8, 6], 61, 15), steps = 4;
    for (let r = 0; r < rows; r++) {
      const id = k0 - r, own = luck(c, id, 1), side = id % 2 ? 1 : -1, lag = .3 * luck(c, id, 2), go = (i + slam(part(b - i * 2, .1 + lag, 1.6 + lag), 2.4)) / steps + L / (53 + 20 * own), y = E.high / 2 + pace * .75 - (r + on - k0) * pace + (c.ears.middle ?? 0) * .12 * pace * side, q = ((id % 4) + 4) % 4;
      const look: Look = q === 0 ? {} : q === 1 ? { tone: 0 } : q === 2 ? accent(c, {}, hatched(.35, .07, Math.PI / 2)) : hatched(mix(.35, .75, tide(L, 43, own)), mix(.05, .1, own), own < .5 ? 0 : Math.PI / 4);
      for (let k = 0; k < cols; k++) { const v = sin(TAU * (side * go - k / long + own * .35)), top = y + high * .5 * (1.15 * v + .1 * sin(TAU * (k * .37 + own * 5))), low = -E.high * .75 - pace; slabs.push(from((k - cols / 2) * W + gap / 2 - .005, min(low, top - .1), (k + 1 - cols / 2) * W - gap / 2 + .005, top, look)); }
    }
    return { slabs, camera: E.on(jolt(b, [1.1, 3.1, 5.1, 7.1], .012, .008)) };
  },
});

export const MORE: Scene[] = [Bars, Swell];
export const MORE_ENTRIES: Entry[] = [
  { scene: 'bars', seed: 82, palette: 'hazard', inks: 2, speed: 58, density: 50, size: 50, pool: ['bars', 'press', 'topple', 'swell'] },
  { scene: 'swell', seed: 98, palette: 'oxide', inks: 2, speed: 52, density: 50, size: 50, pool: ['swell', 'towers', 'crush', 'bars'] },
];

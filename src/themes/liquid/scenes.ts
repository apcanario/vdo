// The scenes: each is the field at a moment of its loop. All is slow and heavy as oil, and nothing in it has a corner.
import type { Ctx, Door, Scene } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { among, energy, tide, wave } from '../../engine/life.ts';
import { clamp, count, flow, frame, loud, mix, scale, soft, still, turn as TAU, type Drop, type Field } from './field.ts';

const { sin, cos, max, min, floor, abs, round } = Math;
const luck = (c: Ctx, ...at: number[]) => chance(1 + floor(c.v[1] * 900), ...at);
interface Made { id: string; name: string; beats: number; states: Door[]; /** a: the round of the loop, 0 to 2 pi. Outside of it, in a door, it goes on. */ at(a: number, c: Ctx): Field }
const SILENT = { bass: 0, high: 0 };
const make = (m: Made): Scene => ({
  id: m.id, name: m.name, beats: m.beats, loop: (u, c) => frame(c, loud(c, m.at((u >= 1 ? 0 : u) * TAU, c), 1)),
  doors: Object.fromEntries((['cover', 'clear', ...m.states] as Door[]).map(d => [d, (e: number, c: Ctx) => frame(c, flow(c, loud(c, m.at(c.flow / m.beats * TAU, c), 1 - soft(clamp(e))), m.at((c.since ?? 0) / m.beats * TAU, { ...c, life: c.then, ears: SILENT }), d, e))])),
});
/** From side to side, and it rests at both ends. */
const rest = (a: number) => { const s = sin(a); return s * (1.5 - .5 * s * s); };

// ---- Lava: bodies that rise from a pool, melt together, and sink ----
const Lava = make({
  id: 'lava', name: 'Lava', beats: 12, states: ['one', 'dots'],
  at(a, c) {
    // one large body never leaves the middle; the others are of every size, and no two of them go together
    const n = count(c, 6 * max(1, c.w * .8), 3, 18), drops: Drop[] = [{ x: .1 * c.w * sin(a + luck(c, 0) * TAU), y: .13 * c.h * sin(a + luck(c, 1) * TAU), r: min(.34, max(.13, .19 * scale(c))), tall: 1.1 + .15 * sin(a * 2), hue: .45 }];
    for (let i = 0; i < n; i++) { const p = (i * .618 + luck(c, 2)) * TAU, r = max(.06, mix(.055, .2, luck(c, i, 2) ** 2) * scale(c)), y = rest(a + p) * (c.h / 2 + .03), fast = abs(cos(a + p)) * (1 - abs(sin(a + p)) ** 4); drops.push({ x: ((i * .382 + luck(c, 3)) % 1 - .5) * c.w * .92 + .05 * sin(a + p * 3), y, r, tall: 1 + .8 * fast, hue: .1 + .8 * (y / c.h + .5) }); }
    return { drops, skin: still(c, { low: -c.h * .42, top: c.h * .46, thick: .08, warp: .025, fine: 3.2, round: a, depth: .45, rise: .5, gloss: c.ink[1].join() === c.ink[2].join() ? .75 : .4 }) };
  },
});

// ---- Drip: a heavy ceiling that lets go of drops ----
const Drip = make({
  id: 'drip', name: 'Drip', beats: 8, states: ['dots', 'one'],
  at(a, c) {
    const n = count(c, 3 * max(1, c.w * .8), 2, 5), drops: Drop[] = [], top = c.h * .3; for (let i = 0; i < n; i++) {
      const x = ((i + .5) / n - .5) * c.w * .94 + (luck(c, i, 1) - .5) * .06, q = ((a / TAU + luck(c, i, 2)) % 1 + 1) % 1, r = mix(.075, .15, luck(c, i, 3)) * scale(c), hang = min(1, q / .55), fall = max(0, (q - .55) / .45), y = top - .02 - hang ** 2 * .24 - fall ** 2 * (c.h * .95), grow = clamp(q / .16);
      // the drop, the thread that holds it, and the hump that stays
      drops.push({ x, y, r: r * grow * (fall > .8 ? clamp((1 - fall) / .2) : 1), tall: 1 + .55 * hang * (1 - clamp(fall * 3)) + .35 * fall }, { x, y: mix(mix(top, y, .45), y, soft(clamp(fall * 2.4))), r: r * .55 * hang * (1 - .5 * clamp(fall * 2.4)), tall: 1 + 2.4 * hang * (1 - clamp(fall * 2.4)), hidden: true }, { x, y: top + .01, r: r * (1.15 - .4 * hang * (1 - fall)), tall: .8 });
    }
    return { drops, skin: still(c, { low: -c.h * .4, top, thick: .085, warp: .014, fine: 5, round: a, depth: .3, gloss: .6, rise: .35 }) };
  },
});

// ---- Ink: a cloud that falls through water ----
const Ink = make({
  id: 'ink', name: 'Ink', beats: 16, states: ['one', 'dots'],
  at(a, c) {
    const n = count(c, 8, 4, 18), drops: Drop[] = []; for (let i = 0; i < n; i++) { const p = luck(c, i, 1) * TAU, k = (i + .5) / n, w = i * 2.4 + (i % 2 ? a : -a), R = .3 * Math.sqrt(k); drops.push({ x: R * c.w * cos(w), y: R * c.h * 1.15 * sin(w) + .04 * sin(a * 2 + p), r: mix(.11, .2, luck(c, i, 2)) * scale(c) * (8 / n) ** .4, hue: .3 * luck(c, i, 3) }); }
    return { drops, skin: still(c, { warp: .165, fine: mix(4.2, 5.2, c.v[0]), round: a, soft: .5, bands: 1.4, at: a / TAU, fold: 1 }) };
  },
});

// ---- Contour: the height round slow hills, as lines. The hills wander, meet and part; the lines flow, get many and few, hair-thin and heavy; the sea rises between them ----
const Contour = make({
  id: 'contour', name: 'Contour', beats: 12, states: ['one', 'dots'],
  at(a, c) {
    const L = c.life, e = energy(L), all = 7, some = mix(2.2, 6.6, e), near = mix(.82, 1.5, tide(L, 97, .55)), meet = soft(clamp(tide(L, 131, .2) * 2 - .9)), drops: Drop[] = [];
    // some hills are there and others not yet: a hill grows out of the plain
    for (let i = 0; i < all; i++) { const here = soft(clamp(some - i)), p = luck(c, i, 1), x = ((i * .382 + c.v[2]) % 1 - .5) * c.w * .95 + .22 * c.w * wave(L, 37 + 6 * i, p), y = ((i * .618 + c.v[3]) % 1 - .5) * c.h * .95 + .2 * c.h * wave(L, 47 + 5 * i, p * 2.3), w = TAU * (L / 53 + i / all); drops.push({ x: mix(x, .17 * cos(w), meet) + .012 * sin(a + p * 9), y: mix(y, .22 * sin(w), meet) + .012 * cos(a + p * 9), r: (mix(.08, .19, luck(c, i, 2)) * (1 + .35 * wave(L, 29 + 7 * i, p)) * near * here + .0005) * (1 + .1 * meet), tall: 1 + .5 * wave(L, 43 + 4 * i, p), hue: i === floor(c.v[0] * 4) ? tide(L, 41, .25) : i === 5 ? .8 : .1 * tide(L, 59) }); }
    return { drops, skin: still(c, { warp: mix(.02, .13, e) * (.6 + .4 * wave(L, 61, .1)), fine: 3 + 1.3 * wave(L, 83), round: a + TAU * L / 37, bands: among(L, [3.1, 1.9, 4.6, 2.5, 6, 3.4], 45, 14, 0, true) * 2 ** ((c.density - .5) * 1.5), at: a / TAU * 2 + L / 23, inside: clamp(mix(.12, .62, tide(L, 53, .7)) * scale(c), .08, .8), outside: clamp(mix(.07, .46, tide(L, 71, .35)) * scale(c, 1.5), .05, .7), depth: .3 + .4 * wave(L, 67), tint: .5 * tide(L, 109, .6) * e }) };
  },
});

// ---- Silk: soft bands of colour that fold ----
const Silk = make({
  id: 'silk', name: 'Silk', beats: 12, states: ['one'],
  at(a, c) { const w = c.v[0] * Math.PI * .8 + .4, g = 2.4 * 2 ** ((c.density - .5) * 1.7); return { drops: [{ x: 0, y: 0, r: 4 }], skin: still(c, { line: 1, dx: cos(w) * g, dy: sin(w) * g, place: c.v[3], warp: .17 * scale(c, .8), fine: 3, round: a, fold: 1, bands: 2, at: a / TAU }) }; },
});

// ---- Marble: rings of paint on water, drawn with a comb ----
const Marble = make({
  id: 'marble', name: 'Marble', beats: 16, states: ['one', 'dots'],
  at(a, c) {
    const drops: Drop[] = [0, 1, 2].map(i => { const p = luck(c, i, 1) * TAU; return { x: [-.2, .26, -.05][i] * c.w + .06 * sin(a + p), y: [.24, .02, -.3][i] * c.h + .06 * cos(a + p), r: [.12, .09, .14][i] * scale(c), hue: [0, 1, .35][i] }; });
    return { drops, skin: still(c, { warp: .13, fine: 4, round: a, bands: 1.2 * 2 ** ((c.density - .5) * 1.8), at: a / TAU, inside: .66, outside: .52, tint: .3 }) };
  },
});

// ---- Mercury: drops of metal that run into each other ----
const Mercury = make({
  id: 'mercury', name: 'Mercury', beats: 12, states: ['one', 'dots'],
  at(a, c) {
    const n = min(count(c, 9, 4, 20), round(11 / scale(c, 1.6))), drops: Drop[] = []; for (let i = 0; i < n; i++) { const p = luck(c, i, 1) * TAU, k = 1 + i % 2, side = i % 3 ? 1 : -1, R = mix(.08, .5, Math.sqrt((i + .3) / n)) * (1 + .28 * sin(a * k + p * 2)); drops.push({ x: R * c.w * cos(side * a + p), y: R * c.h * .94 * sin(side * a + p), r: mix(.07, .16, luck(c, i, 2) ** 1.4) * scale(c) * (i ? 1 : 1.35), hue: .1 }); }
    return { drops, skin: still(c, { warp: .012, fine: 6, round: a, depth: .15, gloss: 1.5 }) };
  },
});
export const SCENES: Scene[] = [Lava, Drip, Ink, Contour, Silk, Marble, Mercury];

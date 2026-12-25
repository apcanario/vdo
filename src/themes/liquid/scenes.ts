// The scenes: each is the field at a moment of its loop. All is slow and heavy as oil, and nothing in it has a corner.
import type { Ctx, Door, Scene } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { clamp, count, flow, frame, loud, mix, scale, soft, still, turn as TAU, type Drop, type Field } from './field.ts';

const { sin, cos, max, min, floor, abs } = Math;
const luck = (c: Ctx, ...at: number[]) => chance(1 + floor(c.v[1] * 900), ...at);
interface Made { id: string; name: string; beats: number; states: Door[]; /** a: the round of the loop, 0 to 2 pi. Outside of it, in a door, it goes on. */ at(a: number, c: Ctx): Field }
const SILENT = { bass: 0, high: 0 };
const make = (m: Made): Scene => ({
  id: m.id, name: m.name, beats: m.beats, loop: (u, c) => frame(c, loud(c, m.at((u >= 1 ? 0 : u) * TAU, c), 1)),
  doors: Object.fromEntries((['cover', 'clear', ...m.states] as Door[]).map(d => [d, (e: number, c: Ctx) => frame(c, flow(c, loud(c, m.at(c.flow / m.beats * TAU, c), 1 - soft(clamp(e))), m.at(0, { ...c, ears: SILENT }), d, e))])),
});
/** From side to side, and it rests at both ends. */
const rest = (a: number) => { const s = sin(a); return s * (1.5 - .5 * s * s); };

// ---- Lava: bodies that rise from a pool, melt together, and sink ----
const Lava = make({
  id: 'lava', name: 'Lava', beats: 12, states: ['one', 'dots', 'lines'],
  at(a, c) {
    const n = count(c, 7 * max(1, c.w * .8), 3, 20), drops: Drop[] = []; for (let i = 0; i < n; i++) { const p = luck(c, i, 1) * TAU, r = mix(.085, .19, luck(c, i, 2) ** 1.5) * scale(c), k = i % 3 === 2 ? 2 : 1, y = rest(a * k + p) * (c.h / 2 + .02), fast = abs(cos(a * k + p)) * (1 - abs(sin(a * k + p)) ** 4); drops.push({ x: ((i + .5) / n - .5) * c.w * .86 + .05 * sin(a + p * 3), y, r, tall: 1 + .7 * fast, hue: .15 + .7 * (y / c.h + .5) }); }
    return { drops, skin: still(c, { low: -c.h * .43, top: c.h * .47, thick: .12, warp: .02, fine: 3.2, round: a, depth: .5, rise: .5, gloss: .12, soft: .004 }) };
  },
});

// ---- Drip: a heavy ceiling that lets go of drops ----
const Drip = make({
  id: 'drip', name: 'Drip', beats: 8, states: ['dots', 'lines'],
  at(a, c) {
    const n = count(c, 3 * max(1, c.w * .8), 2, 8), drops: Drop[] = [], top = c.h * .3; for (let i = 0; i < n; i++) {
      const x = ((i + .5) / n - .5) * c.w * .94 + (luck(c, i, 1) - .5) * .06, q = ((a / TAU + luck(c, i, 2)) % 1 + 1) % 1, r = mix(.075, .15, luck(c, i, 3)) * scale(c), hang = min(1, q / .55), fall = max(0, (q - .55) / .45), y = top - .02 - hang ** 2 * .24 - fall ** 2 * (c.h * .95), grow = clamp(q / .16);
      // the drop, the thread that holds it, and the hump that stays
      drops.push({ x, y, r: r * grow * (fall > .8 ? clamp((1 - fall) / .2) : 1), tall: 1 + .55 * hang * (1 - clamp(fall * 3)) + .35 * fall }, { x, y: mix(mix(top, y, .45), y, soft(clamp(fall * 2.4))), r: r * .55 * hang * (1 - .5 * clamp(fall * 2.4)), tall: 1 + 2.4 * hang * (1 - clamp(fall * 2.4)) }, { x, y: top + .01, r: r * (1.15 - .4 * hang * (1 - fall)), tall: .8 });
    }
    return { drops, skin: still(c, { low: -c.h * .4, top, thick: .16, warp: .014, fine: 5, round: a, depth: .25, gloss: .55, rise: .35 }) };
  },
});

// ---- Ink: a cloud that falls through water ----
const Ink = make({
  id: 'ink', name: 'Ink', beats: 16, states: ['one', 'dots'],
  at(a, c) {
    const n = count(c, 8, 4, 18), drops: Drop[] = []; for (let i = 0; i < n; i++) { const p = luck(c, i, 1) * TAU, k = (i + .5) / n, w = i * 2.4 + (i % 2 ? a : -a), R = .3 * Math.sqrt(k); drops.push({ x: R * c.w * cos(w), y: R * c.h * 1.15 * sin(w) + .04 * sin(a * 2 + p), r: mix(.11, .2, luck(c, i, 2)) * scale(c) * (8 / n) ** .4, hue: .3 * luck(c, i, 3) }); }
    return { drops, skin: still(c, { warp: .15, fine: mix(4.4, 5.6, c.v[0]), round: a, soft: .5, bands: 2.1, at: a / TAU, fold: .85 }) };
  },
});

// ---- Contour: the height round slow hills, as lines ----
const Contour = make({
  id: 'contour', name: 'Contour', beats: 12, states: ['one', 'dots'],
  at(a, c) {
    const n = 4, drops: Drop[] = []; for (let i = 0; i < n; i++) { const p = luck(c, i, 1) * TAU; drops.push({ x: (i % 2 ? .24 : -.24) * c.w + .13 * sin(a + p), y: (i / (n - 1) - .5) * c.h * .74 + .1 * cos(a + p * 2), r: mix(.1, .17, luck(c, i, 2)), hue: i === floor(c.v[0] * 4) ? 1 : .1 }); }
    return { drops, skin: still(c, { warp: .05, fine: 3, round: a, bands: 2.4 * 2 ** ((c.density - .5) * 2), at: a / TAU * 2, inside: clamp(.62 * scale(c), .2, .9), outside: clamp(.3 * scale(c, 1.6), .1, .8), depth: .3 }) };
  },
});

// ---- Silk: soft bands of colour that fold ----
const Silk = make({
  id: 'silk', name: 'Silk', beats: 12, states: ['one', 'lines'],
  at(a, c) { const w = c.v[0] * Math.PI * .8 + .4, g = 2.1 * 2 ** ((c.density - .5) * 2.2); return { drops: [{ x: 0, y: 0, r: 4 }], skin: still(c, { line: 1, dx: cos(w) * g, dy: sin(w) * g, place: c.v[3], warp: .17 * scale(c, .8), fine: 3, round: a, fold: .8, bands: 2, at: a / TAU }) }; },
});

// ---- Marble: rings of paint on water, drawn with a comb ----
const Marble = make({
  id: 'marble', name: 'Marble', beats: 16, states: ['one', 'dots'],
  at(a, c) {
    const drops: Drop[] = [0, 1, 2].map(i => { const p = luck(c, i, 1) * TAU; return { x: [-.2, .26, -.05][i] * c.w + .06 * sin(a + p), y: [.24, .02, -.3][i] * c.h + .06 * cos(a + p), r: [.12, .09, .14][i] * scale(c), hue: [0, 1, .35][i] }; });
    return { drops, skin: still(c, { warp: .15, fine: 4.6, round: a, bands: 1.35 * 2 ** ((c.density - .5) * 1.8), at: a / TAU, inside: .66, outside: .52, tint: .3 }) };
  },
});

// ---- Mercury: drops of metal that run into each other ----
const Mercury = make({
  id: 'mercury', name: 'Mercury', beats: 12, states: ['one', 'dots'],
  at(a, c) {
    const n = count(c, 9, 4, 20), drops: Drop[] = []; for (let i = 0; i < n; i++) { const p = luck(c, i, 1) * TAU, k = 1 + i % 2, side = i % 3 ? 1 : -1, R = mix(.08, .5, Math.sqrt((i + .3) / n)) * (1 + .28 * sin(a * k + p * 2)); drops.push({ x: R * c.w * cos(side * a + p), y: R * c.h * .94 * sin(side * a + p), r: mix(.07, .16, luck(c, i, 2) ** 1.4) * scale(c) * (i ? 1 : 1.35), hue: .1 }); }
    return { drops, skin: still(c, { warp: .012, fine: 6, round: a, depth: .15, gloss: 1.5 }) };
  },
});
export const SCENES: Scene[] = [Lava, Drip, Ink, Contour, Silk, Marble, Mercury];

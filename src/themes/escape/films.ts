// The eleven drawings as scenes of a film: which moment each shows, how full it is, what a sound does to it, and its doors. Pure numbers: paint.ts draws them, shader.ts lays the doors, the sound and the hand over it.
import type { Ctx, Door, Drawn, Frame, Rgb, Scene } from '../../engine/types.ts';
import { lightOf } from '../../engine/paint.ts';
import { NAMES, STILL } from './scenes/index.js';
import { SIZE } from './shader.ts';

export type Id = keyof typeof NAMES;
/** They were made in this order: the first six know the breath, the other five how thick and how close their lines are. */
const SIX: Id[] = ['tide', 'rings', 'light', 'wind', 'ink', 'drift'], FIVE: Id[] = ['wave', 'aurora', 'mountain', 'river', 'whirl'];
/** The shorter side of the frame that a drawing works in, in its own px: that of a phone, whatever the film measures. So a small picture and the saved film are the same. */ const SIDE = 390;
/** Seconds of one breath. */ const BREATH = 11;
const mix = (a: Rgb, b: Rgb, k: number) => a.map((v, i) => v + (b[i] - v) * k) as Rgb, hex = (c: Rgb) => `#${c.map(v => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join('')}`;
/** Three colours of a film as those of a drawing: the ground, four steps of the line, and the strong colour. */
const look = ([G, F, A]: Ctx['ink']) => { const far: Rgb = lightOf(G) < .3 ? [1, 1, 1] : [0, 0, 0]; return { big: hex(G), T: [hex(mix(G, F, .3)), hex(mix(G, F, .62)), hex(mix(G, mix(F, far, .1), .88)), hex(mix(F, far, .42))], sun: hex(A) }; };

function drawn(id: Id, c: Ctx): Drawn {
  const five = FIVE.includes(id), at = STILL + c.v[0] * 600, when = c.run ?? { t: c.life }, near = five ? 1 : 2.6 ** (c.size - .5), much = five ? 1 : 2.4 ** (c.density - .5), m = SIDE * much / Math.min(1, near);
  return { id, t: at + when.t, ...(when.k ? { t2: at + when.t2!, k: when.k } : {}), breath: BREATH, bass: c.ears.bass, side: m, near: Math.max(1, near) * (1 + .045 * c.ears.bass), thick: five ? 4 ** (c.size - .5) * (1 + .25 * c.ears.bass) : 1, dense: five ? 2.6 ** (c.density - .5) : 1, ...look(c.ink) };
}
/** The doors, in the order of the shader: bars in the colour of the line, bars in that of the ground, bars of both, and one disc. */
const DOORS: Door[] = ['cover', 'clear', 'lines', 'one'];
function frame(id: Id, c: Ctx, door = -1, u = 0): Frame {
  const n = new Float32Array(SIZE * 4), d = drawn(id, c), e = c.ears; n.set([0, d.near, d.thick, 0, ...c.ink[1], e.beat ?? 0, e.age ?? 9, e.middle ?? 0, e.high, c.life, d.t, d.k ?? 0, d.side, d.dense]); if (door >= 0) n[16 + door] = u;
  return { ground: c.ink[0], layers: [{ numbers: n, row: 3, cols: 1, rows: 1, table: new Float32Array(8) }], drawn: d };
}
export const SCENES: Scene[] = [...SIX, ...FIVE].map(id => ({ id, name: NAMES[id], beats: 8, loop: (_, c) => frame(id, c), doors: Object.fromEntries(DOORS.map((d, n) => [d, (u: number, c: Ctx) => frame(id, c, n, u)])) }));

// The scenes: which order the elements have, how the echo moves, and through which states it can go. What an order looks like stands in shader.ts.
import { energy, wave } from '../../engine/life.ts';
import type { Ctx, Door, Frame, Rgb, Scene } from '../../engine/types.ts';
import { KIND } from './shader.ts';

const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** In one step: so much larger, turned (radians), moved to the right and up. */
type Echo = [larger: number, turned: number, x: number, y: number];
const REST: Echo = [1.012, 0, 0, 0];
interface Made { id: keyof typeof KIND; name: string; beats: number; echo: Echo; /** Its echo is so much shorter. */ short?: number; /** It has smoke: that is drawn in the echo, so there is always a little of one. */ air?: true; /** How far its colours walk round in its life, 1: all of them. */ hues?: number; /** The share of its echo that its strokes uncover between two steps (measured: the test of the steady light). */ bare?: number; states: Door[] }
/** Three slow drives, -1 to 1, in seconds that do not divide each other: they never stand together in the same way again. */
export const slow = (c: Pick<Ctx, 'life' | 'v'>) => [wave(c.life, 61, c.v[1]), wave(c.life, 89, c.v[2]), wave(c.life, 137, c.v[3])];
/** The colours of a scene that goes through many: over four minutes and more its two lights walk round, through violet and blue to green, and back. In a state they are those of the walk. */
export function walked(c: Rgb, life: number, much: number, own: number): Rgb {
  const by = much * own * (.5 - .5 * Math.cos(life / 262 * TAU)); if (Math.abs(by) < 1e-4) return c; const top = Math.max(...c), low = Math.min(...c), d = top - low; if (d < 1e-3) return c;
  const h = (top === c[0] ? (c[1] - c[2]) / d : top === c[1] ? 2 + (c[2] - c[0]) / d : 4 + (c[0] - c[1]) / d) / 6 - by, at = (n: number) => { const k = ((h + n) % 1 + 1) % 1; return low + d * Math.max(0, Math.min(1, Math.abs(k * 6 - 3) - 1)); }, o = [at(0), at(2 / 3), at(1 / 3)], light = (x: number[]) => .2126 * x[0] + .7152 * x[1] + .0722 * x[2];
  // blue is a dark colour: it gets white until it gives nearly as much light
  const lack = Math.max(0, light(c) * .62 - light(o)) / Math.max(.2, 1 - light(o)); return o.map(x => x + (1 - x) * lack) as Rgb;
}
function numbers(m: Made, c: Ctx, state: Door | null, e: number): Frame {
  const kind = state === 'clear' ? KIND.away : KIND[(state ?? 'one') as 'one' | 'dots' | 'lines'], back = state === 'clear' ? 0 : e, [z, t, x, y] = m.echo.map((v, i) => mix(v, REST[i], back)), side = c.v[0] < .5 ? 1 : -1;
  // without sound a soft pulse of its own every four beats; at home and in a state it is nothing
  const p = ((c.flow % 4) + 4) % 4 / 4, full = energy(c.life), own = (m.air ? .3 + .5 * full : .55) * Math.sin(Math.PI * p) * (1 - Math.min(1, e * 1.6)) * (1 - .6 * Math.min(1, c.ears.beat ?? 0));
  return { ground: c.ink[0], layers: [{ row: 0, cols: 0, rows: 0, table: new Float32Array(0), numbers: new Float32Array([
    KIND[m.id], kind, e, c.v[2], c.ears.bass, c.ears.middle ?? 0, c.ears.high, c.ears.beat ?? 0, Math.min(9, c.ears.age ?? 9), c.density, c.size, c.flow, ...c.v, c.w / 2, c.h / 2, 1, m.beats,
    ...walked(c.ink[1], c.life, 1 - Math.min(1, back), m.hues ?? 0), 0, ...walked(c.ink[2], c.life, 1 - Math.min(1, back), (m.hues ?? 0) * .78), mix(Math.max(m.air ? .005 : 0, c.trail * (m.short ?? 1)), c.trail, back), z, t * side, x * side, y, own * Math.max(0, Math.cos(p * TAU / 4)), p * 2, 0, 0, c.life, full, 0, 0, ...slow(c), (m.bare ?? 0) * (1 - Math.min(1, back)) * Math.min(1, c.trail * 2)]) }] };
}
const make = (m: Made): Scene => ({ id: m.id, name: m.name, beats: m.beats, loop: (_, c) => numbers(m, c, null, 0), doors: Object.fromEntries((['clear', ...m.states] as Door[]).map(d => [d, (u: number, c: Ctx) => numbers(m, c, d, u)])) });
export const SCENES: Scene[] = ([
  { id: 'shaft', name: 'Shaft', beats: 12, echo: [1.03, .012, 0, 0], bare: .02, states: ['one', 'lines'] },
  { id: 'dunes', name: 'Dunes', beats: 16, echo: [1.012, 0, 0, .0025], states: ['lines', 'dots'] },
  { id: 'ribbon', name: 'Ribbon', beats: 8, echo: [1.016, .006, .001, 0], states: ['lines', 'one'] },
  { id: 'meter', name: 'Meter', beats: 8, echo: [1.004, 0, 0, .006], states: ['dots', 'lines'] },
  { id: 'drift', name: 'Drift', beats: 8, echo: [1.028, .008, 0, 0], states: ['dots'] },
  { id: 'script', name: 'Script', beats: 16, echo: [1, 0, 0, 0], short: .3, bare: .035, states: ['dots', 'lines'] },
  { id: 'orb', name: 'Orb', beats: 8, echo: [1.030, .016, 0, 0], bare: .05, states: ['one', 'dots'] },
  { id: 'whirl', name: 'Whirl', beats: 8, echo: [1.014, .020, 0, 0], bare: .036, states: ['one', 'dots'] },
  { id: 'cable', name: 'Cable', beats: 16, echo: [1.024, .014, 0, 0], bare: .046, states: ['one', 'lines'] },
  { id: 'passage', name: 'Passage', beats: 12, echo: [1.026, .008, 0, 0], short: .75, states: ['one', 'lines'], air: true, hues: .86 },
  { id: 'haze', name: 'Haze', beats: 12, echo: [1.004, 0, 0, 0], short: .12, states: ['dots', 'one'], air: true, hues: .5 },
  { id: 'chart', name: 'Chart', beats: 12, echo: [1.002, 0, 0, 0], short: .5, states: ['dots', 'lines'], air: true },
  { id: 'swarm', name: 'Swarm', beats: 12, echo: [1.012, .010, 0, 0], bare: .02, states: ['one', 'dots'], air: true, hues: .5 },
] as Made[]).map(make);


// The scenes: which order the elements have, how the echo moves, and through which states it can go. What an order looks like stands in shader.ts.
import type { Ctx, Door, Frame, Scene } from '../../engine/types.ts';
import { energy } from '../../engine/life.ts';
import { KIND } from './shader.ts';

const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** In one step: so much larger, turned (radians), moved to the right and up. */
type Echo = [larger: number, turned: number, x: number, y: number];
const REST: Echo = [1.012, 0, 0, 0];
interface Made { id: keyof typeof KIND; name: string; beats: number; echo: Echo; /** Its echo is so much shorter. */ short?: number; states: Door[] }
function numbers(m: Made, c: Ctx, state: Door | null, e: number): Frame {
  const kind = state === 'clear' ? KIND.away : KIND[(state ?? 'one') as 'one' | 'dots' | 'lines'], back = state === 'clear' ? 0 : e, [z, t, x, y] = m.echo.map((v, i) => mix(v, REST[i], back)), side = c.v[0] < .5 ? 1 : -1;
  // without sound a soft pulse of its own every four beats; at home and in a state it is nothing
  const p = ((c.flow % 4) + 4) % 4 / 4, full = energy(c.life), own = (.3 + .5 * full) * Math.sin(Math.PI * p) * (1 - Math.min(1, e * 1.6)) * (1 - .6 * Math.min(1, c.ears.beat ?? 0));
  return { ground: c.ink[0], layers: [{ row: 0, cols: 0, rows: 0, table: new Float32Array(0), numbers: new Float32Array([
    KIND[m.id], kind, e, c.v[2], c.ears.bass, c.ears.middle ?? 0, c.ears.high, c.ears.beat ?? 0, Math.min(9, c.ears.age ?? 9), c.density, c.size, c.flow, ...c.v, c.w / 2, c.h / 2, 1, m.beats,
    ...c.ink[1], 0, ...c.ink[2], c.trail * mix(m.short ?? 1, 1, back), z, t * side, x * side, y, own * Math.max(0, Math.cos(p * TAU / 4)), p * 2, 0, 0, c.life, full, 0, 0]) }] };
}
const make = (m: Made): Scene => ({ id: m.id, name: m.name, beats: m.beats, loop: (_, c) => numbers(m, c, null, 0), doors: Object.fromEntries((['clear', ...m.states] as Door[]).map(d => [d, (u: number, c: Ctx) => numbers(m, c, d, u)])) });
export const SCENES: Scene[] = ([
  { id: 'shaft', name: 'Shaft', beats: 12, echo: [1.03, .012, 0, 0], states: ['one', 'lines'] },
  { id: 'dunes', name: 'Dunes', beats: 16, echo: [1.012, 0, 0, .0025], states: ['lines', 'dots'] },
  { id: 'ribbon', name: 'Ribbon', beats: 8, echo: [1.016, .006, .001, 0], states: ['lines', 'one'] },
  { id: 'meter', name: 'Meter', beats: 8, echo: [1.004, 0, 0, .006], states: ['dots', 'lines'] },
  { id: 'drift', name: 'Drift', beats: 8, echo: [1.028, .008, 0, 0], states: ['dots'] },
  { id: 'script', name: 'Script', beats: 16, echo: [1, 0, 0, 0], short: .3, states: ['dots', 'lines'] },
  { id: 'orb', name: 'Orb', beats: 8, echo: [1.030, .016, 0, 0], states: ['one', 'dots'] },
  { id: 'whirl', name: 'Whirl', beats: 8, echo: [1.014, .020, 0, 0], states: ['one', 'dots'] },
  { id: 'cable', name: 'Cable', beats: 16, echo: [1.024, .014, 0, 0], states: ['one', 'lines'] },
] as Made[]).map(make);


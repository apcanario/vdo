// The scenes: which order the elements have, how the echo moves, and through which states it can go. What an order looks like stands in shader.ts.
import type { Ctx, Door, Frame, Scene } from '../../engine/types.ts';
import { KIND } from './shader.ts';

const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** In one step: so much larger, turned (radians), moved to the right and up. */
type Echo = [larger: number, turned: number, x: number, y: number];
const REST: Echo = [1.012, 0, 0, 0];
interface Made { id: keyof typeof KIND; name: string; beats: number; echo: Echo; /** Its echo is so much shorter. */ short?: number; /** It has smoke: that is drawn in the echo, so there is always a little of one. */ air?: true; states: Door[] }
/** What changes over minutes. The arc: quiet, build, peak, release, 0 to 1. And three drives, -1 to 1, that never meet again in the same way. Where no age is known all of it fits one loop. */
export function slow(m: { beats: number }, c: Pick<Ctx, 'age' | 'flow' | 'v'>): number[] {
  const a = c.age; if (a === undefined) { const u = c.flow / m.beats * TAU; return [.5 - .5 * Math.cos(u), Math.sin(u), Math.sin(u * 2), Math.sin(u + 2) - Math.sin(2)].map(n => Math.max(-1, Math.min(1, n))); }
  const long = 150 + 90 * c.v[1], p = (((a / long) % 1) + 1) % 1, up = (x: number, y: number) => { const t = Math.max(0, Math.min(1, (p - x) / (y - x))); return t * t * (3 - 2 * t); }; return [up(.08, .62) * (1 - up(.78, 1)), ...[97, 143, 211].map((n, i) => Math.sin(a / (n + 40 * c.v[i]) * TAU))];
}
function numbers(m: Made, c: Ctx, state: Door | null, e: number): Frame {
  const kind = state === 'clear' ? KIND.away : KIND[(state ?? 'one') as 'one' | 'dots' | 'lines'], back = state === 'clear' ? 0 : e, [z, t, x, y] = m.echo.map((v, i) => mix(v, REST[i], back)), side = c.v[0] < .5 ? 1 : -1;
  // without sound a soft pulse of its own every four beats; at home and in a state it is nothing
  const p = ((c.flow % 4) + 4) % 4 / 4, own = .55 * Math.sin(Math.PI * p) * (1 - Math.min(1, e * 1.6)) * (1 - .6 * Math.min(1, c.ears.beat ?? 0));
  return { ground: c.ink[0], layers: [{ row: 0, cols: 0, rows: 0, table: new Float32Array(0), numbers: new Float32Array([
    KIND[m.id], kind, e, c.v[2], c.ears.bass, c.ears.middle ?? 0, c.ears.high, c.ears.beat ?? 0, Math.min(9, c.ears.age ?? 9), c.density, c.size, c.flow, ...c.v, c.w / 2, c.h / 2, 1, m.beats,
    ...c.ink[1], 0, ...c.ink[2], mix(Math.max(m.air ? .005 : 0, c.trail * (m.short ?? 1)), c.trail, back), z, t * side, x * side, y, own * Math.max(0, Math.cos(p * TAU / 4)), p * 2, c.age === undefined ? 0 : c.age / m.beats, 0, ...slow(m, c)]) }] };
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
  { id: 'passage', name: 'Passage', beats: 12, echo: [1.034, .012, 0, 0], states: ['one', 'lines'], air: true },
  { id: 'haze', name: 'Haze', beats: 12, echo: [1.006, .002, 0, .0015], states: ['dots', 'one'], air: true },
  { id: 'chart', name: 'Chart', beats: 12, echo: [1.004, .001, 0, 0], states: ['dots', 'lines'], air: true },
  { id: 'swarm', name: 'Swarm', beats: 12, echo: [1.012, .010, 0, 0], states: ['one', 'dots'], air: true },
] as Made[]).map(make);


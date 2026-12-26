// The scenes: which order the elements have, how the echo moves, and through which states it can go. What an order looks like stands in shader.ts.
import { energy, wave } from '../../engine/life.ts';
import type { Ctx, Door, Frame, Scene } from '../../engine/types.ts';
import { HANDS } from '../../engine/feel.ts';
import { KIND } from './shader.ts';

/** The place of the hand of Play. */ const NO_HAND: number[] = new Array(HANDS * 4).fill(0);

const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** In one step: so much larger, turned (radians), moved to the right and up. */
type Echo = [larger: number, turned: number, x: number, y: number];
const REST: Echo = [1.012, 0, 0, 0];
interface Made { id: keyof typeof KIND; name: string; beats: number; echo: Echo; /** Its echo is so much shorter. */ short?: number; /** It has smoke: that is drawn in the echo, so there is always a little of one. */ air?: true; /** The share of its echo that its strokes uncover between two steps (measured: the test of the steady light). */ bare?: number; states: Door[] }
/** Three slow drives, -1 to 1, in seconds that do not divide each other: they never stand together in the same way again. */
export const slow = (c: Pick<Ctx, 'life' | 'v'>) => [wave(c.life, 61, c.v[1]), wave(c.life, 89, c.v[2]), wave(c.life, 137, c.v[3])];
/** The loudest sound that the controls give at the start (React 60, Bass 100, High 60). */ const LOUD = .6, SHARP = .6 * .6;
/** A blow over a large part of the picture is a flash, and with the light of the scene's own way there are more than two in a second. What is louder than the start gives, and what falls on strokes much larger than there, moves the light less. Up to there nothing changes. */
/* `left`: how much of what is louder stays. The beat is a narrow wave: it weighs less as light, and Sound bars shows it with nothing else. */
export function tame(v: number, loud: number, size: number, left = .1): number { return (v <= loud ? v : loud + (v - loud) * left) * (1 - .6 * Math.max(0, Math.min(1, (size - .6) / .4))); }
function numbers(m: Made, c: Ctx, state: Door | null, e: number): Frame {
  const kind = state === 'clear' ? KIND.away : KIND[(state ?? 'one') as 'one' | 'dots' | 'lines'], back = state === 'clear' ? 0 : e, [z, t, x, y] = m.echo.map((v, i) => mix(v, REST[i], back)), side = c.v[0] < .5 ? 1 : -1;
  const hear = (v: number, loud: number) => tame(v, loud, c.size), bass = hear(c.ears.bass, LOUD), beat = tame(c.ears.beat ?? 0, LOUD, c.size, .75), high = hear(c.ears.high, SHARP);
  // without sound a soft pulse of its own every four beats; at home and in a state it is nothing
  const p = ((c.flow % 4) + 4) % 4 / 4, full = energy(c.life), own = (.3 + .5 * full) * Math.sin(Math.PI * p) * (1 - Math.min(1, e * 1.6)) * (1 - .6 * Math.min(1, c.ears.beat ?? 0));
  return { ground: c.ink[0], layers: [{ row: 0, cols: 0, rows: 0, table: new Float32Array(0), numbers: new Float32Array([
    KIND[m.id], kind, e, c.v[2], bass, c.ears.middle ?? 0, high, beat, Math.min(9, c.ears.age ?? 9), c.density, c.size, c.flow, ...c.v, c.w / 2, c.h / 2, 1, m.beats,
    ...c.ink[1], 0, ...c.ink[2], mix(Math.max(m.air ? .005 : 0, c.trail * (m.short ?? 1)), c.trail, back), z, t * side, x * side, y, own * Math.max(0, Math.cos(p * TAU / 4)), p * 2, 0, 0, c.life, full, 0, 0, ...slow(c), (m.bare ?? 0) * (1 - Math.min(1, back)) * Math.min(1, c.trail * 2), ...NO_HAND]) }] };
}
const make = (m: Made): Scene => ({ id: m.id, name: m.name, beats: m.beats, loop: (_, c) => numbers(m, c, null, 0), doors: Object.fromEntries((['clear', ...m.states] as Door[]).map(d => [d, (u: number, c: Ctx) => numbers(m, c, d, u)])) });
export const SCENES: Scene[] = ([
  { id: 'shaft', name: 'Hoops', beats: 12, echo: [1.03, .012, 0, 0], bare: .028, states: ['one', 'lines'] },
  { id: 'dunes', name: 'Hills', beats: 16, echo: [1.012, 0, 0, .0025], bare: .03, states: ['lines', 'dots'] },
  { id: 'ribbon', name: 'Ribbon', beats: 8, echo: [1.016, .006, .001, 0], states: ['lines', 'one'] },
  { id: 'meter', name: 'Sound bars', beats: 8, echo: [1.004, 0, 0, .006], states: ['dots', 'lines'] },
  { id: 'drift', name: 'Star flight', beats: 8, echo: [1.028, .008, 0, 0], bare: .035, states: ['dots'] },
  { id: 'script', name: 'Sign rain', beats: 16, echo: [1, 0, 0, 0], short: .3, bare: .042, states: ['dots', 'lines'] },
  { id: 'orb', name: 'Sphere', beats: 8, echo: [1.030, .016, 0, 0], bare: .05, states: ['one', 'dots'] },
  { id: 'whirl', name: 'Galaxy', beats: 8, echo: [1.014, .020, 0, 0], bare: .036, states: ['one', 'dots'] },
  { id: 'cable', name: 'Knot', beats: 16, echo: [1.024, .014, 0, 0], bare: .046, states: ['one', 'lines'] },
  { id: 'passage', name: 'Tunnel', beats: 12, echo: [1.026, .008, 0, 0], short: .75, states: ['one', 'lines'], air: true },
  { id: 'haze', name: 'Smoke', beats: 12, echo: [1.004, 0, 0, 0], short: .12, states: ['dots', 'one'], air: true },
  { id: 'chart', name: 'Constellations', beats: 12, echo: [1.002, 0, 0, 0], short: .5, states: ['dots', 'lines'], air: true },
  { id: 'swarm', name: 'Swarm', beats: 12, echo: [1.012, .010, 0, 0], bare: .02, states: ['one', 'dots'], air: true },
] as Made[]).map(make);


// The life of a scene: slow drives over minutes. Each is a pure function of the age of the scene, `Ctx.life`, in seconds at the pace of the
// start. The periods in a scene are long and do not divide each other, so nothing comes back as it was.
import { chance } from './chance.ts';
import type { Ctx } from './types.ts';

const TAU = Math.PI * 2, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
/** The arc: how full a scene is, second by second. Quiet, a first build and a breath, the long build, the peak, the release; then another arc, a little shorter or longer. */
const ARC: [number, number][] = [[0, .22], [34, .4], [72, .72], [104, .34], [150, .55], [205, 1], [238, .9], [276, .4], [300, .52]], LONG = 300;
export function energy(life: number): number {
  if (life <= 0) return ARC[0][1]; const n = Math.floor(life / LONG), t = life - n * LONG; let i = 1; while (ARC[i][0] < t) i++; const [a, p] = ARC[i - 1], [b, q] = ARC[i], k = ease((t - a) / (b - a));
  // every later arc has other heights inside, and the same ends
  const own = (j: number, v: number) => !n ? v : j === 0 ? ARC[ARC.length - 1][1] : j < ARC.length - 1 ? clamp(v + (chance(n, j, 3) - .5) * .5, .08, 1) : v; return own(i - 1, p) + (own(i, q) - own(i - 1, p)) * k;
}
/** From -1 to 1 and back in so many seconds. `at`: where it begins, in turns. */
export const wave = (life: number, period: number, at = 0) => Math.sin(TAU * (life / period + at));
/** The same, from 0 to 1. */
export const tide = (life: number, period: number, at = 0) => .5 + .5 * wave(life, period, at);
/** It rests at one station, then goes on to the next: which one, and how far it is on the way. `every`: seconds from one to the next, `move`: seconds of the way. */
export function station(life: number, every: number, move: number, at = 0): { i: number; k: number } { const x = Math.max(0, life) / every + at, i = Math.floor(x); return { i, k: ease(clamp((x - i - 1 + move / every) / (move / every))) }; }
/** A value that rests at each number of the list in turn. `zoom`: it goes the same share in the same time, as a camera does. */
export function among(life: number, list: readonly number[], every: number, move: number, at = 0, zoom = false): number { const { i, k } = station(life, every, move, at), n = list.length, a = list[i % n], b = list[(i + 1) % n]; return zoom ? a * (b / a) ** k : a + (b - a) * k; }
/** Something that is here, goes to nothing, and comes back at another place: which place, and how much of it is there. */
export function roam(life: number, every: number, move: number, at = 0): { i: number; much: number } { const x = Math.max(0, life) / every + at, i = Math.floor(x), f = x - i, m = move / every; return { i, much: ease(clamp(Math.min(f, 1 - f) / m)) }; }
/** The blow of each beat, 0 to 1, the first of a bar harder. On the beat it is nothing yet, so it closes. */
export function kick(beats: number): number { const n = Math.floor(beats), f = beats - n, hard = ((n % 4) + 4) % 4 ? .62 : 1, end = Math.exp(-4.5 * .72); return hard * (f < .28 ? (f / .28) ** 2 * (3 - 2 * f / .28) : (Math.exp(-4.5 * (f - .28)) - end) / (1 - end)); }
/** A number of this visit, 0 to 1. */
export const lot = (c: Ctx, ...at: number[]) => chance(1 + Math.floor(c.v[1] * 9000) + Math.floor(c.v[3] * 900) * 7, ...at);

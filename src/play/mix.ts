// What lies over the picture while a hand plays: the effects that are held, and the picture turned by two fingers. The effects of the film stay under them.
import { HAND, SIZE, over, type Clock, type Strengths } from '../effects/index.ts';
import type { Ears, Over } from '../engine/types.ts';
import type { Turned } from './hand.ts';

export const HOLDS = ['glitch', 'zoom', 'invert', 'freeze'] as const;
export type Hold = typeof HOLDS[number];
/** Three passes that are always one shader, so the first touch of an effect needs no new one. */
const ALL = ['punch', 'glitch', 'negative'];
/** `much`: how far each held effect is there, 0 to 1. `eye`: where the zoom goes to. `beat`: it goes with the beat. */
export function laid(film: Strengths, clock: Clock, ears: Ears, w: number, h: number, much: Record<Hold, number>, two: Turned, eye: { x: number; y: number }, beat: number, /** A pad was hit again: 1, and then less. */ hit = 0): Over {
  const g = much.glitch, m = Math.min(w, h), W = w / m / 2, H = h / m / 2, o = over(g > 0 ? { ...film, glitch: Math.max(film.glitch ?? 0, g) } : film, g > 0 ? { ...clock, kick: 1 } : clock, g > 0 ? { ...ears, beat: 1, age: .03 } : ears, w, h), n = o?.numbers ?? new Float32Array(SIZE * 4);
  // a zoom that hits on each beat and gives way after it
  const f = beat - Math.floor(beat), z = much.zoom, near = (1 + z * (.45 + .75 * Math.exp(-f * 4))) * (1 + .22 * hit), other = two.zoom !== 1 || two.turn !== 0, c = other ? two : eye;
  n.set([c.x + W, c.y + H, two.turn, two.zoom * near, z * .4 * Math.exp(-f * 7), much.invert, 0, 0], HAND * 4); return { on: [...new Set([...(o?.on ?? '').split(',').filter(Boolean), ...ALL])].join(), numbers: n };
}
/** The same, with nothing on it: to make the shader ready. */
export const ready = (film: Strengths): Over => laid(film, { seed: 1, t: 0, loop: 0, kick: 0 }, { bass: 0, high: 0 }, 8, 8, { glitch: 0, zoom: 0, invert: 0, freeze: 0 }, { x: 0, y: 0, turn: 0, zoom: 1 }, { x: 0, y: 0 }, 0);

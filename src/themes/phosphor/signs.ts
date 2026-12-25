// The signs: 64 of our own, no letters of any script. Each is a few strokes between the points of a small lattice, made by chance and by one rule:
// a stem or a bar, and one to three strokes that touch it.
import { chance, pick } from '../../engine/chance.ts';
const CELL = 64;
type Stroke = [number, number, number, number];
export function strokes(n: number): Stroke[] {
  const k = (i: number) => chance(4021, n, i), up = k(0) < .55, at = pick([-.55, 0, .55], k(1)), l: Stroke[] = [up ? [at, -.75, at, .75] : [-.6, at * 1.2, .6, at * 1.2]], more = 1 + Math.floor(k(2) * 3);
  for (let i = 0; i < more; i++) { const y = pick([-.7, -.25, .25, .7], k(10 + i)), x = pick([-.6, 0, .6], k(20 + i)), way = pick([0, 1, 2, 3], k(30 + i)); l.push(way === 0 ? [up ? at : x, y, up ? (at > 0 ? -.6 : .6) : x, up ? y : (y > 0 ? y - .7 : y + .7)] : way === 1 ? [x, y, x === 0 ? .6 : -x, y] : way === 2 ? [x, y, x, y > 0 ? y - .55 : y + .55] : [x, y, x === 0 ? .55 : 0, y > 0 ? y - .5 : y + .5]); }
  return l;
}
/** 8 x 8 signs, one byte for each point: how much light. */
export function signs() {
  const size = CELL * 8, data = new Uint8Array(size * size); for (let n = 0; n < 64; n++) { const l = strokes(n), dot = chance(4021, n, 50) < .3 ? [pick([-.6, .6], chance(4021, n, 51)), pick([-.7, .7], chance(4021, n, 52))] : null; for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    const p = ((x + .5) / CELL * 2 - 1) * 1.15, q = ((y + .5) / CELL * 2 - 1) * 1.15; let d = 9; for (const [a, b, c, e] of l) { const vx = c - a, vy = e - b, t = Math.max(0, Math.min(1, ((p - a) * vx + (q - b) * vy) / (vx * vx + vy * vy || 1))); d = Math.min(d, Math.hypot(p - a - vx * t, q - b - vy * t)); } if (dot) d = Math.min(d, Math.hypot(p - dot[0], q - dot[1]) - .05);
    data[(Math.floor(n / 8) * CELL + y) * size + n % 8 * CELL + x] = Math.round(255 * Math.max(0, Math.min(1, (.115 - d) / .04)));
  } } return { size, data };
}

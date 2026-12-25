// For the tests: in a saved file no outline crosses another one or itself, and the ink stays.
import { expect } from 'vitest';
import { part } from '../engine/hold.ts';
import type { Setting } from '../engine/types.ts';
import { build } from './build.ts';
import { crossings } from './crossings.ts';
import { outlines } from './join.ts';
import { points, type Outline } from './ttf.ts';

// the ink that the points of a file hold, by the area inside; right when nothing overlaps
function inside(all: Outline[]) {
  let sum = 0;
  for (const q of all) for (let i = 0, n = q.length / 3; i < n; i++) {
    const at = (k: number) => q.slice((i + k) % n * 3, (i + k) % n * 3 + 3), [a, b, on] = at(0), [c, d, next] = at(1); if (!on) continue; if (next) { sum += (a * d - c * b) / 2; continue; }
    const [e, f] = at(2); sum += (2 * (a * d - c * b) + 2 * (c * f - e * d) + (a * f - e * b)) / 6;
  }
  return Math.abs(sum);
}

// the same on level lines: slow, and right with overlaps too
function lines(all: Outline[]) {
  const E: number[][] = []; let sum = 0;
  for (const q of all) for (let i = 0, n = q.length / 3; i < n; i++) {
    const at = (k: number) => q.slice((i + k) % n * 3, (i + k) % n * 3 + 3), [a, b, on] = at(0), [c, d, next] = at(1), [e, f] = at(2); if (!on) continue; if (next) { E.push([a, b, c, d]); continue; }
    for (let k = 0; k < 12; k++) { const [x0, y0, x1, y1] = [k / 12, (k + 1) / 12].flatMap(t => [(1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * e, (1 - t) ** 2 * b + 2 * t * (1 - t) * d + t * t * f]); E.push([x0, y0, x1, y1]); }
  }
  const rows = new Map<number, [number, number][]>(); // row k is the level line at k * 0.7 + 0.3
  for (const [a, b, c, d] of E) for (let k = Math.ceil((Math.min(b, d) - 0.3) / 0.7); k * 0.7 + 0.3 < Math.max(b, d); k++) { const x: [number, number] = [a + (k * 0.7 + 0.3 - b) * (c - a) / (d - b), d > b ? 1 : -1], row = rows.get(k); if (row) row.push(x); else rows.set(k, [x]); }
  for (const row of rows.values()) { let w = 0, from = 0; for (const [x, d] of row.sort((p, q) => p[0] - q[0])) { if (!w) from = x; w += d; if (!w) sum += (x - from) * 0.7; } }
  return sum;
}
const off = (old: Outline[], q: Outline[]) => { const by = (f: (o: Outline[]) => number) => Math.abs(f(q) - f(old)) / f(old); return by(inside) < 0.005 ? 0 : by(lines); };

/** Each letter and the box for a missing one, at these settings. Gives the number of letters that the last step had to repair. */
export function joined(settings: Iterable<Setting>) {
  let before = 0, round = 0;
  for (const s of settings) {
    let n = 0; const chars = part(round++);
    build(s, { chars, clean: true, outlines: (cs, dx) => {
      const old = points(cs, dx), q = outlines(cs, dx), where = `glyph ${n++} ${JSON.stringify(s)}`; if (crossings(old).length) before++;
      expect(crossings(q), where).toEqual([]); expect(off(old, q), where).toBeLessThan(0.005); return q;
    } });
    expect(n).toBe(chars.length + 1);
  }
  return before;
}

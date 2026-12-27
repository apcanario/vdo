// Density in the scene One: how many forms there are, and nothing else. At 50 it is the picture that was kept before.
import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { inkOf, picture } from '../../engine/film.ts';
import type { Baked, Door, Frame } from '../../engine/types.ts';
import { swiss as t } from './index.ts';
const scene = t.scenes.findIndex(s => s.id === 'one'), one = t.scenes[scene], W = 390, H = 560, w = 1, h = H / W, WAYS: ['loop' | 'out' | 'in', Door?][] = [['loop'], ...(Object.keys(one.doors) as Door[]).flatMap((d): ['out' | 'in', Door][] => [['out', d], ['in', d]])];
const at = (density: number, life: number, u = .3, [kind, door]: ['loop' | 'out' | 'in', Door?] = ['loop'], bass = 0): Frame => picture(t, { kind, door, beats: 8, visit: { scene, inks: [0, 1, 2], v: [.1, .62, .3, .8] } }, u, { density, size: .5, w: W, h: H, t: life, ears: { bass, high: 0 } }, inkOf(t, 0));
/** The forms of a layer that a person sees: those with a size, whose middle is in the picture. */
const seen = (l: Baked) => { const [, pitch, , , cos, sin, X, Y, i0, j0] = l.numbers; let n = 0; for (let j = 0; j < l.rows; j++) for (let i = 0; i < l.cols; i++) { const a = (i + i0) * pitch, b = (j + j0) * pitch, x = a * cos - b * sin + X, y = a * sin + b * cos + Y; if (l.table[(j * l.cols + i) * 8] * pitch > .01 && Math.abs(x) < w / 2 && Math.abs(y) < h / 2) n++; } return n; };
const LIVES = [4, 20, 45, 63, 90, 140, 205, 262], forms = (d: number) => LIVES.map(life => at(d, life).layers.reduce((n, l) => n + seen(l), 0)), mean = (l: number[]) => l.reduce((a, b) => a + b) / l.length;
test('One: Density says how many forms there are', () => {
  const none = forms(0), half = forms(.5), all = forms(1); LIVES.forEach((life, i) => { expect(none[i], `${life} s, 0 against 50`).toBeLessThanOrEqual(half[i]); expect(all[i], `${life} s, 100 against 50`).toBeGreaterThan(half[i] * 4); });
  expect(mean(none)).toBeLessThan(mean(half)); let last = 0; for (const d of [0, .5, .75, 1]) { const n = mean(forms(d)); expect(n, `Density ${d * 100}`).toBeGreaterThan(last); last = n; }
});
test('One: a finger on Density never makes a form jump', () => {
  for (const life of LIVES) for (let d = 0; d < 1; d += .005) { const [a, b] = [at(d, life), at(Math.min(1, d + .005), life)]; a.layers.forEach((l, k) => { const m = b.layers[k], size = (q: Baked) => q.table[((0 - q.numbers[9]) * q.cols - q.numbers[8]) * 8] * q.numbers[1]; for (const n of [6, 7]) expect(Math.abs(l.numbers[n] - m.numbers[n]), `place, ${life} s, ${d}`).toBeLessThan(.03); expect(Math.abs(size(l) - size(m)), `size, ${life} s, ${d}`).toBeLessThan(.03); }); }
});
test('One: each door ends in the state that others share, at any Density', () => { for (const d of WAYS.slice(1).filter(w => w[0] === 'out')) for (const density of [0, .6, .75, 1]) { const a = at(density, 63, 1, d, .8), b = at(.5, 63, 1, d, .8); a.layers.forEach((l, k) => { const m = b.layers[k], q = l.numbers, mid = ((0 - q[9]) * l.cols - q[8]) * 8; expect(l.table[mid]).toBeCloseTo(m.table[0], 5); if (m.table[0] < 1e-6) return; /* a form with no size has no place */ expect(q[1]).toBeCloseTo(m.numbers[1], 5); expect(q[6]).toBeCloseTo(m.numbers[6], 5); expect(q[7]).toBeCloseTo(m.numbers[7], 5); }); } });
test('One at Density 50 is the picture of before', () => {
  const s = createHash('sha256'); for (const way of WAYS) for (const life of LIVES) for (const u of [0, .1, .4, .7, 1]) for (const bass of [0, .8]) { const f = at(.5, life, u, way, bass); for (const l of f.layers) for (const a of [l.numbers, l.table]) s.update(Int32Array.from(a, x => Math.round(x * 1e4))); s.update(JSON.stringify(f.ground)); }
  expect(s.digest('hex').slice(0, 16)).toBe('79dd36d270ef7eec');
});

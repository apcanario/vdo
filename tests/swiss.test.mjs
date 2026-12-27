// The theme Swiss stays as it is, whatever comes beside it: its shader, and the numbers of 1500 pictures. A wanted change of Swiss changes this word too: the last one gave One its Density (VD-14; the other scenes were the same with it, and One at 50 is held by src/themes/swiss/one.test.ts).
import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { inkOf, picture } from '../src/engine/film.ts';
import { SIMILARS } from '../src/themes/similars.ts';
import { swiss as t } from '../src/themes/swiss/index.ts';
test('the pictures of Swiss are those of before', () => {
  const h = createHash('sha256').update(t.shader), look = [{ density: .5, size: .5, w: 390, h: 560, ears: { bass: 0, high: 0 } }, { density: .9, size: .2, w: 820, h: 560, ears: { bass: .8, high: .6 } }]; let n = 0;
  t.scenes.forEach((s, scene) => { for (const [kind, door] of [['loop', undefined], ...Object.keys(s.doors).flatMap(d => [['out', d], ['in', d]])]) for (const u of [.1, .4, .7, .95]) for (const l of look) { const f = picture(t, { kind, door, beats: 8, visit: { scene, inks: [0, 1, 2], v: [.1, .6, .3, .8] } }, u, l, inkOf(t, 0)); n++; for (const q of f.layers) for (const a of [q.numbers, q.table]) h.update(Int32Array.from(a, x => Math.round(x * 1e4))); h.update(JSON.stringify(f.ground)); } });
  expect(n).toBeGreaterThan(1000); expect(h.digest('hex').slice(0, 16)).toBe(SIMILARS ? 'dbec668775a4b6d6' : '7d9b5a4b18f23d24');
});

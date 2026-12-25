// While the camera of a scene goes nearer or farther, its grid never slips: from one picture to the next no cell moves by more than a quarter of itself. A slip is a half.
import { expect, test } from 'vitest';
import type { Ctx } from '../../engine/types.ts';
import { SCENES } from './scenes.ts';
const at = (life: number, density: number, size: number): Ctx => ({ ink: [[1, 1, 1], [0, 0, 0], [1, 0, 0]], w: 1, h: 1.44, density, size, ears: { bass: 0, high: 0 }, flow: 0, trail: 0, v: [.1, .6, .3, .8], life, then: 0, round: 0 });
test('no grid slips while the camera goes', () => {
  const bad = new Set<string>(); let n = 0; for (const s of SCENES.filter(s => ['dots', 'triangles', 'quarters', 'lift', 'cubes'].includes(s.id))) for (const [density, size] of [[0, 0], [.5, .5]]) { let was: number[] | null = null; for (let i = 0; i < 4500; i++) { const now = s.loop(0, at(i / 15, density, size)).layers.slice(0, 1).flatMap(l => l.numbers[0] === 2 ? [] : [l.numbers[6] / l.numbers[1], l.numbers[7] / l.numbers[1]]); if (was) now.forEach((v, k) => { n++; const d = Math.abs(v - was![k]); if (d > .25) bad.add(`${s.id}, density ${density}, near ${(i / 15).toFixed(0)} s: by ${d.toFixed(2)} of a cell`); }); was = now; } }
  expect(n).toBeGreaterThan(8e4); expect([...bad]).toEqual([]);
}, 60000);

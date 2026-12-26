// A sound louder than the controls give at the start moves the light less; up to there nothing changes.
import { expect, test } from 'vitest';
import { calmer } from '../../engine/film.ts';
import { tame } from './scenes.ts';

test('what the start gives stays as it is', () => { for (const size of [0, .3, .5, .6]) for (const v of [0, .2, .45, .6]) expect(tame(v, .6, size)).toBe(v); });
test('a louder sound and larger strokes move the light less, with no jump, and a louder one never less than a soft one', () => {
  expect(tame(1, .6, .5)).toBeCloseTo(.64); expect(tame(.6, .6, 1)).toBeCloseTo(.24);
  for (const size of [.5, .8, 1]) { let was = 0; for (let v = 0; v <= 1; v += .01) { const now = tame(v, .6, size); expect(now).toBeGreaterThanOrEqual(was); expect(now - was).toBeLessThan(.011); was = now; } }
});
test('up to Speed 84 the tempo takes nothing from the sound; above, less and less is left of it', () => {
  const of = (speed: number) => calmer({ w: 1, h: 1, density: .5, size: .5, long: 60 / (40 * 4 ** (speed / 100)), ears: { bass: .6, high: .3, beat: .6 } }, 0);
  for (const speed of [0, 40, 60, 80, 84]) expect(of(speed)).toEqual({ bass: .6, high: .3, beat: .6 }); expect(of(92).bass).toBeLessThan(.6); expect(of(100).bass).toBeCloseTo(.18); expect(of(100).beat).toBeCloseTo(.18);
});

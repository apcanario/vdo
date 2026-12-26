// Where the sound could make more than two flashes in a second it moves the light less. At what a person starts with nothing changes.
import { expect, test } from 'vitest';
import { calmer } from '../../engine/film.ts';
import { tame } from './scenes.ts';

const hear = (speed: number, bass = .6, high = .3) => calmer({ w: 1, h: 1, density: .5, size: .5, long: 60 / (40 * 4 ** (speed / 100)), ears: { bass, high, beat: bass } }, 0);
test('strokes larger than Size 60 answer less', () => { for (const size of [0, .3, .5, .6]) expect(tame(.6, size)).toBe(.6); expect(tame(.6, .8)).toBeCloseTo(.42); expect(tame(.6, 1)).toBeCloseTo(.24); });
test('up to Speed 70 the tempo takes nothing from the sound; above, less and less is left of it', () => {
  for (const speed of [0, 40, 60, 70]) expect(hear(speed)).toEqual({ bass: .6, high: .3, beat: .6 }); expect(hear(80).bass).toBeLessThan(.5); expect(hear(100).bass).toBeCloseTo(.18); expect(hear(100).beat).toBeCloseTo(.18);
});
test('a sound louder than the start gives moves little more, at every tempo, with no jump and never less than a soft one', () => {
  expect(hear(60, 1).bass).toBeCloseTo(.64); expect(hear(100, 1).bass).toBeLessThan(.2);
  for (const speed of [60, 86, 100]) { let was = 0; for (let v = 0; v <= 1; v += .01) { const now = hear(speed, v).bass; expect(now).toBeGreaterThanOrEqual(was); expect(now - was).toBeLessThan(.011); was = now; } }
});

// How the effects stand at a moment: a pure function, one that closes with its film, and light that never flickers.
import { expect, test } from 'vitest';
import { EFFECTS, over, type Clock, type Strengths } from './index.ts';
import { whole } from './shader.ts';

const ALL = Object.fromEntries(EFFECTS.map(e => [e.id, 1])) as Strengths, quiet = { bass: 0, high: 0 }, at = (t: number, c: Partial<Clock> = {}, k = ALL, ears = quiet) => over(k, { seed: 7, t, loop: 0, kick: 1, ...c }, ears, 390, 560);
test('nothing is on: nothing lies over the picture', () => { expect(at(3, {}, {})).toBe(undefined); expect(at(3, {}, { grain: 0, film: 0 })).toBe(undefined); expect(at(3, {}, { film: .2 })!.on).toBe('film'); });
test('the same moment is the same; another seed is another film; a size of the same shape changes nothing', () => { expect(at(12.34)).toEqual(at(12.34)); expect(at(12.34)).not.toEqual(at(12.34, { seed: 8 })); expect(at(5)).toEqual(over(ALL, { seed: 7, t: 5, loop: 0, kick: 1 }, quiet, 1170, 1680)); });
test('a film that closes: its effects end where they begin', () => { for (const loop of [7.9, 15.2, 31]) { const a = [...at(0, { loop })!.numbers], z = [...at(loop, { loop })!.numbers]; a.forEach((v, i) => expect(z[i] % 6.2831853, `${loop} s, number ${i}`).toBeCloseTo(v, 3)); } });
test('the light of the old film moves by less than a tenth, however long it runs', () => { let lo = 9, hi = 0; for (let i = 0; i < 24 * 600; i++) { const v = at(i / 24, {}, { film: 1 })!.numbers[14]; lo = Math.min(lo, v); hi = Math.max(hi, v); } expect(hi - lo).toBeGreaterThan(.03); expect(hi / lo).toBeLessThan(1.1); });
test('a beat sets the glitch off, as far as Trigger lets it', () => { const beat = { bass: 1, high: 0, beat: 1, age: .05 }, hit = (kick: number) => { let n = 0; for (let i = 0; i < 60; i++) n += at(i * .37, { kick }, { glitch: .5 }, beat)!.numbers[10]; return n; }; expect(hit(1)).toBeGreaterThan(hit(0) * 1.5); });
test('only what is on is in the shader', () => { expect(whole(['grain'])).not.toContain('gate('); expect(whole(['film'])).toContain('gate('); });

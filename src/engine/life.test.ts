// The slow drives, and the colours that move.
import { expect, test } from 'vitest';
import { GROUNDS, wear } from '../themes/grounds.ts';
import { THEMES } from '../themes/index.ts';
import { among, energy, kick, roam, station, tide, wave } from './life.ts';
import { between, seenOn, unlike } from './paint.ts';
import { tint } from './tint.ts';
import { rgb } from './film.ts';

test('the arc: quiet, a build, a peak, a release; the next arc is another one', () => { expect(energy(0)).toBeLessThan(.3); expect(energy(205)).toBeCloseTo(1); expect(energy(276)).toBeLessThan(.5); expect(energy(72)).toBeGreaterThan(energy(104) + .2); expect(Math.abs(energy(505) - energy(205)) + Math.abs(energy(372) - energy(72)) + Math.abs(energy(404) - energy(104))).toBeGreaterThan(.05); });
test('no drive jumps, also after an hour', () => {
  const l: [string, (t: number) => number, number][] = [['energy', energy, .06], ['wave', t => wave(t, 13), .06], ['tide', t => tide(t, 13), .03], ['among', t => among(t, [1, 5, 2, 8], 31, 6), .3], ['zoom', t => among(t, [1, 5, 2, 8], 31, 6, 0, true), .3], ['roam', t => roam(t, 13, 2).much, .1], ['kick', kick, .6]];
  for (const [name, f, most] of l) for (const from of [0, 3500]) for (let t = from; t < from + 320; t += .1) expect(Math.abs(f(t + .1) - f(t)), `${name} at ${t.toFixed(1)}`).toBeLessThan(most);
  for (let t = 0; t < 200; t += .05) { const a = station(t, 31, 6), b = station(t + .05, 31, 6); expect(Math.abs(a.i + a.k - b.i - b.k)).toBeLessThan(.05); }
});
test('the beat: nothing on the blow itself, so a loop closes; the first of a bar is harder', () => { for (const b of [0, 1, 4, -3]) { expect(kick(b)).toBeCloseTo(0); expect(kick(b - 1e-6)).toBeLessThan(1e-4); } const top = (b: number) => Math.max(...Array.from({ length: 50 }, (_, i) => kick(b + i / 50))); expect(top(0)).toBeCloseTo(1, 1); expect(top(1)).toBeLessThan(.7); expect(top(4)).toBeCloseTo(top(0)); });
test('the colours: 0 keeps the palette, more goes further, nothing jumps, and a form always reads on its ground', () => {
  let least = 99, where = '', step = 0; for (const plain of THEMES) for (const ground of ['own', ...GROUNDS.slice(1).filter((_, i) => i % 4 === 0).map(g => g.id)]) { const t = wear(plain, ground, false); t.palettes.forEach((p, i) => {
    let was = [0, 1, 2].map(k => tint(t, i, k, 0, 1)); was.forEach((c, k) => c.forEach((v, n) => expect(v).toBeCloseTo(rgb(p.colours[k])[n], 1)));
    for (let s = .5; s <= 350; s += .5) { const now = [0, 1, 2].map(k => tint(t, i, k, s, 1)); now.forEach((c, k) => { const d = unlike(c, was[k]); step = Math.max(step, d); /* quick, or a jump? a jump stays as large when the time gets short */ if (d > .025) for (let q = 0; q < 25; q++) expect(unlike(tint(t, i, k, s - .5 + q / 50, 1), tint(t, i, k, s - .5 + (q + 1) / 50, 1)), `${t.id} ${p.id} ${k} at ${s} s: to the eye`).toBeLessThan(.008); }); was = now; const far = between(seenOn(now[1], now[0], !!t.light), now[0]); if (far < least) { least = far; where = `${t.id} ${p.id} on ${ground} at ${s} s`; } }
    tint(t, i, 2, 170, 0).forEach((v, n) => expect(v).toBeCloseTo(rgb(p.colours[2])[n], 1)); }); } console.log(`a form and its ground stand apart by ${least.toFixed(2)} at least (${where}); in half a second a colour goes ${step.toFixed(3)} at most`); expect(least).toBeGreaterThan(2);
});

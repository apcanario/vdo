// The scenes of docs/similars.md, whether their switch is on or off: each is found by its name, gives the same film for the same seed, and closes as an export does.
import { expect, test } from 'vitest';
import { film, inkOf, picture } from '../engine/film.ts';
import type { Theme } from '../engine/types.ts';
import type { Rules } from '../engine/walk.ts';
import { brutalist } from './brutalist/index.ts';
import * as heavy from './brutalist/more.ts';
import { liquid } from './liquid/index.ts';
import * as water from './liquid/more.ts';
import { SIMILARS } from './similars.ts';
import { swiss } from './swiss/index.ts';
import * as flat from './swiss/more.ts';
const ALL = [[swiss, flat], [brutalist, heavy], [liquid, water]] as const;
const full = (t: Theme, more: Theme['scenes']): Theme => ({ ...t, scenes: [...t.scenes.filter(s => !more.includes(s)), ...more] });
test('the switch: off, no list has them; on, each list has them at its end', () => { for (const [t, m] of ALL) { const ids = m.MORE.map(s => s.id); expect(t.scenes.slice(-ids.length).map(s => s.id).join() === ids.join()).toBe(SIMILARS); expect(t.entries.some(e => ids.includes(e.scene))).toBe(SIMILARS); expect(m.MORE_ENTRIES.map(e => e.scene).sort()).toEqual([...ids].sort()); } });
for (const [theme, m] of ALL) for (const s of m.MORE) test(`${theme.id} ${s.id}: a closed film ends in its first picture, at any age, and is the same film again`, () => {
  const t = full(theme, m.MORE), scene = t.scenes.indexOf(s), rules: Rules = { seed: 7, evolve: 0, pool: [scene], colours: 3, palette: 0, wander: false, long: .65 }, flatten = (w: ReturnType<ReturnType<typeof film>['start']>) => { const f = picture(t, w.piece, w.u, { density: .5, size: .5, w: 390, h: 700, ears: { bass: 0, high: 0 }, t: w.t, long: .65 }, inkOf(t, 0)); return f.layers.flatMap(l => [...l.numbers, ...l.table]); };
  for (const shift of [0, 41, 133, 212]) { const f = film(t, rules, { scene, inks: [0, 1, 2], v: [.3, .6, .8, .1], shift }, 24, true), run = () => { const w = f.start(), first = flatten(w), l = [first]; for (let i = 0; i < 24; i++) { w.go(f.beats / 24); l.push(flatten(w)); } return l; }, a = run(), b = run(), far = (x: number[], y: number[]) => x.length === y.length ? x.reduce((n, v, i) => Math.max(n, Math.abs(v - y[i])), 0) : Infinity;
    expect(far(a[0], a[24]), `at ${shift} s: its end`).toBeLessThan(2e-3); expect(far(a[0], a[11]), 'and between it is another one').toBeGreaterThan(1e-2); a.forEach((x, i) => expect(far(x, b[i])).toBe(0)); }
});

import { ALL, ends, inside9, START, STOPS, TESTS, type SliderKey } from '#fnt';
import { expect, test } from 'vitest';
import fnt from '../fnt.ts';
import { largest, wrap } from './bench.ts';
import { controls, KEYS, result } from './controls.ts';
import { family, readSetting, same, seen, shuffle, withDeco, within } from './setting.ts';
import type { St } from './types.ts';

const by = (id: string) => controls.find(c => c.id === id) as any;
test('each slider of the engine has a control, and its two ends are the ends of the engine', () => {
  for (const k of KEYS) { const c = by(k); expect(c, k).toBeTruthy(); if (c.kind !== 'range') continue; const at = (v: number) => c.set(fnt.start(), v, null).work.s[k]; expect([at(0), at(100)], k).toEqual(ends(k as SliderKey)); }
  expect(by('bends').steps().map((q: { name: string }) => q.name)).toEqual(STOPS.bends);
});
test('the place of the start gives the start, and each place reads as it was set', () => {
  for (const [k] of ALL) { expect(within(k, seen(k, START)), k).toBe(START[k]); if (!STOPS[k]) for (let v = 0; v <= 100; v++) expect(seen(k, { ...START, [k]: within(k, v) }), `${k} ${v}`).toBe(v); }
});
test('what was stored is read back, and nonsense takes the start', () => {
  for (const s of TESTS) expect(readSetting(JSON.parse(JSON.stringify(s)))).toEqual(s);
  expect(readSetting({ weight: 900, width: 'x', bends: 40, a: 7, g: 3, deco: { forms: { A: 'dot', B: 'no', q: null, constructor: 'dot' }, two: 1 } })).toEqual({ ...START, weight: 137, bends: 50, deco: { forms: { A: 'dot' }, two: false } });
  expect(readSetting({ deco: { forms: null } })).toEqual(START);
});
test('a box takes its letters, gives them back, and no box is no decoration', () => {
  const box = by('boxes'), at = (n: string) => box.steps(fnt.start(), null).findIndex((q: { name: string }) => q.name === n), s0 = fnt.start(), dot = box.flip(s0, at('Dot inside'), null), arch = box.flip(dot, at('Arches'), null);
  expect(dot.work.s.deco.forms).toEqual({ A: 'dot', C: 'dot', O: 'dot', 0: 'dot' }); expect(arch.work.s.deco.forms.A).toBe('arch'); expect(box.on(arch, at('Dot inside'), null)).toBe(false);
  const back = box.flip(arch, at('Arches'), null); expect(back.work.s.deco.forms).toEqual(dot.work.s.deco.forms); expect('deco' in box.flip(back, at('Dot inside'), null).work.s).toBe(false);
});
test('Shuffle: 300 typefaces, each where the engine promises that every letter is right, and few alike', () => {
  let s = fnt.start() as St; const all = new Set<string>(); for (let i = 0; i < 300; i++) { const next = shuffle(s); expect(inside9(next.work.s)).toBe(true); expect(next.work.sheet).not.toBe(s.work.sheet); expect(fnt.read(JSON.parse(JSON.stringify(next)))).toEqual(next); all.add(JSON.stringify(next.work.s)); s = next; } expect(all.size).toBeGreaterThan(290);
});
test('the name in a file, and the result in words', () => {
  expect(family(TESTS[2])).toMatch(/^Letter Test 3 [0-9A-Z]{3}$/); expect(family(START)).toMatch(/^Letter Mine 1 [0-9A-Z]{3}$/); expect(family(withDeco(START, { forms: { A: 'dot' }, two: false }))).not.toBe(family(START)); expect(same(START, { ...START, g: 0 })).toBe(true);
  const s = fnt.start(); s.work.marks = ['a', 'R']; expect(result(s)).toMatch(/Mine 1 \(weight 35, .*\): wrong a R\./);
});
test('lines: nothing is lost, and one long word is one line', () => {
  const wide = (t: string) => t.length * 500; expect(wrap('one two three', 3500, wide)).toEqual(['one two', 'three']); expect(wrap('a\n\nb', 900, wide)).toEqual(['a', '', 'b']);
  const l = largest('The quick brown fox jumps over the lazy dog', 1000, 1400, 1200, wide); expect(l.lines.join(' ')).toBe('The quick brown fox jumps over the lazy dog'); expect(l.lines.length).toBeGreaterThan(3); expect(largest('Handmade', 1000, 1400, 1200, wide).lines).toEqual(['Handmade']);
});

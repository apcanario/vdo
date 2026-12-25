import { B, C, SCALES, events } from '#rdr';
import { expect, test } from 'vitest';
import type { Range, Steps } from '../contract.ts';
import { controls } from './rdr/controls.ts';
import rdr from './rdr.ts';
import { SET, choose, edit, mineOf, picked, progOf, read, start, type St } from './rdr/state.ts';

const by = (id: string) => controls.find(c => c.id === id)!, range = (id: string) => by(id) as Range<St, null>;
test('each setting of the engine has a control', () => {
  const s = start(), moved = new Set<string>(); let t = s;
  for (const c of controls) for (const n of [0, 1, 2, 3]) { let u = s; if (c.kind === 'range') { const [a, b] = c.ends?.(s, null) ?? [c.min, c.max]; u = c.set(s, n % 2 ? a : b, null); } else if (c.kind === 'steps') { if (c.steps(s, null)[n]) u = c.set(s, n, null); } else if (c.kind === 'switch') u = c.set(s, !c.get(s, null), null); else if (c.kind === 'mix') u = c.flip(s, n, null); for (const k of SET) if (u.work.P[k] !== s.work.P[k]) moved.add(k); if (u.work.scale !== s.work.scale) moved.add('scale'); if (u.work.prog !== s.work.prog) moved.add('prog'); }
  t = (rdr.second as { run(s: St, h: unknown): St }).run(s, null); if (t.work.P.seed !== s.work.P.seed) moved.add('seed');
  expect([...SET, 'scale', 'prog'].filter(k => !moved.has(k))).toEqual([]);
});
test('the numbers rise when it gets faster', () => { const s = start(), c = range('speed'); expect(c.say!(c.get(s, null), s, null)).toBe('7.5'); expect(c.set(s, 60, null).work.P.loop).toBe(2); expect(c.set(s, 3, null).work.P.loop).toBe(40); expect(c.say!(3, s, null)).toBe('1.5'); });
test('a setting that nobody touched keeps the exact value of the engine', () => { let s = start(); for (const c of controls) if (c.kind === 'range') s = c.set(s, c.get(s, null), null); expect(s.work.P).toEqual(start().work.P); });
test('what is stored comes back, and what is broken takes its start', () => {
  const s = start(); s.work.P.rings = 9; s.work.scale = 'dorian'; s.desk.view = 'bloom'; expect(read(JSON.parse(JSON.stringify(s)))).toEqual(s);
  const t = read({ work: { P: { rings: 400, loop: 'x', bars: [1], tone: NaN, bOrder: 'up' }, scale: 'none', own: { name: 'x', id: 1, stages: [[1]] } }, desk: { view: 'grid', mine: [3, null], sel: { stage: 99 } } }); expect(t.work.P.rings).toBe(12); expect({ ...t.work.P, rings: 5 }).toEqual(start().work.P); expect(t.desk).toEqual(start().desk);
});
test('a built-in progression is never changed: the copy is, and it goes to My chords', () => {
  const was = JSON.stringify(B.PROGRESSIONS), s = { ...start(), desk: { ...start().desk, sel: { stage: 1, voice: 0 } } }, up = (s: St) => edit(s, (l, q) => { l[q.stage][q.voice]++; });
  const a = up(s); expect(progOf(a.work).stages[1][0]).toBe(45); expect(a.work.own!.name).toBe('Line cliché'); const b = up(a); expect(mineOf(b)).toHaveLength(1); expect(progOf(b.work).stages[1][0]).toBe(46);
  const c = choose(b, 0); expect(c.work.own).toBeNull(); const d = up({ ...c, desk: { ...c.desk, sel: { stage: 1, voice: 0 } } }); expect(mineOf(d).map(m => m.name)).toEqual(['Line cliché', 'Line cliché 2']); expect(progOf(choose(d, B.PROGRESSIONS.length).work).stages[1][0]).toBe(46);
  expect(JSON.stringify(B.PROGRESSIONS)).toBe(was); expect(picked({ ...d, work: { ...d.work, own: { ...d.work.own!, stages: [d.work.own!.stages[0]] } } })).toBeNull();
});
test('the engine gets the settings, and gives the notes of them', () => {
  let s = start(); rdr.sound!.follow(s); expect(C.manual).toBeNull(); s = range('rings').set(s, 7, null); s = (by('scale') as Steps<St, null>).set(s, 2, null); rdr.sound!.follow(s); expect(C.P.rings).toBe(7); expect(C.P.scale).toBe(SCALES.dorian); expect(C.manual, 'a new scale glides').not.toBeNull(); expect(events(C.P, 0, 4).length).toBeGreaterThan(7);
});

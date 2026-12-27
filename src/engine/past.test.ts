// What stands behind a picture is a pure thing: the same for each way through time, and the same after Keep.
import { expect, test } from 'vitest';
import { THEMES } from '../themes/index.ts';
import { film, inkOf, picture } from './film.ts';
import { before, MOST, Past, STEP, type Mark } from './past.ts';
import { Walk, type Place, type Rules, type Visit } from './walk.ts';

const t = THEMES.find(q => q.light)!, LONG = .65, rules: Rules = { seed: 7, evolve: 100, pool: t.scenes.map((_, i) => i), colours: 3, palette: 0, wander: false, long: LONG }, from: Visit = { scene: 0, inks: [0, 1, 2], v: [.1, .6, .3, .8] };
const draw = (m: Mark) => picture(t, m.piece, m.u, { density: .5, size: .5, trail: .6, w: 390, h: 560, ears: { bass: 0, high: 0 }, t: m.t }, inkOf(t, 0)).layers[0].numbers, make = (w: Walk, place: Place = w.place) => new Past(t, place, LONG, draw), near = (a: Float32Array, b: Float32Array) => { let n = 0; for (let i = 0; i < a.length; i++) n = Math.max(n, Math.abs(a[i] - b[i])); return a.length === b.length ? n : Infinity; };

test('the steps behind a picture are the same, whatever the pace of the pictures is', () => {
  const run = (dt: number, seconds: number) => { const w = new Walk(t, () => rules, from), p = make(w); for (let i = 0; i < Math.round(seconds / dt); i++) p.go(w, dt, LONG); return p.trail(); };
  const a = run(1 / 60, 21); for (const fps of [30, 24, 7]) { const b = run(1 / fps, 21); expect(b.step).toBe(a.step); expect(b.count).toBe(MOST); expect(near(a.list, b.list), `${fps} a second`).toBeLessThan(1e-3); } expect(a.step).toBe(21 / STEP);
});
test('kept in the middle of a change and opened again: the same steps stand behind it', () => { const w = new Walk(t, () => rules, from), p = make(w); for (let i = 0; i < 40; i++) { p.go(w, .37, LONG); const place = JSON.parse(JSON.stringify({ ...w.place, past: p.behind })), v = new Walk(t, () => rules, place), q = make(v, place), a = p.trail(), b = q.trail(); expect(near(a.list, b.list), `${w.piece.kind} ${i}`).toBe(0); expect(b.part).toBe(a.part); } });
test('a film that closes has its own end behind its beginning', () => {
  const f = film(t, rules, from, 40, true), seconds = f.beats * LONG, step = seconds / Math.round(seconds / STEP), w = f.start(), p = make(w), go = (n: number, k: Walk) => { for (let i = 0; i < n; i++) p.go(k, seconds / n, LONG, step); }; go(300, w); const first = p.trail(); const again = f.start(); go(450, again); const second = p.trail(); expect(near(first.list, second.list)).toBeLessThan(1e-3); expect(second.step - first.step).toBe(Math.round(seconds / STEP)); for (const q of [first, second]) expect(Math.min(q.part, 1 - q.part)).toBeLessThan(1e-3);
});
test('before a beginning that nobody knows the scene has gone round, and what comes in stood in its state', () => {
  const loop = { kind: 'loop' as const, visit: from, beats: t.scenes[0].beats }; expect(before(t, loop, 1, 2).u).toBeCloseTo((loop.beats - 1) / loop.beats); expect(before(t, { ...loop, kind: 'out', door: 'one', beats: 3 }, 1, 2)).toEqual({ piece: loop, u: (loop.beats - 1) / loop.beats, t: 0 }); expect(before(t, { ...loop, kind: 'in', door: 'one', beats: 3 }, 1, 2).u).toBe(0);
});
test('after the steps that are kept nothing can be seen of an older picture, at each length of the echo', () => { for (let e = 0; e <= 1; e += .05) { const n = new Float32Array(t.size * 4); n[27] = e; expect(t.light!.left(n) ** MOST).toBeLessThan(1 / 255); } });
test('what is kept has a piece once, however many marks stand in it: also in the first seconds, where the marks before the beginning are made one by one', () => {
  for (const seconds of [0, .4, 1.3, 2.7, 9]) { const w = new Walk(t, () => rules, from), p = make(w); p.go(w, seconds, LONG); const b = p.behind; expect(b.row.length, `${seconds} s`).toBeLessThanOrEqual(3); b.row.forEach((q, i) => { if (i) expect(q).not.toEqual(b.row[i - 1]); }); expect(b.of.reduce((n, i) => n + i, 0)).toBe(MOST); }
});
test('what was kept before with a piece for each mark opens with the same marks in the same order, and is kept again as the short one', () => {
  for (const seconds of [0, .4, 1.3, 2.7, 9]) { const w = new Walk(t, () => rules, from), p = make(w); p.go(w, seconds, LONG); const b = p.behind, long = { ...b, row: b.row.flatMap((q, i) => Array.from({ length: b.of[i] }, () => ({ ...q }))), of: b.u.map(() => 1) }, place = JSON.parse(JSON.stringify({ ...w.place, past: long })), q = make(new Walk(t, () => rules, place), place);
    expect(near(p.trail().list, q.trail().list)).toBe(0); expect(JSON.stringify(q.behind)).toBe(JSON.stringify(b)); }
});

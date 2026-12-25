// The walk as a pure thing: the same seed gives the same one, it holds, it goes on, it closes.
import { describe, expect, test } from 'vitest';
import { THEMES } from '../themes/index.ts';
import { film, inkOf, picture } from './film.ts';
import type { Frame } from './types.ts';
import { apart, colour, first, lifeOf, links, stays, Walk, type Rules, type Visit } from './walk.ts';

describe.each(THEMES.map(t => [t.id, t] as const))('%s', (_, t) => {
  const pool = t.scenes.map((_, i) => i), rules = (more: Partial<Rules> = {}): Rules => ({ seed: 7, evolve: 100, pool, colours: 3, palette: 0, wander: false, long: .65, ...more });
  /** What stands after each whole beat. */
  const run = (r: Rules, beats: number, step: number) => { const w = new Walk(t, () => r, at(0)), out: string[] = []; let next = 1; for (let n = 1; n * step <= beats + 1e-6; n++) { w.go(step); if (n * step >= next - 1e-6) { out.push(JSON.stringify([w.piece, +w.at.toFixed(4) % w.piece.beats])); next++; } } return out; };
  const at = (scene: number): Visit => ({ scene, inks: [0, 1, 2], v: [.1, .6, .3, .8] }), look = { density: .5, size: .5, w: 390, h: 560, ears: { bass: .5, high: .5 } }, flat = (f: Frame) => [f.ground, ...f.layers.flatMap(l => [Array.from(l.numbers), Array.from(l.table)])];

  test('the same seed gives the same walk, whatever the steps of time are; another seed another one', () => {
    const a = run(rules(), 400, .125); expect(run(rules(), 400, .5)).toEqual(a); expect(run(rules(), 400, 1 / 32)).toEqual(a); expect(run(rules({ seed: 8 }), 400, .125)).not.toEqual(a);
    const w = new Walk(t, () => rules(), at(0)), v = new Walk(t, () => rules(), at(0)); w.go(333.25); for (let i = 0; i < 1333; i++) v.go(.25); expect(w.piece).toEqual(v.piece); expect(flat(picture(t, w.piece, w.u, look, inkOf(t, 0)))).toEqual(flat(picture(t, v.piece, v.u, look, inkOf(t, 0))));
  });
  /** Goes on until the scene has been left, and says after how many seconds. */
  const left = (w: Walk, long = .65) => { const n = w.step; let s = 0; while (w.step === n && s < 9000) { w.go(.5); s += .5 * long; } return s; };
  // before scenes had a life, 100 meant "after each loop", and a scene was there for 5 to 10 seconds
  test('Evolve: 0 holds for ever, the middle is four to five minutes, 100 is 20 to 30 seconds, more is sooner', () => {
    const hold = new Walk(t, () => rules({ evolve: 0 }), at(2)); hold.go(5000); expect(hold.step).toBe(0); expect(hold.scene).toBe(2);
    const w = new Walk(t, () => rules({ evolve: 50 }), at(0)); for (let i = 0; i < 6; i++) { const s = left(w); expect(s).toBeGreaterThan(225); expect(s).toBeLessThan(315); } const q = new Walk(t, () => rules(), at(0)); left(q); for (let i = 0; i < 30; i++) { const s = left(q); expect(s).toBeGreaterThan(15); expect(s).toBeLessThan(35); }
    let was = Infinity; for (let e = 0; e <= 100; e++) { const n = stays(e, .5); expect(n).toBeLessThanOrEqual(was); was = n; } expect(stays(50, .5)).toBeCloseTo(270); for (const k of [0, 1]) { expect(stays(50, k)).toBeGreaterThanOrEqual(240); expect(stays(50, k)).toBeLessThanOrEqual(300); expect(stays(100, k)).toBeGreaterThanOrEqual(20); expect(stays(100, k)).toBeLessThanOrEqual(30); }
  });
  test('the change takes several bars; a scene that comes to stay begins at its beginning, one for half a minute anywhere in its life', () => {
    for (const evolve of [20, 50, 100]) { const w = new Walk(t, () => rules({ evolve }), at(0)); let doors = 0, went = 0; const ages: number[] = []; while (w.step < 1) w.go(1); while (w.step < 5) { const p = w.piece; w.go(.25); if (p.kind !== 'loop') doors += .25; if (w.piece !== p && w.piece.kind === 'loop' && p.kind === 'in') { went++; ages.push(lifeOf(w.piece.visit, w.t)); } } expect(doors / went).toBeGreaterThanOrEqual(12); for (const a of ages) { expect(a).toBeGreaterThan(-.01); expect(a).toBeLessThan(evolve === 100 ? 217 : 7); } if (evolve === 100) expect(Math.max(...ages)).toBeGreaterThan(20); }
  });
  test('the clock: it goes on with the film, faster with Speed; each round of a loop knows its number', () => { const w = new Walk(t, () => rules({ evolve: 0 }), at(0)); w.go(100); expect(w.t).toBeCloseTo(65, 3); expect(w.piece.turn).toBe(Math.floor(100 / t.scenes[0].beats)); const v = new Walk(t, () => rules({ evolve: 0, long: .4 }), at(0)); v.go(100 * .65 / .4); expect(v.t).toBeGreaterThan(75); });
  test('Evolve turned while it runs changes nothing at once', () => { let evolve = 0; const w = new Walk(t, () => rules({ evolve }), at(0)), n = t.scenes[0].beats; w.go(6 * n + 3); evolve = 100; w.go(0); expect([w.piece.kind, Math.round(w.at * 1e6) / 1e6]).toEqual(['loop', 3]); w.go(n - 3); expect(w.step).toBe(1); });
  test('every scene comes, only those of the pool come, and never the same twice in a row', () => {
    const seen = (r: Rules) => { const w = new Walk(t, () => r, at(r.pool[0])), l: number[] = [w.scene]; let n = 0; for (let i = 0; i < 24000; i++) { w.go(1); if (w.step !== n) { n = w.step; l.push(w.piece.kind === 'out' ? -1 : w.scene); } if (l.at(-1) === -1 && w.piece.kind !== 'out') l[l.length - 1] = w.scene; } return l.filter(i => i >= 0); };
    const all = seen(rules()); expect(new Set(all).size).toBe(t.scenes.length); all.forEach((s, i) => { if (i) expect(s).not.toBe(all[i - 1]); }); expect(new Set(seen(rules({ pool: [1, 3] })))).toEqual(new Set([1, 3]));
  });
  test('from each scene there is a way into each other one, in every palette and with one ink', () => {
    for (let p = 0; p < t.palettes.length; p++) for (const colours of [2, 3]) for (const a of pool) for (const b of pool) { const r = rules({ palette: p, colours }), from: Visit = { scene: a, inks: first(r), v: [0, 0, 0, 0] }; expect(links(from, t.scenes[a], t.scenes[b], r, t).length, `${t.scenes[a].id} to ${t.scenes[b].id}`).toBeGreaterThan(0); }
  });
  test('a form always stands out from its ground, and in a full screen the colour that is seen stays', () => {
    let asked = 0;
    for (let p = 0; p < t.palettes.length; p++) for (const wander of [false, true]) { const r = rules({ palette: p, wander, seed: p + 3 }), w = new Walk(t, () => r, at(0)), hex = (s: number) => colour(t, p, s); let was = w.piece; for (let i = 0; i < 9000; i++) { w.go(1); const q = w.piece, far = apart(hex(q.visit.inks[0]), hex(q.visit.inks[1])); asked++; /* each beat is asked; `expect` itself is the slow part, so it speaks only when one is wrong */ if (!(far > 2)) expect(far, q.visit.inks.join()).toBeGreaterThan(2);
      if (q.kind === 'in' && was.kind === 'out') { const seen = (y: typeof q) => { const x = { ...y, visit: { ...y.visit, inks: y.kind === 'in' && y.was ? y.was : y.visit.inks } }; return ( x.door === 'cover' ? [hex(x.visit.inks[1])] : x.door === 'clear' ? [hex(x.visit.inks[0])] : [hex(x.visit.inks[0]), hex(x.visit.inks[1])]); }; expect(seen(q)).toEqual(seen(was)); } was = q; } }
    expect(asked).toBe(t.palettes.length * 2 * 9000);
  });
  test('Next: the loop runs home the shorter way, and goes on; a door that comes in turns round; the scene that is asked for comes without another one between', () => {
    if (t.free) { const w = new Walk(t, () => rules({ evolve: 0 }), at(0)); w.go(1); const was = flat(picture(t, w.piece, w.u, look, inkOf(t, 0))); w.next({}, () => 1); expect([w.step, w.piece.kind, w.piece.since]).toEqual([1, 'out', 1]); const now = flat(picture(t, w.piece, w.u, look, inkOf(t, 0))); (now as number[][]).forEach((l, i) => l.forEach((v, k) => expect(v).toBeCloseTo((was as number[][])[i][k], 4))); w.go(1); expect(w.piece.kind).toBe('out'); }
    else { const w = new Walk(t, () => rules({ evolve: 0 }), at(0)); w.go(1); w.next({}, () => 1); let last = w.at; for (let i = 0; i < 7; i++) { w.go(.125); expect(w.at).toBeLessThan(last); last = w.at; } w.go(.125); expect(w.step).toBe(1); }
    for (let from = 0; from < pool.length; from++) for (const goal of pool) for (const wait of [.5, 6, 9, 10.2, 11, 12.7]) { const v = new Walk(t, () => rules({ seed: from }), at(from)), seen = new Set<number>(); v.go(wait); v.next({ scene: goal }); if (goal !== v.scene || v.piece.kind !== 'loop') expect(v.goal).toBe(goal); let beats = 0; while (!(v.piece.kind === 'loop' && v.scene === goal) && beats < 40) { const a = v.piece; v.go(.25); beats += .25; if (v.piece !== a && v.piece.kind === 'loop') seen.add(v.scene); } expect(v.scene).toBe(goal); expect(beats, `${from} to ${goal} after ${wait}`).toBeLessThanOrEqual(13); seen.delete(goal); expect(seen.size).toBeLessThanOrEqual(1); }
  });
  test('most changes make one form out of another: at most one in three goes through an empty screen', () => { let blank = 0, all = 0; for (let seed = 0; seed < 40; seed++) for (const colours of [2, 3]) { const w = new Walk(t, () => rules({ seed, colours }), at(seed % pool.length)); let was = w.step; for (let i = 0; i < 2000; i++) { w.go(1); if (w.step !== was) { was = w.step; all++; if (['cover', 'clear'].includes(w['through'])) blank++; } } } expect(all).toBeGreaterThan(2000); expect(blank / all).toBeLessThan(1 / 3); expect(blank / all, 'but some do: there the colours change').toBeGreaterThan(.08); });
  test('one ink or two: the scene stays, and a form still stands out from its ground', () => { for (const inks of [[0, 1, 2], [2, 0, 1], [1, 2, 0], [0, 2, 1]] as const) { const w = new Walk(t, () => rules(), { ...at(3), inks: [...inks] }); w.go(2); w.repaint(2); const [g, f, a] = w.piece.visit.inks; expect(g).not.toBe(f); expect(a).toBe(f); expect(Math.max(g, f)).toBeLessThan(2); expect([w.scene, w.at]).toEqual([3, 2]); w.repaint(3); expect(new Set(w.piece.visit.inks).size).toBe(3); } });
  test('a walk goes on from the place where it was kept, also from the middle of a door', () => { const w = new Walk(t, () => rules(), at(0)); for (const n of [5.3, 4.5, 2.2, 30, 3.3]) { w.go(n); const v = new Walk(t, () => rules(), JSON.parse(JSON.stringify(w.place))), a = new Walk(t, () => rules(), w.place); a.go(57.7); v.go(57.7); expect(v.place).toEqual(a.place); expect(new Walk(t, () => rules(), w.place).place).toEqual(w.place); } });
  test('a film that closes: its end is its beginning, with the length that was asked for or near it; it starts at the picture of now', () => {
    for (const [seed, beats, evolve, before] of [[7, 24, 100, 0], [3, 48, 80, 13.3], [11, 96, 100, 200], [5, 24, 0, 311.7], [9, 160, 60, 5], [7, 23, 50, 400], [8, 46, 40, 77.7], [2, 92, 100, 130.1]]) { const r = rules({ seed, evolve }), from: Visit = { scene: seed % t.scenes.length, inks: first(r), v: [.1, .6, .3, .8] }, now = new Walk(t, () => rules({ seed, evolve: 0 }), from); now.go(before); const f = film(t, r, now.place, beats, true); expect(Math.abs(f.beats - beats), `${beats} beats`).toBeLessThanOrEqual(t.scenes[from.scene].beats);
      const draw = (w: Walk) => flat(picture(t, w.piece, w.u, { ...look, t: w.t }, inkOf(t, 0, .6))) as [number[], ...number[][]], w = f.start(), a = draw(now), b = draw(w), far = (a: number[][], b: number[][]) => Math.max(...a.map((l, i) => l.reduce((n, v, k) => Math.max(n, Math.abs(v - b[i][k])), 0))); expect(b, 'it begins with the picture that is on').toEqual(a);
      w.go(f.beats / 2); if (f.beats >= 24) expect(Math.abs(w.t - now.t), 'and the scene lives on in it').toBeGreaterThan(3); w.go(f.beats / 2); expect(w.piece.visit).toEqual(from); expect(w.t).toBeCloseTo(now.t, 6); expect(far(draw(w), b)).toBeLessThan(2e-3); }
    // with Evolve at its end a long film goes to other scenes and comes back
    const f = film(t, rules(), at(0), 150, true), w = f.start(); w.go(f.beats); expect(w.step).toBeGreaterThan(0); expect(w.scene).toBe(0);
  });
  test('an open film begins with the picture of now, also in the middle of a change', () => { const w = new Walk(t, () => rules(), at(0)); while (w.piece.kind !== 'in') w.go(.3); const v = film(t, rules(), w.place, 40, false).start(); expect(v.place).toEqual(w.place); v.go(9); w.go(9); expect(v.place).toEqual(w.place); });
});

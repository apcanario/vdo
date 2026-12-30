// The state, and the ear.
import { expect, test } from 'vitest';
import { Follower, GAP, listenTo, SIZE, type Bands } from './ear.ts';
import { close, plan, score, within } from './out.ts';
import { host } from './host.ts';
import { inkOf, picture } from '../../engine/film.ts';
import { Walk } from '../../engine/walk.ts';
import { THEMES } from '../../themes/index.ts';
import type { Range, Steps } from '../../contract.ts';
import { controls } from './controls.ts';
import { dress, EVOLVE, lead, LENGTHS, onward, paletteAt, palettesOf, pick, read, rules, start, themeOf, undone, visit, type Seen, type St } from './types.ts';

test('what was stored is read again, and nonsense becomes the start', () => {
  const s = start(), odd = { ...s, work: { ...s.work, speed: 33, palette: 'blue', scene: 'rings', pool: ['rings', 'one'], inks: 1 as const }, desk: { ...s.desk, held: true } }; expect(read(JSON.parse(JSON.stringify(odd)))).toEqual(odd);
  const row = [{ kind: 'loop', visit: { scene: 2, inks: [0, 1, 2], v: [0, .5, .5, 1] }, beats: 8 }], from = { row, at: 3.5, step: 4, round: 1 }; expect(read({ work: { ...s.work, from } }).work.from).toEqual(from); for (const no of [{ ...from, at: 90 }, { ...from, row: [] }, { ...from, row: [{ ...row[0], visit: { ...row[0].visit, scene: 99 } }] }, 'x']) expect(read({ work: { ...s.work, from: no } }).work.from).toBe(null);
  for (const raw of [null, 3, { work: { speed: 'fast', palette: 'no', scene: 4, pool: ['no'], evolve: 900 } }]) expect(read(raw).work).toEqual(s.work);
});
test('what was kept before the other palettes came goes on among the first ones, and a new choice opens them all', () => {
  const { ground: _g, first: _f, over: _o, kick: _k, ...old } = start().work, w = read({ work: { ...old, palette: 'rose', wander: true } }).work; expect([w.first, w.ground, w.palette, lead(w)]).toEqual([true, 'own', 'rose', null]); expect(themeOf(w).palettes.length).toBe(8); expect(palettesOf(w).length).toBeGreaterThan(16); expect(read({ work: w }).work).toEqual(w);
  const c = controls.find(c => c.id === 'palette') as Steps<St, Seen>, s = c.set({ ...start(), work: w }, 12, null); expect(s.work.first).toBe(false); expect(s.work.palette).toBe(c.steps(s, null)[12].id); expect(c.get(s, null)).toBe(12);
});
test('one effect takes the place of the other, with its strength; at 0 it stays chosen; None takes all away', () => {
  const c = (id: string) => controls.find(c => c.id === id) as Range<St, Seen>, e = controls.find(c => c.id === 'effect') as Steps<St, Seen>, at = (s: St) => e.steps(s, null)[e.get(s, null)].id, to = (s: St, id: string) => e.set(s, e.steps(s, null).findIndex(q => q.id === id), null);
  let s = to(start(), 'film'); expect(s.work.over.film).toBe(50); s = c('strength').set(s, 0, null); expect([at(s), c('strength').there!(s, null)]).toEqual(['film', true]); s = c('strength').set(s, 80, null); expect(s.work.over.film).toBe(80);
  s = c('over-glow').set(s, 90, null); s = c('strength').set(s, 20, null); expect([at(s), s.work.over.film, s.work.over.glow]).toEqual(['film', 20, 90]); s = to(s, 'tape'); expect([s.work.over.tape, s.work.over.film, s.work.over.glow]).toEqual([20, 0, 0]);
  s = to(s, 'none'); expect(lead(s.work)).toBe(null); s = c('over-glow').set(s, 30, null); expect(at(s)).toBe('glow'); expect(read(JSON.parse(JSON.stringify(s)))).toEqual(s);
});
const tone = (hz: number, rate = 48000) => Float32Array.from({ length: SIZE }, (_, i) => Math.sin(2 * Math.PI * hz * i / rate) * .5);
test('the ear: a low tone is bass, a high one is high', () => { const a = listenTo(tone(80), 0, 48000), b = listenTo(tone(4000), 0, 48000); expect(a[0]).toBeGreaterThan(a[2] + 20); expect(b[2]).toBeGreaterThan(b[0] + 20); });
test('a level swells at most twice in a second, however fast the sound beats', () => {
  for (const hz of [1, 2, 3, 5, 9]) for (const hold of [0, .35, 1]) { const f = new Follower(), ups: number[] = []; let was = 0, up = false; for (let i = 0; i < 1200; i++) { const t = i / 60, on = (t * hz) % 1 < .3, b: Bands = on ? [-10, -20, -20, -8] : [-70, -70, -70, -70]; f.step(1 / 60, b, hold); const v = f.ears.bass; if (v > was + 1e-6 && !up) { up = true; ups.push(t); } else if (v < was - 1e-6) up = false; was = v; } expect(ups.length, `${hz} Hz`).toBeGreaterThan(2); for (let i = 1; i < ups.length; i++) expect(ups[i] - ups[i - 1]).toBeGreaterThan(GAP - .04); }
});
test('with no sound the levels fall to nothing', () => { const f = new Follower(); for (let i = 0; i < 60; i++) f.step(1 / 60, [-10, -10, -10, -5], .3); expect(f.ears.bass).toBeGreaterThan(.2); for (let i = 0; i < 600; i++) f.step(1 / 60, null, .3); expect(f.ears.bass).toBeLessThan(.001); });
test('the sound of a loop closes, and what is heard at its end leads into its beginning', () => {
  const n = 48000 * 2, x = Float32Array.from({ length: n + 9600 }, (_, i) => Math.sin(i * .031) * .4), o = close(x, n); expect(Math.abs(o[0] - x[n])).toBeLessThan(1e-6); expect(o.length).toBe(n);
  const beat = Float32Array.from({ length: n }, (_, i) => Math.sin(i * .01) * Math.exp(-(i % 24000) / 4000)), s = score(beat, 48000, 60, 2, .3, true), four = new Float32Array(n * 4); for (let i = 0; i < 4; i++) four.set(beat, i * n); const on = score(four, 48000, 240, 8, .3, false); expect(s.length).toBe(60);
  // the round after the last one would be the same: so the end leads into the beginning
  s.forEach((e, i) => { if (i > 1) expect(Math.abs(e.bass - on[180 + i].bass), `picture ${i}`).toBeLessThan(.03); });
});
test('a film in the shape of the screen has the shape of the picture on the page, and goes into an encoder', () => { for (const [w, h] of [[390, 561], [844, 1012], [821, 820], [1170, 2532], [300, 40], [7, 7]]) { const [W, H] = within(w, h); expect(W % 2 + H % 2).toBe(0); expect(Math.min(W, H)).toBeLessThanOrEqual(1080); expect(Math.max(W, H)).toBeLessThanOrEqual(1920); expect(Math.abs(W / H / (w / h) - 1), `${w} x ${h}`).toBeLessThan(.01); } expect(within(1080, 1920)).toEqual([1080, 1920]); });
test('a film is as long as it was asked for: each scene, length and tempo, a loop and an open one; its beat stays between the fastest film and the slowest', () => {
  let off = 0, far = 0; for (const t of THEMES) for (const q of t.scenes) for (const speed of [0, 23, 60, 81, 100]) for (const evolve of [0, 100]) for (const closed of [true, false]) for (const seconds of LENGTHS) { const s0 = dress(start(), t), s: St = { ...s0, work: { ...s0.work, scene: q.id, speed, evolve }, desk: { ...s0.desk, closed, seconds } }, w = new Walk(t, () => rules(s), visit(s)); w.go(5.3); const f = plan(s, w.place), l = f.beats * f.long; off = Math.max(off, Math.abs(l - seconds)); far = Math.max(far, .375 - f.long, f.long - 1.5); if (closed) { const v = f.start(), a = v.place; v.go(f.beats); if (Math.abs(v.at - a.at) > 1e-6 || v.piece.visit.scene !== a.row[0].visit.scene) expect([v.at, v.scene], `${q.id} ${speed} ${seconds}`).toEqual([a.at, a.row[0].visit.scene]); } }
  expect(off, 'seconds').toBeLessThan(1e-6); expect(far).toBeLessThan(1e-9);
});
test('Next is a step that Undo can take back: the state knows what was on the screen', () => {
  const s = start(), on = { scene: 4, inks: [0, 2, 1] as [number, number, number], v: [.1, .2, .3, .4] }, n = onward(s, on), stored = read(JSON.parse(JSON.stringify(n))); expect(stored).toEqual(n); expect(undone(n, { ...n, work: s.work })).toEqual(on); expect(undone(stored, { ...stored, work: s.work })).toEqual(on);
  expect(undone(n, { ...n, work: { ...s.work, scene: 'ball' } }), 'another change is no Next').toBe(null); expect(undone(s, n)).toBe(null); let many = s; for (let i = 0; i < 200; i++) many = onward(many, on); expect(many.desk.left.length).toBeLessThanOrEqual(60); expect(read({ desk: { left: [3, { call: 1, visit: { ...on, scene: 99 } }] } }).desk.left).toEqual([]);
});
test('each theme can be put on, stored and read again; the sound and the format stay', () => { for (const t of THEMES) for (const u of THEMES) { const s = dress({ ...start(), work: { ...start().work, source: 'beat', format: '4:5' } }, t), n = dress(s, u); expect(n.work.theme).toBe(u.id); expect(read(JSON.parse(JSON.stringify(n)))).toEqual(n); expect([n.work.source, n.work.format]).toEqual(['beat', '4:5']); if (t === u) expect(n).toBe(s); } });
test('a stored place with what stands behind it is read whole, or without it', () => {
  const s = dress(start(), THEMES.find(t => t.light)!), row = [{ kind: 'loop' as const, visit: { scene: 2, inks: [0, 1, 2] as [number, number, number], v: [0, .5, .5, 1] }, beats: 8 }], past = { row, of: [3], u: [.1, .2, .3], part: .5 }, from = { row, at: 3.5, step: 4, round: 1, past }; expect(read({ ...s, work: { ...s.work, from } }).work.from).toEqual(from);
  for (const no of [{ ...past, of: [2] }, { ...past, u: [.1, .2, 7] }, { ...past, row: [{ ...row[0], beats: 0 }] }, { ...past, part: 4 }, 5]) expect(read({ ...s, work: { ...s.work, from: { ...from, past: no } } }).work.from).toEqual({ row, at: 3.5, step: 4, round: 1 });
});
test('a blow is heard once, with its age; a tone in the middle is no bass', () => { const f = new Follower(); let blows = 0, was = 9; for (let i = 0; i < 240; i++) { f.step(1 / 60, i % 60 < 12 ? [-10, -40, -40, -9] : [-70, -70, -70, -70], .3); if (f.heard.age < was) blows++; was = f.heard.age; expect(f.heard.beat).toBeLessThanOrEqual(1); } expect(blows).toBe(4); const m = new Follower(); for (let i = 0; i < 60; i++) m.step(1 / 60, listenTo(tone(600), 0, 48000), .3); expect(m.heard.middle).toBeGreaterThan(m.heard.bass + .2); });
// The step over the join can be a large one, when it lies on a blow of the sound. What counts: the picture that would follow the last one is the first one.
for (const theme of THEMES) test(`${theme.id}: a closed film with its sound goes over into its own beginning, from each moment that it begins at`, () => {
  const c = controls.find(c => c.id === 'theme') as Steps<St, Seen>, q = start(), s0 = c.set(q, c.steps(q, null).findIndex(t => t.id === theme.id), null), s: St = { ...s0, work: { ...s0.work, source: 'beat', evolve: 100, speed: 100 }, desk: { ...s0.desk, seconds: 3, closed: true } }, ink = inkOf(themeOf(s.work), paletteAt(s.work), s.work.drift / 100), walk = new Walk(theme, () => rules(s), visit(s));
  for (const more of [0, 1.7, 1.6, 7.3]) {
    walk.go(more); const f = plan(s, walk.place), long = f.long, seconds = f.beats * long, n = Math.round(seconds * 15), rate = 48000, blow = Math.round(long * rate), mono = Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => Math.sin(i * .01) * Math.exp(-(i % blow) / 4000)), heard = score(mono, rate, n, seconds, s.work.hold / 100, true), w = f.start();
    const shot = (i: number) => { const l = picture(theme, w.piece, w.u, { density: .5, size: .5, trail: 0, w: 1080, h: 1080, long, t: w.t, ears: host.ears(heard[i % n], s) }, ink); return JSON.stringify(l, (_, v) => ArrayBuffer.isView(v) ? Array.from(v as Float32Array) : v); }, flat = (t: string) => (t.match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number), first = flat(shot(0)); let last = first;
    for (let i = 1; i <= n; i++) { w.go(f.beats / n); if (i === n - 1) last = flat(shot(i)); } const after = flat(shot(n)), far = (a: number[]) => a.length === first.length ? a.reduce((m, v, i) => Math.max(m, Math.abs(v - first[i])), 0) : Infinity;
    expect(far(after), `from ${walk.total} beats`).toBeLessThan(1e-3); expect(far(last), 'and the last picture is another one').toBeGreaterThan(1e-3);
  }
});
test('each scene has one entry with all that it needs, and one plain name', () => {
  for (const t of THEMES) { const ids = t.scenes.map(s => s.id), names = t.scenes.map(s => s.name); expect([...t.entries.map(e => e.scene)].sort(), t.id).toEqual([...ids].sort()); expect(new Set(names).size).toBe(names.length); for (const e of t.entries) { expect(t.palettes.map(p => p.id), e.scene).toContain(e.palette); expect(e.pool, e.scene).toContain(e.scene); expect(e.pool.length).toBeGreaterThan(1); for (const id of e.pool) expect(ids).toContain(id); if (t.light) expect(e.trail, e.scene).toBeDefined(); } }
});
test('a scene that is picked sets all of its own, whatever was there before; the rest stays', () => {
  for (const t of THEMES) for (const e of t.entries) { const s0 = dress(start(), t), odd: St = { ...s0, work: { ...s0.work, ground: 'white', first: true, wander: true, inks: 1, speed: 3, pool: [t.scenes[0].id], drift: 11, source: 'beat', format: '1:1', from: { row: [], at: 0, step: 0, round: 0 } }, desk: { ...s0.desk, held: true } }, a = pick(odd, e.scene), { was: _w, ...own } = e; expect(a.work).toEqual({ ...odd.work, wander: false, first: false, from: null, ...own, call: odd.work.call + 1 }); expect(a.desk).toEqual(odd.desk); expect(read(JSON.parse(JSON.stringify(a)))).toEqual({ ...a, work: { ...a.work, pool: t.scenes.map(s => s.id).filter(id => e.pool.includes(id)) } }); }
});
test('what was stored with a name of the old list opens as the scene that has taken it over', () => {
  const OLD = { swiss: 'signal bodies print tiles solo grille arcs giant rush', phosphor: 'embers eon kiln lore merge dive coast notes console silk deep quiet surge', brutalist: 'heavy letters site crash monolith crowd', liquid: 'chart paper comb stream' };
  // Escape came later: nothing is stored with an old name of it
  for (const t of THEMES.filter(t => t.id !== 'escape')) for (const id of OLD[t.id as keyof typeof OLD].split(' ')) { const e = t.entries.find(e => e.was?.includes(id))!; expect(e, id).toBeDefined(); for (const w of [{ theme: t.id, preset: id }, ...(t.scenes.some(s => s.id === id) ? [] : [{ theme: t.id, scene: id }])]) expect(read({ work: w }).work, `${t.id} ${id}`).toMatchObject({ scene: e.scene, palette: e.palette, speed: e.speed, evolve: EVOLVE, seed: e.seed }); }
  // a scene that has the name of an old one is itself, and a film that was kept keeps its values
  expect(read({ work: { theme: 'phosphor', scene: 'chart', speed: 77, drift: 5 } }).work).toMatchObject({ scene: 'chart', speed: 77 }); expect(read({ work: { theme: 'swiss', scene: 'one', preset: 'rush', speed: 77, drift: 5 } }).work).toMatchObject({ scene: 'one', speed: 77 });
});
test('each scene stays its minutes: Evolve is at its middle for all, and one that a person has set goes with them', () => {
  for (const t of THEMES) for (const e of t.entries) { expect(pick(dress(start(), t), e.scene).work.evolve, e.scene).toBe(EVOLVE); for (const evolve of [0, 90]) { const s = start(), mine: St = { ...s, work: { ...s.work, evolve } }; expect(pick(dress(mine, t), e.scene).work.evolve).toBe(evolve); } }
});

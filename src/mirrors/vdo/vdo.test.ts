// The state, and the ear.
import { expect, test } from 'vitest';
import { Follower, GAP, listenTo, SIZE, type Bands } from './ear.ts';
import { close, score, within } from './out.ts';
import { onward, read, start, undone } from './types.ts';

test('what was stored is read again, and nonsense becomes the start', () => {
  const s = start(), odd = { ...s, work: { ...s.work, speed: 33, palette: 'blue', scene: 'rings', pool: ['rings', 'one'], inks: 1 as const }, desk: { ...s.desk, held: true } }; expect(read(JSON.parse(JSON.stringify(odd)))).toEqual(odd);
  const row = [{ kind: 'loop', visit: { scene: 2, inks: [0, 1, 2], v: [0, .5, .5, 1] }, beats: 8 }], from = { row, at: 3.5, step: 4, round: 1 }; expect(read({ work: { ...s.work, from } }).work.from).toEqual(from); for (const no of [{ ...from, at: 90 }, { ...from, row: [] }, { ...from, row: [{ ...row[0], visit: { ...row[0].visit, scene: 99 } }] }, 'x']) expect(read({ work: { ...s.work, from: no } }).work.from).toBe(null);
  for (const raw of [null, 3, { work: { speed: 'fast', palette: 'no', scene: 4, pool: ['no'], evolve: 900 } }]) expect(read(raw).work).toEqual(s.work);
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
test('Next is a step that Undo can take back: the state knows what was on the screen', () => {
  const s = start(), on = { scene: 4, inks: [0, 2, 1] as [number, number, number], v: [.1, .2, .3, .4] }, n = onward(s, on), stored = read(JSON.parse(JSON.stringify(n))); expect(stored).toEqual(n); expect(undone(n, { ...n, work: s.work })).toEqual(on); expect(undone(stored, { ...stored, work: s.work })).toEqual(on);
  expect(undone(n, { ...n, work: { ...s.work, scene: 'ball' } }), 'another change is no Next').toBe(null); expect(undone(s, n)).toBe(null); let many = s; for (let i = 0; i < 200; i++) many = onward(many, on); expect(many.desk.left.length).toBeLessThanOrEqual(60); expect(read({ desk: { left: [3, { call: 1, visit: { ...on, scene: 99 } }] } }).desk.left).toEqual([]);
});

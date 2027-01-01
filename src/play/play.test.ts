// Play with no page: the bar, the tempo, the swing back, the limit of the light, and the answer of each theme as numbers.
import { describe, expect, test } from 'vitest';
import { Calm } from '../engine/calm.ts';
import { HANDS } from '../engine/feel.ts';
import { inkOf, picture } from '../engine/film.ts';
import { THEMES } from '../themes/index.ts';
import { banks } from './banks.ts';
import { BAR, Ear, nextBar, Taps } from './beat.ts';
import { Fingers, pack, rests } from './hand.ts';
import { laid } from './mix.ts';
import { HAND } from '../effects/index.ts';

test('the next bar: never this moment, and a tap just before it waits for the one after', () => { expect(nextBar(0)).toBe(4); expect(nextBar(3.5)).toBe(4); expect(nextBar(3.95)).toBe(8); expect(nextBar(4)).toBe(8); expect(BAR).toBe(4); });
test('each scene of each theme has one pad', () => { const l = banks(THEMES).flatMap(b => { expect(b.pads.length).toBeLessThanOrEqual(8); return b.pads.map(p => `${p.theme} ${p.scene}`); }); expect(new Set(l).size).toBe(l.length); expect(l.length).toBe(THEMES.reduce((n, t) => n + t.scenes.length, 0)); });
describe('tempo', () => {
  test('three taps give it, the first tap is the first beat of the bar, a pause begins anew', () => { const t = new Taps(); expect(t.tap(1)).toEqual({ long: null, beat: 0 }); t.tap(1.5); const a = t.tap(2); expect(a.long).toBeCloseTo(.5); expect(a.beat).toBe(2); expect(t.tap(9)).toEqual({ long: null, beat: 0 }); });
  test('taps that are not even give the mean, and it stays between 40 and 160', () => { const t = new Taps(); let a = t.tap(0); for (let i = 1; i < 9; i++) a = t.tap(i * .48 + (i % 2 ? .02 : -.02)); expect(a.long!).toBeGreaterThan(.47); expect(a.long!).toBeLessThan(.49); const u = new Taps(); for (let i = 0; i < 5; i++) a = u.tap(i * .2); expect(a.long!).toBeGreaterThanOrEqual(.375); });
  for (const bpm of [84, 100, 120, 128, 150]) test(`by ear: ${bpm}`, () => {
    const e = new Ear(), long = 60 / bpm; let got = null as ReturnType<Ear['hear']>; for (let i = 0; i < 60 * 9; i++) { const t = i / 60 + .013, p = (t - .21 + long) % long; got = e.hear(t, -14 - 60 * Math.min(.5, p) + 3 * Math.sin(i * 1.7)) ?? got; }
    expect(got).not.toBeNull(); expect(Math.abs(60 / got!.long - bpm)).toBeLessThan(1.5); let off = (got!.at - .21) / long; off -= Math.round(off); expect(Math.abs(off)).toBeLessThan(.12);
  });
  test('by ear: a steady noise and silence give nothing', () => { const e = new Ear(); let n = 0; for (let i = 0; i < 600; i++) if (e.hear(i / 60, -20)) n++; expect(n).toBe(0); expect(e.hear(11, null)).toBeNull(); });
});
describe('the hand', () => {
  test('it is there in the first picture, and rests on a beat after it has let go', () => { const f = new Fingers(); f.down(1, .1, .2, 1, 2); expect(f.touch(1, 2, .5).k).toBeGreaterThan(.5); expect(f.touch(1.4, 2.8, .5).k).toBeGreaterThan(.99); f.up(1, 1.4, 2.8); const end = rests(2.8); expect(end).toBe(5); expect(f.touch(1.4, 2.8, .5).k).toBeGreaterThan(.99); expect(f.touch(3, end, .5).k).toBe(0); expect(f.alive(9, 9, .5)).toBe(false); let low = 1; for (let b = 2.8; b < 5; b += .05) low = Math.min(low, f.touch(1.4 + b * .5 - 1.4, b, .5).k); expect(low, 'it swings through').toBeLessThan(-.05); });
  test('two fingers turn and bring nearer, and that goes back too', () => { const f = new Fingers(); f.down(1, -.2, 0, 0, 0); f.down(2, .2, 0, 0, 0); f.move(2, -.2, .6, .1, .5); const q = f.turned(.2); expect(q.turn).toBeCloseTo(Math.PI / 2); expect(q.zoom).toBeGreaterThan(1.3); expect(q.zoom).toBeLessThan(1.5); f.up(2, .2, .4); expect(f.turned(rests(.4)).zoom).toBe(1); });
  test('Hold: it stays when the finger goes, and swings back when Hold ends', () => { const f = new Fingers(); f.stay = true; f.down(1, .1, .1, 0, 0); f.up(1, 1, 2); expect(f.touch(9, 18, .5).k).toBeGreaterThan(.99); f.release(9, 18); expect(f.touch(9.05, 18.1, .5).k).toBeGreaterThan(.3); expect(f.touch(11, rests(18), .5).k).toBe(0); expect(f.on).toBe(false); });
  test('Hold: two fingers that come down again change nothing until they move', () => { const f = new Fingers(); f.stay = true; f.down(1, -.2, 0, 0, 0); f.down(2, .2, 0, 0, 0); f.move(2, -.2, .6, .1, .5); const near = f.turned(.2).zoom; expect(near).toBeGreaterThan(1.3); f.up(2, .2, .4); f.up(1, .2, .4); expect(f.turned(.5).zoom).toBeCloseTo(near); f.down(1, -.2, 0, .6, 1); f.down(2, -.2, .6, .6, 1); expect(f.turned(1).zoom).toBeCloseTo(near); f.move(1, -.2, 0, .7, .5); f.move(2, -.2, .6, .7, .5); expect(f.turned(1.1).zoom).toBeCloseTo(near); f.move(2, -.2, .8, .8, .5); expect(f.turned(1.2).zoom).toBeGreaterThan(near); });
  test('no jump when the first finger goes and the second stays', () => { const f = new Fingers(); f.down(1, -.3, 0, 0, 0); f.down(2, .3, 0, 0, 0); const a = f.touch(1, 2, .5).x; f.up(1, 1, 2); expect(Math.abs(f.touch(1, 2, .5).x - a)).toBeLessThan(.01); expect(f.touch(2, 4, .5).x).toBeCloseTo(.3); });
  test('a move leaves a trace that is gone after a moment', () => { const f = new Fingers(); f.down(1, 0, 0, 0, 0); for (let i = 1; i < 20; i++) f.move(1, i * .02, 0, i / 60, .5); const push = (t: number) => f.touch(t, t * 2, .5).way.reduce((n, w) => n + Math.abs(w.dx), 0); expect(push(20 / 60)).toBeGreaterThan(.1); for (let i = 21; i < 200; i++) push(i / 60); expect(push(3.5)).toBe(0); });
});
for (const t of THEMES) test(`${t.name} answers a finger in every scene, and is itself again without one`, () => {
  const f = new Fingers(); f.w = .5; f.h = .8; f.down(1, .2, .3, 0, 0); const l = { density: .5, size: .5, trail: .5 }, of = (scene: number, hand: boolean) => { const q = f.touch(.3, .6, .5), look = { ...(hand ? t.play!.look?.(l, q) ?? l : l), w: 390, h: 620, ears: { bass: 0, high: 0 } }, p = picture(t, { kind: 'loop', visit: { scene, inks: [0, 1, 2], v: [.1, .6, .3, .8] }, beats: 8 }, .3, look, inkOf(t, 0)); return hand ? t.play!.hand(p, q) : p; };
  t.scenes.forEach((_, i) => { const a = of(i, false), b = of(i, true); expect(JSON.stringify([a.hand, a.layers.map(l => [...l.numbers, ...l.table])])).not.toBe(JSON.stringify([b.hand, b.layers.map(l => [...l.numbers, ...l.table])])); expect(a.hand).toBeUndefined(); for (const q of b.layers) expect([...q.numbers, ...q.table].every(Number.isFinite)).toBe(true); });
  expect(pack(f.touch(.3, .6, .5), 1, 1, 1).length).toBe(HANDS * 4);
});
test('effects: each is in the numbers while it is held, and nothing is left of it after', () => {
  const none = { glitch: 0, zoom: 0, invert: 0, freeze: 0 }, of = (m: Partial<typeof none>) => laid({}, { seed: 1, t: 1, loop: 0, kick: 0 }, { bass: 0, high: 0 }, 1, 1.5, { ...none, ...m }, { x: 0, y: 0, turn: 0, zoom: 1 }, { x: 0, y: 0 }, 1).numbers, o = HAND * 4;
  expect(of({ zoom: 1 })[o + 3]).toBeGreaterThan(1.5); expect(of({ invert: 1 })[o + 5]).toBe(1); expect(of({ glitch: 1 })[8]).toBe(1); const n = of({}); expect([n[o + 2], n[o + 3], n[o + 4], n[o + 5], n[8]]).toEqual([0, 1, 0, 0, 0]);
});
describe('the limit of the light', () => {
  const WIDE = 24, HIGH = 24, flat = (v: number) => new Array(WIDE * HIGH * 4).fill(v);
  /** Turns of the light in the worst second, as the page tests count them. */
  const worst = (feed: (i: number) => number[], fps = 60, s = 8) => { const c = new Calm(); let now: number[] | null = null, last = -1, dir = 0, top = 0, shown = 0; const turns: number[] = [], lin = (v: number) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; for (let i = 0; i < fps * s; i++) { const p = feed(i), k = c.let(p, WIDE, HIGH, i / fps); now = now ? now.map((v, n) => Math.round(v + (p[n] - v) * k)) : p; if (k === 1) shown++; const l = lin(now[0]); if (last < 0) last = l; const d = l - last; if (Math.abs(d) >= .1) { if (Math.sign(d) !== dir) { dir = Math.sign(d); turns.push(i / fps); } last = l; } else if (Math.sign(d) === dir) last = l; while (turns.length && turns[0] < i / fps - 1) turns.shift(); top = Math.max(top, turns.length / 2); } return { top, shown: shown / fps / s }; };
  for (const n of [1, 2, 3, 5, 8, 15]) test(`black and white by turns, each ${n} pictures: two flashes in a second and no more`, () => { expect(worst(i => flat(Math.floor(i / n) % 2 ? 255 : 0)).top).toBeLessThanOrEqual(2); });
  test('a film that gets more or less sharp meanwhile is held too', () => { const SIZES = [[24, 24], [16, 9], [9, 16], [32, 18]]; for (const every of [3, 6, 13, 30]) { const c = new Calm(); let on = 0, last = 0, dir = 0, top = 0; const turns: number[] = []; for (let i = 0; i < 900; i++) { const t = i / 60, [w, h] = SIZES[Math.floor(i / every) % 4], v = Math.floor(i / 6) % 2 ? 255 : 0; on += (v - on) * c.let(new Array(w * h * 4).fill(v), w, h, t); const l = (on / 255) ** 2.2, d = l - last; if (Math.abs(d) >= .1) { if (Math.sign(d) !== dir) { dir = Math.sign(d); turns.push(t); } last = l; } else if (Math.sign(d) === dir) last = l; while (turns.length && turns[0] < t - 1) turns.shift(); top = Math.max(top, turns.length / 2); } expect(top, `another size each ${every} pictures`).toBeLessThanOrEqual(2); } });
  test('one tap, and a light that swells slowly, come through whole', () => { expect(worst(i => flat(i > 60 ? 255 : 0)).shown).toBe(1); expect(worst(i => flat(128 + 120 * Math.sin(i / 60 * 5))).shown).toBe(1); });
  test('a quarter of the picture alone is held too', () => { const q = (on: boolean) => { const a = flat(0); if (on) for (let y = 0; y < HIGH / 2; y++) for (let x = 0; x < WIDE / 2; x++) a.fill(255, (y * WIDE + x) * 4, (y * WIDE + x) * 4 + 4); return a; }; expect(worst(i => q(i % 6 < 3)).top).toBeLessThanOrEqual(2); });
});

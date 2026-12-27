// A recorded bar that plays by itself: what is kept of it, and the hand that comes out of that at any moment.
import { describe, expect, test } from 'vitest';
import { Past, STEP } from '../engine/past.ts';
import { dress, onward, pick, read, start, themeOf, visit, type St } from '../mirrors/vdo/types.ts';
import { Host } from '../mirrors/vdo/host.ts';
import { THEMES } from '../themes/index.ts';
import { BAR } from './beat.ts';
import { PlayFilm } from './film.ts';
import { Fingers } from './hand.ts';
import { Loop } from './loop.ts';
import { bar, kept, Repeat, type Bar, type Now } from './repeat.ts';

const LONG = .5, plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));
type Does = (f: Fingers, pos: number, t: number, beat: number, long: number) => void;
/** A bar that `does` has played, 60 steps in a second: the hand at each step of the next rounds, and what is kept. */
function played(does: Does, long = LONG) {
  const f = new Fingers(), l = new Loop(); let t = 0, beat = 0; l.tap(0); const step = (d: Does) => { d(f, beat - 4, t, beat, long); l.now(f, t, beat, long); t += 1 / 60; beat += 1 / 60 / long; l.go(1 / 60 / long); }; while (l.state !== 'repeats') step(l.state === 'records' || beat > 3.99 ? does : () => {});
  f.none(t, beat); for (let i = 0; i < 2 * BAR * long * 60; i++) step(() => {}); const seen: { pos: number; x: number; y: number; k: number; turn: number; zoom: number }[] = []; for (let i = 0; i < BAR * long * 60; i++) { l.now(f, t, beat, long); const q = f.touch(t, beat, long), two = f.turned(beat); seen.push({ pos: l.pos, x: q.x, y: q.y, k: q.k, turn: two.turn, zoom: two.zoom }); t += 1 / 60; beat += 1 / 60 / long; l.go(1 / 60 / long); }
  return { bar: kept(l)!, seen, raw: l.moments.length };
}
/** A wave from the left to the right from beat 1 to 3, and a tap at 3.5. */
const wave = (): Does => { let on = false, hit = false; return (f, p, t, beat, long) => { const x = -.4 + .4 * (p - 1), y = .3 * Math.sin(p * 3); if (p >= 1 && p < 3) { if (!on) { f.down(1, x, y, t, beat); on = true; } else f.move(1, x, y, t, long); } else if (on) { f.up(1, t, beat); on = false; } if (p >= 3.5 && !hit) { hit = true; f.down(2, .1, -.2, t, beat); f.up(2, t, beat); } }; };
/** Two fingers that turn the picture by a radian and bring it nearer. */
const turn = (): Does => { let on = false; return (f, p, t, beat, long) => { if (p >= .5 && p < 2.5) { const a = (p - .5) / 2; if (!on) { f.down(1, -.2, 0, t, beat); f.down(2, .1, 0, t, beat); on = true; } f.move(2, -.2 + (.3 + .2 * a) * Math.cos(a), (.3 + .2 * a) * Math.sin(a), t, long); } else if (on) { f.up(2, t, beat); f.up(1, t, beat); on = false; } }; };
const flat = (n: Now) => [n.touch?.x ?? 0, n.touch?.y ?? 0, n.touch?.k ?? 0, n.two.turn, n.two.zoom, ...(n.touch?.way.flatMap(w => [w.x, w.y, w.dx, w.dy, w.mark]) ?? [])], far = (a: number[], b: number[]) => a.length === b.length ? a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0) : Infinity;

describe('a bar that is kept', () => {
  test('it is small, whole numbers of a hand, and read again as it was', () => { for (const does of [wave(), turn()]) { const q = played(does); expect(q.raw).toBeGreaterThan(40); expect(q.bar.moves.length).toBeLessThan(60); expect(JSON.stringify(q.bar).length).toBeLessThan(3500); expect(bar(plain(q.bar))).toEqual(q.bar); } });
  test('a hand that is never still is kept in at most 240 moments', () => { let n = 5; const luck = () => (n = n * 16807 % 2147483647) / 2147483647, q = played((f, p, t, beat, long) => { if (p < 0) return; f.down(1, 0, 0, t, beat); f.move(1, luck() - .5, luck() - .5, t, long); }, 1.5); expect(q.raw).toBeGreaterThan(300); expect(q.bar.moves.length).toBeLessThanOrEqual(240); expect(bar(plain(q.bar))).toEqual(q.bar); });
  test('it plays the hand that Play has played: place, strength and the turn of two fingers', () => {
    // Play takes 60 steps in a second, so a moment of it is known to one of them: the nearest within one step counts
    for (const [name, does] of [['a wave', wave()], ['two fingers', turn()]] as const) { const q = played(does), r = new Repeat({ ...q.bar, at: 0 }), D = 1 / 60 / LONG; let n = 0, off = 0; for (const s of q.seen) { if (s.k <= .3 && Math.abs(s.turn) <= .3) continue; n++; off = Math.max(off, Math.min(...[-1, -.5, 0, .5, 1].map(d => { const h = r.now(.5, .5, LONG, s.pos + d * D), at = h.touch ?? { x: 9, y: 9, k: 0 }; return Math.max(Math.hypot(at.x - s.x, at.y - s.y) * +(s.k > .3), Math.abs(h.two.turn - s.turn), Math.abs(h.two.zoom - s.zoom), Math.abs(at.k - s.k) / 4); }))); } expect(n, name).toBeGreaterThan(40); expect(off, name).toBeLessThan(.03); }
  });
  test('a moment is the same whichever way the film came to it, and each round is the same as the first', () => {
    const b = played(wave()).bar, one = new Repeat(b), two = new Repeat(b); for (let i = 0; i < 700; i++) one.go(.0137); two.go(700 * .0137); expect(far(flat(one.now(.5, .7, LONG)), flat(two.now(.5, .7, LONG)))).toBeLessThan(1e-6);
    for (const at of [0, .4, 1.03, 2.2, 3.51, 3.9]) { const r = new Repeat({ ...b, at }), a = flat(r.now(.5, .7, LONG)); for (const rounds of [1, 2, 40]) expect(far(a, flat(new Repeat({ ...b, at }).now(.5, .7, LONG, rounds * BAR))), `${at}, ${rounds}`).toBeLessThan(1e-3); r.now(.5, .7, LONG, 3); expect(flat(r.now(.5, .7, LONG)), 'and back').toEqual(a); }
  });
  test('from picture to picture it goes no farther than the hand in Play does, also at 60 in a second between two steps', () => { const q = played(wave()), way = (l: { x: number; y: number }[]) => l.reduce((m, p, i) => i ? Math.max(m, Math.hypot(p.x - l[i - 1].x, p.y - l[i - 1].y)) : 0, 0), r = new Repeat({ ...q.bar, at: 1.2 }), l = Array.from({ length: 240 }, () => { r.go(1 / 60 / LONG); const { touch } = r.now(.5, .5, LONG); return touch ?? { x: NaN, y: 0 }; }).filter(p => p.x === p.x); expect(l.length).toBeGreaterThan(100); expect(way(l)).toBeLessThan(1.25 * way(q.seen.filter(s => s.k))); });
});
describe('a film with a recorded bar', () => {
  const hand: Bar = { ...played(wave()).bar, at: 1.75 }, with_ = (s: St): St => ({ ...s, work: { ...s.work, bar: hand } });
  test('the old form opens unchanged: with no bar there is none, not even a word of it; the new one is read whole', () => {
    for (const t of THEMES) { const s = dress(start(), t), old = plain(s); expect(JSON.stringify(read(old))).toBe(JSON.stringify(s)); expect('bar' in read(old).work).toBe(false); expect(read(plain(with_(s)))).toEqual(with_(s)); }
  });
  test('a film that the version before has stored opens to the letter as it was', () => { const old = '{"theme":"swiss","seed":889,"scene":"one","call":0,"from":{"row":[{"kind":"loop","visit":{"scene":9,"inks":[0,1,2],"v":[0.6503060339018703,0.3713908276986331,0.06656228937208652,0.3101235027424991],"shift":0},"beats":8,"turn":0,"clock":0}],"at":1.9242994842908894,"step":0,"round":0,"t":1.2535941994285398,"stood":1.2563999999999065,"time":1.2563999999999065},"evolve":50,"speed":60,"density":50,"size":50,"trail":60,"palette":"red","ground":"own","first":false,"inks":2,"wander":false,"drift":60,"pool":["dots","triangles","quarters","halftone","ball","stripes","disc","rings","moire","one","lift","globe","cone","corridor","cubes","sheet","flock"],"source":"none","react":60,"bass":100,"middle":80,"high":60,"hold":35,"format":"screen","effect":"none","over":{"grain":0,"glitch":0,"bokeh":0,"film":0,"tape":0,"print":0,"glow":0},"kick":60}', s = read({ work: JSON.parse(old) }); expect(JSON.stringify(s.work)).toBe(old); });
  test('a bar that no hand can give is left out, and the film opens', () => {
    const [m] = hand.moves.filter(q => q.length > 1), s = start(); for (const no of [5, null, [], { at: 0 }, { at: 9, moves: hand.moves }, { at: 0, moves: [] }, { at: 0, moves: [[0]] }, { at: 0, moves: [[0], [2, 'x', 0, 0, 1]] }, { at: 0, moves: [[0], [3, ...m.slice(1)], [2, ...m.slice(1)]] }, { at: 0, moves: [[0], [1, 0, 0, 0, 7]] }, { at: 0, moves: [[0], [1, 0, 0, 0, 1, 0, 0, 0, 0]] }, { at: 0, moves: [[0], [1, 2]] }]) expect(read(plain({ ...s, work: { ...s.work, bar: no } })), JSON.stringify(no)).toEqual(s);
  });
  test('it stays over another scene, another theme and Next, as in Play', () => { const s = with_(start()); expect(pick(s, 'ball').work.bar).toBe(hand); expect(dress(s, THEMES[1]).work.bar).toBe(hand); expect(onward(s, visit(s)).work.bar).toBe(hand); });
  for (const theme of THEMES) test(`${theme.id}: Keep has the place in the bar; opened again the hand is there, and Play takes it over at that place`, () => {
    const s = with_(dress(start(), theme)), h = new Host(); h.play(s); const b = h.repeat(s)!; expect(b.beat).toBe(1.75); b.go(6.5); const k = plain(h.seen(s)); expect(k.work.bar).toEqual({ ...hand, at: .25 }); expect(read(k).work.bar).toEqual(k.work.bar); h.follow(k); expect(h.repeat(k)!.beat).toBe(.25); expect(h.stats.pos % BAR, 'the music goes with it').toBeCloseTo(.25, 9);
    const f = new PlayFilm(h, k), q = h.repeat(k)!.now(...f.fingers.pad, f.long); expect([f.loop.state, f.loop.pos, f.beat % BAR]).toEqual(['repeats', .25, .25]); expect(f.fingers.touch(f.t, f.beat, f.long).k).toBeCloseTo(q.touch?.k ?? 0, 6); expect(f.state.work.bar!.at).toBe(.25); const back = f.state.work.bar!.moves; expect(back.length).toBeLessThanOrEqual(hand.moves.length); f.act(['loop']); expect('bar' in f.state.work, 'it was stopped').toBe(false);
  });
  test('a new moment begins with its own place in the bar; the same bar in another object goes on', () => { const s = with_(start()), h = new Host(); h.play(s); h.repeat(s)!.go(1); const same = plain(s); h.follow({ ...same, work: { ...same.work, density: 20 } }); expect(h.repeat(same)!.beat).toBe(2.75); const none = start(); h.follow(none); expect(h.repeat(none)).toBe(null); });
  test('a picture with the hand in it is another one than without, and the echo has the hand of each step', () => {
    for (const t of THEMES) { const s = with_(dress(start(), t)), h = new Host(), T = themeOf(s.work), b = new Repeat(hand), look = { density: .5, size: .5, trail: .6, w: 390, h: 560, long: LONG, ears: { bass: 0, high: 0 }, t: 0 }, ink = () => [[1, 1, 1], [0, 0, 0], [1, 0, 0]] as [[number, number, number], [number, number, number], [number, number, number]], m = { piece: { kind: 'loop' as const, visit: visit(s), beats: 8 }, u: .3, t: 4 }; expect(h.with(T, m, look, ink, h.handOf(b, 390, 560, LONG))).not.toEqual(h.with(T, m, look, ink, null)); }
    const t = THEMES.find(q => q.light)!, ahead: number[] = [], p = new Past(t, { row: [{ kind: 'loop', visit: { scene: 0, inks: [0, 1, 2], v: [0, 0, 0, 0] }, beats: 8 }], at: 2, step: 0, round: 0 }, LONG, (_, a) => { ahead.push(a); return new Float32Array(1); }); p.go({ piece: null, u: 0, t: 0, go() {} } as never, STEP * 2.5, LONG); expect(ahead.length).toBe(86); expect(ahead[0]).toBeCloseTo(-83 * STEP); expect(ahead[83]).toBeCloseTo(0); expect(ahead.slice(84).map(v => +(v / STEP).toFixed(6))).toEqual([1, 2]);
  });
  test('it costs the page little: the first moment, and each one after it', () => { const r = () => new Repeat(hand); r().now(.5, .5, LONG); const l = Array.from({ length: 15 }, () => { const q = r(), t = performance.now(); q.now(.5, .5, 1.5); return performance.now() - t; }).sort((a, b) => a - b); expect(l[0], 'ms, the fastest: other work on the machine is not counted').toBeLessThan(8); });
});

// The recorded bar with no page: a hand and a clock, step by step as the film takes them.
import { describe, expect, test } from 'vitest';
import { BAR } from './beat.ts';
import { Fingers } from './hand.ts';
import { Loop } from './loop.ts';

/** The steps of a film: what a person does at a beat, and what the hand is then. */
class Deck {
  f = new Fingers(); loop = new Loop(); t = 0; beat = 0; long = .5; fps = 60; blows: number[] = []; private struck = -9; private todo: { at: number; does: () => void }[] = [];
  at(beat: number, does: () => void) { this.todo.push({ at: beat, does }); return this; }
  tap() { this.loop.tap(this.beat); if (this.loop.state === 'off') this.f.play(null, this.t, this.beat, this.long); }
  down(x: number, y = 0, id = 1) { this.f.down(id, x, y, this.t, this.beat); } move(x: number, y = 0, id = 1) { this.f.move(id, x, y, this.t, this.long); } up(id = 1) { this.f.up(id, this.t, this.beat); }
  shift(beat: number) { const d = beat - this.beat; this.beat = beat; this.loop.moved(d, beat); }
  step(dt = 1 / this.fps) { const due = this.todo.filter(q => this.beat >= q.at - 1e-6); this.todo = this.todo.filter(q => !due.includes(q)); due.forEach(q => q.does()); this.loop.now(this.f, this.t, this.beat, this.long); if (this.f.struck !== this.struck) { this.struck = this.f.struck; this.blows.push(+this.beat.toFixed(3)); } this.t += dt; this.beat += dt / this.long; this.loop.go(dt / this.long); }
  to(beat: number, each?: () => void) { while (this.beat < beat - 1e-6) { this.step(); each?.(); } return this; }
  get hand() { const q = this.f.touch(this.t, this.beat, this.long); return { x: q.x, y: q.y, k: q.k }; }
  /** A drag from beat a to beat b, from the left to the right. */
  drag(a: number, b: number, id = 1) { this.at(a, () => this.down(-.4, .1, id)); const go = () => { if (this.beat >= b) { this.up(id); return; } this.move(-.4 + .8 * (this.beat - a) / (b - a), .1, id); this.at(this.beat + .01, go); }; this.at(a + .01, go); return this; }
}
/** One bar recorded from beat 4 to 8: a drag from beat 1 to beat 3 of it. */
const one = () => { const d = new Deck(); d.at(1, () => d.tap()); d.drag(5, 7); return d; };

describe('a recorded bar', () => {
  test('it waits for the bar, records four beats, and repeats: one touch', () => {
    const d = one(), seen: string[] = []; expect(d.loop.state).toBe('off'); d.to(12, () => { const q = d.loop.state; if (seen.at(-1)?.split(' ')[0] !== q) seen.push(`${q} ${Math.round(d.beat)}`); }); expect(seen).toEqual(['off 0', 'waits 1', 'records 4', 'repeats 8']);
    d.tap(); expect(d.loop.state).toBe('off'); d.to(30, () => expect(d.f.live).toBe(false)); expect(d.f.on).toBe(false); expect(d.hand.k).toBe(0);
  });
  test('the same key ends it while it waits, and while it records', () => { const d = new Deck(); d.tap(); d.tap(); expect(d.loop.state).toBe('off'); d.tap(); d.to(5); expect(d.loop.state).toBe('records'); d.tap(); expect(d.loop.state).toBe('off'); });
  test('a bar with no finger in it: nothing repeats', () => { const d = new Deck(); d.tap(); d.to(9); expect(d.loop.state).toBe('off'); });
  test('the same moves at the same place of each bar, also after twenty minutes', () => {
    const d = one(), was: number[][] = []; d.to(8, () => { if (d.beat >= 4) was.push([d.beat % BAR, d.hand.x, d.hand.k]); }); const same = (from: number) => { let far = 0, n = 0; d.to(from); d.to(from + 4, () => { const p = d.beat % BAR, q = was.find(w => Math.abs(w[0] - p) < .02); if (q && p > 1.05 && p < 3) { n++; far = Math.max(far, Math.abs(q[1] - d.hand.x), Math.abs(q[2] - d.hand.k)); } }); expect(n).toBeGreaterThan(40); return far; };
    expect(same(8)).toBeLessThan(.04); expect(same(12)).toBeLessThan(.04); expect(same(2400)).toBeLessThan(.04); expect(d.blows.map(b => +(b % 4).toFixed(1))).toEqual(d.blows.map(() => 1)); expect(d.blows.length).toBe(600);
  });
  test('two fingers turn the picture as they did, in each bar as much, and it swings back between', () => {
    const d = new Deck(); d.tap(); d.at(5, () => d.down(-.2)); d.at(5, () => d.down(.2, 0, 2)); for (let i = 1; i <= 20; i++) d.at(5 + i * .1, () => d.move(.2 * Math.cos(i * .06), .4 * Math.sin(i * .06), 2)); d.at(7.5, () => { d.up(2); d.up(1); }); const at = (b: number) => { d.to(b); return d.f.turned(d.beat); }, a = at(7.3), rest = Math.abs(at(8.9).turn); expect(a.turn).toBeGreaterThan(.8);
    for (const bar of [8, 12, 40]) { const q = at(bar + 3.3); expect(q.turn).toBeCloseTo(a.turn, 2); expect(q.zoom).toBeCloseTo(a.zoom, 2); expect(Math.abs(at(bar + 4.9).turn)).toBeLessThan(rest + .1); }
  });
  test('a picture that was turned once round by the end of the bar does not whip back at the seam: it goes the short way', () => { const d = new Deck(); d.tap(); d.at(2, () => { d.down(-.2); d.down(.2, 0, 2); }); for (let i = 0; i <= 120; i++) d.at(4 + i * .03, () => d.move(-.2 + .4 * Math.cos(i * Math.PI / 60), .4 * Math.sin(i * Math.PI / 60), 2)); d.at(8.1, () => { d.up(2); d.up(1); }); d.to(11.8); const turn = () => d.f.turned(d.beat).turn; expect(turn()).toBeGreaterThan(6); let last = turn(), far = 0; d.to(12.3, () => { const q = turn() - last, short = q - Math.PI * 2 * Math.round(q / Math.PI / 2); far = Math.max(far, Math.abs(short)); last = turn(); }); expect(far, 'radians in one picture').toBeLessThan(.25); });
  test('a finger that is held over the bar line: no jump and no blow at the seam, and the hand is always there', () => {
    const d = new Deck(); d.tap(); d.at(2, () => d.down(-.4)); for (let i = 0; i < 200; i++) d.at(4 + i * .02, () => d.move(-.4 + i * .004)); d.at(9, () => d.up()); d.to(8); let far = 0, low = 1, last = d.hand; d.to(60, () => { const h = d.hand; far = Math.max(far, Math.abs(h.x - last.x)); if (d.beat > 9.5) low = Math.min(low, h.k); last = h; }); expect(d.blows).toHaveLength(1); expect(far, 'the way of one picture, of .8').toBeLessThan(.12); expect(low).toBeGreaterThan(.5);
  });
  test('a finger that was down before the bar and lifts in it comes in softly in each bar, with no blow', () => { const d = new Deck(); d.tap(); d.at(2, () => d.down(.3)); d.at(6, () => d.up()); d.to(11.5); let last = d.hand.k, far = 0; d.to(13, () => { far = Math.max(far, Math.abs(d.hand.k - last)); last = d.hand.k; }); expect(last).toBeGreaterThan(.95); expect(far).toBeLessThan(.16); expect(d.blows).toHaveLength(1); });
  test('a tap that is over between two steps is recorded, once', () => { const d = new Deck(); d.tap(); d.at(5, () => { d.down(.2); d.up(); }); d.to(24); expect(d.blows.length).toBe(5); expect(d.f.on).toBe(false); });
  test('a live finger is stronger; when it lets go the bar goes on where it is by then, with no blow', () => {
    const d = one(); d.to(17.5); expect(d.f.on).toBe(true); d.at(17.5, () => d.down(.1, -.3)); d.to(18.2); expect(d.hand.x).toBeCloseTo(.1); expect(d.hand.y).toBeCloseTo(-.3); d.up(); const n = d.blows.length; let far = 0, last = d.hand; d.to(18.9, () => { const h = d.hand; far = Math.max(far, Math.hypot(h.x - last.x, h.y - last.y)); last = h; }); expect(far).toBeLessThan(.1); expect(d.f.live).toBe(false); expect(d.hand.x).toBeCloseTo(-.4 + .8 * (d.beat - 17) / 2, 1); expect(d.hand.y).toBeCloseTo(.1, 1); expect(d.blows).toHaveLength(n); d.to(21.1); expect(d.blows).toHaveLength(n + 1);
  });
  test('Hold keeps what a person left, and the bar comes back when Hold goes off', () => { const d = one(); d.to(16.5); d.f.stay = true; d.down(.4, .4); d.up(); d.to(22); expect(d.hand.x).toBeCloseTo(.4); expect(d.f.live).toBe(true); d.f.release(d.t, d.beat); d.to(26); expect(d.f.live).toBe(false); expect(d.hand.x).toBeCloseTo(0, 1); });
  test('Hold alone does not stop the bar: its finger lifts where it did', () => { const d = one(); d.to(12); d.f.stay = true; d.to(14); expect(d.f.on).toBe(true); d.to(15.9); expect(d.f.on).toBe(false); d.to(18); expect(d.f.on).toBe(true); });
  test('another tempo: the same beats', () => { const d = one(); d.to(10); d.long = 60 / 160; d.to(20); d.blows = []; d.to(40); expect(d.blows.every(b => Math.abs(b % 4 - 1) < .05)).toBe(true); expect(d.blows).toHaveLength(5); d.to(42); expect(d.hand.x).toBeCloseTo(0, 1); });
  for (const by of [.1, .5, 1.5, -.1, -.7, -1.9]) test(`the bar is put ${by} beats farther: no jump, no blow is lost or comes twice, and two bars later it is on the beat`, () => {
    const d = one(); d.to(17.9); let far = 0, last = d.hand; d.blows = []; d.shift(d.beat + by); d.to(20.9 + by, () => { const h = d.hand; if (last.k > .1 && h.k > .1) far = Math.max(far, Math.abs(h.x - last.x)); last = h; }); expect(far).toBeLessThan(.3); d.to(40); const gaps = d.blows.slice(1).map((b, i) => b - d.blows[i]); expect(Math.min(...gaps)).toBeGreaterThan(1.9); expect(Math.max(...gaps)).toBeLessThan(6.1); expect(Math.abs(d.blows.at(-1)! % 4 - 1)).toBeLessThan(.05);
  });
  test('few pictures in a second: each blow comes, once', () => { const d = new Deck(); d.tap(); for (let i = 0; i < 16; i++) { d.at(4 + i * .25, () => d.down(i / 40)); d.at(4.12 + i * .25, () => d.up()); } d.to(8); d.fps = 10; d.blows = []; d.to(24); expect(d.blows.length).toBeGreaterThan(4 * 15); expect(d.f.hits).toBe(16); });
  test('another shape of the screen: the same place in the picture', () => { const d = one(); d.to(12); d.f.pad = [1, .5]; d.to(13.99); expect(d.f.hand(d.beat).x).toBeCloseTo((-.4 + .8 * .49) / .5, 1); });
  test('all of it is plain data: a film that begins anew from it goes on in the same way', () => { const d = one(); d.to(13.3); const e = new Deck(), c = (o: object) => JSON.parse(JSON.stringify(o)); Object.assign(e.f, c(d.f)); Object.assign(e.loop, c(d.loop)); e.t = d.t; e.beat = d.beat; for (let i = 0; i < 900; i++) { d.step(); e.step(); expect(e.hand).toEqual(d.hand); } expect(JSON.stringify(d.loop).length).toBeLessThan(40000); });
});

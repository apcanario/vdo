// The film stays fluid: fewer pixels on a slow machine, all of them again when there is time.
import { afterEach, expect, test, vi } from 'vitest';
import { Pace, Stream } from './stream.ts';

/** A machine that needs so many ms for a whole picture, and `fixed` for any. */
const run = (p: Pace, whole: number, n: number, fixed = 2) => { let last = 0; for (let i = 0; i < n; i++) p.took(last = fixed + whole * p.scale * p.scale); return last; };
test('a quick machine draws each pixel', () => { const p = new Pace(); run(p, 8, 500); expect(p.scale).toBe(1); });
test('a slow one gets under a frame in half a second of pictures or a little more, and keeps what sharpness it can', () => { for (const whole of [20, 40, 80, 130]) { const p = new Pace(), last = run(p, whole, 40); expect(last, `${whole} ms`).toBeLessThan(16); expect(p.scale * p.scale * whole, 'not coarser than it must be').toBeGreaterThan(5); } });
test('one long picture changes nothing, and the start does not count', () => { const p = new Pace(); p.took(900); p.took(300); run(p, 6, 60); p.took(40); run(p, 6, 60); expect(p.scale).toBe(1); });
test('when there is time again it is sharp again, and it does not swing', () => { const p = new Pace(); run(p, 60, 200); const low = p.scale; expect(low).toBeLessThan(.6); run(p, 5, 1500); expect(p.scale).toBe(1); const q = new Pace(); let turns = 0, was = q.scale; for (let i = 0; i < 3000; i++) { run(q, 30, 1); if (q.scale !== was) { turns++; was = q.scale; } } expect(turns).toBeLessThan(6); });
test('where the pixels are not what is slow, the film stays sharp', () => { const p = new Pace(); run(p, 1, 400, 30); expect(p.scale).toBe(1); });
test('an effect in quick turns under the hands: a slow machine gets fewer pixels all the same', () => { const p = new Pace(); for (let i = 0; i < 60; i++) { p.again(true); run(p, 200, 1); } expect(p.scale).toBeLessThan(.5); const q = new Pace(); for (let i = 0; i < 60; i++) { q.again(); run(q, 200, 1); } expect(q.scale, 'another theme: nothing is known yet').toBe(1); });

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
/** A stream with a worker that says what the test says, and a clock that the test sets. */
const pipe = () => { let now = 1000; const made: { onmessage?: (e: { data: unknown }) => void; postMessage(): void }[] = []; vi.stubGlobal('OffscreenCanvas', class {}); vi.stubGlobal('Worker', class { constructor() { made.push(this); } postMessage() {} terminate() {} }); vi.spyOn(performance, 'now').mockImplementation(() => now); const s = new Stream('x'); s.ask(8, 8, {} as never, 'swiss'); return { s, later: (ms: number) => { now += ms; }, say: (data: unknown) => made[0].onmessage!({ data }) }; };
test('a worker that is there and slow is waited for: the page does not draw the same picture beside it', () => { const { s, later, say } = pipe(); say({ here: true }); expect(s.count, 'that is no picture').toBe(0); later(29000); expect(s.ready).toBe(true); say({ picture: { close() {} }, ms: 29000 }); expect([s.ready, s.count]).toEqual([true, 1]); });
test('a worker that says nothing is waited for 4 s, then the page draws; one that cannot draw is not waited for', () => { const { s, later, say } = pipe(); later(3900); expect(s.ready).toBe(true); later(200); expect(s.ready).toBe(false); say({ here: true }); expect(s.ready, 'the page draws already: it goes on until there is a picture').toBe(false); say({ picture: { close() {} }, ms: 5000 }); expect(s.ready, 'it was only late').toBe(true); say({ none: true }); expect(s.ready).toBe(false); });
test('a worker that is there and never has a picture is given up after 30 s', () => { const { s, later, say } = pipe(); say({ here: true }); later(31000); expect(s.ready).toBe(false); });

// The light of a film that closes: a player goes from its last picture to its first, so the flashes are counted over the join too.
import { expect, test } from 'vitest';
import { Calm } from './calm.ts';

const N = 8, lin = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
/** Pictures of 8 x 8 points whose four quarters go up and down by chance; what is shown of them, for `n` pictures, and the light of each. `wild`: the share of the pictures that jump. */
function shown(seed: number, n: number, fps: number, wild: number, calm: Calm | null) {
  let a = seed; const luck = () => (a = a * 16807 % 2147483647) / 2147483647, on = new Float32Array(N * N * 4), q = [.5, .5, .5, .5], out: number[][] = []; for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) q[k] = luck() < wild ? luck() : Math.max(0, Math.min(1, q[k] + (luck() - .5) * .1)); const px = Uint8ClampedArray.from({ length: N * N * 4 }, (_, o) => { const p = o >> 2, x = p % N, y = Math.floor(p / N); return q[+(x >= N / 2) + 2 * +(y >= N / 2)] * 255; }), much = calm ? calm.let(px, N, N, i / fps) : 1; for (let o = 0; o < on.length; o++) on[o] += (px[o] - on[o]) * (i ? much : 1);
    const l = [0, 0, 0, 0, 0]; for (let p = 0; p < N * N; p++) { const v = lin(Math.round(on[p * 4]) / 255), x = p % N, y = Math.floor(p / N); l[0] += v / N / N; l[1 + +(x >= N / 2) + 2 * +(y >= N / 2)] += v / N / N * 4; } out.push(l); } return out;
}
/** The most flashes in a second, as the tests of the page count them. */
const most = (l: number[][], fps: number) => { let top = 0; for (let k = 0; k < 5; k++) { let last = l[0][k], dir = 0, turns: number[] = []; l.forEach((q, i) => { const s = q[k] - last; if (Math.abs(s) >= .1) { const d = Math.sign(s); if (d !== dir) { dir = d; turns.push(i / fps); } last = q[k]; } else if (Math.sign(s) === dir) last = q[k]; turns = turns.filter(t => t >= i / fps - 1); top = Math.max(top, turns.length / 2); }); } return top; };

test('a film that closes has at most two flashes in a second, over its join too, however wild its light is', () => {
  let raw = 0, open = 0; for (const [n, fps, seeds] of [[90, 30, 60], [45, 15, 60], [240, 30, 20], [480, 60, 6]]) for (const wild of [.05, .2, .6, 1]) for (let seed = 1; seed <= seeds; seed++) {
    const calm = new Calm().anew(0, n / fps), l = shown(seed * 77, n, fps, wild, calm); expect(most([...l, ...l, ...l], fps), `${n} at ${fps}, ${wild}, ${seed}`).toBeLessThanOrEqual(2); if (seed === 1) { const w = shown(seed * 77, n, fps, wild, null); raw = Math.max(raw, most(w, fps)); const o = shown(seed * 77, n, fps, wild, new Calm()); open = Math.max(open, most(o, fps)); }
  } expect(raw, 'it had something to hold').toBeGreaterThan(4); expect(open).toBeLessThanOrEqual(2);
}, 30000);
test('a quiet film that closes is shown whole, to its last picture', () => { const c = new Calm().anew(0, 3); for (let i = 0; i < 90; i++) expect(c.let(new Uint8ClampedArray(256).fill(128 + 20 * Math.sin(i / 90 * Math.PI * 2)), 8, 8, i / 30)).toBe(1); });
test('begun anew it counts what was on the screen as one turn', () => { const go = (c: Calm) => Array.from({ length: 6 }, (_, i) => +(c.let(new Uint8ClampedArray(256).fill(i % 2 ? 255 : 0), 8, 8, 5 + i / 30) === 1)).join(''); expect(go(new Calm())).toBe('111110'); expect(go(new Calm().anew(5)), 'one less').toBe('111101'); });
test('two pictures of one hold that are on their way together begin it once; another hold begins again', () => { const c = new Calm(), hold = [1, 1, 1, 1, 1, 1, 2]; expect(hold.map((n, i) => { c.begin(n, 5 + i / 30); return +(c.let(new Uint8ClampedArray(256).fill(i % 2 ? 255 : 0), 8, 8, 5 + i / 30) === 1); }).join('')).toBe('1111011'); });
test('a hold that goes on forgets no turn, also when it has another number; where nothing was looked at before, what was there counts as one', () => {
  const go = (c: Calm, from: number) => Array.from({ length: 6 }, (_, i) => +(c.let(new Uint8ClampedArray(256).fill((from + i) % 2 ? 255 : 0), 8, 8, 5 + (from + i) / 30) === 1)).join('');
  const on = new Calm(); expect(go(on, 0), 'four turns, and no room for a fifth').toBe('111110'); on.goOn(3, 5.2).begin(3, 5.2); expect(go(on, 6), 'still none: only the light that is there already comes').toBe('101010');
  const anew = new Calm(); go(anew, 0); anew.begin(3, 5.2); expect(go(anew, 6), 'a new hold has forgotten them').toBe('111101'); const none = new Calm().goOn(3, 5); none.begin(3, 5); expect(go(none, 0)).toBe('111101');
});
test('an old picture goes out by its share: as much of it is left as was asked for, also when most pictures are left out, and the next one begins whole', () => {
  for (const each of [1, 6]) { const c = new Calm(); for (let round = 0; round < 2; round++) { let old = 1; for (let i = each; i <= 42; i += each) { const left = Math.max(0, 1 - i / 42); old *= 1 - c.share(left); expect(old, `one in ${each}, ${i}`).toBeCloseTo(left, 9); } expect(c.share(0), 'nothing goes out any more').toBe(1); } }
});
test('a new hold looks first at what is on the screen: the first picture that fades in over it comes in part', () => {
  /** A canvas of one grey, for a place with no page. */ class Grey { width = 8; height = 8; v = 0; constructor(_w?: number, _h?: number, v = 0) { this.v = v; } getContext() { return { drawImage: (c: Grey) => { this.v = c.v; }, getImageData: () => ({ data: new Uint8ClampedArray(256).fill(this.v) }) }; } }
  const had = globalThis.OffscreenCanvas; Object.assign(globalThis, { OffscreenCanvas: Grey }); try {
    const on = (v: number) => new Grey(8, 8, v) as unknown as OffscreenCanvas, c = new Calm(); c.begin(1, 5, on(255)); expect(c.look(on(0), 5, c.share(.95))).toBeCloseTo(.05, 9);
    const bare = new Calm(); bare.begin(1, 5); expect(bare.look(on(0), 5, bare.share(.95)), 'with nothing there before it is the first one').toBe(1);
  } finally { Object.assign(globalThis, { OffscreenCanvas: had }); }
});
test('a black that the page puts on the screen is told one time, and each picture after it has so much less room', () => {
  const grey = (v: number) => new Uint8ClampedArray(256).fill(v), come = (c: Calm, from: number, n = 6) => Array.from({ length: n }, (_, i) => +(c.let(grey((from + i) % 2 ? 255 : 0), 8, 8, 5 + (from + i) / 30) === 1)).join('');
  // the light goes up, then the page is black: that is one way down more, and it counts
  const c = new Calm(); c.let(grey(0), 8, 8, 5); c.let(grey(255), 8, 8, 5.01); expect(c.room(5.01)).toBe(true); c.put(1, 5.02, null); c.put(1, 5.02, null); expect(come(c, 1), 'up, down, and no third way').toBe('110101');
  // nothing was looked at before: what stood there counts as one, the black is there, and the first picture is a step
  const none = new Calm(); none.begin(3, 5); none.put(2, 5, null); expect(come(none, 1)).toBe('111010');
});
test('there is room for black as long as it is no turn too many', () => {
  const grey = (v: number) => new Uint8ClampedArray(256).fill(v), c = new Calm(); for (let i = 0; i < 4; i++) c.let(grey(i % 2 ? 255 : 0), 8, 8, 5 + i / 30); expect(c.room(5.1), 'three ways, and it is light: the way down is the fourth').toBe(true);
  c.let(grey(0), 8, 8, 5.14); expect(c.room(5.14), 'it is black').toBe(true); c.let(grey(255), 8, 8, 5.2); expect(c.room(5.2), 'the fifth way did not come, so it is still black').toBe(true);
  const up = new Calm(); for (let i = 1; i < 6; i++) up.let(grey(i % 2 ? 255 : 0), 8, 8, 5 + i / 30); expect(up.room(5.2), 'light, and four ways are gone').toBe(false); expect(up.spare(5.2)).toBe(0); expect(up.room(6.4), 'they are forgotten').toBe(true); expect(up.spare(6.4)).toBe(4);
});
test('a picture that a page shows late counts from when it was shown: five ways of the light never come in one second', () => {
  /** Black and white at 30 a second. The first white one is made at 5.1, and the page stands still for `late` s before it shows it. How many ways are seen in one second. */
  const grey = (v: number) => new Uint8ClampedArray(256).fill(v), go = (late: number, told: boolean) => { const c = new Calm(), seen = [5.1 + late]; c.let(grey(0), 8, 8, 5); c.let(grey(255), 8, 8, 5.1); let on = 255; for (let i = 0; i < 90; i++) { const t = 5.1 + late + i / 30; if (told) c.shown(t); const v = on ? 0 : 255; if (c.let(grey(v), 8, 8, t + .001) === 1) { on = v; seen.push(t + .001); } } return Math.max(...seen.map(a => seen.filter(b => b >= a && b < a + 1).length)); };
  for (const late of [.05, .2, .45, .6, .9, 1.5]) expect(go(late, true), `${late} s late`).toBeLessThanOrEqual(4); expect(go(.6, false), 'and without it').toBe(5);
});
test('a hold that begins inside a film knows what flashed just before it: with the ways of the film there are never five in one second', () => {
  /** A canvas that keeps one grey for each place that something was drawn at. */ class Greys { width: number; height: number; at = new Map<string, number>(); constructor(w = 8, h = 8, v = 0) { this.width = w; this.height = h; this.at.set('0 0', v); } getContext() { return { drawImage: (c: Greys, ...a: number[]) => { this.at.set(a.length > 4 ? `${a[4]} ${a[5]}` : '0 0', c.at.get('0 0')!); }, getImageData: (_x: number, _y: number, w: number, h: number) => { const data = new Uint8ClampedArray(w * h * 4); for (const [k, v] of this.at) { const [x, y] = k.split(' ').map(Number); for (let r = y; r < Math.min(h, y + 8); r++) data.fill(v, (r * w + x) * 4, (r * w + Math.min(w, x + 8)) * 4); } return { data }; } }; } }
  const had = globalThis.OffscreenCanvas; Object.assign(globalThis, { OffscreenCanvas: Greys }); try {
    const on = (v: number) => new Greys(8, 8, v) as unknown as OffscreenCanvas, most = (l: number[]) => Math.max(0, ...l.map(a => l.filter(b => b >= a && b < a + 1).length));
    /** At 60 a second: a film with no hold turns at these pictures, and at picture 60 a hold begins and every picture is another one. When the light was seen to turn. `told`: the worker hears of the film. */
    const go = (turns: number[], told: boolean, there?: OffscreenCanvas) => { const c = new Calm(), ways: number[] = []; let v = 0; for (let i = 0; i < 60; i++) { const t = 5 + i / 60; if (turns.includes(i)) { v = 255 - v; ways.push(t); } if (told) { c.shown(t, true); c.saw(on(v), t + .006); } } for (let i = 60; i < 240; i++) { const t = 5 + i / 60; c.shown(t); c.begin(1, t, there); const to = i % 2 ? 255 : 0; if (c.look(on(to), t + .006) === 1 && to !== v) { v = to; ways.push(t); } } return ways; };
    for (const turns of [[20], [30, 40], [58, 59], [12, 30, 45], [20, 21, 22, 59], [3, 25, 50]]) { const l = go(turns, true); expect(most(l), `the film turns at ${turns}`).toBeLessThanOrEqual(4); expect(l.length, 'and the light is not shut off for good').toBeGreaterThan(turns.length + 4); }
    expect(most(go([20, 21, 22, 59], false)), 'and when nobody tells it').toBeGreaterThan(4);
    expect(go([], true).filter(t => t < 6.1).length, 'a film that was still leaves room for three, as before').toBe(3); expect(most(go([20], true, on(255)))).toBeLessThanOrEqual(4);
    // the film was seen, then the page put something else there by itself, and nobody knows how it came to that: the step to it is one way, and one more is kept free for what was not seen
    const own = new Calm(); own.saw(on(255), 5); own.begin(1, 5.6, on(0)); let v = 0, n = 0; for (let i = 1; i < 28; i++) if (own.look(on(255 - v), 5.6 + i / 60) === 1) { v = 255 - v; n++; } expect(n).toBe(1);
    // the small pictures of long ago are gone, and a hold that comes much later begins as before
    const late = new Calm(); for (let i = 0; i < 300; i++) late.saw(on(i % 2 ? 255 : 0), 5 + i / 60); late.begin(1, 20); expect([0, 1, 2, 3, 4].map(i => +(late.look(on(i % 2 ? 0 : 255), 20 + i / 60) === 1)).join('')).toBe('11110');
    // a film that has stood for a minute: the worker is asked again only now, and nothing of then counts
    const stood = (film: boolean) => { const c = new Calm(); if (film) for (let i = 0; i < 60; i++) { c.shown(5 + i / 60, true); c.saw(on(i % 9 * 20), 5 + i / 60); } c.shown(66, true); c.begin(1, 66, on(0)); return [1, 2, 3, 4, 5, 6].map(i => +(c.look(on(i % 2 ? 255 : 0), 66 + i / 60) === 1)).join(''); }; expect(stood(true)).toBe(stood(false));
  } finally { Object.assign(globalThis, { OffscreenCanvas: had }); }
});
test('a picture that nobody has seen is taken back: the limit is as it was before it', () => {
  const grey = (v: number) => new Uint8ClampedArray(256).fill(v), after = (extra: boolean) => {
    const c = new Calm(); let t = 5; const step = (v: number) => { c.mark(); return +(c.let(grey(v), 8, 8, t += 1 / 60) === 1); }; c.begin(1, 5); step(120); step(255);
    if (extra) { step(0); c.back(); } /* the light goes on up and down from here: how often it may, and when */ return Array.from({ length: 80 }, (_, i) => { t = 5.2 + i / 60; return step(i % 2 ? 255 : 0); }).join('') + c.spare(t); };
  expect(after(true)).toBe(after(false)); const c = new Calm(); c.begin(1, 5); c.let(grey(0), 8, 8, 5); c.mark(); c.begin(2, 6); c.back(); c.mark(); expect(c.let(grey(255), 8, 8, 6)).toBe(1); c.back(); c.back(); expect(c.let(grey(255), 8, 8, 6), 'twice is no harm').toBe(1);
});
test('from the first moment of a hold: the light comes from nothing or from white, nobody knows yet which way it goes, and there are at most two flashes in a second', () => {
  /** Black or white, then the first picture, then the film under the limit, which counts the step to that first one as one turn. */
  let over = 0; for (const before of [0, 1]) for (const wild of [.1, .3, .6, 1]) for (let seed = 1; seed <= 200; seed++) if (most([Array(5).fill(before), ...shown(seed * 77, 60, 60, wild, new Calm().anew(0))], 60) > 2) over++; expect(over).toBe(0);
  // up a little and down a little more: from the top to the bottom that is one way, however near both are to the first picture
  const g = (v: number) => new Uint8ClampedArray(256).fill(v), c = new Calm(); c.begin(1, 5); [95, 116, 76].forEach((v, i) => c.let(g(v), 8, 8, 5 + i / 60)); expect(c.spare(5.1)).toBe(2);
}, 30000);

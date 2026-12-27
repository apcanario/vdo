import { expect, test } from 'vitest';
import type { Disk } from './disk.ts';
import { partOf, parts, Tape, type Two } from './tape.ts';

test('a sound that is read in parts is the same as in one piece, over each join; a part that is needed again is not made again', async () => {
  const rate = 100, all = 75 * rate, whole = Float32Array.from({ length: all }, (_, i) => Math.sin(i)); let made = 0; const read = parts(all, rate, async (from, n) => { made++; expect(n).toBeLessThanOrEqual(20 * rate); return [whole.slice(from, from + n), whole.slice(from, from + n).map(x => -x)] as Two; });
  for (const [from, n] of [[0, 10], [1990, 30], [100, 5000], [7490, 10]]) { const [l, r] = await read(from, n); expect(l).toEqual(whole.slice(from, from + n)); expect(r).toEqual(l.map(x => -x)); } made = 0; await read(7000, 50); await read(5990, 20); await read(7000, 50); expect(made).toBeLessThanOrEqual(1);
  expect(Array.from((await read(7495, 10))[0].slice(5)), 'after the end it is silent').toEqual([0, 0, 0, 0, 0]); expect(partOf(60.4 * rate, rate), 'a minute is one part').toBe(60.4 * rate);
});
test('a recording goes to the disk second by second; what did not come is silence', async () => {
  const bytes = new Uint8Array(8 * 1000 * 4); let most = 0; const disk = { held: 0, write(at: number, d: Uint8Array) { most = Math.max(most, d.length); bytes.set(d, at); }, close: async () => new File([bytes], 'x') } as unknown as Disk, t = new Tape(disk, 1000), x = Float32Array.from({ length: 128 }, (_, i) => i + 1);
  for (let at = 0; at + 128 < 3500; at += 128) if (at !== 1280) t.put(at, x, x.map(v => -v)); const read = await t.read(), [l, r] = await read(0, 3500); for (let i = 0; i < 3456; i++) { const want = Math.floor(i / 128) === 10 ? 0 : i % 128 + 1; if (l[i] !== want || r[i] !== (want ? -want : 0)) expect([i, l[i], r[i]]).toEqual([i, want, -want]); } expect(most).toBe(8000); expect((await read(990, 20))[0]).toEqual(l.slice(990, 1010));
});

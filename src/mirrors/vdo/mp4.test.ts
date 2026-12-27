import { expect, test } from 'vitest';
import { frontOf, Writer, type Bit, type Track } from './mp4.ts';

const V = 90000, A = 48000, video: Track = { kind: 'video', codec: 'avc1.640028', extra: new Uint8Array([1, 2, 3]), rate: V, w: 1080, h: 1920, long: 0 }, audio: Track = { kind: 'audio', codec: 'opus', rate: A, long: 0, skip: 312 };
/** A film of so many seconds with 30 pictures in each, of 1000 bytes; the sound comes half a second ahead. Each byte of a picture is its number. */
function film(seconds: number, room: number) {
  let most = 0, got = 0; const disk = new Map<number, Uint8Array>(), w = new Writer([V, A], (at, l) => { let i = room + at; for (const d of l) { disk.set(i, d); i += d.length; got += d.length; } }), bit = (n: number, size: number, long: number, key: boolean): Bit => ({ data: new Uint8Array(size).fill(n), long, key });
  let s = 0; for (let i = 0; i < seconds * 30; i++) { for (; s < seconds * 50 && s / 50 <= i / 30 + .5; s++) w.add(1, bit(s, 100, 960, true)); if (s === seconds * 50) w.end(1); w.add(0, bit(i, 1000, 3000, i % 60 === 0)); most = Math.max(most, w.held); } w.end(1); w.end(0);
  const tracks = [{ ...video, long: seconds * V }, { ...audio, long: seconds * A }]; expect(got).toBe(w.size); return { w, tracks, disk, most };
}
const u32 = (b: Uint8Array, at: number) => new DataView(b.buffer, b.byteOffset).getUint32(at);
/** The boxes on the top level: name, place, size. */
const boxes = (b: Uint8Array) => { const l: [string, number, number][] = []; for (let at = 0; at < b.length;) { const n = u32(b, at); l.push([String.fromCharCode(...b.subarray(at + 4, at + 8)), at, n]); at += n; } return l; };
const find = (b: Uint8Array, name: string, nth = 0) => { for (let i = 4; i < b.length; i++) if (name === String.fromCharCode(...b.subarray(i, i + 4)) && !nth--) return i + 4; return -1; };
function whole({ w, tracks, disk }: ReturnType<typeof film>, room: number) { const ends = w.seal(tracks, room), start = room || ends[0][1].length, b = new Uint8Array(Math.max(start + w.size, ...ends.map(([at, d]) => at + d.length))); for (const [at, d] of [...disk].map(([at, d]) => [at + (room ? 0 : start), d] as const)) b.set(d, at); for (const [at, d] of ends) b.set(d, at); return b; }

test('the writer holds as much for five minutes as for ten seconds: less than a second of the film', () => { const a = film(10, 0).most, b = film(300, 0).most; expect(b).toBe(a); expect(b).toBeLessThan(35000); });
test('the index names the place of each piece, before the data, in a room before it, and behind it', () => {
  for (const [room, order] of [[0, 'ftyp moov mdat'], [frontOf(300, 10), 'ftyp moov free mdat'], [200, 'ftyp free mdat moov']] as const) {
    const b = whole(film(10, room), room), top = boxes(b); expect(top.map(x => x[0]).join(' ')).toBe(order); expect(top.reduce((n, x) => n + x[2], 0)).toBe(b.length); const mdat = top.find(x => x[0] === 'mdat')!; expect(mdat[2] - 8).toBe(300 * 1000 + 500 * 100);
    // half a second in each piece: 15 pictures, 25 pieces of sound
    for (const [t, first, size] of [[0, 15, 1000], [1, 25, 100]] as const) { const at = find(b, 'stco', t) + 4; expect(u32(b, at)).toBe(20); for (let i = 0; i < 20; i++) { const p = u32(b, at + 4 + i * 4); expect(b[p], `piece ${i}`).toBe(i * first % 256); expect(b[p + size]).toBe((i * first + 1) % 256); } }
  }
});
test('the room before the data is enough for the longest film, with a length of its own for each picture', () => {
  for (const [seconds, fps] of [[300, 30], [300, 60], [61, 30]]) { const w = new Writer([V, A], () => {}), n = seconds * fps; for (let i = 0; i < seconds * 47; i++) w.add(1, { data: new Uint8Array(3), long: 1021 + i % 2, key: true }); w.end(1); for (let i = 0; i < n; i++) w.add(0, { data: new Uint8Array(3), long: V / fps + i % 2, key: true }); w.end(0); const room = frontOf(n, seconds), ends = w.seal([{ ...video, long: seconds * V }, { ...audio, long: seconds * A }], room); expect(ends.length, 'nothing behind the data').toBe(1); expect(ends[0][1].length).toBe(room); }
});

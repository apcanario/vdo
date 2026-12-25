import { expect, test } from 'vitest';
import type { Part, Parts } from '../contract.ts';
import { Follower, loopOf } from './video/ear.ts';
import { mp4 } from './video/mp4.ts';
import { close, score } from './video/out.ts';
import { ROLES, WAYS, read, start, type Ear, type Work } from './video/types.ts';
import { cast, moves, poses, type Moment, type Pose } from './video/ways.ts';
import video from './video.ts';

const W = 1080, H = 1440, rect = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
const one = (id: number, kind: Part['kind'], item: number, n: number, b: Part['box'], more: Partial<Part> = {}): Part => ({ id, kind, item, n, box: b, mid: [b.x + b.w / 2, b.y + b.h / 2], turn: 0, shapes: [{ d: [0, b.x, b.y, 1, b.x + b.w, b.y, 1, b.x + b.w, b.y + b.h, 3], a: 1, clip: [], fill: '#111' }], ...more });
/** A small poster: a plane, eight bars, a word of six letters and two lines, one of them on a plate. */
const P: Parts = { kind: 'parts', from: 'test', name: '', work: null, w: W, h: H, ground: '#fff', words: [], parts: [one(0, 'plane', 0, 0, rect(0, 700, 700, 740)), ...Array.from({ length: 8 }, (_, i) => one(1 + i, 'shape', 1, i, rect(60 + i * 90, 760, 60, 400))), ...[...'Signal'].map((_, i) => one(9 + i, 'title', 2, i, rect(80 + i * 140, 200, 120, 200), { own: [120, 200], line: rect(80, 200, 820, 200) })), one(15, 'plate', 3, 0, rect(80, 500, 400, 60)), one(16, 'small', 4, 0, rect(90, 510, 300, 30), { own: [300, 30], line: rect(90, 510, 300, 30) }), one(17, 'small', 5, 0, rect(80, 1300, 300, 30), { own: [300, 30], line: rect(80, 1300, 300, 30) })] };
const ears = (v: number) => ({ beat: v, bass: v, middle: v, high: v, all: v, none: 0 }) as Record<Ear, number>, at = (beat: number, v = 0): Moment => ({ beat, beats: 16, long: .5, ears: ears(v), slow: ears(v) }), film = (w: Partial<Work>): Work => ({ ...start().work, ...w });
const round = (l: (Pose | null)[]) => l.map(p => p && [p.x, p.y, p.sx, p.sy, Math.cos(p.r), Math.sin(p.r), ...(p.bands ? p.bands.l.map(b => b[2]) : [])].map(v => Math.round(v * 1e3) / 1e3 + 0));

test.each(WAYS)('%s: the film begins with the poster, ends where it began, and has no jump', way => {
  for (const pace of [1, 4, 8]) for (const amount of [30, 100]) for (const seed of [1, 7, 1234]) {
    const w = film({ way, pace, amount, seed }), c = cast(P, w); for (const p of round(poses(c, w, at(0)))) if (p) p.forEach((v, i) => expect(Math.abs(v - (i === 2 || i === 3 || i === 4 ? 1 : 0)), `${way}: part at 0`).toBeLessThan(.002));
    const end = poses(c, w, at(16 - 1e-7, .5)), begin = poses(c, w, at(0, .5)); expect(round(end).flat().map(v => Math.round((v ?? 0) * 10) / 10 + 0)).toEqual(round(begin).flat().map(v => Math.round((v ?? 0) * 10) / 10 + 0));
    let was = poses(c, w, at(0, .5)); for (let i = 1; i <= 480; i++) { const now = poses(c, w, at(i / 30 % 16, .5)); now.forEach((p, k) => { const q = was[k]; // what has left its frame is not seen: it may come back from the other side
      const away = (o: Pose) => !!o.frame && Math.hypot(o.x, o.y) > 200; if (p && q && !(away(p) && away(q))) expect(Math.hypot(p.x - q.x, p.y - q.y), `${way}, part ${k}, frame ${i}`).toBeLessThan(W * .12); }); was = now; }
  }
});
test('the same seed and settings give the same places, another seed gives others', () => { for (const way of WAYS) { const w = film({ way }), a = round(poses(cast(P, w), w, at(5.3, .4))); expect(round(poses(cast(P, w), w, at(5.3, .4)))).toEqual(a); } const f = (seed: number) => round(poses(cast(P, film({ way: 'step', seed })), film({ way: 'step', seed }), at(7))); expect(f(1)).not.toEqual(f(2)); });
test('each way is another one, and more Amount goes further', () => {
  const far = (w: Work) => poses(cast(P, w), w, at(6.4, .3)).reduce((n, p) => n + (p ? Math.hypot(p.x, p.y) + 200 * (Math.abs(p.sx - 1) + Math.abs(p.sy - 1) + Math.abs(Math.sin(p.r))) + (p.bands?.l.reduce((m, b) => m + Math.abs(b[2]), 0) ?? 0) + (p.frame ? 50 : 0) : 0), 0);
  const all = WAYS.map(way => JSON.stringify(round(poses(cast(P, film({ way })), film({ way }), at(6.4, .3))))); expect(new Set(all).size).toBe(WAYS.length); for (const way of WAYS) { expect(far(film({ way, amount: 0 })), way).toBe(0); expect(far(film({ way, amount: 90 })), way).toBeGreaterThan(far(film({ way, amount: 25 }))); }
});
test('never more than two moves in a second, whatever the tempo', () => { for (const long of [.25, .35, .5, .8]) for (let pace = 1; pace <= 8; pace++) for (const way of WAYS) expect(moves(film({ pace, way }), { ...at(0), beats: 32, long }) / (32 * long)).toBeLessThanOrEqual(2); for (const way of WAYS) { const l = [1, 2, 3, 4, 5, 6, 7, 8].map(pace => moves(film({ pace, way }), at(0))); expect(l, 'a higher number is faster').toEqual([...l].sort((a, b) => a - b)); } });
test('a plate goes with its text; a part that is Still stays; who does not react does not hear', () => {
  const w = film({ way: 'drift' }), p = poses(cast(P, w), w, at(3, .5)); expect(p[16]).toBe(p[15]); const s = film({ parts: { ...w.parts, title: { ...w.parts.title, way: 'still' } } }); expect(poses(cast(P, s), s, at(3))[9]).toBeNull();
  const q = film({ way: 'swell', who: 'title' }), a = round(poses(cast(P, q), q, at(3, 0))), b = round(poses(cast(P, q), q, at(3, 1))); expect(a[3]).toEqual(b[3]); expect(a[10]).not.toEqual(b[10]); void ROLES;
});
test('the length is whole bars; a very long bar gives whole beats', () => { expect(loopOf(8, { long: .5, at: 0, bar: 4 })).toBe(16); expect(loopOf(8, { long: .46, at: 0, bar: 4 }) % 4).toBe(0); expect(loopOf(8, { long: .5, at: 0, bar: 80 })).toBe(16); expect(loopOf(4, { long: .5, at: 0, bar: 16 })).toBe(8); });
test('the ear: silence is nothing, a kick is a beat, and the score of a loop is the same each time', () => {
  const f = new Follower(); for (let i = 0; i < 60; i++) f.step(1 / 60, [-90, -90, -90, -90], null, .5, .3); expect(f.ears.all).toBeLessThan(.05); expect(f.ears.beat).toBeLessThan(.05);
  const x = new Float32Array(48000 * 4); for (let i = 0; i < x.length; i++) { const b = (i / 48000) % .5; x[i] = .7 * Math.sin(2 * Math.PI * 55 * b) * Math.exp(-b * 9); }
  for (const known of [true, false]) { const a = score(x, 48000, 120, 4, { long: .5, at: 0, bar: 4 }, known, .3); expect(score(x, 48000, 120, 4, { long: .5, at: 0, bar: 4 }, known, .3)).toEqual(a); const e = a.map(m => m.ears.beat); expect(Math.max(...e)).toBeGreaterThan(.6); expect(Math.min(...e)).toBeLessThan(.35); expect(Math.abs(e[0] - e[119])).toBeLessThan(.6); }
});
test('the end of the sound goes over into its beginning', () => { const n = 4800, x = Float32Array.from({ length: n + 960 }, (_, i) => Math.sin(i * .0137)), o = close(x, n); expect(Math.abs(o[0] - x[n])).toBeLessThan(.02); expect(Math.abs(o[0] - o[n - 1])).toBeLessThan(.03); expect(Math.max(...o.map(Math.abs))).toBeLessThan(1.2); });
test('a film file has its index first, and the places of its data are right', async () => {
  const bit = (n: number, v: number, long: number) => ({ data: new Uint8Array(n).fill(v), long, key: true }), b = new Uint8Array(await mp4([{ kind: 'video', codec: 'avc1.640028', extra: new Uint8Array([1, 2]), rate: 90000, bits: [bit(10, 7, 45000), bit(11, 8, 45000)], w: 1080, h: 1440, long: 90000 }, { kind: 'audio', codec: 'opus', rate: 48000, bits: [bit(5, 9, 48000)], long: 48000, skip: 312 }]).arrayBuffer()), v = new DataView(b.buffer);
  const names: string[] = [], text = new TextDecoder('latin1').decode(b); for (let i = 0; i < b.length; i += v.getUint32(i)) names.push(text.slice(i + 4, i + 8)); expect(names).toEqual(['ftyp', 'moov', 'mdat']); const co = text.indexOf('stco'); expect([b[v.getUint32(co + 12)], b[v.getUint32(co + 16)]]).toEqual([7, 8]); expect(b[v.getUint32(text.indexOf('stco', co + 4) + 12)]).toBe(9);
});
test('what is stored comes back, and what is broken takes its start', () => {
  const s = start(); s.work.way = 'slice'; s.work.parts.title.way = 'still'; s.desk.frames = 60; expect(read(JSON.parse(JSON.stringify(s)))).toEqual(s); const t = read({ work: { way: 'x', amount: 400, seconds: 9, parts: { title: 5 }, poster: 'no' } }); expect(t.work).toEqual(start().work); expect(video.hears!({ ...s, work: { ...s.work, source: 'none' } })).toBeNull(); expect(video.hears!(s)).toBe('grv');
});

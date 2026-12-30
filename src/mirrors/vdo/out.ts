// The export: a film with its sound. Every picture is drawn for its own moment, however long that takes, so picture and sound cannot drift
// apart. The browser encodes; mp4.ts writes the file: a short film in the memory, a long one in parts on the disk (disk.ts), with its sound read in
// parts too (tape.ts). Only the microphone has to be recorded in its own time first.
import type { Made } from '../../contract.ts';
import { glassFor } from '../../engine/stream.ts';
import { Calm, Held } from '../../engine/calm.ts';
import { film, inkOf } from '../../engine/film.ts';
import { Past, STEP, type Mark } from '../../engine/past.ts';
import { beat } from './beat.ts';
import { free, keep, NO_ROOM, open as openDisk, STAY, type Disk } from './disk.ts';
import { Follower, listenTo, SIZE, type Bands } from './ear.ts';
import { host, NONE as BLIND, strengths } from './host.ts';
import { frontOf, Writer, type Bit, type Track } from './mp4.ts';
import { partOf, parts, Tape, type Read, type Snd, type Two } from './tape.ts';
import type { Place } from '../../engine/walk.ts';
import { BAR } from '../../play/beat.ts';
import { Repeat } from '../../play/repeat.ts';
import { beatOf, LENGTHS, paletteAt, rules, shapeOf, themeOf, type St } from './types.ts';

/** Draws picture i on its own canvas. */ interface Paint { canvas: HTMLCanvasElement; (i: number): void }
type Tell = (done: number, of: number) => void;
export class Stopped extends Error {} const HALT = 'Stopped: no file was made';
let running: { stop: boolean } | null = null; const wait = (ms = 0) => new Promise(r => setTimeout(r, ms)), check = () => { if (running?.stop) throw new Stopped(HALT); };
export const busy = { on: () => !!running, stop: () => { if (running) running.stop = true; }, name: 'Stop the export' };

export const way = (): 'codecs' | 'recorder' | null => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' ? 'codecs' : typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype ? 'recorder' : null;
const NONE = 'This browser cannot make a film. A newer Chrome, Edge or Safari can';

// ---- the sound of one loop ----
const TAKER = `registerProcessor('take', class extends AudioWorkletProcessor { process([i]) { const l = i[0], r = i[1] ?? l; if (l) this.port.postMessage([currentTime, l.slice(), r.slice()]); return true; } })`;
/** Records from the time `from(...)` says, for so many seconds. `put`: where what came belongs; `ready` throws when it could not be kept. */
async function record(ctx: AudioContext, out: AudioNode, from: () => number, seconds: number, tell: (s: number) => void, put: (at: number, l: Float32Array, r: Float32Array) => void, ready: () => Promise<void> | void): Promise<void> {
  const rate = ctx.sampleRate, n = Math.ceil(seconds * rate), got: [number, Float32Array, Float32Array][] = []; let node: AudioNode, end = () => {};
  const quiet = ctx.createGain(); quiet.gain.value = 0; quiet.connect(ctx.destination);
  try { const u = URL.createObjectURL(new Blob([TAKER], { type: 'text/javascript' })); try { await ctx.audioWorklet.addModule(u); } finally { URL.revokeObjectURL(u); } const w = new AudioWorkletNode(ctx, 'take', { channelCount: 2, channelCountMode: 'explicit' }); w.port.onmessage = e => got.push(e.data); node = w; end = () => { w.port.onmessage = null; w.port.close(); }; }
  catch { const w = ctx.createScriptProcessor(4096, 2, 1); w.onaudioprocess = e => { got.push([e.playbackTime - 4096 / rate, e.inputBuffer.getChannelData(0).slice(), e.inputBuffer.getChannelData(1).slice()]); }; node = w; end = () => { w.onaudioprocess = null; }; }
  out.connect(node); node.connect(quiet); const t0 = from(); let to = 0, dry = performance.now();
  try {
    while (to < n) {
      await wait(60); check(); for (const [t, a, b] of got.splice(0)) { const at = Math.round((t - t0) * rate); if (at + a.length <= 0) continue; const i = Math.max(0, -at), z = Math.min(a.length, n - at); if (z > i) put(at + i, a.subarray(i, z), b.subarray(i, z)); to = Math.max(to, at + a.length); dry = performance.now(); }
      await ready(); tell(Math.max(0, Math.min(seconds, ctx.currentTime - t0))); if (performance.now() - dry > 6000) throw new Error('The sound has stopped');
    }
  } finally { out.disconnect(node); node.disconnect(); quiet.disconnect(); end(); }
}
/** The end goes over into the beginning: what comes after the loop fades out under its first moment. */
export function close(x: Float32Array, n: number): Float32Array<ArrayBuffer> {
  const o = new Float32Array(x.subarray(0, n)), f = Math.min(n, x.length - n); let ab = 0, aa = 1e-9, bb = 1e-9; for (let i = 0; i < f; i++) { ab += x[i] * x[n + i]; aa += x[i] ** 2; bb += x[n + i] ** 2; }
  const like = Math.max(0, ab / Math.sqrt(aa * bb)); for (let i = 0; i < f; i++) { const u = i / f, a = Math.sin(u * Math.PI / 2), b = Math.cos(u * Math.PI / 2), k = 1 / Math.sqrt(1 + 2 * like * a * b); o[i] = (x[i] * a + x[n + i] * b) * k; } return o;
}
const TAIL = .4;
/** Seconds that a part of the beat begins early: no sound of it is longer. */ const RING = 2;
/** The sound of a film: `beats` long, each of `long` seconds. `disk`: for a recording that is long. */
async function soundOf(s: St, beats: number, long: number, tell: (s: number, of: number) => void, disk: () => Promise<Disk>): Promise<Snd | null> {
  const of = s.work.source, seconds = beats * long, whole = seconds + TAIL, /* with a recorded bar the beat stands where it stood under the finger */ on = s.work.bar ? host.repeat(s)!.bar.at : 0; if (of === 'none') return null; let raw: Read, rate = 48000;
  if (of === 'beat') { const all = Math.ceil(whole * rate); raw = parts(all, rate, async (from, count) => { const lead = Math.min(from, RING * rate), t0 = (from - lead) / rate, c = new OfflineAudioContext(2, lead + count, rate), g = c.createGain(); g.gain.value = .9; g.connect(c.destination); for (let n = Math.ceil(Math.max(0, t0) / long + on - 1e-9); (n - on) * long < Math.min(whole, (from + count) / rate); n++) beat(c, g, s.work.seed, n % Math.max(1, Math.round(beats)), Math.max(0, (n - on) * long - t0), long); const b = await c.startRendering(); return [b.getChannelData(0).slice(lead), b.getChannelData(1).slice(lead)]; }); }
  else if (of === 'file') { const f = host.sounds.file; if (!f) throw new Error('Choose a sound file first, or another sound'); const b = f.buffer, place = Math.floor(host.sounds.place * b.sampleRate), cut = (x: Float32Array, from: number, n: number) => Float32Array.from({ length: n }, (_, i) => x[(place + from + i) % x.length]); rate = b.sampleRate; raw = async (from, n) => { const l = cut(b.getChannelData(0), from, n); return [l, b.numberOfChannels > 1 ? cut(b.getChannelData(1), from, n) : l.slice()]; }; }
  else {
    const q = host.sounds; if (q.on !== 'mic') { if (!host.on) host.play(s); await q.start('mic', 0); } if (q.on !== 'mic' || !q.ctx || !q.out) throw new Error('The microphone is not open to this page'); const c = q.ctx; rate = c.sampleRate; const all = Math.ceil(whole * rate), tape = partOf(all, rate) < all ? new Tape(await disk(), rate) : null, l = new Float32Array(tape ? 0 : all), r = new Float32Array(tape ? 0 : all);
    await record(c, q.out, () => c.currentTime + .05, whole, d => tell(d, whole), tape ? (at, a, b) => tape.put(at, a, b) : (at, a, b) => { l.set(a, at); r.set(b, at); }, () => tape?.ready()); raw = tape ? await tape.read() : parts(all, rate, async () => [l, r]);
  }
  const n = Math.round(seconds * rate); if (!s.desk.closed) { const f = Math.min(n, Math.round(rate * .5)); return { rate, n, read: async (from, count) => { const o = await raw(from, count); for (const x of o) for (let i = Math.max(0, n - f - from); i < count; i++) { const left = n - 1 - from - i; x[i] = left < 0 ? 0 : left < f ? x[i] * (left / f) : x[i]; } return o; } }; }
  // the tail after the end, under the first moment
  const f = Math.min(n, Math.ceil(whole * rate) - n), a = await raw(0, f), z = await raw(n, f), head = [0, 1].map(c => { const x = new Float32Array(2 * f); x.set(a[c]); x.set(z[c], f); return close(x, f); }); return { rate, n, read: async (from, count) => { const o = await raw(from, count); if (from < f) o.forEach((x, c) => x.set(head[c].subarray(from, from + count))); return o; } };
}
/** What is heard at each picture. A film that closes goes round three times: the last round begins as the one before it has ended. `past`: so many pictures after the end too, as they would go on. */
export function score(heard: Float32Array | Bands[] | null, rate: number, n: number, seconds: number, hold: number, closed: boolean, past = 0): Follower['heard'][] {
  const f = new Follower(), out: Follower['heard'][] = [], dt = seconds / n, rounds = closed ? 3 : 1, mono = heard, b = mono instanceof Float32Array ? Array.from({ length: n }, (_, i) => listenTo(around(mono, middle(i, n, mono.length), closed), 0, rate)) : mono;
  for (let k = 0; k < rounds * n + past; k++) { f.step(dt, b && b[k % n], hold); if (k >= (rounds - 1) * n) out.push(f.heard); }
  return out;
}
/** The first sample that is looked at for picture i. */ const middle = (i: number, n: number, len: number) => Math.round(i / n * len) - SIZE / 2;
/** The samples from there on. A film that closes has its end before its beginning, an open one silence. */ const around = (x: Float32Array, at: number, closed: boolean) => Float32Array.from({ length: SIZE }, (_, j) => closed ? x[((at + j) % x.length + x.length) % x.length] : x[at + j] ?? 0);
/** The same from a sound that is read in parts. */
async function bands(snd: Snd, n: number, closed: boolean, alive: () => void): Promise<Bands[]> {
  const len = snd.n, one = partOf(len, snd.rate), out: Bands[] = [];
  const mono = async (from: number, count: number) => { const x = new Float32Array(count); for (let i = 0; i < count;) { const at = closed ? ((from + i) % len + len) % len : from + i; if (at < 0) { i = -from; continue; } if (at >= len) break; const c = Math.min(count - i, len - at), [l, r] = await snd.read(at, c); for (let j = 0; j < c; j++) x[i + j] = (l[j] + r[j]) / 2; i += c; } return x; };
  for (let from = 0; from < len; from += one) { const to = Math.min(len, from + one), x = await mono(from - SIZE, to - from + 2 * SIZE); for (let at; out.length < n && (at = middle(out.length, n, len)) + SIZE / 2 < to;) out.push(listenTo(x, at - from + SIZE, snd.rate)); alive(); await wait(); check(); }
  return out;
}

// ---- the files ----
const RATE = (fps: number) => fps > 30 ? 16e6 : 11e6, SOUND = 160000;
const VIDEO = (fps: number) => [fps > 30 ? 'avc1.64002a' : 'avc1.640028', fps > 30 ? 'avc1.4d002a' : 'avc1.4d0028', fps > 30 ? 'avc1.42e02a' : 'avc1.42e028', fps > 30 ? 'vp09.00.41.08' : 'vp09.00.40.08'];
async function pictures(fps: number, w: number, h: number): Promise<VideoEncoderConfig | null> { for (const codec of VIDEO(fps)) { const q: VideoEncoderConfig = { codec, width: w, height: h, bitrate: RATE(fps), framerate: fps, latencyMode: 'quality', ...(codec.startsWith('avc') ? { avc: { format: 'avc' } } : {}) }; try { if ((await VideoEncoder.isConfigSupported(q)).supported) return q; } catch { /* the next one */ } } return null; }
async function sounding(): Promise<AudioEncoderConfig | null> { if (typeof AudioEncoder === 'undefined') return null; for (const codec of ['mp4a.40.2', 'opus']) { const q = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: SOUND }; try { if ((await AudioEncoder.isConfigSupported(q)).supported) return q; } catch { /* the next one */ } } return null; }
const bytes = (d: AllowSharedBufferSource) => new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer : (d as ArrayBuffer).slice(0));
/** Null: this browser has no encoder for it. `disk`: the film is written there in parts; without it, it is made in the memory. */
async function codecs(paint: Paint, n: number, fps: number, seconds: number, snd: Snd | null, w: number, h: number, tell: (d: number) => void, disk: (() => Promise<Disk>) | null): Promise<Blob | null> {
  const conf = await pictures(fps, w, h), sc = snd && await sounding(); if (!conf || (snd && !sc)) return null;
  const cv = paint.canvas, R = 90000, tick = (i: number) => Math.round(i / n * seconds * R), film: Track = { kind: 'video', codec: conf.codec, rate: R, w, h, long: tick(n) }, all: Uint8Array[] = [], to = disk && await disk(), room = to ? frontOf(n, seconds) : 0; let bad: Error | null = null, count = 0;
  const file = new Writer(snd ? [R, 48000] : [R], (at, data) => { if (!to) { all.push(...data); return; } const x = new Uint8Array(data.reduce((k, d) => k + d.length, 0)); let i = 0; for (const d of data) { x.set(d, i); i += d.length; } to.write(room + at, x); }), add = (t: number, b: Bit) => { try { file.add(t, b); } catch (e) { bad ??= e as Error; } };
  const enc = new VideoEncoder({ output: (q, meta) => { const d = meta?.decoderConfig; if (d?.description) film.extra = bytes(d.description); if (d?.colorSpace) film.colour = d.colorSpace as Track['colour']; const data = new Uint8Array(q.byteLength); q.copyTo(data); const i = count++; add(0, { data, long: tick(i + 1) - tick(i), key: q.type === 'key' }); }, error: e => { bad = e; } }), voice = snd && sound(snd, sc!, b => add(1, b));
  try {
    enc.configure(conf); let since = performance.now();
    for (let i = 0; i < n; i++) {
      check(); if (bad) throw bad; if (voice) { await voice.until(i / n * seconds); if (voice.done) file.end(1); } paint(i); const t = Math.round(i / n * seconds * 1e6), f = new VideoFrame(cv, { timestamp: t, duration: Math.round(seconds / n * 1e6) }); enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); tell((i + 1) / n);
      // the finger first: the page is never held longer than half a frame
      while (enc.encodeQueueSize > 3) { await wait(4); check(); if (bad) throw bad; } if (to) await to.room(); if (performance.now() - since > 7) { await wait(); since = performance.now(); }
    }
    await enc.flush(); if (voice) { await voice.until(Infinity); file.end(1); } file.end(0); if (bad) throw bad;
  } finally { if (enc.state !== 'closed') enc.close(); voice?.end(); }
  // how much silence an AAC encoder puts in front is another number on each phone: it is measured on the first moment of the sound itself
  const tracks = [film]; if (voice) { const a = voice.track; if (a.codec !== 'opus') a.skip = await lag(a, voice.first, snd!); tracks.push(a); }
  const ends = file.seal(tracks, room); if (!to) return new Blob([ends[0][1], ...all] as BlobPart[], { type: 'video/mp4' });
  for (const [at, x] of ends) to.write(at, x); return new File([await to.close()], 'film', { type: 'video/mp4' });
}
/** Pieces of encoded sound that `lag` looks at: more than the samples it needs. */ const FIRST = 40;
/** How many samples later the sound comes out of the file than it went in. */
export async function lag(a: Track, first: Bit[], s: Snd): Promise<number> { try { const w = new Writer([a.rate], (_, d) => { all.push(...d); }), all: Uint8Array[] = []; for (const b of first) w.add(0, b); w.end(0); const f = new Blob([w.seal([{ ...a, skip: 0, long: first.reduce((n, b) => n + b.long, 0) }])[0][1], ...all] as BlobPart[]), b = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await f.arrayBuffer()), x = b.getChannelData(0), [y] = await at48(...await s.read(0, Math.min(s.n, s.rate)), s.rate), n = 9600, o = 4800; let best = 0, top = -1; for (let d = 0; d < 4400; d++) { let p = 0; for (let i = 0; i < n; i += 3) p += x[o + d + i] * y[o + i]; if (p > top) { top = p; best = d; } } return best; } catch { return 0; } }
async function at48(l: Float32Array<ArrayBuffer>, r: Float32Array<ArrayBuffer>, rate: number): Promise<Two> { if (rate === 48000) return [l, r]; const c = new OfflineAudioContext(2, Math.round(l.length * 48000 / rate), 48000), b = c.createBuffer(2, l.length, rate), q = c.createBufferSource(); b.copyToChannel(l, 0); b.copyToChannel(r, 1); q.buffer = b; q.connect(c.destination); q.start(); const o = await c.startRendering(); return [o.getChannelData(0), o.getChannelData(1)]; }
/** Seconds that the sound is ahead of the pictures. */ const AHEAD = 2;
/** Encodes the sound part by part, as far as the pictures are: `until` a second of the film. */
function sound(s: Snd, conf: AudioEncoderConfig, add: (b: Bit) => void) {
  const size = conf.codec === 'opus' ? 960 : 1024, n = Math.round(s.n * 48000 / s.rate), more = Math.min(n, 9600), one = partOf(n, 48000), first: Bit[] = [], track: Track = { kind: 'audio', codec: conf.codec, rate: 48000, long: n, skip: 0 }; let bad: Error | null = null, at = 0, done = false, begin: Two | null = null;
  const enc = new AudioEncoder({ output: (q, meta) => { const d = meta?.decoderConfig?.description; if (d) { track.extra = bytes(d); if (conf.codec === 'opus') track.skip = track.extra.length > 11 ? track.extra[10] | track.extra[11] << 8 : 312; } const data = new Uint8Array(q.byteLength); q.copyTo(data); const b = { data, long: q.duration ? Math.round(q.duration * .048) : size, key: true }; if (first.length < FIRST) first.push(b); add(b); }, error: e => { bad = e; } }); enc.configure(conf); if (conf.codec === 'opus') track.skip = 312;
  /** Samples from there on. Another rate is worked out with a second before the part and one after it, so there is no join. */
  const read = async (from: number, count: number): Promise<Two> => { const r = s.rate; if (r === 48000) return s.read(from, count); const a = Math.max(0, from / 48000 - 1), z = Math.min(s.n, Math.ceil((from + count) / 48000 + 1) * r), [L, Q] = await at48(...await s.read(a * r, z - a * r), r), i = from - a * 48000; return [L.subarray(i, i + count), Q.subarray(i, i + count)]; };
  return {
    track, first, get done() { return done; }, end() { if (enc.state !== 'closed') enc.close(); },
    async until(second: number) {
      while (!done && at <= (second + AHEAD) * 48000) {
        const count = Math.min(one, n - at), last = at + count >= n, [l, r] = await read(at, count); begin ??= [l.slice(0, more), r.slice(0, more)];
        // the first moment stands again behind the end, so a player that reads on finds no hole
        const k = count + (last ? more : 0), a = new Float32Array(2 * k); a.set(l); a.set(r, k); if (last) { a.set(begin[0], count); a.set(begin[1], k + count); } const d = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfChannels: 2, numberOfFrames: k, timestamp: Math.round(at / .048), data: a }); enc.encode(d); d.close(); at += count;
        if (last) { await enc.flush(); done = true; } while (enc.state === 'configured' && enc.encodeQueueSize) { await wait(4); check(); } if (bad) throw bad;
      }
    },
  };
}
/** Where the browser has no encoder to be asked, it films its own canvas while the loop plays once. */
async function recorder(paint: Paint, n: number, fps: number, seconds: number, snd: Snd | null, w: number, h: number, tell: (d: number) => void): Promise<Blob> {
  const type = ['video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); if (!type) throw new Error(NONE);
  const cv = paint.canvas; paint(0); const film = cv.captureStream(fps), ctx = snd ? new AudioContext() : null; let src: AudioBufferSourceNode | null = null, from = 0;
  if (ctx && snd) { await ctx.resume(); const [l, r] = await snd.read(0, snd.n), b = ctx.createBuffer(2, snd.n, snd.rate), out = ctx.createMediaStreamDestination(); b.copyToChannel(l, 0); b.copyToChannel(r, 1); src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.connect(out); film.addTrack(out.stream.getAudioTracks()[0]); }
  const rec = new MediaRecorder(film, { mimeType: type, videoBitsPerSecond: 11e6 }), got: Blob[] = [], done = new Promise<void>((ok, no) => { rec.onstop = () => ok(); rec.onerror = () => no(new Error('The browser stopped the film')); }); rec.ondataavailable = e => { if (e.data.size) got.push(e.data); };
  try { rec.start(1000); src?.start(); from = ctx ? ctx.currentTime : performance.now() / 1000; for (;;) { const t = (ctx ? ctx.currentTime : performance.now() / 1000) - from; if (t >= seconds) break; check(); paint(Math.min(n - 1, Math.floor(t / seconds * n))); tell(t / seconds); await new Promise(r => requestAnimationFrame(r)); } } finally { if (rec.state !== 'inactive') rec.stop(); src?.stop(); }
  await done; void ctx?.close(); return new Blob(got, { type: type.split(';')[0] });
}

/** There is a sound to put into the film. */ export const sounds = (s: St) => s.work.source === 'file' ? !!host.sounds.file : s.work.source !== 'none';
/** The size of the film. "Screen" has the shape of the screen, as large as a film of 1080 x 1920 may be: the same in Simple and in Advanced, where the picture on the page has less room. */
export const size = (s: St): [number, number] => shapeOf(s.work) ?? within(...(typeof innerWidth === 'number' && innerWidth > 0 ? [innerWidth, innerHeight] as [number, number] : host.place));
/** The same shape, as large as it goes in 1080 x 1920 or 1920 x 1080. Whole pairs of pixels: an encoder asks for them. */
export function within(w: number, h: number): [number, number] { const k = Math.min(1080 / Math.min(w, h), 1920 / Math.max(w, h)), even = (n: number) => Math.max(2, Math.round(n * k / 2) * 2); return [even(w), even(h)]; }
/** All that a film is made of, before a file is: its sound, and a hand that draws picture i. It can draw the one after the last too: in a film that closes that is the first one again. */
export async function reel(s_: St, said: (done: number, of: number, drawing: number) => void = () => {}, disk: () => Promise<Disk> = openDisk) {
  const s = held(s_), t = themeOf(s.work), fps = s.desk.frames, [w, h] = size(s), here = host.moment, f = plan(s, here), long = f.long, seconds = f.beats * long, n = Math.round(seconds * fps), look = { density: s.work.density / 100, size: s.work.size / 100, trail: s.work.trail / 100, w, h, long }, ink = inkOf(t, paletteAt(s.work), s.work.drift / 100), glass = glassFor(t);
  // before the first picture a long film takes seconds: the person hears of it from the beginning
  let gone = 0; const alive = () => said(gone, gone, n * .03);
  try {
    alive(); const snd = s.desk.sound && sounds(s) ? await soundOf(s, f.beats, long, (d, of) => { gone = of; said(d, of, n * .03); }, disk) : null, heard = score(snd && await bands(snd, n, s.desk.closed, alive), snd?.rate ?? 48000, n, seconds, s.work.hold / 100, s.desk.closed, 1);
    // a theme of light needs what stands behind the first picture. A film that closes has its own end there: it goes round once, unseen. The step fits the film a whole number of times
    let walk = f.start(), at = 0, past: Past | null = null, clock = 0; const step_ = seconds / Math.round(seconds / STEP), bar0 = s.work.bar && host.repeat(s)!.bar;
    // the bar of a hand goes round a whole number of times in a film that closes: where the film is no whole number of bars long, it goes a little faster or slower
    const pace = bar0 && s.desk.closed ? Math.max(1, Math.round(f.beats / BAR)) * BAR / f.beats : 1; let bar = bar0 ? new Repeat(bar0) : null; const handAt = (ahead = 0) => host.handOf(bar, w, h, long / pace, ahead), draw = (m: Mark, i: number, ahead = 0) => host.with(t, m, { ...look, t: m.t, run: m.run, ears: host.ears(heard[i], s) }, ink, handAt(ahead));
    const move = (from: number, to: number) => { const by = (to - from) / n; if (past) past.go(walk, by * seconds, long, step_, left => { clock = Math.floor(((to / n) * seconds - left) / seconds * n + 1e-6); }); else walk.go(by * f.beats); bar?.go(by * f.beats * pace); };
    // in steps, for a long film takes a while
    const whole = (i: number) => { const q = draw({ piece: walk.piece, u: walk.u, t: walk.t, run: walk.run }, i); if (past) q.trail = past.trail(); q.over = host.over(s, strengths(s), i / n * seconds, s.desk.closed ? seconds : 0, host.ears(heard[i], s), w, h, bar?.turns ? handAt()!.two : undefined); if (!glass.draw(w, h, q)) throw new Error(BLIND); };
    // a hand can make more flashes than the light may have: then each picture comes only so far as it may (engine/calm.ts). 
    const light = bar0 ? { calm: new Calm(), held: new Held() } : null, hold = (i: number) => { const c = glass.canvas as HTMLCanvasElement; light!.held.put(c, w, h, light!.calm.look(c, i / n * seconds)); };
    const steps = function* () {
      walk = f.start(); at = 0; if (bar0) bar = new Repeat(bar0); light?.calm.anew(s.desk.closed ? 0 : null, s.desk.closed ? seconds : 0); light?.held.anew(); if (!t.light) return; clock = 0; past = new Past(t, s.desk.closed ? walk.place : { ...walk.place, past: here.past }, long, (m, ahead) => draw(m, clock, ahead).layers[0].numbers); if (s.desk.closed) { for (let i = 0; i < n; i++) { move(i, i + 1); yield; } walk = f.start(); if (bar0) bar = new Repeat(bar0); }
    }, begin = () => { for (const _ of steps()) { /* all at once */ } }; { let since = performance.now(); for (const _ of steps()) if (performance.now() - since > 7) { alive(); await wait(); check(); since = performance.now(); } }
    const paint = ((i: number) => { if (i < at) begin(); move(at, i); at = i; whole(i); if (light) hold(i); }) as Paint; paint.canvas = light?.held.canvas ?? glass.canvas as HTMLCanvasElement;
    return { paint, n, fps, seconds, snd, w, h, end: () => glass.end() };
  } catch (e) { glass.end(); throw e; }
}
export async function make(s: St, tell: Tell): Promise<Made[]> {
  if (running) throw new Error('A film is being made already'); const can = way(); if (!can) throw new Error(NONE); running = { stop: false }; let shut = () => {}; const disks: Disk[] = [], film: Disk[] = []; host.hush(true); const sleep = await awake();
  try {
    // a long film goes to the disk. The older ones go away first (`free`), so what is left is known before anything is drawn
    const far = held(s).desk.seconds > SHORT, disk = async () => { const d = await openDisk(); disks.push(d); return d; }; if (far) { place!.free = await free(true); if (!fits(s, s.desk.seconds)) { setTimeout(again, STAY + 1000); throw new Error(NO_ROOM); } }
    let cost = 0, took = 0; const whole = () => took + cost, { paint, n, fps, seconds, snd, w, h, end } = await reel(s, (d, of, drawing) => { took = of; cost = drawing; tell(d, whole()); }, disk); shut = end; cost = n * .03;
    const since = performance.now(), step = (d: number) => { const gone = (performance.now() - since) / 1000; if (d > .05) cost = gone / d; tell(took + cost * d, whole()); };
    const file = (can === 'codecs' ? await codecs(paint, n, fps, seconds, snd, w, h, step, far ? async () => { const d = await disk(); film.push(d); return d; } : null) : null) ?? (!far && typeof MediaRecorder !== 'undefined' ? await recorder(paint, n, fps, seconds, snd, w, h, step) : null); if (!file) throw new Error(NONE); check();
    for (const d of film) { keep(d, file.size); disks.splice(disks.indexOf(d), 1); } return [{ name: nameOf(s, seconds, file.type), type: file.type, bytes: file }];
  } finally { for (const d of disks) await d.drop(); sleep(); running = null; shut(); host.hush(false); }
}
/** A phone that goes to sleep makes no film: the screen stays on, also after the person has been away. Gives what ends it. */
async function awake(): Promise<() => void> {
  let on = true, lock: WakeLockSentinel | null = null; const ask = async () => { if (!on || document.hidden) return; try { lock = await navigator.wakeLock.request('screen'); if (!on) void lock.release(); } catch { /* this browser has none, or the battery is low */ } };
  document.addEventListener('visibilitychange', ask); await ask(); return () => { on = false; document.removeEventListener('visibilitychange', ask); void lock?.release(); };
}
/** The longest film that is made in the memory, in seconds. */ const SHORT = 60;
/** For a long film: the bytes that it may take here, and if there can be 60 pictures in a second. Null: that is not known yet, or this browser cannot make one. */ let place: { free: number; fast: boolean } | null = null;
/** So often a film stands on the disk before it is saved. In the Android app a copy goes to the app and one from there to Downloads, while this one is still read. */ const copies = () => (globalThis as { Capacitor?: unknown }).Capacitor ? 3 : 1;
/** Bytes on the disk for this film, with some to spare: an encoder does not keep its rate exactly, and a recording waits there too. */
const need = (s: St, seconds = s.desk.seconds) => seconds * ((RATE(s.desk.frames) + SOUND) / 8 * 1.15 * copies() + (s.desk.sound && s.work.source === 'mic' ? (host.sounds.ctx?.sampleRate ?? 48000) * 8 : 0));
/** Nothing is drawn for the answer: the lengths are read when the export opens. Asks once if this browser can make a long film: it needs encoders that can be asked, for picture and sound, and a folder that it may write to. Without them the browser would hold all of it. */
export async function ask(): Promise<void> { if (asked || way() !== 'codecs') return; asked = true; const [slow, fast, sc] = await Promise.all([pictures(30, 1080, 1920), pictures(60, 1080, 1920), sounding()]); if (!slow || !sc) return; const f = await free(); place = { free: f, fast: !!fast }; document.addEventListener('visibilitychange', () => { if (!document.hidden) void again(); }); } let asked = false;
/** There can be room again: a film was taken away, here or by the person. */ async function again() { if (!place || running) return; place.free = await free(); }
/** The lengths that can be made here, for the film of now. */
export const lengths = (s: St) => LENGTHS.filter(n => n <= SHORT || fits(s, n)); const fits = (s: St, n: number) => typeof document === 'undefined' /* no page: the tools and the unit tests see all */ || !!place && (place.fast || s.desk.frames < 60) && place.free >= need(s, n);
/** The film with a length that can be made here: one that was stored on another day, or with 30 pictures, may not be. */
export const held = (s: St): St => s.desk.seconds <= SHORT || fits(s, s.desk.seconds) ? s : { ...s, desk: { ...s.desk, seconds: SHORT } };
/** The beat of the fastest film and of the slowest: the tests of the flashes have seen all between them. */ const FAST = beatOf({ speed: 100 }), SLOW = beatOf({ speed: 0 }), /** So much another tempo at most, for a film that goes to other scenes. */ BEND = Math.log(1.15);
export interface Plan { beats: number; /** Seconds of a beat in this film. */ long: number; start: ReturnType<typeof film>['start'] }
/** The film that begins with the picture of now, exactly as long as it was asked for. A loop has whole rounds and an open film whole bars: the beat gets a little faster or slower, so that they fit. */
export function plan(s: St, here: Place = host.moment): Plan {
  const t = themeOf(s.work), own = beatOf(s.work), want = s.desk.seconds, shut = s.desk.closed, r = rules(s), one = shut ? here.row.at(-1)!.beats : 4, bent = (l: number) => Math.abs(Math.log(l / own));
  // one that goes to other scenes: how long its ways are hangs on the beat, so it is looked for in a few steps
  if (shut && r.evolve > 0) for (let long = own, i = 0; i < 5; i++) { const f = film(t, { ...r, long }, here, want / long, true); if (Math.abs(f.beats * long - want) < 1e-6) return { ...f, long }; long = want / f.beats; if (bent(long) > BEND || long < FAST - 1e-9 || long > SLOW + 1e-9) break; }
  let n = 0; for (let k = 1; want / (k * one) >= FAST - 1e-9; k++) { const l = want / (k * one); if (l <= SLOW + 1e-9 && (!n || bent(l) < bent(want / (n * one)))) n = k; }
  const long = n ? want / (n * one) : own; return { ...film(t, { ...r, long, ...(shut ? { evolve: 0 } : {}) }, here, (n || 1) * one, shut), long };
}
const nameOf = (s: St, seconds: number, type: string) => `vdo-${s.work.theme}-${s.work.seed}-${Math.round(seconds)}s.${type.includes('webm') ? 'webm' : 'mp4'}`;
let known: { key: string; plan: Plan } | null = null; const planned = (s_: St) => { const s = held(s_), key = JSON.stringify([s, host.now]); if (known?.key !== key) known = { key, plan: plan(s) }; return known.plan; };
/** What the length does to the tempo, in words. */
export function bend(s: St): string { const p = Math.round((beatOf(s.work) / planned(s).long - 1) * 100); return Math.abs(p) < 3 ? '' : `Beat ${Math.abs(p)} % ${p > 0 ? 'faster' : 'slower'}, so ${s.desk.closed ? 'the loop is clean' : 'it ends on a bar'}`; }
export function line(s: St): string {
  if (!way()) return NONE; const [w, h] = size(s), f = planned(s);
  return `${nameOf(s, f.beats * f.long, 'mp4')} · ${w} x ${h} · ${s.desk.closed ? 'the end is the beginning' : 'it goes on and ends'} · ${s.desk.sound && sounds(s) ? 'with sound' : 'without sound'}`;
}

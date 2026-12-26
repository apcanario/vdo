// The export: a film with its sound. Every picture is drawn for its own moment, however long that takes, so picture and sound cannot drift
// apart. The browser encodes; mp4.ts writes the file. Only the microphone has to be recorded in its own time first.
import type { Made } from '../../contract.ts';
import { glassFor } from '../../engine/stream.ts';
import { film, inkOf, picture } from '../../engine/film.ts';
import { Past, STEP, type Mark } from '../../engine/past.ts';
import { beat } from './beat.ts';
import { Follower, listenTo, SIZE } from './ear.ts';
import { host, NONE as BLIND, strengths } from './host.ts';
import { mp4, type Bit, type Track } from './mp4.ts';
import type { Place } from '../../engine/walk.ts';
import { beatOf, paletteAt, rules, shapeOf, themeOf, type St } from './types.ts';

interface Snd { l: Float32Array<ArrayBuffer>; r: Float32Array<ArrayBuffer>; rate: number }
/** Draws picture i on its own canvas. */ interface Paint { canvas: HTMLCanvasElement; (i: number): void }
type Tell = (done: number, of: number) => void;
export class Stopped extends Error {} const HALT = 'Stopped: no file was made';
let running: { stop: boolean } | null = null; const wait = (ms = 0) => new Promise(r => setTimeout(r, ms)), check = () => { if (running?.stop) throw new Stopped(HALT); };
export const busy = { on: () => !!running, stop: () => { if (running) running.stop = true; }, name: 'Stop the export' };

export const way = (): 'codecs' | 'recorder' | null => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' ? 'codecs' : typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype ? 'recorder' : null;
const NONE = 'This browser cannot make a film. A newer Chrome, Edge or Safari can';

// ---- the sound of one loop ----
const TAKER = `registerProcessor('take', class extends AudioWorkletProcessor { process([i]) { const l = i[0], r = i[1] ?? l; if (l) this.port.postMessage([currentTime, l.slice(), r.slice()]); return true; } })`;
/** Records from the time `from(...)` says, for so many seconds. */
async function record(ctx: AudioContext, out: AudioNode, from: () => number, seconds: number, tell: (s: number) => void): Promise<[Float32Array, Float32Array]> {
  const rate = ctx.sampleRate, n = Math.ceil(seconds * rate), l = new Float32Array(n), r = new Float32Array(n), got: [number, Float32Array, Float32Array][] = []; let node: AudioNode, end = () => {};
  const quiet = ctx.createGain(); quiet.gain.value = 0; quiet.connect(ctx.destination);
  try { const u = URL.createObjectURL(new Blob([TAKER], { type: 'text/javascript' })); try { await ctx.audioWorklet.addModule(u); } finally { URL.revokeObjectURL(u); } const w = new AudioWorkletNode(ctx, 'take', { channelCount: 2, channelCountMode: 'explicit' }); w.port.onmessage = e => got.push(e.data); node = w; end = () => { w.port.onmessage = null; w.port.close(); }; }
  catch { const w = ctx.createScriptProcessor(4096, 2, 1); w.onaudioprocess = e => { got.push([e.playbackTime - 4096 / rate, e.inputBuffer.getChannelData(0).slice(), e.inputBuffer.getChannelData(1).slice()]); }; node = w; end = () => { w.onaudioprocess = null; }; }
  out.connect(node); node.connect(quiet); const t0 = from(); let to = 0, dry = performance.now();
  try {
    while (to < n) {
      await wait(60); check(); for (const [t, a, b] of got.splice(0)) { const at = Math.round((t - t0) * rate); if (at + a.length <= 0) continue; for (let i = Math.max(0, -at); i < a.length && at + i < n; i++) { l[at + i] = a[i]; r[at + i] = b[i]; } to = Math.max(to, at + a.length); dry = performance.now(); }
      tell(Math.max(0, Math.min(seconds, ctx.currentTime - t0))); if (performance.now() - dry > 6000) throw new Error('The sound has stopped');
    }
  } finally { out.disconnect(node); node.disconnect(); quiet.disconnect(); end(); }
  return [l, r];
}
/** The end goes over into the beginning: what comes after the loop fades out under its first moment. */
export function close(x: Float32Array, n: number): Float32Array<ArrayBuffer> {
  const o = new Float32Array(x.subarray(0, n)), f = Math.min(n, x.length - n); let ab = 0, aa = 1e-9, bb = 1e-9; for (let i = 0; i < f; i++) { ab += x[i] * x[n + i]; aa += x[i] ** 2; bb += x[n + i] ** 2; }
  const like = Math.max(0, ab / Math.sqrt(aa * bb)); for (let i = 0; i < f; i++) { const u = i / f, a = Math.sin(u * Math.PI / 2), b = Math.cos(u * Math.PI / 2), k = 1 / Math.sqrt(1 + 2 * like * a * b); o[i] = (x[i] * a + x[n + i] * b) * k; } return o;
}
const TAIL = .4;
/** The sound of a film: `beats` long, each of `long` seconds. */
async function soundOf(s: St, beats: number, long: number, tell: (s: number, of: number) => void): Promise<Snd | null> {
  const of = s.work.source, seconds = beats * long, whole = seconds + TAIL; if (of === 'none') return null; let l: Float32Array, r: Float32Array, rate = 48000;
  if (of === 'beat') { const c = new OfflineAudioContext(2, Math.ceil(whole * rate), rate), g = c.createGain(); g.gain.value = .9; g.connect(c.destination); for (let n = 0; n * long < whole; n++) beat(c, g, s.work.seed, n % Math.max(1, Math.round(beats)), n * long, long); const b = await c.startRendering(); l = b.getChannelData(0); r = b.getChannelData(1); }
  else if (of === 'file') { const f = host.sounds.file; if (!f) throw new Error('Choose a sound file first, or another sound'); const b = f.buffer, from = Math.floor(host.sounds.place * b.sampleRate), n = Math.ceil(whole * b.sampleRate), cut = (x: Float32Array) => Float32Array.from({ length: n }, (_, i) => x[(from + i) % x.length]); rate = b.sampleRate; l = cut(b.getChannelData(0)); r = b.numberOfChannels > 1 ? cut(b.getChannelData(1)) : l; }
  else { const q = host.sounds; if (q.on !== 'mic') { if (!host.on) host.play(s); await q.start('mic', 0); } if (q.on !== 'mic' || !q.ctx || !q.out) throw new Error('The microphone is not open to this page'); const c = q.ctx; rate = c.sampleRate; [l, r] = await record(c, q.out, () => c.currentTime + .05, whole, d => tell(d, whole)); }
  const n = Math.round(seconds * rate); if (s.desk.closed) return { l: close(l, n), r: close(r, n), rate };
  const end = (x: Float32Array) => { const o = new Float32Array(x.subarray(0, n)), f = Math.min(n, Math.round(rate * .5)); for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f; return o; }; return { l: end(l), r: end(r), rate };
}
/** What is heard at each picture. A film that closes goes round three times: the last round begins as the one before it has ended. `past`: so many pictures after the end too, as they would go on. */
export function score(mono: Float32Array | null, rate: number, n: number, seconds: number, hold: number, closed: boolean, past = 0): Follower['heard'][] {
  const f = new Follower(), out: Follower['heard'][] = [], dt = seconds / n, buf = new Float32Array(SIZE), len = mono?.length ?? 1, rounds = closed ? 3 : 1;
  for (let k = 0; k < rounds * n + past; k++) { let b = null; if (mono) { const at = Math.round((k % n) / n * len) - SIZE / 2; for (let j = 0; j < SIZE; j++) { const i = at + j; buf[j] = closed ? mono[(i % len + len) % len] : mono[i] ?? 0; } b = listenTo(buf, 0, rate); } f.step(dt, b, hold); if (k >= (rounds - 1) * n) out.push(f.heard); }
  return out;
}

// ---- the files ----
const VIDEO = (fps: number) => [fps > 30 ? 'avc1.64002a' : 'avc1.640028', fps > 30 ? 'avc1.4d002a' : 'avc1.4d0028', fps > 30 ? 'avc1.42e02a' : 'avc1.42e028', fps > 30 ? 'vp09.00.41.08' : 'vp09.00.40.08'];
async function codecs(paint: Paint, n: number, fps: number, seconds: number, snd: Snd | null, w: number, h: number, tell: (d: number) => void): Promise<Blob | null> {
  let conf: VideoEncoderConfig | null = null; for (const codec of VIDEO(fps)) { const q: VideoEncoderConfig = { codec, width: w, height: h, bitrate: fps > 30 ? 16e6 : 11e6, framerate: fps, latencyMode: 'quality', ...(codec.startsWith('avc') ? { avc: { format: 'avc' } } : {}) }; try { if ((await VideoEncoder.isConfigSupported(q)).supported) { conf = q; break; } } catch { /* the next one */ } }
  if (!conf) return null; const tracks: Track[] = [];
  if (snd) { const a = await sound(snd); if (!a) return null; tracks.push(a); }
  const cv = paint.canvas, R = 90000, bits: Bit[] = [], tick = (i: number) => Math.round(i / n * seconds * R); let extra: Uint8Array | undefined, colour: Track['colour'], bad: Error | null = null;
  const enc = new VideoEncoder({ output: (q, meta) => { const d = meta?.decoderConfig; if (d?.description) extra = new Uint8Array(ArrayBuffer.isView(d.description) ? d.description.buffer.slice(d.description.byteOffset, d.description.byteOffset + d.description.byteLength) as ArrayBuffer : (d.description as ArrayBuffer).slice(0)); if (d?.colorSpace) colour = d.colorSpace as Track['colour']; const data = new Uint8Array(q.byteLength); q.copyTo(data); const i = bits.length; bits.push({ data, long: tick(i + 1) - tick(i), key: q.type === 'key' }); }, error: e => { bad = e; } });
  try {
    enc.configure(conf); let since = performance.now();
    for (let i = 0; i < n; i++) {
      check(); if (bad) throw bad; paint(i); const t = Math.round(i / n * seconds * 1e6), f = new VideoFrame(cv, { timestamp: t, duration: Math.round(seconds / n * 1e6) }); enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); tell((i + 1) / n);
      // the finger first: the page is never held longer than half a frame
      while (enc.encodeQueueSize > 3) { await wait(4); check(); if (bad) throw bad; } if (performance.now() - since > 7) { await wait(); since = performance.now(); }
    }
    await enc.flush(); if (bad) throw bad;
  } finally { if (enc.state !== 'closed') enc.close(); }
  tracks.unshift({ kind: 'video', codec: conf.codec, extra, rate: R, bits, w, h, long: tick(n), colour }); let file = mp4(tracks);
  // how much silence an AAC encoder puts in front is another number on each phone: it is measured on the file itself
  const a = tracks[1]; if (a && a.codec !== 'opus') { const late = await lag(file, snd!); if (late > 0) { a.skip = late; file = mp4(tracks); } } return file;
}
async function lag(file: Blob, s: { l: Float32Array; rate: number }): Promise<number> { try { const b = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await file.arrayBuffer()), x = b.getChannelData(0), y = await at48(s.l, s.l, s.rate), n = 9600, o = 4800; let best = 0, top = -1; for (let d = 0; d < 4400; d++) { let p = 0; for (let i = 0; i < n; i += 3) p += x[o + d + i] * y[0][o + i]; if (p > top) { top = p; best = d; } } return best; } catch { return 0; } }
async function at48(l: Float32Array, r: Float32Array, rate: number): Promise<[Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>]> { if (rate === 48000) return [new Float32Array(l), new Float32Array(r)]; const c = new OfflineAudioContext(2, Math.round(l.length * 48000 / rate), 48000), b = c.createBuffer(2, l.length, rate), q = c.createBufferSource(); b.copyToChannel(new Float32Array(l), 0); b.copyToChannel(new Float32Array(r), 1); q.buffer = b; q.connect(c.destination); q.start(); const o = await c.startRendering(); return [o.getChannelData(0), o.getChannelData(1)]; }
async function sound(s: Snd): Promise<Track | null> {
  if (typeof AudioEncoder === 'undefined') return null; let conf: AudioEncoderConfig | null = null; for (const codec of ['mp4a.40.2', 'opus']) { const q = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 }; try { if ((await AudioEncoder.isConfigSupported(q)).supported) { conf = q; break; } } catch { /* the next one */ } } if (!conf) return null;
  const [l, r] = await at48(s.l, s.r, s.rate), bits: Bit[] = []; let extra: Uint8Array | undefined, bad: Error | null = null; const size = conf.codec === 'opus' ? 960 : 1024;
  const enc = new AudioEncoder({ output: (q, meta) => { const d = meta?.decoderConfig?.description; if (d) extra = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer : (d as ArrayBuffer).slice(0)); const data = new Uint8Array(q.byteLength); q.copyTo(data); bits.push({ data, long: q.duration ? Math.round(q.duration * .048) : size, key: true }); }, error: e => { bad = e; } }); enc.configure(conf);
  // the first moment stands again behind the end, so a player that reads on finds no hole
  const n = l.length, more = Math.min(n, 9600), a = new Float32Array(2 * (n + more)); a.set(l); a.set(l.subarray(0, more), n); a.set(r, n + more); a.set(r.subarray(0, more), 2 * n + more); const all = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfChannels: 2, numberOfFrames: n + more, timestamp: 0, data: a }); enc.encode(all); all.close(); await enc.flush(); enc.close(); if (bad) throw bad;
  return { kind: 'audio', codec: conf.codec, extra, rate: 48000, bits, long: n, skip: conf.codec === 'opus' ? extra && extra.length > 11 ? extra[10] | extra[11] << 8 : 312 : 0 };
}
/** Where the browser has no encoder to be asked, it films its own canvas while the loop plays once. */
async function recorder(paint: Paint, n: number, fps: number, seconds: number, snd: Snd | null, w: number, h: number, tell: (d: number) => void): Promise<Blob> {
  const type = ['video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); if (!type) throw new Error(NONE);
  const cv = paint.canvas; paint(0); const film = cv.captureStream(fps), ctx = snd ? new AudioContext() : null; let src: AudioBufferSourceNode | null = null, from = 0;
  if (ctx && snd) { await ctx.resume(); const b = ctx.createBuffer(2, snd.l.length, snd.rate), out = ctx.createMediaStreamDestination(); b.copyToChannel(snd.l, 0); b.copyToChannel(snd.r, 1); src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.connect(out); film.addTrack(out.stream.getAudioTracks()[0]); }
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
export async function reel(s: St, said: (done: number, of: number, drawing: number) => void = () => {}) {
  const t = themeOf(s.work), fps = s.desk.frames, [w, h] = size(s), here = host.moment, f = plan(s, here), long = f.long, seconds = f.beats * long, n = Math.round(seconds * fps), look = { density: s.work.density / 100, size: s.work.size / 100, trail: s.work.trail / 100, w, h, long }, ink = inkOf(t, paletteAt(s.work), s.work.drift / 100), glass = glassFor(t);
  try {
    const snd = s.desk.sound && sounds(s) ? await soundOf(s, f.beats, long, (d, of) => said(d, of, n * .03)) : null, mono = snd ? snd.l.map((x, i) => (x + snd.r[i]) / 2) : null, heard = score(mono, snd?.rate ?? 48000, n, seconds, s.work.hold / 100, s.desk.closed, 1);
    // a theme of light needs what stands behind the first picture. A film that closes has its own end there: it goes round once, unseen. The step fits the film a whole number of times
    let walk = f.start(), at = 0, past: Past | null = null, clock = 0; const step_ = seconds / Math.round(seconds / STEP), draw = (m: Mark, i: number) => picture(t, m.piece, m.u, { ...look, t: m.t, ears: host.ears(heard[i], s) }, ink);
    const move = (from: number, to: number) => { const by = (to - from) / n; if (past) past.go(walk, by * seconds, long, step_, left => { clock = Math.floor(((to / n) * seconds - left) / seconds * n + 1e-6); }); else walk.go(by * f.beats); };
    const begin = () => { walk = f.start(); at = 0; if (!t.light) return; clock = 0; past = new Past(t, s.desk.closed ? walk.place : { ...walk.place, past: here.past }, long, m => draw(m, clock).layers[0].numbers); if (s.desk.closed) { for (let i = 0; i < n; i++) move(i, i + 1); walk = f.start(); } }; begin();
    const paint = ((i: number) => { if (i < at) begin(); move(at, i); at = i; const q = draw({ piece: walk.piece, u: walk.u, t: walk.t }, i); if (past) q.trail = past.trail(); q.over = host.over(s, strengths(s), i / n * seconds, s.desk.closed ? seconds : 0, host.ears(heard[i], s), w, h); if (!glass.draw(w, h, q)) throw new Error(BLIND); }) as Paint; paint.canvas = glass.canvas as HTMLCanvasElement;
    return { paint, n, fps, seconds, snd, w, h, end: () => glass.end() };
  } catch (e) { glass.end(); throw e; }
}
export async function make(s: St, tell: Tell): Promise<Made[]> {
  if (running) throw new Error('A film is being made already'); const can = way(); if (!can) throw new Error(NONE); running = { stop: false }; let shut = () => {}; host.hush(true);
  try {
    let cost = 0, took = 0; const whole = () => took + cost, { paint, n, fps, seconds, snd, w, h, end } = await reel(s, (d, of, drawing) => { took = of; cost = drawing; tell(d, whole()); }); shut = end; cost = n * .03;
    const since = performance.now(), step = (d: number) => { const gone = (performance.now() - since) / 1000; if (d > .05) cost = gone / d; tell(took + cost * d, whole()); };
    const file = (can === 'codecs' ? await codecs(paint, n, fps, seconds, snd, w, h, step) : null) ?? (typeof MediaRecorder !== 'undefined' ? await recorder(paint, n, fps, seconds, snd, w, h, step) : null); if (!file) throw new Error(NONE); check();
    return [{ name: nameOf(s, seconds, file.type), type: file.type, bytes: file }];
  } finally { running = null; shut(); host.hush(false); }
}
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
let known: { key: string; plan: Plan } | null = null; const planned = (s: St) => { const key = JSON.stringify([s, host.now]); if (known?.key !== key) known = { key, plan: plan(s) }; return known.plan; };
/** What the length does to the tempo, in words. */
export function bend(s: St): string { const p = Math.round((beatOf(s.work) / planned(s).long - 1) * 100); return Math.abs(p) < 3 ? '' : `The beat goes ${Math.abs(p)} % ${p > 0 ? 'faster' : 'slower'}, so that whole ${s.desk.closed ? 'rounds' : 'bars'} fit`; }
export function line(s: St): string {
  if (!way()) return NONE; const [w, h] = size(s), f = planned(s);
  return `${nameOf(s, f.beats * f.long, 'mp4')} · ${w} x ${h} · ${s.desk.closed ? 'the end is the beginning' : 'it goes on and ends'} · ${s.desk.sound && sounds(s) ? 'with sound' : 'without sound'}`;
}

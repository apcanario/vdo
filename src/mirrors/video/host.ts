// The film while it runs: which poster, which sound, where in the loop. It asks the wrapper for the poster and the sound of the others.
import type { Beat, Draw, Hand, Other, Parts } from '../../contract.ts';
import { Follower, listenTo, loopOf, OWN, SIZE } from './ear.ts';
import { frame } from './film.ts';
import { cast, type Cast, type Moment } from './ways.ts';
import type { Seen, Source, St, Work } from './types.ts';

type H = Hand<St, Seen>;
/** Posters whose parts stay in the memory. */
const KEPT = 3, LOOK = 2600;
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const key = (poster: unknown) => JSON.stringify(poster);

export class Host {
  on = false; private others: Other[] = []; private hand: H | null = null; private s: St | null = null;
  private parts = new Map<string, Parts>(); private asked = new Map<string, Promise<Parts>>(); private casts = new WeakMap<Parts, Cast>(); private keys = new WeakMap<object, string>();
  private pos = 0; private last = 0; private ear = new Follower(); private tap: { ctx: AudioContext; node: AnalyserNode; out: AudioNode; of: Source } | null = null; private end: (() => void) | null = null; private buf = new Float32Array(SIZE); private look = 0; private frame = 0; private turn = 0; private wrong = '';
  /** The tempo of now. */ tempo: Beat = OWN; private known = false;

  // ---- the poster ----
  private keyOf(p: object) { let k = this.keys.get(p); if (!k) this.keys.set(p, k = key(p)); return k; }
  private from() { return this.others.find(o => o.id === 'rstr'); }
  has(w: Work): Parts | null { return this.parts.get(this.keyOf(w.poster)) ?? null; }
  fetch(w: Work): Promise<Parts> {
    const k = this.keyOf(w.poster), had = this.parts.get(k); if (had) return Promise.resolve(had); let p = this.asked.get(k); if (p) return p; const o = this.from(); if (!o) return Promise.reject(new Error('No poster is here'));
    p = o.give('parts', w.poster).then(g => { this.keep(k, g); return g; }).finally(() => { this.asked.delete(k); }); this.asked.set(k, p); return p;
  }
  private keep(k: string, g: Parts) { this.parts.delete(k); this.parts.set(k, g); for (const [q, old] of this.parts) { if (this.parts.size <= KEPT) break; if (this.s && q === this.keyOf(this.s.work.poster)) continue; this.parts.delete(q); for (const p of old.parts) if (p.picture && 'close' in p.picture) p.picture.close(); } }
  castOf(g: Parts, w: Work): Cast { const k = `${w.seed} ${w.order}`, had = this.casts.get(g); if (had?.key === k) return had; const c = cast(g, w); c.key = k; this.casts.set(g, c); return c; }
  /** The poster that stands in rstr now comes into the film. */
  async take(): Promise<boolean> {
    const o = this.from(), hand = this.hand; if (!o || !hand) return false; const mark = o.mark(); try { const g = await o.give('parts'), poster = g.work as Work['poster']; this.keep(this.keyOf(poster), g); hand.put(s => ({ work: this.keyOf(s.work.poster) === this.keyOf(poster) ? s.work : { ...s.work, poster }, desk: { ...s.desk, mark } })); hand.draw(); return true; }
    catch (e) { hand.say(e instanceof Error && e.message ? e.message : 'The poster did not come'); return false; }
  }

  // ---- the wrapper ----
  meet(others: Other[], hand: H) {
    this.others = others; this.hand = hand; const o = this.from(), s = hand.s; this.s = s; if (o?.used && s.desk.follow && o.mark() !== s.desk.mark) void this.take(); else this.fetch(s.work).then(() => hand.draw(), () => {});
    // the sound that was on goes on, and the film with it
    if (this.source(s)?.playing() && !calm()) this.begin(s);
  }
  source(s: St) { return s.work.source === 'none' ? undefined : this.others.find(o => o.id === s.work.source)?.sound; }
  /** The sounds that can be taken. */ can(id: string) { return id === 'none' || !this.others.length || !!this.others.find(o => o.id === id)?.sound; }
  playing() { return this.on; }
  play(s: St) { this.s = s; const q = this.source(s); if (q && !q.playing()) q.play(); this.begin(s); }
  private begin(s: St) { this.on = true; this.look = 0; this.pos = 0; this.last = 0; this.ear = new Follower(); this.hear(s); this.hand?.draw(); }
  stop() { this.on = false; this.deaf(); if (this.s) this.source(this.s)?.stop(); this.hand?.draw(); }
  leave() { this.on = false; this.look = 0; clearTimeout(this.turn); cancelAnimationFrame(this.frame); this.frame = 0; this.deaf(); }
  follow(s: St) {
    const was = this.s; this.s = s; if (!was || was === s) return; if (was.work.poster !== s.work.poster) void this.fetch(s.work).then(() => this.hand?.draw(), () => {});
    if (was.work.source !== s.work.source && this.on) { this.deaf(); clearTimeout(this.turn); this.turn = window.setTimeout(() => { if (!this.on || !this.s) return; const q = this.source(this.s); if (q && !q.playing()) q.play(); this.hear(this.s); }, 320); }
    else if (was.work !== s.work && !this.on && was.work.poster === s.work.poster && !calm()) this.show();
  }
  /** A change of a film that stands still is seen for a moment, without its sound. */
  private show() { if (!this.look) { this.pos = 0; this.last = 0; this.ear = new Follower(); } this.look = performance.now() + LOOK; const go = () => { this.frame = 0; if (this.on || !this.look) return; if (performance.now() > this.look && this.pos % 4 < .2) this.look = 0; this.hand?.draw(); if (this.look) this.frame = requestAnimationFrame(go); }; if (!this.frame) this.frame = requestAnimationFrame(go); }

  // ---- the sound ----
  private hear(s: St) { this.deaf(); const q = this.source(s), of = s.work.source; if (!q) return; this.end = q.listen((ctx, out) => { const node = ctx.createAnalyser(); node.fftSize = SIZE * 2; out.connect(node); this.tap = { ctx, node, out, of }; }); }
  private deaf() { this.end?.(); this.end = null; if (this.tap) try { this.tap.out.disconnect(this.tap.node); } catch { /* the app has closed it already */ } this.tap = null; }
  private clock(dt: number, s: St): Moment {
    const q = this.source(s), t = this.tap, live = !!t && t.ctx.state === 'running' && !!q?.playing(), b = this.on && live ? q!.beat() : null; this.known = !!b; this.tempo = b ?? OWN; const { long, at } = this.tempo, beats = loopOf(s.work.seconds, this.tempo);
    this.pos += dt / long; if (b) { const want = (t!.ctx.currentTime - (t!.ctx.outputLatency || t!.ctx.baseLatency || 0) - at) / long, off = want - this.pos, near = off - Math.round(off / b.bar) * b.bar; this.pos += Math.abs(near) > .5 && this.last ? Math.sign(near) * dt * .9 : near * Math.min(1, dt * 9); }
    if (live) { t.node.getFloatTimeDomainData(this.buf); this.ear.step(dt, listenTo(this.buf, 0, t.ctx.sampleRate), b ? mod(this.pos, b.bar * 64) : null, long, s.work.hold / 100); } else this.ear.step(dt, null, mod(this.pos, beats), long, s.work.hold / 100);
    return { beat: mod(this.pos, beats), beats, long, ears: this.ear.ears, slow: this.ear.slow };
  }

  // ---- the picture ----
  draw({ g, w, h, s, for: why }: Draw<St>): Seen | null | Promise<null> {
    const small = why === 'kept', p = this.has(s.work); if (!p) { g.fillStyle = '#2c2c31'; g.fillRect(0, 0, w, h); const q = this.fetch(s.work).then(p => { if (small) frame(g, w, h, this.castOf(p, s.work), s.work, null); else this.hand?.draw(); return null; }); if (small) return q; q.catch(() => { this.wrong = 'The poster did not come'; }); return { seconds: s.work.seconds, ready: false, note: this.wrong }; }
    const c = this.castOf(p, s.work); if (small || (!this.on && !this.look)) { frame(g, w, h, c, s.work, null); return small ? null : this.seen(s); }
    const now = performance.now() / 1000, dt = this.last ? Math.min(.1, now - this.last) : 1 / 60; frame(g, w, h, c, s.work, this.clock(dt, s)); this.last = now; return this.seen(s);
  }
  private seen(s: St): Seen { return { seconds: Math.round(loopOf(s.work.seconds, this.tempo) * this.tempo.long * 10) / 10, ready: true, note: '' }; }
  /** For the tests and the export. */ get stats() { return { pos: this.pos, known: this.known, ears: { ...this.ear.ears }, posters: this.parts.size, hears: !!this.tap }; }
}
const mod = (a: number, n: number) => ((a % n) + n) % n;
export const host = new Host();

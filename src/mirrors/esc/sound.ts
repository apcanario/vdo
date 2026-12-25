// The sound of esc in the page of the suite: it starts with a touch, follows the strip, and stops when the person leaves. The notes, the voices
// and the layers are the engine's. What the page of the real app does round them (its engine/main.js) is here, for the wrapper of the suite.
import { awake, breath, buzz, clock, makeBus, openSound, setLevel, type Bus, type Clock, type Note } from '#esc';
import type { Hand, State } from '../../contract.ts';
import { Layers } from './layers.ts';
import { playing, room, Score, sound, type Playing } from './score.ts';
import type { Desk, Work } from './types.ts';

export type S = State<Work, Desk>; export type H = Hand<S, null>;
/** Seconds: notes stand ready so long before they sound, so a late timer does not reach the ear; the clock looks each 60 ms. FADE: how long "Stop after" fades. */
const AHEAD = 0.6, EVERY = 0.06, FADE = 20, LAST = 60, LOUD = 0.9;
/** The scenes see at most so many notes. */
const NOTES = 24;
/** ms: the strip rests so long before another breath begins; a pan that nobody touches goes to sleep; the fade before a sleep. */
const REST = 220, IDLE = 14000, NAP = 1500;

/** A session of the ring. from: where it began, in seconds of the audio. held: how much of it was over when the sound stopped. */
interface Session { id: string; from: number; held: number; done: boolean; fade: boolean }
export interface Now { t: number; on: boolean; notes: (Note & { own?: boolean })[]; size: number; /** In a session: the word of now. */ word: string; left: number; session: 'none' | 'runs' | 'held' | 'done'; /** Each touch on the pan, in ms of the page. */ hits: Map<number, number>; /** Seconds to the end of "Stop after", 0: none. */ ends: number; /** In the view Play nobody has touched the pan yet. */ fresh: boolean }

class Host {
  private s: S | null = null; /** The phase of the ring that was seen last. */ private phase = '';
  private box: ReturnType<typeof openSound> = null; private ctx: AudioContext | null = null; private bus!: Bus; private pan!: GainNode; private layers!: Layers; private beat!: Clock; private score!: Score;
  private on = false; private lost = false; private front = false; private rest: 0 | 1 | 2 = 0; private nap = 0; private soon = 0; private asked = 0; private waits = 0; private listens = false;
  private pattern = breath.DEFAULT; private origin = 0; private begun = 0; private until = 0; private fading = false; private run: Session | null = null; /** A tap on the ring has ended the session. */ private parked = false; private muted = false; private fresh = true;
  private notes: Now['notes'] = []; private hits = new Map<number, number>(); private last = 0;

  playing() { return this.on && !this.lost; }
  /** For the tests: what stands in memory. */
  get stats() { return { state: this.ctx?.state ?? 'none', notes: this.notes.length, recorded: this.ctx ? this.layers.recorded : [], made: this.ctx ? this.layers.sounding : [], gain: this.ctx ? this.bus.master.gain.value : 0 }; }
  private mood = (): Playing => playing(this.s!.work, this.pattern);
  private running() { return !!this.run && !this.run.done; }
  private ends() { return this.run!.from + breath.NEEDS[this.run!.id].min * 60; }
  /** The session that the state asks for. */
  private wanted() { const s = this.s!; return s.desk.view === 'breathe' && !this.parked ? s.work.breath : null; }

  // ---- another app listens ----
  private ears = new Set<(ctx: AudioContext, out: AudioNode) => void>();
  /** The sound of esc ends when the person leaves, and is made again: each time there is a new node. */
  listen(ear: (ctx: AudioContext, out: AudioNode) => void): () => void { if (this.ctx) ear(this.ctx, this.bus.master); else this.ears.add(ear); return () => { this.ears.delete(ear); }; }

  // ---- start and stop ----
  private boot() {
    const s = this.s!; this.box = openSound('playback'); if (!this.box) return false; const ctx = this.ctx = this.box.ctx;
    this.bus = makeBus(ctx); this.pan = ctx.createGain(); this.pan.connect(this.bus.input); room(this.bus, this.pan, this.mood(), 0, 0);
    this.layers = new Layers(ctx, this.bus.master, s.work.volume, !document.getElementById('suite-code'));
    this.score = new Score(Date.now(), { mood: this.mood, pace: () => this.s!.work.pace / 100, quiet: () => this.s!.desk.view === 'play', now: () => ctx.currentTime, cycle: t0 => this.layers.breathe(t0, this.pattern), hit: (n, t, v, d) => this.hit(n, t, v, d) });
    this.beat = clock(ctx, { ahead: AHEAD, every: EVERY }, (_, to) => this.tick(to)); let ran = false;
    // the phone takes the sound away, for a call: the button says Play again, and one touch brings it back
    ctx.addEventListener('statechange', () => { if (ctx !== this.ctx) return; if (ctx.state === 'running') { ran = true; this.lost = false; } else if (ran && this.on) this.lost = true; });
    if (!this.listens) { this.listens = true; document.addEventListener('visibilitychange', () => { if (document.hidden) this.leave(); }); addEventListener('pagehide', () => this.leave()); }
    for (const f of [...this.ears]) { this.ears.delete(f); f(ctx, this.bus.master); }
    return true;
  }
  /** Only from a touch. `hand`: Play can open the ring, or Full. */
  async play(s: S, hand?: H) {
    this.s = s; this.front = true; const again = this.on;
    if (!this.ctx && !this.boot()) { hand?.say('This browser has no sound'); return; }
    this.on = true; this.lost = false; if (!await this.box!.wake()) { this.on = again; return; } if (again || !this.on || !this.ctx) return;
    if (hand && s.desk.starts !== 'sound') hand.put(q => ({ ...q, desk: { ...q.desk, view: 'breathe', see: q.desk.starts === 'see' ? 1 : q.desk.see } }));
    const t = this.ctx.currentTime; clearTimeout(this.nap); clearTimeout(this.soon); this.rest = 0; this.layers.to(this.bus.master); this.muted = this.s.desk.view === 'play';
    const id = this.wanted(); if (!id) this.run = null; else if (!this.run || this.run.done || this.run.id !== id) this.run = { id, from: 0, held: 0, done: false, fade: false };
    this.pattern = id ? breath.NEEDS[id].pattern : breath.DEFAULT; this.origin = t + 0.15; if (this.run) { this.run.from = this.origin - this.run.held; this.run.fade = false; }
    this.master(LOUD, 0.05); this.begun = t; this.fading = false; this.plan(); this.tune(2); this.score.start(this.origin); this.beat.start(this.origin); this.beat.fill(); void awake(true);
  }
  stop() {
    if (!this.on || !this.ctx) { this.on = false; return; } if (this.running()) this.run!.held = Math.max(0, this.ctx.currentTime - this.run!.from);
    this.on = this.lost = false; clearTimeout(this.soon); this.beat.stop(); this.layers.set([], 0.6); this.until = 0; this.fading = false; this.sleep(0.25); void awake(false);
  }
  /** The sound fades, then the audio sleeps. Each stop has its whole fade. */
  private sleep(tc: number, then?: () => void) { this.master(0, tc); this.rest = 1; clearTimeout(this.nap); this.nap = window.setTimeout(() => { if (this.on || !this.rest) return; this.rest = 2; if (then) then(); else void this.box!.sleep(); }, NAP); }
  /** Another app is in front, or the page is away: all is quiet, and the memory is free. */
  leave() {
    this.front = false; if (!this.ctx) return; this.stop(); if (this.rest !== 2) this.sleep(0.1, () => this.end()); else this.end();
  }
  private end() { if (this.front || !this.ctx) { if (this.ctx) void this.box!.sleep(); return; } this.layers.end(); void this.ctx.close().catch(() => {}); this.ctx = this.box = null; this.rest = 0; this.notes = []; this.last = 0; }

  // ---- the state has changed ----
  follow(s: S) {
    const was = this.s; this.s = s; this.front = true; setLevel(s.desk.haptics); if (!was || was === s) return;
    const w = s.work, o = was.work, turned = s.desk.view !== was.desk.view || w.breath !== o.breath; if (turned) { this.parked = false; if (!this.on || this.run?.done) this.run = null; } if (!this.ctx) return;
    if (w.mood !== o.mood) this.tune(3); if (w.sounds !== o.sounds) this.layers.set(this.on ? w.sounds : [], 1.5); if (w.volume !== o.volume) this.layers.level(w.volume); if (s.desk.stop !== was.desk.stop) this.plan();
    if (!this.on || !turned) return; if (s.desk.view === 'play') { this.fresh = true; this.muted = true; this.score.hush(); }
    // the strip passes steps on its way: the breath begins when it rests
    clearTimeout(this.soon); this.soon = window.setTimeout(() => this.turn(), REST);
  }
  /** The session and the breath that the state asks for begin now. */
  private turn() {
    if (!this.on || !this.ctx) return; const id = this.wanted(), heard = this.muted && this.s!.desk.view !== 'play'; this.muted = this.s!.desk.view === 'play';
    if (id && this.run?.id === id && !this.run.done) return;
    if (id) { this.run = { id, from: this.ctx.currentTime + 0.15, held: 0, done: false, fade: false }; this.pattern = breath.NEEDS[id].pattern; this.tune(1); this.master(LOUD, 0.5); return this.again(); }
    if (this.run?.fade) this.master(LOUD, 0.5); this.run = null; if (!this.swap(breath.DEFAULT) && heard) this.again();
  }
  private swap(pattern: string) { if (pattern === this.pattern) return false; this.pattern = pattern; this.tune(1); this.again(); return true; }
  /** The breaths begin again, a moment from now. */
  private again() { this.origin = this.ctx!.currentTime + 0.15; this.score.start(this.origin); this.beat.start(this.origin); this.beat.fill(); }
  /** The mood of now: its tone and its room, the notes of the next breath, the sounds. */
  private tune(sec: number) { room(this.bus, this.pan, this.mood(), this.ctx!.currentTime, 0.5); this.score.set(); this.layers.set(this.on ? this.s!.work.sounds : [], sec); }
  /** The whole sound goes to v from where it is; a fade that was planned is gone. */
  private master(v: number, tc: number) { const g = this.bus.master.gain, t = this.ctx!.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(v, t, tc); }
  private fade(end: number) { const g = this.bus.master.gain, t = this.ctx!.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, Math.max(end, t + 0.05)); }
  /** "Stop after": so many minutes from Play. Chosen later than that, the fade begins now; the sound is never cut. */
  private plan() {
    if (!this.on || !this.ctx) return; const was = this.fading, t = this.ctx.currentTime, min = this.s!.desk.stop; this.until = min ? Math.max(this.begun + min * 60, t + FADE) : 0;
    if (was && (!this.until || t < this.until - FADE)) { this.fading = false; this.master(LOUD, 0.5); }
  }
  skip() { if (this.ctx) this.score.skip(); }

  // ---- the clock ----
  private tick(to: number) {
    const ctx = this.ctx!; this.score.fill(to);
    if (this.running()) { const r = this.run!, fades = breath.NEEDS[r.id].min > 5; if (fades && !r.fade && ctx.currentTime >= this.ends() - LAST) { r.fade = true; this.fade(this.ends()); }
      if (ctx.currentTime >= this.ends()) { r.done = true; r.held = 0; if (fades) { r.fade = false; this.stop(); } else this.swap(breath.DEFAULT); } }
    if (this.until && !this.fading && ctx.currentTime >= this.until - FADE) { this.fading = true; this.fade(this.until); }
    if (this.until && ctx.currentTime >= this.until) this.stop();
  }
  private hit(n: number, t: number, v: number, decay = 1, own = false) { sound(this.ctx!, this.pan, this.mood(), n, t, v, decay); this.notes.push({ n, t, v, own }); if (this.notes.length > NOTES) this.notes.shift(); }

  // ---- the hand ----
  /** A note of the hand: it is seen at once and heard as soon as the audio is awake. While the music fades out it has a way of its own, so it rings to its end. */
  async touch(n: number, v: number) {
    this.fresh = false; this.hits.set(n, performance.now()); buzz(n === -1 ? 'ding' : 'note', v); this.front = true; if (!this.ctx && !this.boot()) return; const ctx = this.ctx!;
    if (this.rest === 1) { const old = this.bus, m = this.mood(); clearTimeout(this.nap); this.bus = makeBus(ctx, ctx.destination, old.room); this.pan = ctx.createGain(); this.pan.connect(this.bus.input); room(this.bus, this.pan, m, 0, 0); this.rest = 0; setTimeout(() => old.master.disconnect(), 2000); }
    if (ctx.state !== 'running' || this.rest) {
      const t = this.asked = performance.now(); this.waits++; const woke = await this.box!.wake(); this.waits--;
      // of a long wait only the last notes sound, a chord or a roll, and not all in one heap
      if (!woke || ctx !== this.ctx || this.asked - t > 250) return; this.rest = 0; this.master(LOUD, 0.05);
    }
    this.hit(n, ctx.currentTime + 0.005, v, 1, true); if (this.on) return;
    clearTimeout(this.nap); this.nap = window.setTimeout(() => { if (!this.on && !this.rest) { this.rest = 2; void this.box?.sleep(); } }, IDLE);
  }
  /** A browser lets the audio begin when a finger lifts, not when it comes down: the note of the first touch waits for that. */
  lift() { if (this.waits) void this.box?.wake(); }
  /** The ring: a tap ends the session and the music goes on; the next one begins it again. */
  ring(s: S, hand: H) { buzz('tap'); if (!this.playing()) { this.parked = false; void this.play(s, hand); return; } this.parked = this.running(); this.run = this.parked ? this.run : null; if (this.parked) { this.run!.done = true; if (this.run!.fade) this.master(LOUD, 0.5); this.swap(breath.DEFAULT); } else this.turn(); }

  // ---- for the picture ----
  /** The clock at the speaker: the light of a note comes with its sound. */
  private time() { const c = this.ctx; if (!c) return 0; if (c.state !== 'running') return this.last; const o = c.getOutputTimestamp?.(), t = o?.performanceTime ? o.contextTime! + (performance.now() - o.performanceTime) / 1000 : c.currentTime; return this.last = Math.max(this.last, t); }
  now(): Now {
    const t = this.time(), on = this.playing(), r = this.run, a = on ? breath.at(this.pattern, Math.max(0, t - this.origin)) : null, whole = breath.NEEDS[this.s?.work.breath ?? 'unwind'].min * 60;
    // a new phase is felt in the hand, but not the first one of a session
    const phase = on && this.running() ? `${r!.from} ${Math.floor((t - this.origin) / breath.cycle(this.pattern))} ${a!.index}` : ''; if (phase !== this.phase) { if (phase && this.phase.split(' ')[0] === phase.split(' ')[0]) buzz('phase'); this.phase = phase; }
    return { t, on, notes: this.notes, size: a?.size ?? 0.5, word: on && this.running() ? a!.word : '', left: !r || r.done ? whole : on ? Math.max(0, this.ends() - this.ctx!.currentTime) : whole - r.held, session: !r ? 'none' : r.done ? 'done' : on ? 'runs' : r.held ? 'held' : 'none', hits: this.hits, ends: on && this.until ? Math.max(0, this.until - this.ctx!.currentTime) : 0, fresh: this.fresh && this.s?.desk.view === 'play' };
  }
}
export const host = new Host();

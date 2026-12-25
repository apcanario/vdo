// The engine of grv behind the state of the suite. A control makes its change on a silent copy of the engine (`edit`), so every rule is the
// engine's own and the state stays plain data; the same call then goes to the engine that sounds (`follow`), which lands it in time with the
// music as in the real app. What has no call of its own (undo, a kept jam) is led there value by value, or lands as a whole on the next bar.
import { awake, chordAt, colourMoods, Engine, getContext, getDestination, INSTRUMENTS, KICK_DEFAULTS, KICK_KEYS, LAYER_IDS, MIX_KEYS, mixValue, PATCH_KEYS, resolveMorph, sectionDrumGrid, sectionSwing, songColour, songFx, DRUM_VOICES, STYLES, type DropShown, type Inst, type LaneBar, type Pending, type Pos, type Position, type Section, type Song } from '#grv';
import type { Hand } from '../../contract.ts';
import { taking } from './take.ts';
import type { Desk, St, Work } from './types.ts';

type Call = (e: Engine, section: number) => void;
/** What made a song or a desk: the call, and the song that it was made from. */
const calls = new WeakMap<object, { from: object; section: number; call: Call }>();
const text = JSON.stringify, clone = <T>(x: T): T => JSON.parse(text(x)) as T, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const FOLLOWS = ['lead', 'arp', 'synth', 'pad'] as const;

export interface Take { file: Blob; name: string; seconds: number }
class Groove {
  /** The engine that sounds. Made when grv is opened, in the page only. */ live: Engine | null = null;
  finger: Pos | null = null; take: Take | null = null; trouble = ''; /** A take that nobody has saved yet. */ fresh = false;
  /** When the last step was heard, ms. */ beat = 0; pos: Position = { playing: false, section: 0, bar: 0, step: 0 };
  private copy: Engine | null = null; private copied: Song | null = null;
  private work: Work | null = null; private desk: Desk | null = null; private want = false; private turn = 0; private queued = 0; private hint = 'balanced';
  private rev = 0; private shown: { rev: number; song: Song } | null = null; private bar: { key: string; lanes: LaneBar } | null = null; private wait: ((t: Take | null) => void)[] = []; private nap = 0;

  // ---- what stands now ----
  private at(s: St) { return !!this.live && this.work === s.work; }
  /** The song with all that is on its way, as the engine has it: Morph moves some of its values by itself. */
  song(s: St): Song {
    const e = this.live; if (!e || !this.at(s) || e.pendingLoad()) return s.work.song; if (this.shown?.rev === this.rev) return this.shown.song;
    const song: Song = { ...e.getSong(), mix: e.getMix() }, p = e.pending(); for (const t of p.toggles) { const q = song.sections[t.section]; if (q) q.on[t.instrument] = !q.on[t.instrument]; }
    if (p.chords) { song.mood = p.chords.mood; song.sections[p.chords.section].chords = p.chords.chords; } if (p.colour !== undefined) { const { home } = songColour(song); song.mood = colourMoods(home, song.style ? STYLES[song.style]?.colour : undefined)[p.colour + 2] ?? song.mood; song.colour = { home, stop: p.colour }; }
    this.shown = { rev: this.rev, song }; return song;
  }
  /** The section that plays, or that Play starts with. */
  section(s: St): number { return clamp(this.at(s) && !this.live!.pendingLoad() ? this.live!.schedulerSection() : s.desk.section, 0, s.work.song.sections.length - 1); }
  /** The one that was asked for: it plays from the next bar. */
  asked(s: St): number { const e = this.live; return e && this.at(s) && !e.pendingLoad() ? e.pending().section ?? this.section(s) : this.section(s); }
  /** The one that a change goes to. */
  edits(s: St): number { return s.desk.apart ? clamp(s.desk.edit, 0, s.work.song.sections.length - 1) : this.section(s); }
  pending(s: St): Pending { return this.live && this.at(s) ? this.live.pendingShown() : { section: null, toggles: [] }; }
  loading(s: St): boolean { return !!this.live && this.at(s) && !!this.live.pendingLoad(); }
  drop(): DropShown | null { return this.live?.dropShown() ?? null; }
  playing() { return this.want; }
  lanes(s: St): LaneBar { const e = this.live; if (!e || !this.at(s)) return new Engine(s.work.song).lanes(); const key = `${this.rev} ${this.pos.playing ? this.pos.bar : -1} ${this.section(s)}`; if (this.bar?.key !== key) this.bar = { key, lanes: e.lanes(this.pos.playing ? this.pos.bar : undefined) }; return this.bar.lanes; }
  /** Where the music is in its bar, 0 to 16. `still`: from step to step. */
  head(still: boolean): number { if (!this.pos.playing) return -1; const ms = 15000 / (this.live?.bpm ?? 120); return this.pos.step + (still ? 0 : clamp((performance.now() - this.beat) / ms, 0, 1)); }
  chord(s: St) { const song = this.song(s), q = song.sections[this.section(s)], step = this.pos.playing ? this.pos.sectionStep ?? 0 : 0; return { song, section: q, step, ...chordAt(song, q, step) }; }

  // ---- a change ----
  /** The state after a call of the engine. The call gets the engine and the section that is changed. */
  edit(s: St, call: Call, section = this.edits(s), desk?: Partial<Desk>): St {
    const e = this.copy ??= new Engine(s.work.song); if (this.copied !== s.work.song) e.loadSong(s.work.song, section); else if (e.schedulerSection() !== section) e.switchSection(section);
    call(e, section); const song = e.getDocument(), same = text(song) === text(s.work.song), next = desk ? { ...s.desk, ...desk } : s.desk; if (same) { this.copied = null; if (!this.adrift(s)) return desk ? { ...s, desk: next } : s; }
    this.copied = song; calls.set(song, { from: s.work.song, section, call }); return { work: { ...s.work, song }, desk: next };
  }
  /** A progression that waits for the bar lands now: what is changed next stands on its chords. */
  land(e: Engine, song: Song) { const p = e.pending().chords; if (!p) return; e.setProgression(p.section, p.mood, p.chords); if (e.getSong().mood !== song.mood) e.setKeyMood(song.key, song.mood); e.setChords(p.section, song.sections[p.section].chords); }
  /** Another key or mood. A colour that waits belongs to the mood of before. */
  key(s: St, key: string | null, mood: string | null): St { return this.edit(s, e => { this.land(e, s.work.song); const c = e.pending().colour; if (mood !== null && c !== undefined) e.setColour(c); const q = e.getSong(); e.setKeyMood(key ?? q.key, mood ?? q.mood); }); }
  /** A whole song in the place of the one of now: it lands on the next bar. */
  load(s: St, given: Song, section: number, base = s.work.base): St { const song = canon(given); calls.set(song, { from: s.work.song, section, call: e => this.whole(e, song, section) }); return { work: { song, base }, desk: { ...s.desk, section, tap: s.desk.tap + 1, apart: false, chord: null } }; }
  private whole(e: Engine, song: Song, section: number) { this.queued = section; e.loadAtBar(song, section); }
  /** Morph has moved something: the engine is not where the state is. */
  private adrift(s: St) { return this.at(s) && !this.live!.pendingLoad() && text(bare(this.song(s))) !== text(bare(s.work.song)); }

  /** The engine that sounds goes where the state is. */
  follow(s: St) {
    if (!this.live) { this.make(s); return; } const e = this.live, was = this.work!, desk = this.desk!; this.work = s.work; this.desk = s.desk; this.rev++;
    if (s.work.song !== was.song) {
      const c = calls.get(s.work.song);
      if (c?.from === was.song && !e.pendingLoad()) { c.call(e, c.section); if (!e.pendingLoad() && !this.want) this.settle(s); } else if (e.pendingLoad()) this.whole(e, s.work.song, c?.from === was.song && s.desk.tap !== desk.tap ? s.desk.section : Math.min(this.queued, s.work.song.sections.length - 1)); else this.lead(s);
    } else if (s.desk.tap !== desk.tap) { if (e.pendingLoad()) this.whole(e, s.work.song, s.desk.section); else if (this.asked(s) !== s.desk.section) e.switchSection(s.desk.section); }
    if (s.desk.asks !== desk.asks) this.record(s.desk.rec); if (text(s.desk.follow) !== text(desk.follow)) e.harmony(this.finger, { follow: s.desk.follow }); if (s.desk.audio !== desk.audio) this.again(s);
  }
  /** While it is silent the engine is exactly what the state says. */
  private settle(s: St) { const e = this.live!; if (text(bare({ ...e.getSong(), mix: e.getMix() })) !== text(bare(s.work.song))) e.loadSong(s.work.song, Math.min(e.schedulerSection(), s.work.song.sections.length - 1)); }
  /** To a song that no single call gives: value by value, so the music goes on; what is left lands as a whole on the next bar. */
  private lead(s: St) {
    const e = this.live!, b = s.work.song, at = Math.min(e.schedulerSection(), b.sections.length - 1); if (!this.want) { e.loadSong(b, at); return; }
    const a = this.song(s); if (a.style !== b.style || a.sections.length !== b.sections.length) { this.whole(e, b, at); return; }
    for (const i of INSTRUMENTS) { const v: Record<string, unknown> = {}; for (const k of [...PATCH_KEYS, 'wave', ...KICK_KEYS]) { const q = b.patches[i][k] ?? KICK_DEFAULTS[k]; if (q !== undefined && q !== (a.patches[i][k] ?? KICK_DEFAULTS[k])) v[k] = q; } if (Object.keys(v).length) e.setParams(i, v); }
    for (const k of MIX_KEYS) if (mixValue(a.mix!, k) !== mixValue(b.mix!, k)) e.setMix(k, mixValue(b.mix!, k));
    if (a.bpm !== b.bpm) e.bpm = b.bpm; if (a.name !== b.name) e.renameSong(b.name); if (text(a.drop) !== text(b.drop)) e.setDrop({ build: undefined, cliff: undefined, wind: undefined, width: undefined, ...b.drop }); if (text(a.morph) !== text(b.morph)) { const { on, speed, depth, moves } = morphOf(b); e.setMorph({ on, speed, depth, moves }); }
    const fa = songFx(a), fb = songFx(b); for (const i of INSTRUMENTS) for (const k of [0, 1]) if (text(fa[i][k]) !== text(fb[i][k])) e.setFx(i, k, fb[i][k]);
    const ca = songColour(a), cb = songColour(b); const q = e.getSong(), row = b.sections.some((x, i) => text(x.chords) !== text(a.sections[i].chords)); if (a.key !== b.key || (a.mood !== b.mood && ca.home !== cb.home)) { if (q.key !== b.key || (q.mood !== b.mood && !row)) e.setKeyMood(b.key, b.mood); } else if (ca.stop !== cb.stop) { const c = e.pending().colour; if (c !== undefined && songColour(e.getSong()).stop === cb.stop) e.setColour(c); else e.setColour(cb.stop); }
    b.sections.forEach((q, i) => { const p = a.sections[i]; if (text(p) !== text(q)) this.part(e, i, p, q, b); });
    this.rev++; if (text(bare(this.song(s))) !== text(bare(b))) this.whole(e, b, at);
  }
  /** The chords of a section on the next bar; back to those that still sound: what waits is called off. */
  private chords(e: Engine, i: number, to: Section['chords'], song: Song) { const q = e.getSong(), p = e.pending().chords, same = q.mood === song.mood && text(q.sections[i].chords) === text(to); if (p && (same || p.section !== i)) e.setProgression(p.section, p.mood, p.chords); if (!same && !(p && p.section === i && p.mood === song.mood && text(p.chords) === text(to))) e.setProgression(i, song.mood, to); }
  private part(e: Engine, i: number, a: Section, b: Section, song: Song) {
    if (a.name !== b.name) e.renameSection(i, b.name); for (const k of INSTRUMENTS) if (a.on[k] !== b.on[k]) e.toggleInstrument(i, k); if (text(a.chords) !== text(b.chords) || e.pending().chords?.section === i) this.chords(e, i, b.chords, song);
    if (text(a.drums) !== text(b.drums)) { if (a.drums.preset !== b.drums.preset) e.setDrumPreset(i, b.drums.preset); else if (!b.drums.grid) e.revertDrums(i); if (b.drums.grid) { const now = sectionDrumGrid(e.getSong().sections[i]), to = sectionDrumGrid(b); for (const v of DRUM_VOICES) to[v].forEach((x, k) => { if (!x !== !now[v][k]) e.toggleDrumStep(i, v, k, true); }); } if (b.drums.swing === undefined) unswing(e, i); else if (sectionSwing(a) !== sectionSwing(b)) e.setSwing(i, b.drums.swing); }
    if (a.bass.rhythm !== b.bass.rhythm) e.setBassRhythm(i, b.bass.rhythm); if (a.synth.rhythm !== b.synth.rhythm) e.setSynthRhythm(i, b.synth.rhythm);
    for (const l of LAYER_IDS) { const p = a[l], q = b[l]; if (p.mode !== q.mode) e.setLayerMode(i, l, q.mode); if (text(p.arp) !== text(q.arp)) e.setArp(i, l, q.arp); if (text(p.pad) !== text(q.pad)) e.setPad(i, l, { swoop: 0, voicing: .5, ...q.pad }); if ((p.drone?.fifth ?? true) !== (q.drone?.fifth ?? true)) e.setDrone(i, l, { fifth: q.drone?.fifth ?? true });
      if (text(p.gen) !== text(q.gen)) { const { seed, ...now } = p.gen, { seed: to, ...then } = q.gen; if (seed !== to && p.seeds?.at(-1) === to) e.prevSeed(i, l); else if (seed !== to) e.newSeed(i, l); e.setGen(i, l, { ...Object.fromEntries(Object.keys(now).map(k => [k, null])), ...then }); } }
    if (text(a.harmony) !== text(b.harmony) && i === e.schedulerSection()) { if (b.harmony) { e.harmony(b.harmony, { latch: true }); e.harmony(this.finger); } else e.harmony(this.finger, { latch: false }); }
  }

  // ---- the sound ----
  private make(s: St) {
    const e = this.live = new Engine(s.work.song); this.work = s.work; this.desk = s.desk; this.hint = s.desk.audio; e.loadSong(s.work.song, clamp(s.desk.section, 0, s.work.song.sections.length - 1)); if (FOLLOWS.some(k => !s.desk.follow[k])) e.harmony(null, { follow: s.desk.follow });
    e.onChange(() => { this.rev++; }); e.onPosition(p => { if (this.live !== e) return; if (p.step === 0 || p.section !== this.pos.section) this.rev++; this.pos = p; this.beat = performance.now(); });
    e.onTake(t => { this.take = { file: t.file, name: t.name.replace(/\.mp3$/, '.wav'), seconds: t.seconds }; for (const f of this.wait.splice(0)) f(this.take); this.fresh = true; });
    if (!this.watched && typeof document !== 'undefined') { this.watched = true; document.addEventListener('visibilitychange', () => { if (document.hidden) this.leave(); }); addEventListener('pagehide', () => this.leave()); }
  }
  private watched = false;
  /** Another size of the buffer needs another way to the loudspeaker: the engine is made again, silent. */
  private again(s: St) { const e = this.live!; if (!e.ready) { this.hint = s.desk.audio; return; } this.stop(); const raw = getContext().rawContext, at = e.schedulerSection(); this.live = null; this.pos = { playing: false, section: at, bar: 0, step: 0 }; setTimeout(() => void raw.close?.().catch(() => {}), 1800); this.make({ ...s, desk: { ...s.desk, section: at } }); }
  /** From a touch or a key only: a phone lets a page sound from there. */
  play(s: St) {
    this.follow(s); const e = this.live!, turn = ++this.turn; this.want = true; this.trouble = ''; this.fresh = false; clearTimeout(this.nap); void awake(true);
    const go = () => { if (turn !== this.turn || !this.want) return; getDestination().volume.rampTo(0, .01); void getContext().rawContext.resume?.().catch(() => {}); taking(() => e.play()); if (this.ears.size) { const l = this.cross(); if (l) for (const f of [...this.ears]) { this.ears.delete(f); f(l.ctx, l.out); } } };
    if (e.ready) go(); else e.init(this.hint).then(go, (err: unknown) => { if (turn !== this.turn) return; this.want = false; this.trouble = `The sound did not start: ${err instanceof Error ? err.message : String(err)}`; });
  }
  stop() { this.want = false; this.turn++; void awake(false); const e = this.live; if (!e) return; this.finger = null; if (e.ready) { e.harmony(null); e.stop(); } this.pos = { ...this.pos, playing: false }; if (this.work && this.desk) this.settle({ work: this.work, desk: this.desk }); this.rev++; }
  /** Out in a moment and without a click; then the phone may rest. */
  leave() {
    const e = this.live; if (!e?.ready || !this.want) { this.stop(); this.rest(); return; } getDestination().volume.rampTo(-70, .04); const turn = this.turn; this.want = false; setTimeout(() => { if (turn === this.turn) this.stop(); this.rest(); }, 70);
  }
  /** The engine sleeps when it is silent and no take is open. */
  private rest() { clearTimeout(this.nap); this.nap = window.setTimeout(() => { const e = this.live; if (e && !this.want && !e.sleep()) this.rest(); }, 400); }

  // ---- played with a finger ----
  press(p: Pos) { this.finger = p; this.live?.harmony(p); }
  /** With Latch the place stays with the section: that is a change of the song. */
  lift(hand: Hand<St, null>) { const p = this.finger; this.finger = null; if (!p) return; if (!hand.s.desk.latch) { this.live?.harmony(null); return; } hand.put(s => this.edit(s, e => { e.harmony(p, { latch: true }); e.harmony(null); }, this.section(s))); }
  punch(pad: string, on: boolean) { this.live?.punch(pad, on); }

  // ---- takes ----
  recording() { return this.live?.recordInfo().state ?? 'off'; }
  /** Asked for, or under way. */
  isRecording(s: St) { if (!this.at(s)) return s.desk.rec; const r = this.recording(); return r === 'armed' || r === 'recording'; }
  seconds() { return this.live?.recordInfo().seconds ?? 0; }
  /** On: at once while it plays, else with Play. Off: the take is closed. */
  record(on: boolean) { const e = this.live, r = this.recording(); if (!e || r === 'finishing' || on === (r !== 'off')) return; if (on) { this.take = null; this.fresh = false; } taking(() => e.record()); if (on && this.recording() === 'off') this.trouble = e.recordInfo().error ?? ''; }
  /** The last take. One that still runs is ended first. */
  async taken(): Promise<Take> {
    const e = this.live, s = e?.recordInfo().state; if (e && s === 'recording') e.record(); const t = this.take ?? (s === 'recording' || s === 'finishing' ? await new Promise<Take | null>(ok => { this.wait.push(ok); setTimeout(() => ok(null), 12000); }) : null);
    if (!t) throw new Error(e?.recordInfo().error ?? 'No take yet. Switch Record on, then Play'); this.fresh = false; return t;
  }

  // ---- for another mirror ----
  /** All that is heard also goes into this node. The answer takes it out again. Null before the first sound. */
  listen(node: AudioNode): (() => void) | null { const g = (this.live as unknown as { graph: { tap(n: AudioNode): void; untap(n: AudioNode): void } | null } | null)?.graph; if (!g) return null; g.tap(node); return () => g.untap(node); }
  private far: { raw: unknown; ctx: AudioContext; out: GainNode } | null = null; private ears = new Set<(ctx: AudioContext, out: AudioNode) => void>();
  /** For another app of the suite. The audio of the engine is wrapped by its library, and a node of the browser cannot be joined to it: so the sound crosses over as a stream
   *  into a context of the browser, about 20 ms late. That context opens when somebody listens, and is no second way to the loudspeaker. */
  hear(ear: (ctx: AudioContext, out: AudioNode) => void): () => void { const l = this.cross(); if (l) ear(l.ctx, l.out); else this.ears.add(ear); return () => { this.ears.delete(ear); }; }
  private cross() {
    const e = this.live; if (!e?.ready) return null; const raw = getContext().rawContext; if (this.far?.raw === raw) { void this.far.ctx.resume().catch(() => {}); return this.far; } if (this.far) void this.far.ctx.close().catch(() => {});
    const to = raw.createMediaStreamDestination(), ctx = new AudioContext({ latencyHint: 'interactive' }), out = ctx.createGain(); this.listen(to as unknown as AudioNode); ctx.createMediaStreamSource((to as unknown as { stream: MediaStream }).stream).connect(out); void ctx.resume().catch(() => {}); return this.far = { raw, ctx, out };
  }
  /** The tempo, and where a bar began, in the time of the context that `hear` gives. */
  tempo(): { long: number; at: number; bar: number } | null { const f = this.far, bpm = this.live?.bpm; if (!f || !bpm || !this.pos.playing) return null; const step = 15 / bpm; return { long: 60 / bpm, at: f.ctx.currentTime - (performance.now() - this.beat) / 1000 - this.pos.step * step, bar: 4 }; }
  context(): BaseAudioContext | null { return this.live?.ready ? getContext().rawContext : null; }
  /** What sounds now: the bar as notes, and the place in it in sixteenths. */
  now(): { playing: boolean; bpm: number; section: number; bar: number; at: number; notes: LaneBar['notes']; on: Record<Inst, boolean> } | null { if (!this.live || !this.work || !this.desk) return null; const l = this.lanes({ work: this.work, desk: this.desk }); return { playing: this.pos.playing, bpm: this.live.bpm, section: l.section, bar: this.pos.bar, at: Math.max(0, this.head(false)), notes: l.notes, on: l.on }; }
}
export const morphOf = (s: Song) => resolveMorph(s.style ? STYLES[s.style]?.morph : undefined, s.morph, s.style ?? s.name);
/** The song as the engine writes it down: one order of its parts, so two that are the same read the same. */
export const canon = (s: Song): Song => new Engine(s).getDocument();
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** The swing of the beat itself again. The engine has a call to set a swing and none to take it away, so its song is put right in place. */
const unswing = (e: Engine, i: number) => { delete (e as unknown as { seq: { song: Song } }).seq.song.sections[i].drums.swing; };
/** A song without what makes no sound: where a dial stood, and values that are the same as none. */
function bare(s: Song): unknown { const q = clone(s) as Song & Record<string, unknown>; delete q.macros; delete q.log; if (q.mix) for (const k of MIX_KEYS) (q.mix as unknown as Record<string, number>)[k] = mixValue(q.mix, k); q.fx = songFx(s); if (q.drop && !Object.keys(q.drop).length) delete q.drop; if (q.morph) delete q.morph;
  for (const i of INSTRUMENTS) q.patches[i] = sorted({ ...(i === 'drums' ? KICK_DEFAULTS : {}), ...q.patches[i] }) as Song['patches'][Inst]; q.sections = q.sections.map(p => { delete p.macros; p.drums = { preset: p.drums.preset, grid: Object.fromEntries(DRUM_VOICES.map(v => [v, sectionDrumGrid(p)[v].map(x => x > 0 ? 1 : 0)])), swing: sectionSwing(p) } as unknown as Section['drums']; for (const l of LAYER_IDS) { p[l].pad = { swoop: 0, voicing: .5, ...p[l].pad }; p[l].drone ??= { fifth: true }; delete p[l].seeds; } return p; }); if (q.colour?.stop === 0) delete q.colour; return sorted(q); }
function sorted(x: unknown): unknown { return Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(e => e[1] !== undefined && e[1] !== null).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => [k, sorted(v)])) : x; }

export const groove = new Groove();

// When which note sounds: the steps of a breath, read from the engine as the page of the real app reads it. The live sound and the piece that
// goes to another app use the same one.
import { breath, MOODS, SCALES, speedFor, Stream, strike, tap, type Bus, type Event, type Mood, type Formula } from '#esc';
import type { Work } from './types.ts';

export type Playing = Mood & Formula & { id: string; breath: string; midiNotes: number[] };
/** The mood as the engine reads it: its rules beside its own fields, the steps of this breath, the notes of its scale. The pace also sets the speed. */
export function playing(w: Work, pattern: string): Playing {
  const m = MOODS[w.mood], f = m.formula;
  return { ...m, ...f, id: w.mood, steps: breath.steps(m.steps * speedFor(w.pace / 100, f.speedRange), pattern, f.group), midiNotes: SCALES[m.scale].notes, breath: pattern };
}
/** One note on its own side of the shell: even fields left, odd fields right. -1 is the low note in the middle, -2 a tap on the shell. */
export function sound(ctx: BaseAudioContext, out: AudioNode, m: Playing, n: number, t: number, v: number, decay = 1) {
  if (n === -2) return tap(ctx, out, t, v); const scale = SCALES[m.scale];
  strike(ctx, out, n === -1 ? scale.ding : scale.notes[n], t, v, { ding: n === -1, bright: m.bright, pan: n < 0 ? 0 : (n % 2 ? 1 : -1) * 0.32, attack: m.formula.attack, tapGain: m.formula.tapGain, decay });
}
/** Each mood has its own tone, level and room. They glide: tc is the time constant in seconds, 0 for at once. */
export function room(bus: Bus, pan: GainNode, m: Playing, t: number, tc: number) {
  for (const [p, v] of [[bus.tone.frequency, m.tone], [pan.gain, m.pan], [bus.wet.gain, m.formula.wet ?? 0.42]] as const) if (tc) p.setTargetAtTime(v, t, tc); else p.value = v;
}

interface Ask { mood(): Playing; pace(): number; /** No melody: a person plays. */ quiet(): boolean; now(): number; /** A breath begins. */ cycle(t0: number): void; hit(n: number, t: number, v: number, decay: number): void }
export class Score {
  private ask: Ask; private stream: Stream; private step = 0; private at = 0; private events: Event[] = []; private cur: Playing | null = null;
  constructor(seed: number, ask: Ask) { this.ask = ask; this.stream = new Stream(seed, ask.mood()); }
  /** The mood is another one: the next breath is in it. */
  set() { this.stream.set(this.ask.mood()); }
  /** Another pattern of notes with the next breath. */
  skip() { this.stream.skip(); }
  /** The breaths begin again from t. */
  start(t: number) { this.step = 0; this.at = t; }
  /** The rest of this breath has no melody. */
  hush() { this.events = []; }
  /** All steps before `to`. */
  fill(to: number) {
    for (;;) {
      // the mood is read once for each breath: a new speed starts with the next one, never inside a bar
      if (this.step === 0 || !this.cur) { this.cur = this.ask.mood(); this.stream.set(this.cur); }
      const cur = this.cur, whole = breath.cycle(cur.breath), dur = whole / cur.steps, t = this.at + this.step * dur; if (t >= to) return;
      if (this.step === 0) { this.events = this.ask.quiet() ? [] : this.stream.nextCycle(this.ask.pace()); this.ask.cycle(this.at); }
      // fast steps ring shorter, so that quick notes stay clear
      const tight = Math.max(0.6, Math.min(1.15, Math.sqrt(dur / 0.21))) * (cur.formula.decayScale ?? 1);
      // never in the past: a cut attack clicks
      for (const e of this.events) if (e.s === this.step) this.ask.hit(e.n, Math.max(t + (e.off ?? 0), this.ask.now() + 0.02), e.v, (e.decay ?? 1) * tight);
      if (++this.step >= cur.steps) { this.step = 0; this.at += whole; }
    }
  }
}

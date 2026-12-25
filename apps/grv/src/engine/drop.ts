/**
 * The Drop's sound (spec 8.9): the overlay that sits on top of the song while a drop builds, plays and winds down,
 * and the build and impact voices. It never writes the song: every extra layer is its own voice here, fed the notes
 * the sequencer plays, and everything returns to normal on the bar line the wind-down ends.
 *
 * The master path runs through it: master -> sweep filters -> gap -> pre -> comp -> high-pass -> low-pass -> lo-fi master.
 * - `gap` silences the music for the cliffhanger; `pre` is where the level follower listens (a held chord joins there).
 * - `comp` keeps the drop at the loudness of the section it came from (bigger means wider, not louder, spec 8.9): the
 *   engine sets it from the follower's readings, down when the extra layers add, up by at most COMP_TOP when the
 *   deeper pump takes, so the drop is never louder than the section.
 * - the high-pass and low-pass are the build's sweep (the low end filtered out, or the top closed).
 * - the impact voices join after `comp`, so the follower does not hear them; they sit 2 dB under what they were (P10
 *   review S3), so the impact's peak keeps a margin under the limiter.
 *
 * The extra layers are stereo pairs (left and right panned out by the width), each pair with its own level, which
 * is how the drop opens (or blooms), and how it narrows and falls away. Voices are native oscillators and noise
 * buffers made per note, at most VOICE_CAP alive at once (P10, the voice cap): a voice past it is not played. Every
 * voice counts, the riser and the impact's included (P10 review M1). A note the instrument holds over bar lines gets
 * one voice for as long as it is held (P10 review S8): `holdNotes` starts it, `letGo` ends it with its release.
 */
import * as Tone from "tone";
import { hz } from "../engines/pitch.js";
import { createRng } from "../music/random.ts";
import { DROP_LAYERS, dropSpread, peakIn, soundingAt, toLetGo, windCap, windSteps, type DropRecipe, type Sounding, type WindBar } from "../music/drop.ts";

/** At most this many overlay oscillators and noise hits sound at once (every voice of the overlay); one past it is not played. */
export const VOICE_CAP = 48;

/** The most the level follower lifts the drop (+2 dB), to make up for the deeper pump. */
export const COMP_TOP = 1.25;

/** The impact voices' level against P10's first build (-2 dB, P10 review S3). */
const IMPACT = Math.pow(10, -2 / 20);

/** A voice that can be let go early (a held note's), with its release. */
interface Voice {
  release(t: number): void;
  /** F5 slice c: which of the held notes it doubles, its interval from that note, and how to glide it. */
  note?: number;
  offset?: number;
  glide?(midi: number, t: number, seconds: number): void;
}

/** P10b (second fix): a voice in the overlay's ledger, with how to let it go early on a bar line. */
interface Entry extends Sounding {
  cut(t: number): void;
}

const raw = (): AudioContext => Tone.getContext().rawContext as unknown as AudioContext;

/** Hold a param where it is at `t` (else now) and clear what is scheduled after. */
function hold(p: AudioParam, t: number): void {
  const at = Math.max(t, raw().currentTime);
  if (typeof p.cancelAndHoldAtTime === "function") p.cancelAndHoldAtTime(at);
  else {
    p.cancelScheduledValues(at);
    p.setValueAtTime(p.value, at);
  }
}

/**
 * P10b review S1: where a param is heading, kept in JS as it is set, so its value at a future time `t` can be worked
 * out (`.value` is only where it is now, and a move scheduled between now and `t` keeps moving it up to `t`). Each
 * setting starts from the value this predicts at its own start time.
 */
export class Aim {
  private t0 = 0;
  private v0: number;
  private aim: number;
  /** A setTargetAtTime's time constant, or a linear ramp's end time. */
  private tau = 1;
  private t1 = 0;
  private linear = false;

  constructor(v: number) {
    this.v0 = v;
    this.aim = v;
  }

  /** The value at audio time `t`. */
  at(t: number): number {
    if (t <= this.t0) return this.v0;
    if (this.linear) return t >= this.t1 ? this.aim : this.v0 + ((this.aim - this.v0) * (t - this.t0)) / (this.t1 - this.t0);
    return this.aim + (this.v0 - this.aim) * Math.exp(-(t - this.t0) / this.tau);
  }

  /** setValueAtTime(v, t). */
  set(v: number, t: number): void {
    this.v0 = v;
    this.t0 = t;
    this.aim = v;
    this.linear = false;
  }

  /** setTargetAtTime(aim, t, tau). */
  target(aim: number, t: number, tau: number): void {
    this.v0 = this.at(t);
    this.t0 = t;
    this.aim = aim;
    this.tau = tau;
    this.linear = false;
  }

  /** A linear ramp from where it is at `t` to `aim` at `t1`. */
  ramp(aim: number, t: number, t1: number): void {
    this.v0 = this.at(t);
    this.t0 = t;
    this.aim = aim;
    this.t1 = Math.max(t1, t + 1e-6);
    this.linear = true;
  }
}

/** A left and a right bus, each through an optional filter and a panner, into one level. */
class Pair {
  readonly l: GainNode;
  readonly r: GainNode;
  readonly pl: StereoPannerNode;
  readonly pr: StereoPannerNode;
  readonly out: GainNode;
  readonly filters: BiquadFilterNode[] = [];
  /** P10b review S1: where the level and the right pan (the left is its mirror) are heading. */
  readonly level = new Aim(0);
  readonly pan = new Aim(0);

  constructor(dest: AudioNode, filter?: { type: BiquadFilterType; hz: number; q: number }) {
    const c = raw();
    this.l = c.createGain();
    this.r = c.createGain();
    this.pl = c.createStereoPanner();
    this.pr = c.createStereoPanner();
    this.out = c.createGain();
    this.out.gain.value = 0;
    for (const [side, pan] of [
      [this.l, this.pl],
      [this.r, this.pr],
    ] as const) {
      if (filter) {
        const f = c.createBiquadFilter();
        f.type = filter.type;
        f.frequency.value = filter.hz;
        f.Q.value = filter.q;
        side.connect(f).connect(pan);
        this.filters.push(f);
      } else side.connect(pan);
      pan.connect(this.out);
    }
    this.out.connect(dest);
  }

  /** Spread the two sides to -s and +s from `t`, over `tau`. */
  spread(s: number, t: number, tau = 0.02): void {
    hold(this.pl.pan, t);
    hold(this.pr.pan, t);
    this.pl.pan.setTargetAtTime(-s, t, tau);
    this.pr.pan.setTargetAtTime(s, t, tau);
    this.pan.target(s, Math.max(t, raw().currentTime), tau);
  }

  /** The level to `v` from `t`, over `tau`. */
  gain(v: number, t: number, tau: number): void {
    hold(this.out.gain, t);
    this.out.gain.setTargetAtTime(v, t, tau);
    this.level.target(v, Math.max(t, raw().currentTime), tau);
  }

  side(i: number): GainNode {
    return i % 2 === 0 ? this.l : this.r;
  }
}

export type OverlayGroup = "synth" | "bass" | "drums" | "leads";

export class DropOverlay {
  readonly input: GainNode;
  readonly output: BiquadFilterNode;
  /** Where the level follower listens: the music after the gap, before `comp`. */
  readonly pre: GainNode;
  private gap: GainNode;
  private comp: GainNode;
  /** P10b review S1: where the follower's gain and the build's reverb send are heading. */
  private compAim = new Aim(1);
  private verbAim = new Aim(0);
  private hp: BiquadFilterNode;
  private lp: BiquadFilterNode;
  private impactBus: GainNode;
  private holdBus: BiquadFilterNode;
  private fxBus: GainNode;
  /**
   * T3 review S1 (spec 9.4: Cut silences drums and bass): the overlay's own drums, the bass's upper layer and the build's
   * roll each pass one gain the Cut pad holds at 0 (`cutGains`). The riser, the impact and the other layers do not.
   */
  private drumCut: GainNode;
  private bassCut: GainNode;
  private rollBus: GainNode;
  private verb: GainNode;
  private leadIn: GainNode;
  private groups: Record<OverlayGroup, Pair>;
  private noise: AudioBuffer;
  private rng = createRng(0x0d0b);
  private riser: { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode; entry: Entry } | null = null;
  private sources = new Set<AudioScheduledSourceNode>();
  /** Overlay voices sounding now, and voices not played because the cap was full in this drop (for the smoke test). */
  live = 0;
  dropped = 0;
  /** Most voices sounding at once since the last read (for the smoke test's cost line). */
  most = 0;
  private spreadNow = 0.8;
  /** Voices of the notes held over bar lines, by instrument (P10 review S8). */
  private held = new Map<string, Voice[]>();
  /** Set while `holdNotes` starts voices: they are collected here, and the instrument they hold. */
  private collect: Voice[] | null = null;
  private collectKey: string | undefined;
  /** F5 slice c: while collecting, the index of the held note the next voices double. */
  private collectNote = 0;
  private collectFrom: number[] = [];
  /**
   * P10b (second fix): every overlay voice on the audio clock, from its start until it is let go (`Sounding`), kept
   * for 40 s. The wind-down's allowance counts these: a voice still sounding across a wind-down bar line past that
   * bar's allowance is let go there, so the voices sounding fall every bar (the first fix counted voices from when
   * they were scheduled until their tails ended, so the voices of the drop's last bar still counted in the first
   * wind-down bar: Progressive 34 then 34).
   */
  private ledger: Entry[] = [];
  /** For the smoke test's reads of the overlay's params (`params`). */
  private keepAlive: ConstantSourceNode | null = null;
  /** A bloom keeps its grown reverb through the drop and lets it go over the wind-down (P10 review M4). */
  private keepVerb = false;
  /** P10b: the wind-down's voice allowance, bar by bar from its start (audio time), and its end; none outside one. */
  private windCaps: { from: number; cap: number }[] = [];
  private windUntil = 0;
  private windBarSec = 0;
  /** Voices not played because the wind-down's allowance was full (not the cap's `dropped`). */
  thinned = 0;
  /** P10b: the last wind-down's schedule (audio time of its first bar line, bar length, per-bar targets), for tests and the smoke. */
  windLog: { at: number; bar: number; steps: WindBar[] } | null = null;

  constructor(dest: { duck: Tone.InputNode; drums: Tone.InputNode; reverb: Tone.InputNode }) {
    const c = raw();
    this.input = c.createGain();
    this.gap = c.createGain();
    this.pre = c.createGain();
    this.comp = c.createGain();
    this.hp = c.createBiquadFilter();
    this.hp.type = "highpass";
    this.hp.frequency.value = 10;
    this.hp.Q.value = 0.7;
    this.lp = c.createBiquadFilter();
    this.lp.type = "lowpass";
    this.lp.frequency.value = 20000;
    this.lp.Q.value = 0.7;
    this.output = this.lp;
    this.input.connect(this.gap).connect(this.pre).connect(this.comp).connect(this.hp).connect(this.lp);
    this.impactBus = c.createGain();
    this.impactBus.connect(this.hp);
    this.holdBus = c.createBiquadFilter();
    this.holdBus.type = "lowpass";
    this.holdBus.frequency.value = 700;
    this.holdBus.connect(this.pre);
    // The build's riser and roll go to the drum bus (not ducked by the kick).
    this.fxBus = c.createGain();
    Tone.connect(this.fxBus, dest.drums);
    this.rollBus = c.createGain();
    this.rollBus.connect(this.fxBus);
    // The reverb grows: the instruments' own sound sent once more into the shared reverb, 0 outside a build.
    this.verb = c.createGain();
    this.verb.gain.value = 0;
    Tone.connect(this.verb, dest.reverb);
    const duck = c.createGain();
    Tone.connect(duck, dest.duck);
    const drums = c.createGain();
    Tone.connect(drums, dest.drums);
    this.drumCut = drums;
    this.bassCut = c.createGain();
    this.bassCut.connect(duck);
    this.groups = {
      synth: new Pair(duck, { type: "lowpass", hz: 5000, q: 0.5 }),
      // The bass's wide upper layer, filtered: the centre stays as it was.
      bass: new Pair(this.bassCut, { type: "bandpass", hz: 900, q: 0.6 }),
      drums: new Pair(drums),
      leads: new Pair(duck, { type: "lowpass", hz: 7000, q: 0.5 }),
    };
    // The lead doubled an octave up with a short stereo delay: straight on the left, 14 ms later on the right.
    this.leadIn = c.createGain();
    this.leadIn.connect(this.groups.leads.l);
    const d = c.createDelay(0.05);
    d.delayTime.value = 0.014;
    this.leadIn.connect(d).connect(this.groups.leads.r);
    // Noise from the seeded generator, two seconds, shared by every noise voice.
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const ch = this.noise.getChannelData(0);
    const r = createRng(0x5eed);
    for (let i = 0; i < ch.length; i++) ch[i] = r.next() * 2 - 1;
  }

  /** The gains the Cut punch pad holds at 0: the overlay's drums, the bass's upper layer and the build's roll (T3 review S1). */
  cutGains(): AudioParam[] {
    return [this.drumCut.gain, this.bassCut.gain, this.rollBus.gain];
  }

  /** Every instrument's own sound also goes to the build's reverb send. */
  feedReverb(levels: Tone.ToneAudioNode[]): void {
    for (const l of levels) Tone.connect(l, this.verb);
  }

  // ---- The build -------------------------------------------------------------------------------

  /**
   * The build starts at `t` and lasts `seconds` (spec 8.9 step 1): the low end filtered out (or the top closed), the
   * riser, the reverb growing. A bloom opens the extra layers over the build instead.
   */
  begin(t: number, r: DropRecipe, seconds: number, levels: Record<OverlayGroup, number>): void {
    const end = t + seconds;
    this.keepVerb = r.bloom && r.parts.reverb;
    this.clearWind();
    this.spreadNow = dropSpread(r.width);
    for (const g of Object.values(this.groups)) g.spread(this.spreadNow, t);
    if (r.parts.sweep === "high") {
      hold(this.hp.frequency, t);
      this.hp.frequency.setValueAtTime(10, t);
      this.hp.frequency.exponentialRampToValueAtTime(380, end - 0.01);
    } else if (r.parts.sweep === "low") {
      hold(this.lp.frequency, t);
      this.lp.frequency.setValueAtTime(20000, t);
      this.lp.frequency.exponentialRampToValueAtTime(450, end - 0.01);
    }
    if (r.parts.reverb) {
      hold(this.verb.gain, t);
      this.verb.gain.setValueAtTime(0, t);
      this.verb.gain.linearRampToValueAtTime(0.45, end);
      this.verbAim.set(0, t);
      this.verbAim.ramp(0.45, t, end);
    }
    if (r.parts.riser) this.startRiser(t, end);
    if (r.bloom) {
      for (const k of Object.keys(levels) as OverlayGroup[]) {
        const p = this.groups[k];
        hold(p.out.gain, t);
        p.out.gain.linearRampToValueAtTime(levels[k], end);
        p.level.ramp(levels[k], Math.max(t, raw().currentTime), end);
      }
    }
  }

  private startRiser(t: number, end: number): void {
    this.stopRiser(t);
    if (!this.room(t)) return;
    const c = raw();
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 2.5;
    filter.frequency.setValueAtTime(300, t);
    filter.frequency.exponentialRampToValueAtTime(8000, end);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.22, end);
    src.connect(filter).connect(gain).connect(this.fxBus);
    src.start(t);
    const entry = this.entry(t, Infinity, gain);
    this.track(src, [filter, gain], entry);
    this.riser = { src, gain, filter, entry };
  }

  private stopRiser(t: number): void {
    const r = this.riser;
    if (!r) return;
    this.riser = null;
    r.entry.off = Math.min(r.entry.off, t);
    hold(r.gain.gain, t);
    r.gain.gain.setTargetAtTime(0, t, 0.01);
    try {
      r.src.stop(Math.max(t, raw().currentTime) + 0.08);
    } catch {
      // already stopped
    }
  }

  /** The roll's hits of one bar from `t` (sixteenths `at`, velocities from rollHits). */
  roll(t: number, sixteenth: number, hits: { at: number; vel: number }[]): void {
    hits.forEach((h, i) => {
      const at = t + h.at * sixteenth;
      this.noiseHit(at, 0.09, 0.22 * h.vel, "bandpass", 1900, 0.9, this.rollBus, i % 2 === 0 ? -0.25 : 0.25);
      this.tone(at, 190, 140, 0.06, 0.12 * h.vel, this.rollBus);
    });
  }

  /**
   * The cliffhanger from `t` to the bar line `end` (spec 8.9 step 2): Gap silences the music; Hold silences it too and
   * lets one filtered chord hang. The riser stops with it.
   */
  cliff(t: number, end: number, kind: "gap" | "hold", chord: number[]): void {
    hold(this.gap.gain, t);
    this.gap.gain.linearRampToValueAtTime(0, t + 0.012);
    this.stopRiser(t);
    if (kind === "hold")
      for (const [i, m] of chord.slice(0, 4).entries())
        this.osc("sawtooth", m, i % 2 ? 6 : -6, t, end - t - 0.01, 0.045, 0.01, 0.04, this.holdBus);
  }

  // ---- The impact and the drop ----------------------------------------------------------------

  /**
   * The bar line of the drop (spec 8.9 steps 3 and 4): the music back in, filters open, the riser and the reverb's
   * growth gone, the impact voices, and the extra layers at their levels.
   */
  impact(t: number, r: DropRecipe, bar: number, levels: Record<OverlayGroup, number>, comp: number | null): void {
    this.normalAt(t, this.keepVerb);
    // P10 review S1: a bloom arrives with no step in the gain (the follower has been at it through the build).
    if (comp !== null) this.setComp(comp, t, 0.01);
    if (!r.bloom)
      for (const k of Object.keys(levels) as OverlayGroup[]) this.groups[k].gain(levels[k], t, 0.01);
    const c = raw();
    if (r.impact.sweep)
      for (const pan of [-0.6, 0.6]) {
        if (!this.room(t)) break;
        const src = this.noiseSource();
        const f = c.createBiquadFilter();
        f.type = "bandpass";
        f.Q.value = 1.4;
        f.frequency.setValueAtTime(7000, t);
        f.frequency.exponentialRampToValueAtTime(180, t + bar);
        const g = c.createGain();
        g.gain.setValueAtTime(0.2 * IMPACT, t);
        g.gain.setTargetAtTime(0, t, bar / 3);
        const p = c.createStereoPanner();
        p.pan.value = pan;
        src.connect(f).connect(g).connect(p).connect(this.impactBus);
        src.start(t, this.rng.next());
        src.stop(t + bar * 1.2);
        this.track(src, [f, g, p], this.entry(t, t + Math.min(1.2, 4 / 3) * bar, g));
      }
    if (r.impact.sub && this.room(t)) {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(78, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.6);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.35 * IMPACT, t + 0.006);
      g.gain.setTargetAtTime(0, t + 0.05, 0.45);
      o.connect(g).connect(this.impactBus);
      o.start(t);
      o.stop(t + 2.6);
      this.track(o, [g], this.entry(t, t + 0.05 + 4 * 0.45, g));
    }
    if (r.impact.burst)
      for (const pan of [-1, 1]) this.noiseHit(t, 0.5, 0.16 * IMPACT, "highpass", 2600, 0.7, this.impactBus, pan);
  }

  /** The level of one group from `t` (the Width knob turned while the drop is on). Not during a wind-down: it eases them. */
  level(k: OverlayGroup, v: number, t: number): void {
    if (this.winding(t)) return;
    this.groups[k].gain(v, t, 0.05);
  }

  /** Spread every pair to the width `w` (0..1) from `t`. */
  width(w: number, t: number): void {
    if (this.winding(t)) return;
    this.spreadNow = dropSpread(w);
    for (const g of Object.values(this.groups)) g.spread(this.spreadNow, t, 0.05);
  }

  /**
   * The follower's gain (spec 8.9: the drop sits at the loudness of the section it came from). It may lift by at most
   * COMP_TOP, only to make up what the deeper pump takes, never past the section's own level (the engine aims at it).
   */
  setComp(v: number, t = raw().currentTime, tau = 0.15): void {
    // P10b: a late reading of the follower never cuts into the wind-down's steps.
    if (this.winding(t)) return;
    const g = this.comp.gain;
    const aim = Math.max(0.2, Math.min(COMP_TOP, v));
    hold(g, t);
    g.setTargetAtTime(aim, t, tau);
    this.compAim.target(aim, Math.max(t, raw().currentTime), tau);
  }

  get compValue(): number {
    return this.comp.gain.value;
  }

  /**
   * P10b (C21): the wind-down from the bar line `t`, `bars` bars of `bar` seconds, a calm-down that mirrors the build.
   * Bar by bar (`windSteps`) the extra layers' levels and spread, the follower's gain (back to 1 with them) and a
   * bloom's reverb ramp to that bar's targets, reached on its closing bar line, and fewer voices are let in each bar;
   * on the last bar line everything is the section's. `pump` is the pump depth now and the knob's; `held` the
   * instruments whose held notes are doubled now. Returns the steps (the engine steps the pump and the held notes).
   */
  wind(t: number, bar: number, bars: number, pump: { from: number; to: number }, held: number): WindBar[] {
    // P10b review S1: each value as it will be on the bar line `t` (from where each param was last aimed), not as it is
    // now in the look-ahead: a Width move or a follower reading just before the bar line keeps moving it up to `t`.
    const from = {
      levels: Object.fromEntries(DROP_LAYERS.map((k) => [k, this.groups[k].level.at(t)])) as Record<OverlayGroup, number>,
      comp: this.compAim.at(t),
      spread: this.groups.synth.pan.at(t),
      verb: this.keepVerb ? this.verbAim.at(t) : 0,
      pump: pump.from,
      // P10b (second fix): the most voices sounding at once in the drop's last bar, on the audio clock.
      voices: peakIn(this.ledger, t - bar, t),
      held,
    };
    const to = { levels: { synth: 0, bass: 0, drums: 0, leads: 0 }, comp: 1, spread: 0, verb: 0, pump: pump.to, voices: 0, held: 0 };
    const steps = windSteps(bars, from, to);
    // P10b-b: each ramp starts from an explicit value on the bar line. After hold() (cancelAndHoldAtTime over a
    // setTargetAtTime) Chrome started the first ramp near 0: the smoke measured the follower's gain at 0.03 and the
    // layers 20 dB down at the wind-down's first bar line, the master 3 to 4 dB under the section for that bar.
    const ramp = (p: AudioParam, start: number, v: (s: WindBar) => number): void => {
      p.cancelScheduledValues(Math.max(t, raw().currentTime));
      p.setValueAtTime(start, t);
      steps.forEach((s, i) => p.linearRampToValueAtTime(v(s), t + (i + 1) * bar));
    };
    const until = t + steps.length * bar;
    const last = steps[steps.length - 1];
    ramp(this.comp.gain, from.comp, (s) => s.comp);
    this.compAim.ramp(last.comp, t, until);
    if (this.keepVerb) {
      ramp(this.verb.gain, from.verb, (s) => s.verb);
      this.verbAim.ramp(last.verb, t, until);
    }
    for (const k of DROP_LAYERS) {
      const g = this.groups[k];
      ramp(g.out.gain, from.levels[k], (s) => s.levels[k]);
      ramp(g.pl.pan, -from.spread, (s) => -s.spread);
      ramp(g.pr.pan, from.spread, (s) => s.spread);
      // Between the bar lines the aims are only approximate (nothing reads them during the wind-down); the end is exact.
      g.level.ramp(last.levels[k], t, until);
      g.pan.ramp(last.spread, t, until);
    }
    this.windCaps = steps.map((s, i) => ({ from: t + i * bar, cap: s.voices }));
    this.windUntil = t + steps.length * bar;
    this.windBarSec = bar;
    this.thinned = 0;
    this.windLog = { at: t, bar, steps };
    this.letGoPast(t, steps[0].voices);
    return steps;
  }

  /**
   * P10b (second fix): a later bar line `t` of the wind-down (bar `i`, from 1): that bar's allowance is its planned
   * step, and one fewer than the most that sounded in the bar before (`windCap`); what sounds across the bar line past
   * it is let go there, so fewer voices sound in every bar. Returns the allowance.
   */
  windLine(t: number, i: number): number {
    const c = this.windCaps[i];
    if (!c) return 0;
    c.cap = windCap(c.cap, peakIn(this.ledger, t - this.windBarSec, t));
    this.letGoPast(t, c.cap);
    return c.cap;
  }

  /** Every voice sounding across `t` past `cap` let go there (held doubles last, the bass last of them). */
  private letGoPast(t: number, cap: number): void {
    for (const e of toLetGo(this.ledger, t, cap)) e.cut(t);
  }

  /** For the smoke test: the most overlay voices sounding at once (audio clock) in each of `n` bars from `a`. */
  voiceBars(a: number, bar: number, n: number): number[] {
    return Array.from({ length: n }, (_, i) => peakIn(this.ledger, a + i * bar, a + (i + 1) * bar));
  }

  /** For the smoke test: the overlay's own controls as the audio thread has them now (each layer's level, the spread, the follower's gain). */
  params(): { t: number; levels: number[]; spread: number; comp: number } {
    // Chrome stops working out a node whose inputs have all fallen silent, and its params' `.value` then stays where it
    // was: a source of zeros kept on every side keeps them read on the audio clock (nothing is added to the sound).
    if (!this.keepAlive) {
      const z = raw().createConstantSource();
      z.offset.value = 0;
      for (const g of Object.values(this.groups)) {
        z.connect(g.l);
        z.connect(g.r);
      }
      z.connect(this.comp);
      z.start();
      this.keepAlive = z;
    }
    return {
      t: raw().currentTime,
      levels: DROP_LAYERS.map((k) => this.groups[k].out.gain.value),
      spread: this.groups.synth.pr.pan.value,
      comp: this.comp.gain.value,
    };
  }

  /** P10b, for the smoke test: the extra layers' own sound (all four pairs, before the music bus) also into `node`. */
  tapLayers(node: AudioNode): void {
    for (const g of Object.values(this.groups)) g.out.connect(node);
  }

  /** The instruments whose held notes are doubled now. */
  heldKeys(): string[] {
    return [...this.held.keys()];
  }

  /** A wind-down's steps are scheduled over audio time `t`. */
  private winding(t: number): boolean {
    return this.windCaps.length > 0 && t < this.windUntil - 1e-6;
  }

  private clearWind(): void {
    this.windCaps = [];
    this.windUntil = 0;
  }

  /** The bar line where the music is back at its normal size (after the wind-down, or a cancelled build). */
  end(t: number): void {
    this.keepVerb = false;
    this.clearWind();
    this.normalAt(t);
    this.setComp(1, t, 0.02);
    for (const k of [...this.held.keys()]) this.letGo(k, t);
    // P10b (second fix): nothing of the overlay sounds across the end bar line.
    this.letGoPast(t, 0);
    for (const g of Object.values(this.groups)) g.gain(0, t, 0.02);
  }

  /** Everything back at once (Stop). */
  reset(): void {
    const t = raw().currentTime;
    this.end(t);
    for (const s of [...this.sources]) {
      try {
        s.stop(t + 0.05);
      } catch {
        // not started or already stopped
      }
    }
  }

  private normalAt(t: number, keepVerb = false): void {
    hold(this.gap.gain, t);
    this.gap.gain.setTargetAtTime(1, t, 0.002);
    hold(this.hp.frequency, t);
    this.hp.frequency.setTargetAtTime(10, t, 0.004);
    hold(this.lp.frequency, t);
    this.lp.frequency.setTargetAtTime(20000, t, 0.004);
    if (!keepVerb) {
      hold(this.verb.gain, t);
      this.verb.gain.setTargetAtTime(0, t, 0.4);
      this.verbAim.target(0, Math.max(t, raw().currentTime), 0.4);
    }
    this.stopRiser(t);
  }

  /**
   * P10 review S8: the notes an instrument holds over bar lines (`key`: the instrument), doubled once for as long as
   * they sound (`dur`, Infinity until let go), not again on every bar line. Replaces what the instrument held before.
   */
  holdNotes(key: string, kind: "synth" | "bass" | "lead", notes: number[], t: number, dur: number, vel: number, pad: boolean): void {
    this.letGo(key, t);
    const voices: Voice[] = [];
    this.collect = voices;
    this.collectKey = key;
    this.collectFrom = notes;
    this.collectNote = 0;
    if (kind === "synth") this.synth(notes, t, dur, vel, true);
    else if (kind === "bass") this.bass(notes[0], t, dur, vel, true);
    else this.lead(notes, t, dur, vel, pad);
    this.collect = null;
    this.collectKey = undefined;
    this.held.set(key, voices);
    this.heldNotes.set(key, notes.slice());
  }

  /**
   * F5 slice c: the harmony pad moved what an instrument holds: its held voices glide to `notes` (the same count,
   * note by note, each keeping its interval) over `seconds`, nothing restarted. False when it holds nothing or the
   * count differs: the caller holds the new notes over as before.
   */
  glideHeld(key: string, notes: number[], t: number, seconds: number): boolean {
    const v = this.held.get(key);
    const from = this.heldNotes.get(key);
    if (!v || !from || from.length !== notes.length || !v.every((x) => x.glide && x.note !== undefined)) return false;
    for (const x of v) x.glide!(notes[x.note!] + x.offset!, t, seconds);
    this.heldNotes.set(key, notes.slice());
    this.glides++;
    return true;
  }

  /**
   * F5 fix S8: a doubled note that ends inside its bar (a Synth stab, a lead note): its voices are kept, not held (they
   * end with their note and count as any other), so a harmony bend while it sounds can glide them with it.
   */
  shortNotes(key: string, kind: "synth" | "lead", notes: number[], t: number, dur: number, vel: number, soft: boolean, pad: boolean): void {
    const voices: Voice[] = [];
    this.collect = voices;
    this.collectKey = undefined;
    this.collectFrom = notes;
    this.collectNote = 0;
    if (kind === "synth") this.synth(notes, t, dur, vel, soft);
    else this.lead(notes, t, dur, vel, pad);
    this.collect = null;
    this.short.set(key, { voices, notes: notes.slice(), until: t + dur });
  }

  /** F5 fix S8: a short doubled note still sounding glides to `notes`, as `glideHeld` does. False when there is none. */
  glideShort(key: string, notes: number[], t: number, seconds: number): boolean {
    const s = this.short.get(key);
    if (!s || s.until <= t || s.notes.length !== notes.length || !s.voices.every((x) => x.glide && x.note !== undefined)) return false;
    for (const x of s.voices) x.glide!(notes[x.note!] + x.offset!, t, seconds);
    s.notes = notes.slice();
    this.glides++;
    return true;
  }

  private short = new Map<string, { voices: Voice[]; notes: number[]; until: number }>();

  /** Harmony glides followed (F5 slice c), for the smoke test. */
  glides = 0;
  private heldNotes = new Map<string, number[]>();

  /** The instrument's held voices let go at `t`, with their release. */
  letGo(key: string, t: number): void {
    const v = this.held.get(key);
    if (!v) return;
    this.held.delete(key);
    for (const x of v) x.release(t);
  }

  /** An instrument has voices held by `holdNotes`. */
  holding(key: string): boolean {
    return this.held.has(key);
  }

  // ---- The extra layers' notes ----------------------------------------------------------------

  /** Synth: extra detuned voices panned wide, and a second layer an octave up. */
  synth(notes: number[], t: number, dur: number, vel: number, soft = false): void {
    const g = this.groups.synth;
    const [a, r] = soft ? [0.25, 0.6] : [0.006, 0.12];
    // P10 review S4: two voices a note (was three): a detuned saw on one side, the octave up on the other, alternating
    // by note, so a four-note chord still spreads both across the field.
    for (const [i, m] of notes.slice(0, 4).entries()) {
      this.collectNote = i;
      this.osc("sawtooth", m, i % 2 ? 16 : -16, t, dur, 0.052 * vel, a, r, g.side(i));
      this.osc("triangle", m + 12, 0, t, dur, 0.035 * vel, a, r, g.side(i + 1));
    }
  }

  /** Bass: a wide, filtered upper layer around the centre, an octave up. */
  bass(midi: number, t: number, dur: number, vel: number, soft = false): void {
    const g = this.groups.bass;
    const [a, r] = soft ? [0.25, 0.6] : [0.006, 0.08];
    this.osc("sawtooth", midi + 12, -12, t, dur, 0.06 * vel, a, r, g.l);
    this.osc("sawtooth", midi + 12, 12, t, dur, 0.06 * vel, a, r, g.r);
  }

  /** Layers: the lead doubled an octave up (short stereo delay); a pad wider and brighter. */
  lead(notes: number[], t: number, dur: number, vel: number, pad: boolean): void {
    // The pad: an octave up, a detuned voice on each side (they beat against each other, so the two sides differ).
    if (pad)
      for (const [i, m] of notes.slice(0, 4).entries()) {
        this.collectNote = i;
        this.osc("sawtooth", m + 12, -9, t, dur, 0.06 * vel, 0.35, 0.9, this.groups.leads.l);
        this.osc("sawtooth", m + 12, 9, t, dur, 0.06 * vel, 0.35, 0.9, this.groups.leads.r);
      }
    else
      for (const [i, m] of notes.slice(0, 3).entries()) {
        this.collectNote = i;
        this.osc("triangle", m + 12, 0, t, dur, 0.065 * vel, 0.005, 0.12, this.leadIn);
      }
  }

  /** Drums: open hats on the off-beats, a ride-like shimmer on every sixteenth and extra percussion, panned out. */
  drumStep(t: number, step: number): void {
    const out = this.groups.drums;
    if (step % 4 === 2) this.noiseHit(t, 0.16, 0.09, "highpass", 7000, 0.7, out.l);
    this.noiseHit(t, 0.06, step % 2 === 0 ? 0.05 : 0.032, "bandpass", 9500, 1.2, out.r);
    if (step === 3 || step === 11) this.tone(t, 330, 220, 0.16, 0.1, out.side(step === 3 ? 0 : 1));
    if (step === 14) this.tone(t, 420, 300, 0.12, 0.07, out.r);
  }

  // ---- Voices -----------------------------------------------------------------------------------

  /** Whether a voice starting at `t` may sound: under the cap, and in a wind-down under that bar's allowance. */
  private room(t: number): boolean {
    if (this.live >= VOICE_CAP) {
      this.dropped++;
      return false;
    }
    if (this.windCaps.length && t < this.windUntil) {
      let cap = this.windCaps[0].cap;
      for (const c of this.windCaps) if (t + 1e-6 >= c.from) cap = c.cap;
      // P10b (second fix): the voices sounding at `t` on the audio clock, not those scheduled with their tails.
      if (soundingAt(this.ledger, t) >= cap) {
        this.thinned++;
        return false;
      }
    }
    return true;
  }

  /** A ledger entry from `t` to `off`; let go early, `g` fades out over a few ms and the voice stops counting. */
  private entry(t: number, off: number, g: GainNode): Entry {
    const e: Entry = {
      start: t,
      off,
      cut: (at: number) => {
        if (e.off <= at + 1e-6) return;
        e.off = at;
        hold(g.gain, at);
        g.gain.setTargetAtTime(0, Math.max(at, raw().currentTime), 0.008);
      },
    };
    return e;
  }

  private track(src: AudioScheduledSourceNode, nodes: AudioNode[], entry: Entry): void {
    const now = raw().currentTime;
    if (this.ledger.length > 400 || (this.ledger.length && this.ledger[0].off < now - 40)) this.ledger = this.ledger.filter((e) => e.off >= now - 40);
    this.ledger.push(entry);
    this.live++;
    this.most = Math.max(this.most, this.live);
    this.sources.add(src);
    src.onended = () => {
      this.live--;
      this.sources.delete(src);
      src.disconnect();
      for (const n of nodes) n.disconnect();
    };
  }

  private osc(type: OscillatorType, midi: number, detune: number, t: number, dur: number, peak: number, attack: number, release: number, dest: AudioNode): void {
    if (!this.room(t)) return;
    const c = raw();
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = hz(midi);
    o.detune.value = detune;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    o.connect(g).connect(dest);
    o.start(t);
    const stopAt = (off: number): void => {
      g.gain.setTargetAtTime(0, off, release / 4);
      o.stop(off + release * 1.3 + 0.02);
    };
    const off = Number.isFinite(dur) ? t + Math.max(attack, dur) : Infinity;
    if (Number.isFinite(off)) {
      g.gain.setValueAtTime(peak, off);
      stopAt(off);
    }
    let done = false;
    const letGo = (at: number): void => {
      if (done || entry.off <= at + 1e-6) return;
      done = true;
      entry.off = at;
      hold(g.gain, at);
      try {
        stopAt(Math.max(at, raw().currentTime));
      } catch {
        // already ended
      }
    };
    const entry: Entry = { start: t, off, held: this.collect ? this.collectKey : undefined, cut: letGo };
    this.track(o, [g], entry);
    if (this.collect) {
      const note = this.collectNote;
      const glide = (to: number, at: number, seconds: number): void => {
        if (done) return;
        const when = Math.max(at, raw().currentTime);
        o.frequency.cancelScheduledValues(when);
        o.frequency.setTargetAtTime(hz(to), when, Math.max(0.01, seconds / 3));
      };
      this.collect.push({ release: letGo, note, offset: midi - (this.collectFrom[note] ?? midi), glide });
    }
  }

  private noiseSource(): AudioBufferSourceNode {
    const s = raw().createBufferSource();
    s.buffer = this.noise;
    return s;
  }

  private noiseHit(t: number, decay: number, peak: number, type: BiquadFilterType, f: number, q: number, dest: AudioNode, pan = 0): void {
    if (!this.room(t)) return;
    const c = raw();
    const src = this.noiseSource();
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.setTargetAtTime(0, t + 0.002, decay / 4);
    const nodes: AudioNode[] = [filter, g];
    src.connect(filter).connect(g);
    if (pan) {
      const p = c.createStereoPanner();
      p.pan.value = pan * this.spreadNow;
      g.connect(p).connect(dest);
      nodes.push(p);
    } else g.connect(dest);
    src.start(t, this.rng.next() * 1.5);
    src.stop(t + decay * 1.5 + 0.02);
    this.track(src, nodes, this.entry(t, t + 0.002 + decay, g));
  }

  /** A short tuned hit falling from `from` to `to` Hz (the roll's body, the percussion). */
  private tone(t: number, from: number, to: number, decay: number, peak: number, dest: AudioNode): void {
    if (!this.room(t)) return;
    const c = raw();
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + decay);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.setTargetAtTime(0, t + 0.002, decay / 4);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + decay * 1.5 + 0.02);
    this.track(o, [g], this.entry(t, t + 0.002 + decay, g));
  }
}

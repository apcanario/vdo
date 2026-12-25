/**
 * The lead of a layer in Lead mode (spec 8.5): one object per section and layer that plays whichever style
 * its settings name. Hook, Phrase, Roll and Drift are planned styles (leadHook.ts, leadPhrase.ts, leadRoll.ts,
 * leadDrift.ts): each builds a phrase of notes from the knobs and per-slot random numbers, and the pitch of a
 * note is picked when it plays, over the chord sounding then. Pulse is G4's Euclidean generator (lead.ts),
 * which at its default knobs plays exactly what it played before P5.
 *
 * Pure and seeded: the same seed, knobs and chords give the same notes. Lock: before each phrase (Hook,
 * Phrase) or bar (Roll, Drift), every plan slot is rewritten with the chance Lock gives (none when frozen).
 *
 * That is lead version 1, what a song saved before F3 plays. Version 2 (F3, spec 10.3, leadPlanned.ts) plans Hook,
 * Phrase, Roll and Drift rhythm first over the chords under the phrase, loops the phrase, and lets Lock change one
 * thing at a phrase's top. Pulse is the same in both.
 */
import { GenerativeLead, mutationChance, type LeadContext, type LeadParams } from "./lead.ts";
import { createRng, deriveSeed, type Rng } from "./random.ts";
import { SLOTS, contour, decorate, leadKnobs, leadWindow, lengthFactor, makeRand, realize, velocity, type LeadKnobs, type Plan, type PlanNote, type Rand } from "./leadKit.ts";
import { hookPlan } from "./leadHook.ts";
import { phrasePlan, phraseStyleBars } from "./leadPhrase.ts";
import { rollPlan } from "./leadRoll.ts";
import { driftPlan } from "./leadDrift.ts";
import { LEAD_VERSIONS, changeLoops, leadProfile, lockChange, planPhrase, plannedBars, strongSteps, type LeadVersion, type PlannedStyle } from "./leadPlanned.ts";
import { planMotifPhrase, type MotifPlan } from "./leadMotif.ts";
import { lockChangeMotif } from "./leadMotifLock.ts";
import { CELL_LIST } from "./cells.ts";
import { STYLES } from "./styles.ts";
import type { Line, LineContext, LineNote } from "./leadKit.ts";

/** One note of the lead. */
export interface LeadEvent {
  midi: number;
  vel: number;
  /** Length in sixteenths. */
  len: number;
  /** The previous note slides into this one: its pitch glides from this MIDI note. */
  glideFrom?: number;
  /** Louder (already in `vel`) and brighter: the layer voice opens its filter for this note. */
  accent?: boolean;
  /** Plays as a quick double (2) or triple (3) inside its first sixteenth. */
  repeat?: number;
}

/** The note of `pcs` nearest `midi` (the higher on a tie). */
function nearestOf(midi: number, pcs: readonly number[]): number {
  for (let d = 0; d <= 6; d++) {
    if (pcs.includes(pcOf(midi + d))) return midi + d;
    if (pcs.includes(pcOf(midi - d))) return midi - d;
  }
  return midi;
}

/** Pulse draws its shared-knob numbers per step of the phrase; Lock acts on its own slots (lead.ts). */
const NO_VERSIONS: readonly number[] = new Array<number>(SLOTS).fill(0);

/** Pulse's natural note length, in sixteenths (G4's 0.8). */
export const PULSE_LEN = 0.8;

const PLANNERS: Record<Exclude<LeadKnobs["style"], "pulse">, (k: LeadKnobs, rand: Rand) => Plan> = {
  hook: hookPlan,
  phrase: phrasePlan,
  roll: rollPlan,
  drift: driftPlan,
};

/** The whole phrase a planned style plays with these knobs and slot versions: decorated, by start step. */
export function planFor(k: LeadKnobs, rand: Rand): Plan {
  if (k.style === "pulse") throw new Error("Pulse is not planned");
  return decorate(PLANNERS[k.style](k, rand), k, rand);
}

/** Bars in a lead's phrase as it plays: the Phrase knob, except that the Phrase style plays Phrase 1 as 2 bars. */
export function phraseBars(p: LeadParams): number {
  const k = leadKnobs(p);
  return k.style === "phrase" ? phraseStyleBars(k.phrase) : k.phrase;
}

/** Which bar of its phrase (0-based) a bar is, from the lead's counter at its bar line, and how many bars there are. */
export function phraseBar(p: LeadParams, barCounter: number): { bar: number; of: number } {
  const of = phraseBars(p);
  const at = ((barCounter % (16 * of)) + 16 * of) % (16 * of);
  return { bar: Math.floor(at / 16), of };
}

/** Hook and Phrase change only at a phrase's end; Roll and Drift may change at any bar line. */
function lockEvery(k: LeadKnobs): number {
  return k.style === "hook" ? 16 * k.phrase : k.style === "phrase" ? 16 * phraseStyleBars(k.phrase) : 16;
}

/** Which planner a lead plays and the vibe whose profile it plans from (version 2). */
export interface LeadOptions {
  /**
   * 1 (or missing): the old planner; 2: F3's; 3: F4's (the same planner over every vibe's profile); 4: the motif
   * planner (MELODY-SPEC). A version not in LEAD_VERSIONS is 1.
   */
  version?: number;
  /** The song's vibe (style id). */
  vibe?: string;
}

/** The phrase version 2 is playing: one line per run of chords under it, each looping and changing on its own. */
interface Planned {
  key: string;
  steps: number;
  loop: number;
  /** By the chords under the phrase; `loop` counts that run's own loops (0: planned or picked up after a rewind). */
  lines: Map<string, PlannedLine>;
  sig: string;
  byStep: Map<number, { n: LineNote; i: number }>;
  strong: Set<number>;
  /** The chord each step of the phrase was planned against. */
  chords: string[];
  line: Line;
  /** Rewound: the next step is a phrase's top, its first loop again, the lines kept. */
  rewound?: boolean;
}

const pcOf = (m: number): number => ((m % 12) + 12) % 12;

/** One run's line: version 4 keeps its plan (units, form) for Lock (4.8); null where it fell back to version 3. */
interface PlannedLine {
  line: Line;
  ctx: LineContext;
  loop: number;
  plan?: MotifPlan | null;
}

export class Lead {
  private seed: number;
  private version: LeadVersion;
  private vibe: string | undefined;
  private planned: Planned | null = null;
  private pulse: GenerativeLead;
  private counter: number;
  private versions: number[];
  /** Bumped whenever Lock rewrites a slot, so the cached plan is rebuilt. */
  private generation = 0;
  private mutate: Rng;
  private planKey = "";
  private plan: Plan | null = null;
  private byStep = new Map<number, PlanNote>();
  /** The pitch of the last note when it slides into the next one. */
  private glide: number | null = null;
  /** The last planned note's pitch (Drift moves by step from it). */
  private prev: number | undefined = undefined;
  /** The counter at the last bar line: where the phrase stood when this bar began. */
  private barStart = 0;

  /** `barStep`: where in the bar the lead starts, as GenerativeLead. */
  constructor(seed: number, barStep = 0, opts: LeadOptions = {}) {
    this.seed = seed;
    this.version = (LEAD_VERSIONS as readonly unknown[]).includes(opts.version) ? (opts.version as LeadVersion) : 1;
    this.vibe = opts.vibe;
    this.pulse = new GenerativeLead(seed, barStep);
    this.counter = Math.max(0, Math.min(15, Math.round(barStep)));
    this.versions = new Array<number>(SLOTS).fill(0);
    this.mutate = createRng(deriveSeed(seed, 3));
  }

  get seedValue(): number {
    return this.seed;
  }

  /** An independent copy in the same state (for the lanes' look-ahead). */
  clone(): Lead {
    const c = Object.create(Lead.prototype) as Lead;
    Object.assign(c, this);
    c.pulse = this.pulse.clone();
    c.versions = [...this.versions];
    c.mutate = this.mutate.clone();
    if (this.planned) c.planned = { ...this.planned, lines: new Map(this.planned.lines) };
    return c;
  }

  /** The planner this lead plays (1 old, 2 F3's, 3 F4's, 4 the motif planner). */
  get leadVersion(): LeadVersion {
    return this.version;
  }

  /** Back to the state right after construction. */
  reset(): void {
    Object.assign(this, new Lead(this.seed, 0, { version: this.version, vibe: this.vibe }));
  }

  /** Back to the top of the phrase, keeping the notes Lock has written so far. */
  rewind(): void {
    this.pulse.rewind();
    this.counter = 0;
    this.barStart = 0;
    this.glide = null;
    this.prev = undefined;
    // Version 2 picks its phrase up again at the top, keeping the lines Lock has changed.
    if (this.planned) this.planned = { ...this.planned, rewound: true };
  }

  private rand(): Rand {
    return makeRand(this.seed, this.versions);
  }

  private currentPlan(k: LeadKnobs): Plan {
    const key = [k.style, k.busy, k.shape, k.noteLength, k.phrase, k.variation, k.repeats, k.slide, k.accent, this.generation].join(":");
    if (key !== this.planKey || !this.plan) {
      this.plan = planFor(k, this.rand());
      this.planKey = key;
      this.byStep = new Map(this.plan.notes.map((n) => [n.at, n]));
    }
    return this.plan;
  }

  /** Sixteenths since the section's top at this bar's line: with phraseBar, the bar of the phrase this bar is. */
  get barCounter(): number {
    return this.barStart;
  }

  /** Advance one sixteenth. `barStep` is the position in the bar (0..15). */
  step(barStep: number, p: LeadParams, ctx: LeadContext): LeadEvent | null {
    const k = leadKnobs(p);
    if (barStep === 0) this.barStart = this.counter;
    const c = this.counter++;
    const win = leadWindow(k.range, k.register);
    const phraseSteps = 16 * k.phrase;
    // Pulse runs on every step whatever the style, so switching back to it finds it on the beat.
    const shape = { ...win, contour: k.shape === "free" ? undefined : contour(k.shape, (c % phraseSteps) / (phraseSteps - 1), 0) };
    const pn = this.pulse.step(barStep, p, ctx, shape);
    if (k.style === "pulse") {
      if (!pn) return null;
      return this.decoratePulse(pn, barStep, c, k, p, ctx, win);
    }
    if (this.version >= 2) return this.stepPlanned(c, k, ctx);
    if (c > 0 && c % lockEvery(k) === 0) {
      const chance = mutationChance(k.lock);
      if (chance > 0) {
        let changed = false;
        for (let i = 0; i < SLOTS; i++) {
          if (this.mutate.chance(chance)) {
            this.versions[i]++;
            changed = true;
          }
        }
        if (changed) this.generation++;
      }
    }
    const plan = this.currentPlan(k);
    const n = this.byStep.get(c % plan.steps);
    if (!n) return null;
    const midi = realize(n, k.tension, ctx, win, this.prev);
    this.prev = midi;
    return this.emit({ midi, vel: n.vel, len: n.len, accent: n.accent, repeat: n.repeat }, !!n.slide);
  }

  /**
   * Version 2 (spec 10.3). At a phrase's top the line for the chords under it is planned (or picked up, as it was
   * left), and from the second loop on Lock may change one thing in it; a knob that shapes the line (not Lock, Note
   * length, Repeats, Slide or Accent, which act on each note as it plays) plans it again at once. The note under this
   * step then plays with the per-note knobs. A note that meets a chord or a key it was not planned against (a chord
   * changed by hand mid-phrase) moves to the nearest chord tone or scale note, so it stays in key and on the chords.
   */
  private stepPlanned(c: number, k: LeadKnobs, ctx: LeadContext): LeadEvent | null {
    const style = k.style as PlannedStyle;
    const def = this.vibe ? STYLES[this.vibe] : undefined;
    const profile = leadProfile(this.vibe, style, CELL_LIST, def?.lead, this.version, def?.melody);
    // Version 4 plans motifs (MELODY-SPEC 4.9), but where the vibe's block is "v3" (Drone): version 3's planner.
    const motif = this.version === 4 && profile.melody !== "v3";
    const steps = 16 * plannedBars(k, profile);
    const pos = c % steps;
    const key = [style, k.busy, k.shape, k.range, k.register, k.tension, k.phrase, k.variation, steps, ctx.scale.join(",")].join(":");
    const tones = (j: number): readonly number[] => (ctx.ahead ? ctx.ahead(j) : ctx.chordTones);
    let pl = this.planned;
    if (!pl || pos === 0 || pl.key !== key || pl.rewound) {
      const chords = Array.from({ length: steps }, (_, j) => tones(j - pos).join(","));
      const sig = chords.join("|");
      const fresh = !pl || pl.key !== key;
      // Each run of chords counts its own loops, so each changes at its own change points (S1). A rewind starts
      // every run on its first loop again, its line kept.
      const lines = fresh
        ? new Map<string, PlannedLine>()
        : pl!.rewound
          ? new Map([...pl!.lines].map(([s, e]) => [s, { ...e, loop: -1 }]))
          : new Map(pl!.lines);
      const byChord = chords.map((t) => t.split(",").filter((x) => x !== "").map(Number));
      let got = lines.get(sig);
      if (!got) {
        const input = { scale: ctx.scale, tonic: ctx.scale[0], chordAt: (s: number) => byChord[Math.max(0, Math.min(steps - 1, s))] };
        if (motif) {
          const ph = planMotifPhrase(k, profile, input, this.seed);
          got = { line: ph.line, ctx: ph.ctx, loop: 0, plan: ph.plan };
        } else got = { ...planPhrase(k, profile, input, this.seed), loop: 0 };
      } else {
        const loop = got.loop + 1;
        const at = loop > 0 && loop % changeLoops(profile, steps / 16) === 0;
        const plan = got.plan;
        const line = !at
          ? got.line
          : plan
            ? lockChangeMotif(got.line, { plan, ctx: got.ctx }, k.lock, this.seed, loop, profile.changes)
            : lockChange(got.line, got.ctx, k.lock, this.seed, loop, profile.changes);
        got = { ...got, line, loop };
      }
      lines.set(sig, got);
      const loop = got.loop;
      pl = {
        key,
        steps,
        loop,
        lines,
        sig,
        chords,
        line: got.line,
        strong: strongSteps(got.line),
        byStep: new Map(got.line.notes.map((n, i) => [n.at, { n, i }])),
      };
      this.planned = pl;
    }
    const hit = pl.byStep.get(pos);
    if (!hit) return null;
    const { n, i } = hit;
    const ns = pl.line.notes;
    let midi = n.midi;
    if (!ctx.scale.includes(pcOf(midi))) midi = nearestOf(midi, ctx.scale);
    if (pl.strong.has(n.at) && pl.chords[pos] !== ctx.chordTones.join(",")) {
      const t = ctx.chordTones.filter((p) => ctx.scale.includes(p));
      if (t.length && !t.includes(pcOf(midi))) midi = nearestOf(midi, t);
    }
    const rand = makeRand(this.seed, NO_VERSIONS);
    const s = 3000 + n.at;
    const lastNote = i === ns.length - 1;
    const factor = lengthFactor(k.noteLength);
    let len = Math.max(0.25, n.len * factor);
    // The ending keeps a sixteenth of rest before the phrase comes round again, however long Note length makes it.
    if (lastNote) len = Math.max(0.25, Math.min(len, steps - n.at - 1));
    const slides = !lastNote && ns.length > 1 && rand(s, 16) < k.slide;
    if (slides) len = Math.max(len, ns[i + 1].at - n.at);
    const accent = rand(s, 15) < Math.min(1, k.accent * (n.accent ? 1.6 : 1));
    let vel = Math.min(1, velocity(0.5, rand(s, 4), n.at) + (n.accent ? 0.08 : 0));
    if (accent) vel = Math.min(1, vel * 1.3);
    const repeat = rand(s, 13) < k.repeats ? (rand(s, 14) < 0.6 ? 2 : 3) : 0;
    return this.emit({ midi, vel, len, accent, repeat }, slides);
  }

  private emit(e: LeadEvent, slides: boolean): LeadEvent {
    const out: LeadEvent = { midi: e.midi, vel: e.vel, len: e.len };
    if (this.glide !== null && this.glide !== e.midi) out.glideFrom = this.glide;
    if (e.accent) out.accent = true;
    if (e.repeat && e.repeat > 1) out.repeat = e.repeat;
    this.glide = slides ? e.midi : null;
    return out;
  }

  /**
   * Pulse's note with the shared knobs: Variation re-picks notes of the phrase's last bar, Note length scales
   * G4's 0.8, Repeats, Accent and Slide are drawn per step of the phrase. At Pulse's defaults none of them acts.
   */
  private decoratePulse(
    pn: { midi: number; vel: number },
    barStep: number,
    c: number,
    k: LeadKnobs,
    p: LeadParams,
    ctx: LeadContext,
    win: { lo: number; hi: number },
  ): LeadEvent {
    const steps = 16 * k.phrase;
    const s = c % steps;
    const rand = makeRand(this.seed, NO_VERSIONS);
    let midi = pn.midi;
    if (s >= steps - 16 && rand(2000 + s, 1) < k.variation) midi = realize({ h: rand(2000 + s, 2), pool: rand(2000 + s, 3) }, k.tension, ctx, win);
    let len = PULSE_LEN * lengthFactor(k.noteLength);
    let vel = pn.vel;
    const accent = rand(s, 15) < k.accent;
    if (accent) vel = Math.min(1, vel * 1.3);
    const repeat = rand(s, 13) < k.repeats ? (rand(s, 14) < 0.6 ? 2 : 3) : 0;
    let slides = false;
    if (rand(s, 16) < k.slide) {
      // Look ahead on a copy for the next note, so this one holds until it starts.
      const ahead = this.pulse.clone();
      for (let j = 1; j <= 32; j++) {
        if (ahead.step((barStep + j) % 16, p, ctx)) {
          slides = true;
          len = Math.max(len, j);
          break;
        }
      }
    }
    return this.emit({ midi, vel, len, accent, repeat }, slides);
  }
}

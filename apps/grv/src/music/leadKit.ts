/**
 * What the lead styles of spec 8.5 share: the twelve knobs resolved with each style's defaults, the pitch
 * window (Range, Register), the contour (Shape), note length, the per-slot random numbers and the note plan
 * the planned styles (Hook, Phrase, Roll, Drift) build. Pure, seeded, no audio dependency.
 *
 * A planned style builds one phrase as a list of notes from its knobs and a `Rand`: a random number per
 * plan slot that stays the same until Lock rewrites that slot. A note's pitch is chosen when it plays, from
 * its height in the window and the chord sounding then, so every note is in key and follows the chords.
 */
import { createRng, deriveSeed, type Rng } from "./random.ts";
import type { CellDef, CellOnset } from "./data.ts";
import { LEAD_SHAPES, LEAD_STYLES, PHRASE_BARS, mutationChance, type LeadContext, type LeadParams, type LeadShape, type LeadStyle, type PhraseBars } from "./lead.ts";

/** Every knob of a lead, resolved. Busy is the stored `density`. */
export interface LeadKnobs {
  style: LeadStyle;
  busy: number;
  lock: number;
  shape: LeadShape;
  range: number;
  register: number;
  tension: number;
  noteLength: number;
  phrase: PhraseBars;
  variation: number;
  repeats: number;
  slide: number;
  accent: number;
  hits: number;
  rotate: number;
  length: number;
}

type StyleDefaults = Pick<LeadKnobs, "shape" | "range" | "register" | "noteLength" | "phrase" | "variation" | "repeats" | "slide" | "accent">;

/**
 * Each style's values for the knobs a song does not set. Pulse's put it where G4 left it: the window A4..E6
 * (LEAD_RANGE), Free shape, note length 0.8 of a sixteenth, nothing varied, repeated, slid or accented.
 */
export const STYLE_DEFAULTS: Record<LeadStyle, StyleDefaults> = {
  hook: { shape: "arch", range: 0.35, register: 0.6, noteLength: 0.5, phrase: 4, variation: 0.35, repeats: 0, slide: 0.1, accent: 0.25 },
  phrase: { shape: "arch", range: 0.45, register: 0.55, noteLength: 0.55, phrase: 4, variation: 0.5, repeats: 0, slide: 0.1, accent: 0.15 },
  roll: { shape: "zigzag", range: 0.4, register: 0.45, noteLength: 0.45, phrase: 2, variation: 0.3, repeats: 0.12, slide: 0.3, accent: 0.3 },
  drift: { shape: "free", range: 0.35, register: 0.5, noteLength: 0.5, phrase: 4, variation: 0.3, repeats: 0, slide: 0.15, accent: 0.05 },
  pulse: { shape: "free", range: 13 / 30, register: 0.77, noteLength: 0.5, phrase: 4, variation: 0, repeats: 0, slide: 0, accent: 0 },
};

const unit = (v: unknown, d: number): number => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);

export function leadKnobs(p: LeadParams): LeadKnobs {
  const style: LeadStyle = p.style && (LEAD_STYLES as readonly string[]).includes(p.style) ? p.style : "pulse";
  const d = STYLE_DEFAULTS[style];
  return {
    style,
    busy: unit(p.density, 0.85),
    lock: unit(p.lock, 0.75),
    shape: p.shape && (LEAD_SHAPES as readonly string[]).includes(p.shape) ? p.shape : d.shape,
    range: unit(p.range, d.range),
    register: unit(p.register, d.register),
    tension: unit(p.tension, 0.35),
    noteLength: unit(p.noteLength, d.noteLength),
    phrase: p.phrase !== undefined && (PHRASE_BARS as readonly number[]).includes(p.phrase) ? p.phrase : d.phrase,
    variation: unit(p.variation, d.variation),
    repeats: unit(p.repeats, d.repeats),
    slide: unit(p.slide, d.slide),
    accent: unit(p.accent, d.accent),
    hits: p.hits,
    rotate: p.rotate,
    length: p.length,
  };
}

/** Lowest and highest MIDI note any lead plays from (C2..C7). */
export const WINDOW_LIMITS = { lo: 36, hi: 96 } as const;

/**
 * The pitch window: Range spans half an octave (6 semitones) to three octaves (36), Register puts its centre
 * between C4 (0) and C6 (1). Pulse's defaults give A4..E6, G4's LEAD_RANGE.
 */
export function leadWindow(range: number, register: number): { lo: number; hi: number } {
  const span = Math.round(6 + 30 * range);
  const centre = 60 + 24 * register;
  const lo = Math.max(WINDOW_LIMITS.lo, Math.min(WINDOW_LIMITS.hi - span, Math.round(centre - span / 2)));
  return { lo, hi: lo + span };
}

/** The contour of a Shape at x (0..1 through the phrase): a height 0..1. Free gives `free`, the note's own. */
export function contour(shape: LeadShape, x: number, free: number): number {
  const t = Math.max(0, Math.min(1, x));
  switch (shape) {
    case "rise":
      return t;
    case "fall":
      return 1 - t;
    case "arch":
      return Math.sin(Math.PI * t);
    case "valley":
      return 1 - Math.sin(Math.PI * t);
    case "zigzag": {
      const z = (t * 4) % 2;
      return z < 1 ? z : 2 - z;
    }
    case "flat":
      return 0.5;
    case "free":
      return free;
  }
}

/** A note's height: on the contour, with a little of its own randomness so a shape is not a scale run. */
export function height(shape: LeadShape, x: number, r: number): number {
  if (shape === "free") return r;
  return Math.max(0, Math.min(1, 0.1 + 0.8 * contour(shape, x, r) + 0.24 * (r - 0.5)));
}

/** Note length's factor on a style's natural length: about a third (short, clipped) to about three times. */
export function lengthFactor(noteLength: number): number {
  return Math.pow(2, (noteLength - 0.5) * 3.2);
}

/** A random number 0..1 per plan slot and use (`k`), fixed until Lock gives the slot a new version. */
export type Rand = (slot: number, k: number) => number;

/** Slots whose versions Lock keeps; a plan's slot ids beyond this share versions. */
export const SLOTS = 256;

export function makeRand(seed: number, versions: ArrayLike<number>): Rand {
  return (slot, k) => {
    const v = versions[((slot % SLOTS) + SLOTS) % SLOTS];
    return createRng((deriveSeed(seed, 4096 + slot * 16 + k) ^ Math.imul(v + 1, 0x85ebca6b)) >>> 0).next();
  };
}

/** One note of a planned phrase. */
export interface PlanNote {
  /** Plan slot: the source of its random numbers, so a note repeated in the phrase repeats exactly. */
  id: number;
  /** Start, in steps from the top of the phrase. */
  at: number;
  /** Length in steps. */
  len: number;
  /** 0..1: where in the pitch window it sits. */
  h: number;
  /** 0..1: compared with Tension, picks chord tones (at or above) or passing tones (below). */
  pool: number;
  vel: number;
  /** Must land on a chord tone (Phrase's ends). */
  chord?: boolean;
  /** Octaves above the picked note (Roll's jumps). */
  oct?: number;
  /** Plays as a quick double (2) or triple (3). */
  repeat?: number;
  /** Glides into the next note: it holds until the next note starts, which slides from its pitch. */
  slide?: boolean;
  accent?: boolean;
  /**
   * Moves by step (Drift): given the note played before it, when its pool note would leap from that one (or
   * stay on it while the scale note its height picks moves), it plays the pool note nearest that scale note
   * within two semitones of the note before, else the scale note itself, which is in key. At Tension 0 it
   * stays on chord tones, as every style does.
   */
  near?: boolean;
}

export interface Plan {
  steps: number;
  notes: PlanNote[];
}

/** Repeats, Slide and Accent, drawn per note from its slot; a slid note holds until the next one starts (legato). */
export function decorate(plan: Plan, k: LeadKnobs, rand: Rand): Plan {
  const notes = [...plan.notes].sort((a, b) => a.at - b.at);
  for (let i = 0; i < notes.length; i++) {
    const n = { ...notes[i] };
    if (rand(n.id, 13) < k.repeats) n.repeat = rand(n.id, 14) < 0.6 ? 2 : 3;
    if (rand(n.id, 15) < k.accent) {
      n.accent = true;
      n.vel = Math.min(1, n.vel * 1.3);
    }
    // A note that must end on a chord tone (Phrase's part ends) keeps its rest: it never slides on.
    if (notes.length > 1 && !n.chord && rand(n.id, 16) < k.slide) {
      const next = i + 1 < notes.length ? notes[i + 1].at : notes[0].at + plan.steps;
      n.slide = true;
      n.len = Math.max(n.len, next - n.at);
    }
    notes[i] = n;
  }
  return { steps: plan.steps, notes };
}

/** Pitch classes a note may take: chord tones (in the scale), or passing tones when its pool is under Tension. */
function pitchClasses(pool: number, tension: number, chord: boolean, ctx: LeadContext): number[] {
  const tones = ctx.chordTones.filter((pc) => ctx.scale.includes(pc));
  const chordSet = new Set(ctx.chordTones);
  const passing = ctx.scale.filter((pc) => !chordSet.has(pc));
  if (chord || pool >= tension || passing.length === 0) return tones.length ? tones : ctx.scale;
  return passing;
}

/** The notes of `pcs` in lo..hi, widened by fifths when the window holds none. */
export function windowNotes(pcs: number[], lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let w = 0; out.length === 0; w += 7) for (let m = lo - w; m <= hi + w; m++) if (pcs.includes(((m % 12) + 12) % 12)) out.push(m);
  return out;
}

/**
 * The MIDI note a plan note plays over the chord sounding now: its height picks a note of the scale in the
 * window, then it moves to the nearest note of its pool (chord tones, or passing tones), so neighbouring
 * heights stay neighbouring notes whatever the pool.
 */
export function realize(
  n: Pick<PlanNote, "h" | "pool" | "chord" | "oct" | "near">,
  tension: number,
  ctx: LeadContext,
  win: { lo: number; hi: number },
  from?: number,
): number {
  const scale = windowNotes(ctx.scale, win.lo, win.hi);
  const target = scale[Math.min(scale.length - 1, Math.round(Math.max(0, Math.min(1, n.h)) * (scale.length - 1)))];
  const pool = windowNotes(pitchClasses(n.pool, tension, !!n.chord, ctx), win.lo, win.hi);
  let midi = pool[0];
  for (const m of pool) if (Math.abs(m - target) < Math.abs(midi - target) || (Math.abs(m - target) === Math.abs(midi - target) && n.pool >= 0.5 && m > midi)) midi = m;
  if (n.near && from !== undefined && tension > 0 && !n.chord) {
    // A step stays a step: when the pool note would leap from the note before (or sit on it while the scale
    // note moves), the pool note nearest the scale note within two semitones of the note before, else the
    // scale note itself, which is in key.
    const step = (m: number): boolean => Math.abs(m - from) <= 2 && (m !== from || target === from);
    if (!step(midi)) {
      const near = pool.filter(step);
      midi = near.length ? near.reduce((x, m) => (Math.abs(m - target) < Math.abs(x - target) ? m : x)) : target;
    }
  }
  const up = midi + 12 * (n.oct ?? 0);
  return up <= WINDOW_LIMITS.hi ? up : midi;
}

/** Up to `count` of `candidates` (steps), the best scored first, returned in time order. */
export function pickSteps(candidates: number[], count: number, score: (step: number) => number): number[] {
  return [...candidates]
    .sort((a, b) => score(b) - score(a) || a - b)
    .slice(0, Math.max(0, count))
    .sort((a, b) => a - b);
}

/** Varied velocity: a base, a slot's own spread and a lift on the beat. */
export function velocity(base: number, r: number, step: number): number {
  return Math.min(1, base + 0.22 * r + (step % 4 === 0 ? 0.1 : step % 2 === 0 ? 0.04 : 0));
}

// ---- F3 slice b (spec 10.3): the planning primitives ---------------------------------------------------------------
// Rhythm first, strong onsets on chord tones, steps with bounded leaps, a phrase ending, one change at a time. Pure
// and seeded (an `Rng` from random.ts). Not yet used by any style: the old planner above still plays every note.

/** One onset of a planned line: start and length in sixteenths, and whether it is accented. */
export interface Onset {
  at: number;
  len: number;
  accent: boolean;
}

/** One note of a planned line. */
export interface LineNote extends Onset {
  midi: number;
}

/** A planned line: its length in sixteenths and its notes in time order. */
export interface Line {
  steps: number;
  notes: LineNote[];
}

const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

/** A cell's length in sixteenths. */
export function cellSteps(c: Pick<CellDef, "beats">): number {
  return c.beats * 4;
}

/** Rhythm first: one of the cells tagged with this vibe and lead style, drawn from `rng`; null when none is. */
export function pickCell<T extends Pick<CellDef, "vibes" | "styles">>(cells: readonly T[], vibe: string, style: LeadStyle, rng: Rng): T | null {
  const fit = cells.filter((c) => c.vibes.includes(vibe) && c.styles.includes(style));
  return fit.length ? rng.pick(fit) : null;
}

/** The Busy at which a cell plays as written. */
export const BUSY_AS_WRITTEN = 0.5;

/**
 * Busy thins or fills a cell; it never replaces it with random hits. Below BUSY_AS_WRITTEN it keeps the cell's most
 * important onsets (its first, then accents, onsets on a beat, longer ones; ties drawn from `rng`), down to a third of
 * them at Busy 0, so a lower Busy keeps a subset of what a higher one keeps. Above it, it splits the longest onsets in
 * two, up to twice the cell's count at Busy 1: every added onset sits inside one of the cell's notes, and the cell's
 * own onsets all stay. Where no note is left sounding is unchanged by filling.
 */
export function busyCell(cell: { onsets: readonly CellOnset[] }, busy: number, rng: Rng): Onset[] {
  const src = cell.onsets.map((o) => ({ at: o.at, len: o.len, accent: !!o.accent }));
  const tie = src.map(() => rng.next());
  const b = clamp01(busy);
  const n = src.length;
  if (b <= BUSY_AS_WRITTEN) {
    const keep = Math.max(1, Math.round(n / 3 + ((n - n / 3) * b) / BUSY_AS_WRITTEN));
    const score = (o: Onset, i: number): number => (i === 0 ? 8 : 0) + (o.accent ? 4 : 0) + (o.at % 4 === 0 ? 2 : 0) + o.len / 64 + tie[i] / 1000;
    return src
      .map((o, i) => ({ i, s: score(o, i) }))
      .sort((x, y) => y.s - x.s)
      .slice(0, keep)
      .map((x) => x.i)
      .sort((x, y) => x - y)
      .map((i) => src[i]);
  }
  const extra = Math.round((n * (b - BUSY_AS_WRITTEN)) / (1 - BUSY_AS_WRITTEN));
  const out = src.map((o, i) => ({ ...o, t: tie[i] }));
  for (let e = 0; e < extra; e++) {
    let best = -1;
    for (let i = 0; i < out.length; i++)
      if (out[i].len >= 2 && (best < 0 || out[i].len > out[best].len || (out[i].len === out[best].len && out[i].t > out[best].t))) best = i;
    if (best < 0) break;
    const o = out[best];
    const h = Math.floor(o.len / 2);
    out.splice(best, 1, { ...o, len: h }, { at: o.at + h, len: o.len - h, accent: false, t: o.t / 2 });
  }
  return out.map(({ at, len, accent }) => ({ at, len, accent }));
}

/** A cell's onsets repeated from the top of a phrase to its end; a note running past the end is cut there. */
export function tileCell(cellOnsets: readonly Onset[], cellLen: number, phraseSteps: number): Onset[] {
  const out: Onset[] = [];
  if (cellLen <= 0) return out;
  for (let top = 0; top < phraseSteps; top += cellLen)
    for (const o of cellOnsets) {
      const at = top + o.at;
      if (at < phraseSteps) out.push({ at, len: Math.min(o.len, phraseSteps - at), accent: o.accent });
    }
  return out;
}

/** Which onsets are strong (spec 10.3, as leadMeasure.ts counts them): on a beat, or the first or last onset of its bar. */
export function strongOnsets(ats: readonly number[]): boolean[] {
  return ats.map((at, i) => {
    const bar = Math.floor(at / 16);
    const first = i === 0 || Math.floor(ats[i - 1] / 16) !== bar;
    const last = i === ats.length - 1 || Math.floor(ats[i + 1] / 16) !== bar;
    return at % 4 === 0 || first || last;
  });
}

/**
 * A phrase ends: its last onset is longer than the others' median (and at least two sixteenths), and rest follows it,
 * at least `minRest` sixteenths. An onset too late to be that long and leave that room is dropped, so the one before
 * it ends the phrase. A note already longer keeps its length where there is room.
 */
export function endPhrase(ons: readonly Onset[], steps: number, minRest = Math.max(2, Math.round(steps / 16))): Onset[] {
  let ns = [...ons].sort((a, b) => a.at - b.at).map((o) => ({ ...o }));
  for (;;) {
    if (ns.length === 0) return ns;
    const last = ns[ns.length - 1];
    const others = ns
      .slice(0, -1)
      .map((o) => o.len)
      .sort((a, b) => a - b);
    const median = others.length ? others[Math.floor(others.length / 2)] : 0;
    const want = Math.max(last.len, median + 1, 2);
    const room = steps - minRest - last.at;
    if (room >= Math.min(want, Math.max(median + 1, 2)) || ns.length === 1) {
      last.len = Math.max(1, Math.min(room, want));
      return ns;
    }
    ns = ns.slice(0, -1);
  }
}

/** A leap is a fifth at most (7 semitones), or an octave where the profile allows one. */
export const MAX_LEAP = 7;
export const OCTAVE = 12;
/** A move wider than a major third is a leap, and the move after it steps back the other way. */
export const LEAP_OVER = 4;
/** How far the step back after a leap may go when it must land on a chord tone (a fourth). */
export const BACK_MAX = 5;

/** What a line's pitches are chosen against. */
export interface LineContext {
  /** The song's scale (pitch classes). */
  scale: readonly number[];
  /** The profile's pitch pool (pitch classes, inside the scale); the scale when absent. */
  pool?: readonly number[];
  /** Pitch classes of the chord sounding at a step of the phrase, root first, then third and fifth. */
  chordAt: (step: number) => readonly number[];
  /** The pitch window (MIDI). */
  lo: number;
  hi: number;
  /** Whether the profile allows an octave leap. */
  octave?: boolean;
  /** Chance 0..1 that a strong onset leaps. */
  leap?: number;
  /** As built: toward 1, a strong onset may take a scale note instead of a chord tone. */
  tension?: number;
  /** 0..1: the first note's height in the window. */
  start?: number;
  /** The last onset is a phrase ending: root, third or fifth of its chord. */
  end?: boolean;
  /** 0..1 height to lean toward through the phrase (x 0..1), as a Shape; a seeded walk when absent. */
  aim?: (x: number) => number;
  /**
   * F3 slice d (Drum and bass): the onsets (by index) that leap a sixth or an octave onto a chord tone, and how many
   * such leaps the line keeps (lineBreaks counts any other number as a break). Absent: no such leap is planned or
   * counted, and a sixth is a wide move.
   */
  bigAt?: readonly number[];
  bigLeaps?: number;
}

/** F3 slice d: the moves a profile's big leap may be, in semitones: a minor or major sixth, an octave. */
export const BIG_LEAPS: readonly number[] = [8, 9, 12];

const pc = (m: number): number => ((m % 12) + 12) % 12;

interface Sets {
  pool: number[];
  strong: (step: number) => number[];
  ending: (step: number) => number[];
}

function lineSets(ctx: LineContext): Sets {
  const scale = [...ctx.scale];
  const poolPcs = ctx.pool?.length ? ctx.pool.filter((p) => scale.includes(p)) : scale;
  const pcs = poolPcs.length ? poolPcs : scale;
  const pool = windowNotes(pcs, ctx.lo, ctx.hi);
  const tones = (want: readonly number[]): number[] => {
    const inPool = want.filter((p) => pcs.includes(p));
    const inScale = want.filter((p) => scale.includes(p));
    const use = inPool.length ? inPool : inScale;
    return use.length ? windowNotes(use, ctx.lo, ctx.hi) : [];
  };
  return {
    pool,
    strong: (step) => tones(ctx.chordAt(step)),
    ending: (step) => tones(ctx.chordAt(step).slice(0, 3)),
  };
}

/** The pool note one pool step from `m` in direction `dir`, or null at the window's edge. */
function poolStep(pool: readonly number[], m: number, dir: number): number | null {
  if (dir > 0) return pool.find((n) => n > m) ?? null;
  for (let i = pool.length - 1; i >= 0; i--) if (pool[i] < m) return pool[i];
  return null;
}

const nearest = (cands: readonly number[], to: number, tie: number): number =>
  cands.reduce((x, m) => {
    const d = Math.abs(m - to) - Math.abs(x - to);
    return d < 0 || (d === 0 && tie >= 0.5 && m > x) ? m : x;
  });

/**
 * The pitches of a line's onsets (spec 10.3). A strong onset takes a tone of the chord sounding then (at Tension 0
 * always; toward 1 it may take a pool note, as built); the last onset of an ending takes the root, third or fifth.
 * Other onsets take the pool note one step from the note before, toward the next strong onset's nearest chord tone
 * (the notes between their neighbours). Moves are a fifth at most, an octave where `octave` allows; a strong onset
 * leaps with chance `leap`, and the move after any leap goes back the other way: one step, or for a chord tone at
 * most a fourth. Four numbers are drawn from `rng` per onset, whatever is chosen.
 */
export function pitchLine(ons: readonly Onset[], steps: number, ctx: LineContext, rng: Rng): number[] {
  const sets = lineSets(ctx);
  const pool = sets.pool;
  const strong = strongOnsets(ons.map((o) => o.at));
  const tension = clamp01(ctx.tension ?? 0);
  const leapChance = clamp01(ctx.leap ?? 0);
  const span = Math.max(1, ctx.hi - ctx.lo);
  const out: number[] = [];
  let pending = 0;
  let bigDue = 0;
  let walk = clamp01(ctx.start ?? 0.5);
  for (let i = 0; i < ons.length; i++) {
    const o = ons[i];
    const [tie, dirDraw, leapDraw, tDraw] = [rng.next(), rng.next(), rng.next(), rng.next()];
    const ending = !!ctx.end && i === ons.length - 1;
    const useChord = ending || (strong[i] && tDraw >= tension);
    const chordNotes = ending ? sets.ending(o.at) : sets.strong(o.at);
    if (ctx.aim) walk = clamp01(ctx.aim(o.at / Math.max(1, steps)));
    else if (i > 0) walk = Math.max(0.15, Math.min(0.85, walk + (dirDraw - 0.5) * 0.25));
    const target = ctx.lo + walk * span;
    if (i === 0) {
      const c = useChord && chordNotes.length ? chordNotes : pool;
      out.push(nearest(c, ctx.lo + clamp01(ctx.start ?? 0.5) * span, tie));
      continue;
    }
    const p = out[i - 1];
    const within = (c: readonly number[], lo: number, hi: number): number[] =>
      c.filter((m) => Math.abs(m - p) >= lo && Math.abs(m - p) <= hi);
    // Whether the next onset can step back the other way after a leap onto `m`.
    const canBack = (m: number): boolean => {
      const j = i + 1;
      if (j >= ons.length) return true;
      const dir = -Math.sign(m - p);
      if (!strong[j] && !(ctx.end && j === ons.length - 1)) return poolStep(pool, m, dir) !== null;
      const next = ctx.end && j === ons.length - 1 ? sets.ending(ons[j].at) : sets.strong(ons[j].at);
      return next.some((x) => Math.sign(x - m) === dir && Math.abs(x - m) <= BACK_MAX);
    };
    const backable = (c: number[]): number[] => {
      const ok = c.filter((m) => Math.abs(m - p) <= LEAP_OVER || canBack(m));
      return ok.length ? ok : c;
    };
    let pick: number | null = null;
    let leapt = false;
    const back = pending !== 0;
    if (ctx.bigAt?.includes(i)) bigDue++;
    if (bigDue > 0 && !back && !ending) {
      // The profile's big leap: a sixth or an octave onto a chord tone (or a pool note), toward the line's aim. An
      // onset that must step back after a leap, or finds none, passes it to the next onset.
      const c0 = useChord && chordNotes.length ? chordNotes : pool;
      const far = c0.filter((m) => BIG_LEAPS.includes(Math.abs(m - p)) && canBack(m));
      const toward = far.filter((m) => Math.sign(m - p) === Math.sign(target - p));
      const c = toward.length ? toward : far;
      if (c.length) {
        pick = c[Math.floor(tie * c.length)];
        leapt = true;
        bigDue--;
      }
    }
    if (pick === null && pending !== 0) {
      const dir = pending;
      pending = 0;
      if (useChord && chordNotes.length) {
        const backs = chordNotes.filter((m) => Math.sign(m - p) === dir && Math.abs(m - p) <= BACK_MAX);
        if (backs.length) pick = nearest(backs, p, tie);
        else if (ending) {
          const any = within(chordNotes, 0, MAX_LEAP);
          if (any.length) pick = nearest(any, p + dir, tie);
        }
      }
      if (pick === null && !ending) pick = poolStep(pool, p, dir);
    }
    if (pick === null) {
      if (useChord && chordNotes.length) {
        if (strong[i] && !ending && leapDraw < leapChance) {
          const far = chordNotes.filter((m) => {
            const d = Math.abs(m - p);
            const ok = (d > LEAP_OVER && d <= MAX_LEAP) || (!!ctx.octave && d === OCTAVE);
            return ok && canBack(m);
          });
          const toward = far.filter((m) => Math.sign(m - p) === Math.sign(target - p));
          const c = toward.length ? toward : far;
          if (c.length) {
            pick = c[Math.floor(tie * c.length)];
            leapt = true;
          }
        }
        if (pick === null) {
          let c = within(chordNotes, 0, LEAP_OVER);
          if (!c.length) c = backable(within(chordNotes, 0, MAX_LEAP));
          if (!c.length) c = backable(within(pool, 0, MAX_LEAP));
          if (c.length) {
            const score = (m: number): number => Math.abs(m - p) + (m === p ? 3 : 0) + (0.25 * Math.abs(m - target)) / 2 + (m > p ? tie : 1 - tie) * 0.5;
            pick = c.reduce((x, m) => (score(m) < score(x) ? m : x));
          }
        }
      } else {
        let j = i + 1;
        while (j < ons.length && !strong[j]) j++;
        const next = sets.strong(ons[Math.min(j, ons.length - 1)].at).filter((m) => m !== p);
        const t = next.length ? nearest(next, p, tie) : target;
        const dir = t === p ? (dirDraw < 0.5 ? -1 : 1) : Math.sign(t - p);
        pick = poolStep(pool, p, dir) ?? poolStep(pool, p, -dir);
      }
    }
    const m = pick ?? nearest(pool, p, tie);
    // A move that is itself the step back after a leap does not start another.
    if (leapt || (!back && Math.abs(m - p) > LEAP_OVER)) pending = -Math.sign(m - p);
    out.push(m);
  }
  return out;
}

/** How a line breaks the rules of spec 10.3, counted: what a change under Lock must not make worse. */
export interface LineBreaks {
  /** Notes outside the pool or the window. */
  outside: number;
  /** Moves wider than a fifth (and not an allowed octave). */
  wide: number;
  /** Moves after a leap that do not go back the other way (one step, or at most a fourth onto a chord tone). */
  back: number;
  /** Strong onsets not on a chord tone. */
  chord: number;
  /** 1 when the line should end on the root, third or fifth and does not. */
  ending: number;
  /** F3 slice d: how far the line's count of sixth and octave leaps is from the profile's (`ctx.bigLeaps`); 0 without one. */
  big: number;
}

export function lineBreaks(line: Line, ctx: LineContext): LineBreaks {
  const sets = lineSets(ctx);
  const ns = line.notes;
  const strong = strongOnsets(ns.map((n) => n.at));
  const out: LineBreaks = { outside: 0, wide: 0, back: 0, chord: 0, ending: 0, big: 0 };
  const counted = ctx.bigLeaps !== undefined;
  let bigs = 0;
  let pending = 0;
  ns.forEach((n, i) => {
    if (!sets.pool.includes(n.midi) && !sets.strong(n.at).includes(n.midi)) out.outside++;
    if (strong[i] && !ctx.chordAt(n.at).map(pc).includes(pc(n.midi))) out.chord++;
    if (i === 0) return;
    const p = ns[i - 1].midi;
    const d = n.midi - p;
    const isBig = counted && BIG_LEAPS.includes(Math.abs(d));
    if (isBig) bigs++;
    else if (Math.abs(d) > MAX_LEAP && !(ctx.octave && Math.abs(d) === OCTAVE)) out.wide++;
    if (pending !== 0) {
      const onChord = ctx.chordAt(n.at).map(pc).includes(pc(n.midi));
      const oneStep = poolStep(sets.pool, p, pending) === n.midi;
      const ok = Math.sign(d) === pending && (oneStep || (onChord && Math.abs(d) <= BACK_MAX));
      const edge = poolStep(sets.pool, p, pending) === null;
      if (!ok && !edge) out.back++;
      pending = 0;
    } else if (Math.abs(d) > LEAP_OVER) pending = -Math.sign(d);
  });
  if (ctx.end && ns.length && !ctx.chordAt(ns[ns.length - 1].at).slice(0, 3).map(pc).includes(pc(ns[ns.length - 1].midi))) out.ending = 1;
  if (counted) out.big = Math.abs(bigs - (ctx.bigLeaps ?? 0));
  return out;
}

/**
 * One phrase, planned rhythm first: the cell thinned or filled by Busy, laid over the phrase, its ending (when
 * `ctx.end`), then the pitches.
 */
export function planLine(cell: Pick<CellDef, "beats" | "onsets">, busy: number, steps: number, ctx: LineContext, rng: Rng): Line {
  let ons = tileCell(busyCell(cell, busy, rng), cellSteps(cell), steps);
  if (ctx.end) ons = endPhrase(ons, steps);
  const midis = pitchLine(ons, steps, ctx, rng);
  return { steps, notes: ons.map((o, i) => ({ ...o, midi: midis[i] })) };
}

/** Whether Lock lets the phrase change at this loop: never when frozen at right, every loop at left (as built). */
export function mayChange(lock: number, rng: Rng): boolean {
  return rng.next() < mutationChance(lock);
}

export type LineChange = "note" | "onset" | "ending";

function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Whether `b` breaks no rule more often than `a` does. */
export const noWorse = (a: LineBreaks, b: LineBreaks): boolean =>
  b.outside <= a.outside && b.wide <= a.wide && b.back <= a.back && b.chord <= a.chord && b.ending <= a.ending && b.big <= a.big;

/**
 * It repeats, then changes one thing (spec 10.3): one note's pitch, one onset (one dropped, or one note split in two)
 * or the ending's pitch, never more, and never a change that breaks a rule the line kept (`lineBreaks`). The first
 * onset and the ending's onset stay where they are; a note moves within four semitones, further only when nothing
 * near can change. `change` is null when nothing could change. `kinds`: the changes a
 * profile allows (Deep techno: a note only); all three when absent.
 */
export function changeOne(line: Line, ctx: LineContext, rng: Rng, kinds: readonly LineChange[] = ["note", "onset", "ending"]): { line: Line; change: LineChange | null } {
  const ns = line.notes;
  const before = lineBreaks(line, ctx);
  const sets = lineSets(ctx);
  const tryLine = (notes: LineNote[]): Line | null => {
    const l = { steps: line.steps, notes };
    return noWorse(before, lineBreaks(l, ctx)) ? l : null;
  };
  for (const kind of shuffled<LineChange>(["note", "onset", "ending"], rng)) {
    if (!kinds.includes(kind)) continue;
    if (kind === "note") {
      for (const i of shuffled(
        ns.slice(0, -1).map((_, i) => i),
        rng,
      )) {
        const near = sets.pool.filter((m) => m !== ns[i].midi && Math.abs(m - ns[i].midi) <= 4);
        for (const m of shuffled(near, rng)) {
          const l = tryLine(ns.map((n, k) => (k === i ? { ...n, midi: m } : n)));
          if (l) return { line: l, change: kind };
        }
      }
    } else if (kind === "onset") {
      const opts: (() => LineNote[])[] = [];
      for (let i = 1; i < ns.length - 1; i++) opts.push(() => ns.filter((_, k) => k !== i));
      for (let i = 0; i < ns.length - 1; i++)
        if (ns[i].len >= 2) {
          const h = Math.floor(ns[i].len / 2);
          opts.push(() => [...ns.slice(0, i), { ...ns[i], len: h }, { ...ns[i], at: ns[i].at + h, len: ns[i].len - h, accent: false }, ...ns.slice(i + 1)]);
        }
      for (const f of shuffled(opts, rng)) {
        const l = tryLine(f());
        if (l) return { line: l, change: kind };
      }
    } else if (ns.length) {
      const last = ns[ns.length - 1];
      const cands = sets.ending(last.at).filter((m) => m !== last.midi);
      for (const m of shuffled(cands, rng)) {
        const l = tryLine(ns.map((n, k) => (k === ns.length - 1 ? { ...n, midi: m } : n)));
        if (l) return { line: l, change: kind };
      }
    }
  }
  // Nothing near could change (F3 review M1): a note may then move to any pitch of the pool further than four
  // semitones, still breaking no rule the line kept. Tried last, so a line that could change before changes as it did.
  if (kinds.includes("note"))
    for (const i of shuffled(
      ns.slice(0, -1).map((_, i) => i),
      rng,
    )) {
      const far = sets.pool.filter((m) => Math.abs(m - ns[i].midi) > 4);
      for (const m of shuffled(far, rng)) {
        const l = tryLine(ns.map((n, k) => (k === i ? { ...n, midi: m } : n)));
        if (l) return { line: l, change: "note" };
      }
    }
  return { line, change: null };
}

/** The line each loop plays: loop 0 is `base`; each later loop is the one before, changed once when Lock lets it. */
export function loopLines(base: Line, loops: number, lock: number, seed: number, ctx: LineContext): Line[] {
  const out: Line[] = [];
  let cur = base;
  for (let k = 0; k < loops; k++) {
    if (k > 0) {
      const rng = createRng(deriveSeed(seed, k));
      if (mayChange(lock, rng)) cur = changeOne(cur, ctx, rng).line;
    }
    out.push(cur);
  }
  return out;
}

/**
 * What differs between two lines, as spec 10.3 counts a change: notes (same onset, other pitch), onsets (present in
 * one line only) and the ending (the last note's onset, length or pitch). The last notes are left out of the first two.
 */
export function lineDiff(a: Line, b: Line): { notes: number; onsets: number; ending: number } {
  const body = (l: Line): Map<number, number> => new Map(l.notes.slice(0, -1).map((n) => [n.at, n.midi]));
  const A = body(a);
  const B = body(b);
  let notes = 0;
  let onsets = 0;
  for (const [at, m] of A) {
    if (!B.has(at)) onsets++;
    else if (B.get(at) !== m) notes++;
  }
  for (const at of B.keys()) if (!A.has(at)) onsets++;
  const la = a.notes[a.notes.length - 1];
  const lb = b.notes[b.notes.length - 1];
  const ending = !la || !lb ? (la === lb ? 0 : 1) : la.at === lb.at && la.len === lb.len && la.midi === lb.midi ? 0 : 1;
  return { notes, onsets, ending };
}

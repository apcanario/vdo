/**
 * F3 (spec 10.3): the new planner of Hook, Phrase, Roll and Drift, lead version 2. A phrase is planned rhythm first
 * (a cell, thinned or filled by Busy, laid over the phrase, its ending), then pitched against the chords under it
 * (strong onsets on chord tones, steps with bounded leaps, the ending on the root, third or fifth), with the primitives
 * of leadKit.ts. It loops unchanged; when Lock lets it, one note, one onset or the ending changes (`changeOne`).
 * Pulse is not planned here (lead.ts, unchanged). Pure and seeded, no audio dependency.
 *
 * A song that stores no `leadVersion` (saved before F3) plays the old planner (leadHook.ts and the rest) note for
 * note; a new jam stores LEAD_VERSION.
 */
import { CELL_LIST } from "./cells.ts";
import type { CellDef, LeadProfileDef } from "./data.ts";
import { onsets } from "./data.ts";
import { LEAD_SHAPES, PHRASE_BARS, type LeadStyle } from "./lead.ts";
import { BIG_LEAPS, changeOne, contour, endPhrase, lineBreaks, mayChange, noWorse, pitchLine, busyCell, cellSteps, strongOnsets, tileCell, leadWindow, windowNotes, type LeadKnobs, type LineChange, type Line, type LineContext, type Onset } from "./leadKit.ts";
import { MEASURES } from "./leadMeasure.ts";
import { phraseStyleBars } from "./leadPhrase.ts";
import { createRng, deriveSeed } from "./random.ts";
import { MELODY_MOVES, type MelodyDef, type MelodyProfileDef } from "./data.ts";
import { MELODY_MEASURES } from "./melodyMeasure.ts";
import { GENERIC_MELODY } from "./melodyGeneric.ts";

/**
 * The planner a song's leads use: 1 the old (P5) planner, 2 F3's, 3 F4's. A song without one is 1. Versions 2 and 3
 * are the same planner; 2 reads only the profiles and cells F3 wrote (F3_PROFILED), so a jam saved under F3 keeps its
 * notes when F4 gives more vibes a profile and cells. 3 reads every style file's profile and every cell. 4 is the motif
 * planner (MELODY-SPEC, leadMotif.ts), over version 3's profile and its `melody` block; nothing stores it yet (row M9).
 */
export const LEAD_VERSIONS = [1, 2, 3, 4] as const;
export type LeadVersion = (typeof LEAD_VERSIONS)[number];
/** The version a new jam stores. */
export const LEAD_VERSION: LeadVersion = 3;

/** The vibes F3 gave a profile and cells: the only ones lead version 2 plans from their own (F4). */
export const F3_PROFILED: readonly string[] = ["deepTechno", "deepHouse", "ambient", "drumAndBass"];

export type PlannedStyle = Exclude<LeadStyle, "pulse">;

/**
 * A lead profile (spec 10.3): what a vibe's lead plans from. Slice d gives Deep techno, Deep house, Ambient and Drum
 * and bass their own, in their style files (`lead`, LeadProfileDef); a vibe without one, or a lead in another style
 * than its profile's, plays GENERIC_PROFILES for its lead style.
 */
export interface LeadProfile {
  style: PlannedStyle;
  /** The cells it picks from. */
  cells: readonly CellDef[];
  /** Pitch classes relative to the key (0 the tonic) the line may use, inside the scale; the whole scale when absent. */
  pool?: readonly number[];
  /** The phrase length the vibe's style file sets on the Phrase knob, which decides the bars (so it stays audible). */
  phrase?: number;
  /** Loops of the phrase between the points where Lock may change one thing (1: every loop); see changeBars. */
  changeEvery: number;
  /** Bars between those points, when the profile names them: changeEvery is then this over the phrase's bars. */
  changeBars?: number;
  /** What Lock may change; all three when absent. */
  changes?: readonly LineChange[];
  /** One leap of a sixth or an octave per this many bars, at least one per phrase. */
  bigLeapBars?: number;
  /** Two or three cells of unequal length laid end to end, cycling (Ambient). */
  chain?: boolean;
  /** Chance 0..1 that a strong onset leaps (a fifth at most). */
  leap: number;
  /** Whether a leap may be an octave. */
  octave: boolean;
  /** Rest after the phrase's last note, at least, in sixteenths; endPhrase's default when absent. */
  endRest?: number;
  /**
   * Version 4 only (MELODY-SPEC 4.9): the vibe's `melody` block where its profile is for this style, else
   * GENERIC_MELODY for the style; "v3" plays version 3's planner. Absent below version 4.
   */
  melody?: MelodyDef | "v3";
  /**
   * Version 4 only (MELODY-SPEC 4.2 step 4, V1): the low end of the vibe's kept `chordTones` band, the cap on links
   * freed on a beat. Absent where the vibe has no own profile for the style or no such band.
   */
  chordFloor?: number;
}

const cell = (name: string, styles: PlannedStyle[], beats: number, list: Parameters<typeof onsets>[0]): CellDef => ({
  order: 0,
  name,
  vibes: ["generic"],
  styles,
  beats,
  onsets: onsets(list),
});

/**
 * Cells for a vibe without its own (slice c's fallback): a few plain ones per style, in code rather than in
 * `src/data/cells/`, which holds only cells written for a vibe.
 */
export const GENERIC_CELLS: Readonly<Record<PlannedStyle, readonly CellDef[]>> = {
  hook: [
    cell("Push", ["hook"], 4, [[0, 2, 1], [3, 1], [6, 2], [10, 1], [12, 2]]),
    cell("Three", ["hook"], 4, [[0, 3, 1], [6, 2], [11, 3]]),
    cell("Skip", ["hook"], 4, [[0, 1, 1], [2, 1], [7, 2], [12, 2]]),
    cell("Answer", ["hook"], 8, [[0, 2, 1], [4, 1], [6, 2], [11, 1], [16, 2, 1], [20, 2], [24, 4]]),
  ],
  phrase: [
    cell("Call", ["phrase"], 8, [[0, 2, 1], [2, 2], [4, 4], [10, 2], [12, 2], [16, 2, 1], [20, 2], [22, 2], [24, 6]]),
    cell("Long call", ["phrase"], 8, [[0, 3, 1], [4, 1], [6, 2], [8, 4], [16, 2, 1], [18, 2], [20, 4], [26, 4]]),
    cell("Short line", ["phrase"], 4, [[0, 2, 1], [3, 1], [4, 2], [8, 4]]),
  ],
  roll: [
    cell("Drive", ["roll"], 4, [[0, 1, 1], [1, 1], [2, 1], [3, 1], [4, 1, 1], [6, 1], [7, 1], [8, 1, 1], [9, 1], [10, 1], [12, 1, 1], [13, 1], [14, 1], [15, 1]]),
    cell("Gallop", ["roll"], 4, [[0, 1, 1], [2, 1], [3, 1], [4, 1], [6, 1, 1], [8, 1], [10, 1], [11, 1], [12, 1, 1], [14, 1], [15, 1]]),
    cell("Two-bar drive", ["roll"], 8, [[0, 1, 1], [1, 1], [3, 1], [4, 1], [6, 1, 1], [7, 1], [8, 1], [10, 1], [12, 1, 1], [14, 1], [16, 1, 1], [17, 1], [18, 1], [20, 1], [22, 1, 1], [24, 1], [25, 1], [26, 1], [28, 1, 1], [30, 1]]),
  ],
  drift: [
    cell("Hold", ["drift"], 8, [[0, 12]]),
    cell("Two holds", ["drift"], 8, [[0, 8], [16, 10]]),
    cell("Late hold", ["drift"], 8, [[4, 14]]),
    cell("Hold and answer", ["drift"], 8, [[0, 10], [20, 8]]),
  ],
};

/** The fallback profile per lead style. */
export const GENERIC_PROFILES: Readonly<Record<PlannedStyle, LeadProfile>> = {
  hook: { style: "hook", cells: GENERIC_CELLS.hook, changeEvery: 1, leap: 0.25, octave: false },
  phrase: { style: "phrase", cells: GENERIC_CELLS.phrase, changeEvery: 1, leap: 0.25, octave: false },
  roll: { style: "roll", cells: GENERIC_CELLS.roll, changeEvery: 1, leap: 0.35, octave: true },
  drift: { style: "drift", cells: GENERIC_CELLS.drift, changeEvery: 1, leap: 0, octave: false, endRest: 8 },
};

/** The cells a profile's tags name, for its style. */
export function profileCells(def: Pick<LeadProfileDef, "cells" | "style">, cells: readonly CellDef[] = CELL_LIST): CellDef[] {
  return cells.filter((c) => c.styles.includes(def.style) && c.vibes.some((v) => def.cells.includes(v)));
}

/** A style file's profile (spec 10.3) as the planner reads it, over the generic profile of its style. */
export function profileFrom(def: LeadProfileDef, cells: readonly CellDef[] = CELL_LIST): LeadProfile {
  const g = GENERIC_PROFILES[def.style];
  return {
    style: def.style,
    cells: profileCells(def, cells),
    pool: def.pool,
    phrase: def.phrase,
    changeEvery: 1,
    changeBars: def.changeBars,
    changes: def.changes,
    leap: def.leap ?? g.leap,
    octave: def.octave ?? g.octave,
    bigLeapBars: def.bigLeapBars,
    chain: def.chain,
    endRest: def.endRest ?? g.endRest,
  };
}

/**
 * The profile a vibe's lead plays in a style: the vibe's own (`def`, from its style file) when it is for this style;
 * else the generic profile, with the vibe's own cells for the style where `src/data/cells/` has them.
 */
export function leadProfile(
  vibe: string | undefined,
  style: PlannedStyle,
  cells: readonly CellDef[] = CELL_LIST,
  def?: LeadProfileDef,
  version: number = LEAD_VERSION,
  melody?: MelodyProfileDef,
): LeadProfile {
  // Version 4 reads version 3's profile and adds the melody block (the vibe's own only with its own profile).
  if (version === 4) {
    const p = leadProfile(vibe, style, cells, def, 3);
    const own = def && def.style === style ? melody : undefined;
    const floor = own ? def?.bands.chordTones?.[0] : undefined;
    return { ...p, melody: own ?? GENERIC_MELODY[style], ...(floor === undefined ? {} : { chordFloor: floor }) };
  }
  // Version 2 plays what F3 played: a vibe F3 gave no profile plans from the generic one.
  if (version === 2 && !(vibe !== undefined && F3_PROFILED.includes(vibe))) return GENERIC_PROFILES[style];
  if (def && def.style === style) return profileFrom(def, cells);
  const g = GENERIC_PROFILES[style];
  const own = vibe ? cells.filter((c) => c.vibes.includes(vibe) && c.styles.includes(style)) : [];
  return own.length ? { ...g, cells: own } : g;
}

/** Loops of a phrase `bars` long between the points where Lock may change one thing. */
export function changeLoops(profile: Pick<LeadProfile, "changeEvery" | "changeBars">, bars: number): number {
  return profile.changeBars ? Math.max(1, Math.round(profile.changeBars / bars)) : Math.max(1, profile.changeEvery);
}

/** What is wrong with a style file's lead profile, and with its version 4 `melody` block where one is given (M7). */
export function checkLeadProfile(def: LeadProfileDef, cells: readonly CellDef[] = CELL_LIST, melody?: MelodyProfileDef): string[] {
  const out: string[] = melody === undefined ? [] : checkMelodyBlock(melody);
  if (!(["hook", "phrase", "roll", "drift"] as readonly string[]).includes(def.style)) return [...out, "lead.style: Hook, Phrase, Roll or Drift"];
  if (!Array.isArray(def.cells) || def.cells.length === 0) out.push("lead.cells: at least one tag");
  else if (profileCells(def, cells).length < 6) out.push("lead.cells: at least six cells for its style");
  if (def.pool !== undefined && !(Array.isArray(def.pool) && def.pool.length >= 2 && def.pool.every((p) => Number.isInteger(p) && p >= 0 && p < 12)))
    out.push("lead.pool: at least two pitch classes 0..11");
  if (!(PHRASE_BARS as readonly number[]).includes(def.phrase)) out.push(`lead.phrase: one of ${PHRASE_BARS.join(", ")}`);
  if (!(Number.isInteger(def.changeBars) && def.changeBars >= 1)) out.push("lead.changeBars: a whole number of bars");
  if (def.bigLeapBars !== undefined && !(Number.isInteger(def.bigLeapBars) && def.bigLeapBars >= 1)) out.push("lead.bigLeapBars: a whole number of bars");
  if (def.chain && profileCells(def, cells).filter((c, i, a) => a.findIndex((x) => x.beats === c.beats) === i).length < 2)
    out.push("lead.chain: cells of at least two lengths");
  for (const [m, b] of Object.entries(def.bands ?? {})) {
    if (!(MEASURES as readonly string[]).includes(m)) out.push(`lead.bands.${m}: not a measure`);
    else if (!(Array.isArray(b) && b.length === 2 && b.every(Number.isFinite) && b[0] <= b[1])) out.push(`lead.bands.${m}: low and high, low first`);
  }
  if (!def.bands || Object.keys(def.bands).length === 0) out.push("lead.bands: at least one");
  return out;
}

const band = (b: unknown): boolean => Array.isArray(b) && b.length === 2 && b.every(Number.isFinite) && b[0] <= b[1];
const wholeIn = (x: unknown, lo: number, hi: number): boolean => Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi;
const plain = (x: unknown): boolean => typeof x === "object" && x !== null && !Array.isArray(x);
/** The thirteen fields of a `melody` block; any other key is refused (a misspelt optional field would be read as absent). */
const MELODY_FIELDS = ["motifBars", "pitches", "reach", "net", "moves", "contours", "stride", "peak", "figures", "tension", "accented", "closed", "bands4"] as const;
const FIGURES = ["passing", "neighbour", "anticipation"] as const;
/** Bands counted as a share of seeds (0 .. 1). */
const SHARE_BANDS: readonly string[] = ["cadencePair", "endClosed"];

/** What is wrong with a style file's `melody` block (MELODY-SPEC 5): "v3", or a version 4 profile. */
export function checkMelodyBlock(m: MelodyProfileDef): string[] {
  if (m === "v3") return [];
  if (typeof m !== "object" || m === null) return ['melody: "v3" or a version 4 profile'];
  const out: string[] = [];
  for (const k of Object.keys(m)) if (!(MELODY_FIELDS as readonly string[]).includes(k)) out.push(`melody.${k}: not a field`);
  if (m.motifBars !== undefined && m.motifBars !== 1 && m.motifBars !== 2) out.push("melody.motifBars: 1 or 2");
  if (!(Array.isArray(m.pitches) && m.pitches.length === 2 && m.pitches.every((p) => wholeIn(p, 1, 12)) && m.pitches[0] <= m.pitches[1]))
    out.push("melody.pitches: least and most, whole numbers 1..12, least first");
  if (m.reach !== undefined && !wholeIn(m.reach, 0, 12)) out.push("melody.reach: a whole number of rungs 0..12");
  if (m.net !== undefined && !(Array.isArray(m.net) && m.net.length > 0 && m.net.every((n) => wholeIn(n, -12, 12)))) out.push("melody.net: at least one whole number of rungs");
  const moves = Object.entries(m.moves ?? {});
  for (const [k, w] of moves) {
    if (!(MELODY_MOVES as readonly string[]).includes(k)) out.push(`melody.moves.${k}: not a move`);
    else if (!(Number.isFinite(w) && (w as number) >= 0)) out.push(`melody.moves.${k}: a weight of 0 or more`);
  }
  if (!plain(m.moves)) out.push("melody.moves: a weight per move");
  if (m.contours !== undefined && !plain(m.contours)) out.push("melody.contours: a weight per shape");
  else for (const [k, w] of Object.entries(m.contours ?? {})) {
    if (!(LEAD_SHAPES as readonly string[]).includes(k)) out.push(`melody.contours.${k}: not a shape`);
    else if (!(Number.isFinite(w) && (w as number) >= 0)) out.push(`melody.contours.${k}: a weight of 0 or more`);
  }
  if (m.stride !== undefined && !wholeIn(m.stride, 1, 12)) out.push("melody.stride: a whole number of rungs 1..12");
  if (m.peak !== undefined && m.peak !== "once" && m.peak !== "any") out.push('melody.peak: "once" or "any"');
  const f = m.figures;
  if (!plain(f) || !FIGURES.every((k) => Number.isFinite(f[k]) && f[k] >= 0 && f[k] <= 1))
    out.push("melody.figures: passing, neighbour and anticipation, each a chance 0..1");
  else for (const k of Object.keys(f)) if (!(FIGURES as readonly string[]).includes(k)) out.push(`melody.figures.${k}: not a figure`);
  if (m.tension !== undefined && !(Number.isFinite(m.tension) && m.tension >= 0.5 && m.tension <= 3)) out.push("melody.tension: a multiplier 0.5..3");
  if (m.accented !== undefined && typeof m.accented !== "boolean") out.push("melody.accented: true or false");
  if (m.closed !== undefined && m.closed !== "root" && m.closed !== "high") out.push('melody.closed: "root" or "high"');
  if (!plain(m.bands4)) out.push("melody.bands4: the version 4 bands");
  else
    for (const [k, b] of Object.entries(m.bands4)) {
      if (!(MELODY_MEASURES as readonly string[]).includes(k) && !(MEASURES as readonly string[]).includes(k)) out.push(`melody.bands4.${k}: not a measure`);
      else if (!band(b)) out.push(`melody.bands4.${k}: low and high, low first`);
      else if (SHARE_BANDS.includes(k) && !(b![0] >= 0 && b![1] <= 1)) out.push(`melody.bands4.${k}: a share of seeds, within 0..1`);
    }
  return out;
}

/** Bars of a planned phrase: the Phrase knob (the Phrase style plays at least two, as built). */
export function plannedBars(k: Pick<LeadKnobs, "style" | "phrase">, _profile?: Pick<LeadProfile, "phrase">): number {
  return k.style === "phrase" ? phraseStyleBars(k.phrase) : k.phrase;
}

/**
 * Ambient's chain (spec 10.3): two or three cells of unequal length (7, 11 and 13 beats), drawn once per seed, laid
 * end to end and cycling to the phrase's end. Only sets whose cycle is not a whole number of bars are drawn (7 and 11,
 * or all three: 18 or 31 beats; 7 and 13 make 5 bars, 11 and 13 make 6), so the cells drift against the bar line and
 * never fall back into step with it. Returns the cells in the order they play.
 */
export function chainPick(cells: readonly CellDef[], seed: number): CellDef[] {
  const rng = createRng(deriveSeed(seed, 35));
  const lengths = [...new Set(cells.map((c) => c.beats))].sort((a, b) => a - b);
  const sets: number[][] = [];
  for (let m = 1; m < 1 << lengths.length; m++) {
    const set = lengths.filter((_, i) => m & (1 << i));
    if (set.length >= 2 && set.length <= 3 && set.reduce((a, b) => a + b, 0) % 4 !== 0) sets.push(set);
  }
  if (!sets.length) return [rng.pick(cells)];
  const left = [...rng.pick(sets)];
  const out: CellDef[] = [];
  while (left.length) {
    const b = left.splice(rng.int(left.length), 1)[0];
    out.push(rng.pick(cells.filter((c) => c.beats === b)));
  }
  return out;
}

/** The chain's onsets over a phrase: chainPick's cells, each thinned or filled by Busy, laid end to end, cycling. */
export function chainCells(cells: readonly CellDef[], busy: number, steps: number, seed: number): Onset[] {
  const picked = chainPick(cells, seed);
  const thinned = picked.map((c, i) => busyCell(c, busy, createRng(deriveSeed(seed, 36 + i))));
  const out: Onset[] = [];
  for (let top = 0, i = 0; top < steps; i++) {
    const k = i % picked.length;
    for (const o of thinned[k]) {
      const at = top + o.at;
      if (at < steps) out.push({ at, len: Math.min(o.len, steps - at), accent: o.accent });
    }
    top += cellSteps(picked[k]);
  }
  return out;
}

/** Where a profile's big leaps fall: one per `bigLeapBars` (at least one), each at a strong onset near its stretch's middle. */
export function bigLeapAt(ons: readonly Onset[], steps: number, every: number | undefined, seed: number): number[] | undefined {
  if (!every) return undefined;
  const rng = createRng(deriveSeed(seed, 37));
  const count = Math.max(1, Math.floor(steps / (16 * every)));
  const strong = strongOnsets(ons.map((o) => o.at));
  const out: number[] = [];
  for (let k = 0; k < count; k++) {
    const from = (k * steps) / count;
    const to = ((k + 1) * steps) / count;
    // Not the first onset, and two onsets before the ending so the step back has room.
    const c = ons.map((_, i) => i).filter((i) => i > 0 && i < ons.length - 2 && ons[i].at >= from + (to - from) / 4 && ons[i].at < to - (to - from) / 4);
    const best = c.filter((i) => strong[i]);
    const use = best.length ? best : c;
    if (use.length) out.push(rng.pick(use));
  }
  return out.length ? out : undefined;
}

/** What a planned phrase is pitched against. */
export interface PlanInput {
  /** The song's scale, pitch classes. */
  scale: readonly number[];
  /** The key's tonic, pitch class (for the profile's pool); 0 when unknown. */
  tonic?: number;
  /** Pitch classes of the chord at a step of the phrase, root first. */
  chordAt: (step: number) => readonly number[];
}

/** The line's context from the knobs, the profile and the chords: what both planning and Lock's changes keep to. */
export function lineContext(k: LeadKnobs, profile: LeadProfile, input: PlanInput, start: number, bigAt?: readonly number[]): LineContext {
  const win = leadWindow(k.range, k.register);
  const tonic = input.tonic ?? 0;
  const pool = profile.pool?.map((p) => (((p + tonic) % 12) + 12) % 12).filter((p) => input.scale.includes(p));
  const aim = k.shape === "free" ? undefined : (x: number) => 0.15 + 0.7 * contour(k.shape, x, 0.5);
  return {
    scale: input.scale,
    pool: pool?.length ? pool : undefined,
    chordAt: input.chordAt,
    lo: win.lo,
    hi: win.hi,
    octave: profile.octave,
    leap: profile.leap,
    tension: k.tension,
    start: aim ? aim(0) : start,
    end: true,
    aim,
    ...(profile.bigLeapBars ? { bigAt: bigAt ?? [], bigLeaps: bigAt?.length ?? 0 } : {}),
  };
}

/**
 * Variation (spec 8.5): how much the end of a phrase differs from its start. Each note of the phrase's last bar (Drift:
 * its second half, whose notes are long; Phrase: its last quarter, B answering A) changes pitch with chance
 * `variation`, to a near pool note (the last note: another root, third or fifth), never to one that breaks a rule the
 * line kept. Phrase's A varied: the last note of its second quarter moves too, at any Variation above 0.
 */
export function vary(line: Line, k: Pick<LeadKnobs, "style" | "variation">, ctx: LineContext, seed: number): Line {
  if (k.variation <= 0 || line.notes.length === 0) return line;
  const rng = createRng(deriveSeed(seed, 34));
  const steps = line.steps;
  const from = k.style === "drift" ? steps / 2 : k.style === "phrase" ? steps - steps / 4 : Math.max(0, steps - 16);
  const pcs = ctx.pool?.length ? ctx.pool : ctx.scale;
  const pool = windowNotes([...pcs], ctx.lo, ctx.hi);
  const ending = (at: number) => windowNotes([...ctx.chordAt(at).slice(0, 3)].filter((p) => ctx.scale.includes(p)), ctx.lo, ctx.hi);
  let cur = line;
  const tryNote = (i: number, cands: number[]): void => {
    const before = lineBreaks(cur, ctx);
    for (const m of cands) {
      const next: Line = { steps, notes: cur.notes.map((n, j) => (j === i ? { ...n, midi: m } : n)) };
      if (noWorse(before, lineBreaks(next, ctx))) {
        cur = next;
        return;
      }
    }
  };
  const last = cur.notes.length - 1;
  const near = (i: number): number[] => {
    const m = cur.notes[i].midi;
    const c = i === last ? ending(cur.notes[i].at) : pool;
    // Nearest first, the direction drawn.
    const up = rng.next() < 0.5;
    return c.filter((x) => x !== m && Math.abs(x - m) <= 4).sort((a, b) => Math.abs(a - m) - Math.abs(b - m) || (up ? b - a : a - b));
  };
  if (k.style === "phrase") {
    const q = steps / 4;
    let a2 = -1;
    cur.notes.forEach((n, i) => {
      if (n.at >= q && n.at < 2 * q && i !== last) a2 = i;
    });
    if (a2 >= 0) tryNote(a2, near(a2));
  }
  for (let i = 0; i < cur.notes.length; i++) {
    const draw = rng.next();
    if (cur.notes[i].at < from || draw >= k.variation) continue;
    tryNote(i, near(i));
  }
  // F3 slice d: where no pitch could move (a pool whose only tone of the last bar's chord is the one played, as Deep
  // techno's on its flat-seven chord), the end differs by rhythm: the longest note there splits in two, same pitch.
  if (cur === line && rng.next() < k.variation) {
    let best = -1;
    cur.notes.forEach((n, i) => {
      if (n.at >= from && n.len >= 2 && (best < 0 || n.len > cur.notes[best].len)) best = i;
    });
    if (best >= 0) {
      const n = cur.notes[best];
      const h = Math.floor(n.len / 2);
      const next: Line = { steps, notes: [...cur.notes.slice(0, best), { ...n, len: h }, { ...n, at: n.at + h, len: n.len - h, accent: false }, ...cur.notes.slice(best + 1)] };
      if (noWorse(lineBreaks(cur, ctx), lineBreaks(next, ctx))) cur = next;
    }
  }
  return cur;
}

/**
 * One phrase of a planned style: the cell (drawn once per seed, whatever Busy says), Busy's thinning or filling, the
 * phrase's ending, the pitches, then Variation.
 */
export function planPhrase(k: LeadKnobs, profile: LeadProfile, input: PlanInput, seed: number): { line: Line; ctx: LineContext } {
  const steps = 16 * plannedBars(k, profile);
  const pickRng = createRng(deriveSeed(seed, 31));
  const style = profile.style;
  const fit = profile.cells.filter((x) => x.styles.includes(style));
  const c = fit.length ? pickRng.pick(fit) : GENERIC_CELLS[style][0];
  const start = 0.2 + 0.6 * pickRng.next();
  let ons = profile.chain && fit.length ? chainCells(fit, k.busy, steps, seed) : tileCell(busyCell(c, k.busy, createRng(deriveSeed(seed, 32))), cellSteps(c), steps);
  ons = endPhrase(ons, steps, profile.endRest);
  const plan = lineContext(k, profile, input, start, bigLeapAt(ons, steps, profile.bigLeapBars, seed));
  const midis = pitchLine(ons, steps, plan, createRng(deriveSeed(seed, 33)));
  const line: Line = { steps, notes: ons.map((o, i) => ({ ...o, midi: midis[i] })) };
  // The line keeps as many big leaps as it planned (a seed whose window has no room keeps none).
  const ctx = plan.bigLeaps === undefined ? plan : { ...plan, bigAt: undefined, bigLeaps: countBig(line) };
  return { line: vary(line, k, ctx, seed), ctx };
}

/** Moves of a sixth or an octave in a line. */
export function countBig(line: Line): number {
  let n = 0;
  for (let i = 1; i < line.notes.length; i++) if (BIG_LEAPS.includes(Math.abs(line.notes[i].midi - line.notes[i - 1].midi))) n++;
  return n;
}

/** Lock at a phrase's top (loop > 0): one thing changes when it lets the line change, else the line as it was. */
export function lockChange(line: Line, ctx: LineContext, lock: number, seed: number, loop: number, kinds?: readonly LineChange[]): Line {
  const rng = createRng(deriveSeed(seed, 5000 + loop));
  if (!mayChange(lock, rng)) return line;
  return changeOne(line, ctx, rng, kinds).line;
}

/** Strong onsets of a line, by step (spec 10.3). */
export function strongSteps(line: Line): Set<number> {
  const ats = line.notes.map((n) => n.at);
  const s = strongOnsets(ats);
  return new Set(ats.filter((_, i) => s[i]));
}

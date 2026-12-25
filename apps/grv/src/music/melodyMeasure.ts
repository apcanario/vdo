/**
 * The fourteen melody measures of MELODY-SPEC section 6, taken over one phrase of a lead. Pure: notes in, numbers out,
 * like leadMeasure.ts (whose five measures stay as they are). They say whether a line has a motif, a direction and a
 * release; they do not say it is good.
 *
 * Conventions shared by every measure:
 * - Notes at or past the phrase's end, or before its top, are ignored. One onset per sixteenth: where two notes start
 *   together the higher is kept (a lead is one voice).
 * - A **unit** is `unitSteps` sixteenths (16 times the unit's bars). Unit `u` covers `u * unitSteps` up to the next unit;
 *   the last unit may be shorter where the phrase is not a whole number of units (Ambient's chain).
 * - A **position** is an onset's place inside its unit (`at - u * unitSteps`).
 * - Heights are `scaleHeight` (scale steps). A **chord tone** is a pitch class of the chord sounding at the note's
 *   onset; `chordAt` gives the chord root first, then the third, then the fifth (as `buildChord`'s tones).
 * - **On the beat** means on a multiple of 4 sixteenths.
 *
 * - `motifRhythm`: for each unit after the first, the positions it shares with the first unit over the positions either
 *   has (only positions the shorter of the two can hold are compared). The mean over units that have any position. Null
 *   with one unit, or when no unit after the first has a position to compare.
 * - `motifShape`: for each unit after the first, over the positions both units have, leaving out each unit's first
 *   onset: the share where the move from the unit's previous note (up, down or level) is the first unit's move at that
 *   position. The mean over units that have a position to compare. Null where none has.
 * - `distinct`: distinct MIDI pitches.
 * - `direction`: mean height of the last third of the notes minus that of the first third (a third is `floor(n / 3)`
 *   notes), in scale steps, signed. Null with fewer than three notes.
 * - `peakAt`: where the highest note first sounds, its onset over the phrase's length (0 up to but not 1). Null with no note.
 * - `peakCount`: onsets on the highest pitch. 0 with no note.
 * - `nctShare`: share of onsets that are not chord tones. Null with no note.
 * - `nctResolved`: of the non-chord tones, the share whose next onset in the phrase is a chord tone of its own chord one
 *   scale step away (a height difference above 0 and at most 1), or is the same pitch and a chord tone of its own chord.
 *   A non-chord tone with no onset after it is not resolved. Null with no non-chord tone.
 * - `nctStrong`: of the non-chord tones, the share on the beat. Null with none.
 * - `density`: onsets per bar (the phrase's sixteenths over 16).
 * - `syncopation`: share of onsets off the beat with no onset on the next beat (the next multiple of 4; the phrase
 *   loops, so a beat at its end is its top). Null with no note.
 * - `endLong`: the last note's length over the median length of the others. Null with fewer than two notes.
 * - `endClosed`: 1 when the last note is the root of its chord, else 0. Null with no note.
 * - `cadencePair`: 1 when the last onset of the first half (before half the phrase's length) and the last onset of the
 *   phrase differ in pitch and the last is the root or third of its chord, else 0 (also 0 when the first half has no
 *   onset). Null with one unit or no note.
 */
import { scaleHeight, type MeasureContext, type MeasuredNote } from "./leadMeasure.ts";

export interface MelodyContext extends MeasureContext {
  /** The unit's length in sixteenths: 16 times the unit's bars (1 or 2), or a chain cell's length. */
  unitSteps: number;
}

export const MELODY_MEASURES = [
  "motifRhythm",
  "motifShape",
  "distinct",
  "direction",
  "peakAt",
  "peakCount",
  "nctShare",
  "nctResolved",
  "nctStrong",
  "density",
  "syncopation",
  "endLong",
  "endClosed",
  "cadencePair",
] as const;
export type MelodyMeasure = (typeof MELODY_MEASURES)[number];
export type MelodyMeasures = Record<MelodyMeasure, number | null>;

const pc = (p: number) => ((p % 12) + 12) % 12;

/** The phrase's onsets, in order, one per sixteenth (the higher where two start together). */
export function phraseNotes(notes: readonly MeasuredNote[], steps: number): MeasuredNote[] {
  const byAt = new Map<number, MeasuredNote>();
  for (const n of notes) {
    if (!(n.at >= 0 && n.at < steps)) continue;
    const at = Math.floor(n.at);
    const had = byAt.get(at);
    if (!had || n.midi > had.midi) byAt.set(at, { ...n, at });
  }
  return [...byAt.values()].sort((a, b) => a.at - b.at);
}

/** The notes of each unit, in order. */
function units(ns: readonly MeasuredNote[], steps: number, unit: number): MeasuredNote[][] {
  const count = Math.max(1, Math.ceil(steps / unit));
  const out: MeasuredNote[][] = Array.from({ length: count }, () => []);
  for (const n of ns) out[Math.min(count - 1, Math.floor(n.at / unit))].push(n);
  return out;
}

const mean = (xs: readonly number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

function median(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** The fourteen melody measures of one phrase. */
export function measureMelody(notes: readonly MeasuredNote[], ctx: MelodyContext): MelodyMeasures {
  const steps = Math.max(1, Math.round(ctx.steps));
  const unit = Math.max(1, Math.round(ctx.unitSteps));
  const ns = phraseNotes(notes, steps);
  const n = ns.length;
  const h = ns.map((x) => scaleHeight(x.midi, ctx.scale));
  const chord = (at: number) => ctx.chordAt(at).map(pc);
  const isTone = (x: MeasuredNote) => chord(x.at).includes(pc(x.midi));

  // Units, positions and moves.
  const us = units(ns, steps, unit);
  const unitLen = (u: number) => Math.min(unit, steps - u * unit);
  const posOf = (u: number) => new Map(us[u].map((x, i) => [x.at - u * unit, i] as const));
  const moveAt = (u: number, i: number) => Math.sign(us[u][i].midi - us[u][i - 1].midi);
  const first = posOf(0);
  const rhythms: number[] = [];
  const shapes: number[] = [];
  for (let u = 1; u < us.length; u++) {
    const len = Math.min(unitLen(0), unitLen(u));
    const here = posOf(u);
    const a = [...first.keys()].filter((p) => p < len);
    const b = [...here.keys()].filter((p) => p < len);
    const union = new Set([...a, ...b]);
    const both = a.filter((p) => here.has(p));
    if (union.size) rhythms.push(both.length / union.size);
    const cmp = both.filter((p) => first.get(p)! > 0 && here.get(p)! > 0);
    if (cmp.length) shapes.push(cmp.filter((p) => moveAt(0, first.get(p)!) === moveAt(u, here.get(p)!)).length / cmp.length);
  }

  // Direction.
  const third = Math.floor(n / 3);
  const direction = third === 0 ? null : mean(h.slice(n - third))! - mean(h.slice(0, third))!;

  // Peak.
  const top = n ? Math.max(...ns.map((x) => x.midi)) : null;
  const peakAt = top === null ? null : ns.find((x) => x.midi === top)!.at / steps;
  const peakCount = top === null ? 0 : ns.filter((x) => x.midi === top).length;

  // Non-chord tones.
  const ncts = ns.map((x, i) => (isTone(x) ? -1 : i)).filter((i) => i >= 0);
  const resolved = ncts.filter((i) => {
    if (i + 1 >= n) return false;
    const next = ns[i + 1];
    if (!isTone(next)) return false;
    const d = Math.abs(h[i + 1] - h[i]);
    return next.midi === ns[i].midi || (d > 0 && d <= 1);
  }).length;
  const strongNct = ncts.filter((i) => ns[i].at % 4 === 0).length;

  // Syncopation.
  const ats = new Set(ns.map((x) => x.at));
  const synco = ns.filter((x) => x.at % 4 !== 0 && !ats.has((Math.ceil(x.at / 4) * 4) % steps)).length;

  // Ending.
  const last = n ? ns[n - 1] : null;
  const endLong = n < 2 ? null : last!.len / median(ns.slice(0, -1).map((x) => x.len));
  const endClosed = last === null ? null : pc(last.midi) === chord(last.at)[0] ? 1 : 0;
  let cadencePair: number | null = null;
  if (last !== null && us.length >= 2) {
    const firstHalf = ns.filter((x) => x.at < steps / 2);
    const open = firstHalf[firstHalf.length - 1];
    const c = chord(last.at);
    cadencePair = open !== undefined && open.midi !== last.midi && (pc(last.midi) === c[0] || pc(last.midi) === c[1]) ? 1 : 0;
  }

  return {
    motifRhythm: mean(rhythms),
    motifShape: mean(shapes),
    distinct: new Set(ns.map((x) => x.midi)).size,
    direction,
    peakAt,
    peakCount,
    nctShare: n ? ncts.length / n : null,
    nctResolved: ncts.length ? resolved / ncts.length : null,
    nctStrong: ncts.length ? strongNct / ncts.length : null,
    density: n / (steps / 16),
    syncopation: n ? synco / n : null,
    endLong,
    endClosed,
    cadencePair,
  };
}

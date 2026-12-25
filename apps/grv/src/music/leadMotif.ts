/**
 * Lead version 4 (docs/MELODY-SPEC.md): the motif and its realisation (row M2, sections 4.1 to 4.3); the moves, forms,
 * contour, endings and `planMotifPhrase` (row M3, 4.4 to 4.7, 3.1). A motif is the cell's first unit given a pitch
 * shape, stored as offsets and roles, never as notes; `realizeUnit` restates it on the chords under a unit, at an
 * anchor pitch. A lead plays it at lead version 4 (leadStyles.ts, row M4); Lock is in leadMotifLock.ts. Pure and seeded: every draw comes from random.ts, streams 41 to 49 (version
 * 3's fallback keeps its own). No audio dependency.
 */
import { MELODY_MOVES, type CellDef, type MelodyDef, type MelodyMove } from "./data.ts";
import type { LeadShape } from "./lead.ts";
import { BACK_MAX, BIG_LEAPS, busyCell, noWorse, cellSteps, contour, LEAP_OVER, MAX_LEAP, OCTAVE, lineBreaks, strongOnsets, tileCell, windowNotes, type LeadKnobs, type Line, type LineContext, type LineNote, type Onset } from "./leadKit.ts";
import { countBig, GENERIC_CELLS, lineContext, planPhrase, plannedBars, type LeadProfile, type PlanInput, type PlannedStyle } from "./leadPlanned.ts";
import { createRng, deriveSeed, type Rng } from "./random.ts";

/**
 * Version 4's seed streams (MELODY-SPEC 3.1): 41 to 49, none shared with versions 1 to 3 (which use up to 37 and
 * 5000 plus the loop). M2 draws from `cell` and `motif`; M3 from `moves`, `form` and `contour`; N1 from `realize`
 * (Roll's sequence on a chord change); the rest are reserved. Version 4's Lock draws from 6000 plus the loop (MELODY-SPEC 3.1, leadMotifLock.ts), not from `lock`.
 */
export const MOTIF_STREAMS = { cell: 41, motif: 42, moves: 43, form: 44, contour: 45, cadence: 46, realize: 47, fallback: 48, lock: 49 } as const;

/** How many times a motif is drawn before the fallback shape (4.2 step 6). */
export const MOTIF_DRAWS = 8;
/** The fallback motif's offsets, repeated over its onsets (4.2 step 6). */
export const FALLBACK_SHAPE: readonly number[] = [0, 1, 0];
/** An accented figure only above this Tension (4.2 step 5). */
export const ACCENTED_ABOVE = 0.66;
/** How many times a unit that breaks the leap rule is realised again one rung nearer the note before (4.3). */
export const REALIZE_TRIES = 2;
// With no note before (a song's first unit) the redo moves the anchor one rung down, then one rung up: with the anchor
// itself, all three rungs of a triad, which `triadFeasible` counts on.

/** What a motif note is: a chord tone on a rung, or a figure whose pitch comes from the tone after it. */
export type FigureRole = "passing" | "neighbour" | "anticipation" | "appoggiatura";
export type MotifRole = "tone" | FigureRole;

/**
 * One note of a motif: rhythm, role and offset. No MIDI note. `offset`: for a tone or an appoggiatura, whole ladder
 * rungs from the unit's anchor; for a neighbour, its side on the stair (+1 above, -1 below); 0 for a passing tone and
 * an anticipation, which take their pitch from the tones on either side.
 */
export interface MotifNote {
  at: number;
  len: number;
  accent: boolean;
  role: MotifRole;
  offset: number;
}

/** A motif: its unit's length in sixteenths, its notes, how many draws it took and whether it is the fallback shape. */
export interface Motif {
  steps: number;
  notes: MotifNote[];
  draws: number;
  fallback: boolean;
  /** E of 4.2 step 4: the accepted draw's eligible links (absent on the fixed shape and on hand-made motifs). */
  eligible?: number;
  /** Step 6's count (4.2): distinct pitches with every eligible link free, what the floor `pitches[0]` is judged on. */
  pitches?: number;
  /** The `reach` the motif was drawn with where 4.2 step 6 widened it (one rung over the profile's); absent otherwise. */
  reach?: number;
  /** The Shape a Hook motif was drawn under (4.6, `hookNet`, `hookShapeOk`); absent where it was drawn with the lean. */
  hook?: LeadShape;
  /** E of Drift's held tone (`suspendMotif`): the tones that could be held; absent on a motif not passed through it. */
  held?: number;
}

export { GENERIC_MELODY } from "./melodyGeneric.ts";
import { GENERIC_MELODY } from "./melodyGeneric.ts";

const pc = (m: number): number => ((m % 12) + 12) % 12;

type Window = Pick<LineContext, "scale" | "pool" | "lo" | "hi">;

function poolPcs(ctx: Window): number[] {
  const scale = [...ctx.scale];
  const pool = ctx.pool?.length ? ctx.pool.filter((p) => scale.includes(p)) : scale;
  return pool.length ? pool : scale;
}

/** The stair (4.1): the pool's notes in the window, low to high. A stair step is spec 10.3's step. */
export function stair(ctx: Window): number[] {
  return windowNotes(poolPcs(ctx), ctx.lo, ctx.hi);
}

/**
 * The ladder (4.1) of a chord: the notes in the window that are tones of the chord and in the pool (the scale where
 * there is no pool), low to high; the pool's notes where that is empty.
 */
export function ladder(chord: readonly number[], ctx: Window): number[] {
  const pool = poolPcs(ctx);
  const tones = chord.map(pc).filter((p) => pool.includes(p));
  const out: number[] = [];
  if (tones.length) for (let m = ctx.lo; m <= ctx.hi; m++) if (tones.includes(pc(m))) out.push(m);
  return out.length ? out : stair(ctx);
}

/** The index of the note of `notes` nearest `to`, ties down. */
function nearestIndex(notes: readonly number[], to: number): number {
  let best = 0;
  for (let i = 1; i < notes.length; i++) if (Math.abs(notes[i] - to) < Math.abs(notes[best] - to)) best = i;
  return best;
}

// ---- 4.2: the motif -------------------------------------------------------------------------------------------------

/** The cell a version 4 phrase builds its motif from: one of `cells`, drawn from stream 41. */
export function motifCell<T>(cells: readonly T[], seed: number): T {
  return createRng(deriveSeed(seed, MOTIF_STREAMS.cell)).pick(cells);
}

/** The generator `drawMotif` takes for a seed: stream 42. */
export function motifRng(seed: number): Rng {
  return createRng(deriveSeed(seed, MOTIF_STREAMS.motif));
}

/** The unit's length in sixteenths: `motifBars` bars, or the cell's own length. */
export function unitSteps(cell: Pick<CellDef, "beats">, melody: Pick<MelodyDef, "motifBars">): number {
  return melody.motifBars ? melody.motifBars * 16 : cellSteps(cell);
}

const sign = Math.sign;

/** The offsets of a motif's tones, in order (figures left out). */
export function toneOffsets(notes: readonly MotifNote[]): number[] {
  return notes.filter((n) => n.role === "tone").map((n) => n.offset);
}

/** Distinct pitches a motif holds, as 4.2 step 6 counts them: its distinct tone offsets plus its figures. */
export function motifPitches(notes: readonly MotifNote[]): number {
  return new Set(toneOffsets(notes)).size + notes.filter((n) => n.role !== "tone").length;
}

/** Whether a run of tone offsets keeps 4.2 step 3's rules (the `net` rule only when `whole`). */
export function walkOk(t: readonly number[], reach: number, net: readonly number[], whole: boolean): boolean {
  if (t[0] !== 0) return false;
  for (let i = 0; i < t.length; i++) {
    if (Math.abs(t[i]) > reach) return false;
    if (i >= 2 && t[i] === t[i - 1] && t[i - 1] === t[i - 2]) return false;
    if (i >= 2 && Math.abs(t[i - 1] - t[i - 2]) >= 2 && sign(t[i] - t[i - 1]) !== -sign(t[i - 1] - t[i - 2])) return false;
  }
  if (!whole) return true;
  if (t.length >= 2 && t.every((x) => x === t[0])) return false;
  return net.includes(t[t.length - 1] - t[0]);
}

/**
 * Whether a run of tone offsets can keep spec 10.3's leap rule on a triad ladder from at least one of its three rungs
 * (MELODY-SPEC 4.3; row M2 review S2): on a triad one rung in three is a fourth, a leap (over LEAP_OVER) after which
 * the next move steps back; two rungs are a fifth from the root and wider than a fifth elsewhere. A motif that passes
 * is realised without a plain restatement on one chord, because the redo of 4.3 reaches all three rungs.
 */
export function triadFeasible(t: readonly number[]): boolean {
  for (let phase = 0; phase < 3; phase++) {
    let pending = 0;
    let ok = true;
    for (let i = 1; i < t.length && ok; i++) {
      const d = t[i] - t[i - 1];
      const p = (((phase + t[i - 1]) % 3) + 3) % 3;
      const wide = Math.abs(d) > 2 || (d === 2 && p !== 0) || (d === -2 && p !== 2);
      const leap = Math.abs(d) === 2 || (d === 1 && p === 2) || (d === -1 && p === 0);
      if (wide) ok = false;
      else if (pending) {
        if (sign(d) !== pending || Math.abs(d) !== 1) ok = false;
        pending = 0;
      } else if (leap) pending = -sign(d);
    }
    if (ok) return true;
  }
  return false;
}

/** How much a rung one away from the lean's target weighs less than the target (4.6: the walk leans toward the contour). */
export const LEAN_WEIGHT = 3;

/**
 * The lean's targets (4.6, last bullet): for each of `n` onsets, the rung offset the contour asks for, measured from the
 * motif's first onset (which stays 0), scaled to `reach` and clamped to it. Flat asks for 0 throughout.
 */
export function leanTargets(shape: LeadShape, n: number, reach: number): number[] {
  const s = shape === "free" ? "arch" : shape;
  const c0 = contour(s, 0, 0.5);
  return Array.from({ length: n }, (_, i) => Math.max(-reach, Math.min(reach, Math.round(2 * reach * (contour(s, n > 1 ? i / (n - 1) : 0.5, 0.5) - c0)))));
}

/**
 * Shape in a Hook (MELODY-SPEC 4.6, V1; built in W3's fix): the net moves a Hook motif may take under `shape`. Rise
 * the profile's positive nets (else +1), Fall its negative ones (else -1), Flat, Arch and Valley 0, Zigzag and Free the
 * profile's own `net` (Free leans toward the profile's drawn contour, as before).
 */
export function hookNet(shape: LeadShape, net: readonly number[]): number[] {
  if (shape === "rise") return net.some((x) => x > 0) ? net.filter((x) => x > 0) : [1];
  if (shape === "fall") return net.some((x) => x < 0) ? net.filter((x) => x < 0) : [-1];
  if (shape === "flat" || shape === "arch" || shape === "valley") return [0];
  return [...net];
}

/**
 * Whether a run of tone offsets keeps Shape's rule in a Hook (4.6): Zigzag alternates every move (none 0); Arch and
 * Valley put the highest (lowest) tone in the middle, never on the first or last, with a net of 0 (the net itself is
 * `hookNet`'s). `whole` judges the run as the motif's every tone; else only what a prefix can already break.
 */
export function hookShapeOk(t: readonly number[], shape: LeadShape, whole: boolean): boolean {
  const n = t.length;
  if (shape === "zigzag") {
    for (let i = 1; i < n; i++) {
      const d = t[i] - t[i - 1];
      if (d === 0 || (i >= 2 && sign(d) !== -sign(t[i - 1] - t[i - 2]))) return false;
    }
    return true;
  }
  if (!whole || (shape !== "arch" && shape !== "valley")) return true;
  if (n < 3) return false;
  const s = shape === "arch" ? 1 : -1;
  const top = Math.max(...t.map((x) => s * x));
  return s * t[0] < top && s * t[n - 1] < top;
}

/** How much more a rung not yet used weighs in the walk, so a motif reaches its pitches. */
const UNUSED_WEIGHT = 4;

/** Move weights of the walk: steps of one rung most likely, wider ones rare (two rungs over a triad is a fifth from the root only). */
const MOVE_WEIGHT = (d: number): number => [1, 3, 0.25, 0.03, 0.01][Math.min(4, Math.abs(d))];

function weighted<T>(cands: readonly T[], w: (c: T) => number, rng: Rng): T {
  const total = cands.reduce((s, c) => s + w(c), 0);
  let r = rng.next() * total;
  for (const c of cands) if ((r -= w(c)) < 0) return c;
  return cands[cands.length - 1];
}

/**
 * The kinds a free link may take (MELODY-SPEC 4.2 step 4, as V1 rewrote it), by what stands either side of it: the
 * note before it (rung `a`, never free) and the tone after it (rung `b`). Equal: a neighbour; different: passing (one
 * stair step short of the tone after, so where they are further apart than a third it is an approach note left by
 * step); before an onset where the chord may change (a half bar), an anticipation may be drawn instead. The profile's
 * `figures` weights choose among them; a weight of 0 forbids a kind (`linkKind`).
 */
export function figureRoles(nextAt: number, a: number, b: number): Exclude<FigureRole, "appoggiatura">[] {
  const out: Exclude<FigureRole, "appoggiatura">[] = [a === b ? "neighbour" : "passing"];
  if (nextAt % 8 === 0) out.push("anticipation");
  return out;
}

/**
 * How many of a unit's `e` eligible links go free (4.2 step 4): round(Tension x tension x E), clamped to 0 .. E, and at
 * least 1 where Tension x tension is 0.15 or more and E is 1 or more. `mult` is the profile's `tension` (default 1).
 */
export function freeLinks(tension: number, mult: number, e: number): number {
  const x = Math.max(0, tension) * Math.max(0, mult);
  if (e <= 0) return 0;
  return Math.max(x >= FREE_AT_LEAST ? 1 : 0, Math.min(e, Math.round(x * e)));
}
/** Tension x tension at or above which a unit with an eligible link frees at least one (4.2 step 4). */
export const FREE_AT_LEAST = 0.15;

/**
 * The pillars of a unit of `n` onsets (4.2 step 2): its first onset and, where it holds three or more, its last. Every
 * other onset is a link.
 */
export const isPillar = (i: number, n: number): boolean => i === 0 || (n >= 3 && i === n - 1);

/** One draw of 4.2 steps 3 to 5 over the unit's onsets; null when it breaks a rule. */
function drawOnce(ons: readonly Onset[], strong: readonly boolean[], tension: number, melody: MelodyDef, rng: Rng, lean?: LeadShape, chordFloor?: number, out?: { eligible: number; pitches?: number }, hook?: LeadShape): MotifNote[] | null {
  const n = ons.length;
  const reach = Math.max(0, Math.floor(melody.reach ?? 2));
  const net = hook ? hookNet(hook, melody.net ?? [-1, 0, 1]) : (melody.net ?? [-1, 0, 1]);
  // Step 3: the shape, a seeded walk over every onset (figures are placed on it after).
  // A dead end steps back one onset and draws it again, at most 2n times a draw.
  const o: number[] = [0];
  const tried: number[][] = [[]];
  // Shape's lean (4.6): each onset's target offset, the contour from the motif's first onset, over `reach` rungs.
  const aim = lean ? leanTargets(lean, n, reach) : null;
  let backs = 0;
  while (o.length < n) {
    const i = o.length;
    const last = i === n - 1;
    const moved = o.some((x) => x !== 0);
    const cands: number[] = [];
    for (let c = -reach; c <= reach; c++) {
      const t = [...o, c];
      if (tried[i]?.includes(c)) continue;
      if (!walkOk(t, reach, net, false) || !triadFeasible(t)) continue;
      if (hook && !hookShapeOk(t, hook, last)) continue;
      if (last && !net.includes(c)) continue;
      if (last && !moved && c === 0) continue;
      cands.push(c);
    }
    if (!cands.length) {
      if (i === 1 || ++backs > 2 * n) return null;
      tried.length = i;
      (tried[i - 1] ??= []).push(o.pop() as number);
      continue;
    }
    // A rung not yet used weighs more (UNUSED_WEIGHT), so the motif reaches its pitches without wide moves.
    const c = weighted(cands, (c) => MOVE_WEIGHT(c - o[i - 1]) * (o.includes(c) ? 1 : UNUSED_WEIGHT) * (aim ? LEAN_WEIGHT ** -Math.abs(c - aim[i]) : 1), rng);
    o.push(c);
    tried[i + 1] = [];
  }
  const notes: MotifNote[] = ons.map((x, i) => ({ at: x.at, len: x.len, accent: x.accent, role: "tone", offset: o[i] }));
  const ok = (): boolean => walkOk(toneOffsets(notes), reach, net, true) && triadFeasible(toneOffsets(notes)) && (!hook || hookShapeOk(toneOffsets(notes), hook, true));
  if (!ok()) return null;
  const t = Math.max(0, Math.min(1, tension));
  // Step 4 (V1): free links as a count. A link (not a pillar) is eligible when an onset follows it in the unit (a tone:
  // no two free links stand side by side, so the link before a free one is never free), a kind fits with a weight
  // above 0 and the motif keeps step 3's rules with it freed. Off-beat links are taken first, in a seeded order; a
  // link on a strong onset (spec 10.3's measure: on a beat, or first or last in its bar) only while the unit's strong
  // onsets on chord tones stay at or above `chordFloor`, the low end of the profile's kept `chordTones` band. A link
  // also fits only while the motif stays within `pitches[1]`, so Tension frees links of the motif the seed drew and
  // does not push it into a redraw (W2 slice a; step 6 is slice b's). E is the
  // number found, round(Tension x tension x E) of them (clamped, at least 1 from 0.15) stay free, the first in that
  // order; every draw is made whatever Tension is, so Tension changes only how many go free.
  const sCount = strong.filter(Boolean).length;
  const strongFree = chordFloor === undefined ? Infinity : Math.floor(sCount * (1 - chordFloor) + 1e-9);
  const links = ons.map((_, i) => i).filter((i) => !isPillar(i, n) && i + 1 < n);
  const order = [...shuffled(links.filter((i) => !strong[i]), rng), ...shuffled(links.filter((i) => strong[i]), rng)];
  const chosen: number[] = [];
  const kept: MotifNote[] = [];
  let onStrong = 0;
  for (const i of order) {
    if (chosen.some((c) => Math.abs(c - i) === 1)) continue;
    if (strong[i] && onStrong >= strongFree) continue;
    const kinds = figureRoles(ons[i + 1].at, o[i - 1], o[i + 1]).filter((r) => melody.figures[r] > 0);
    if (!kinds.length) continue;
    const role: FigureRole = weighted(kinds, (r) => melody.figures[r], rng);
    const side = rng.next() < 0.5 ? -1 : 1;
    const keep = notes[i];
    notes[i] = { ...keep, role, offset: role === "neighbour" ? side : 0 };
    if (!ok() || motifPitches(notes) > melody.pitches[1]) {
      notes[i] = keep;
      continue;
    }
    chosen.push(i);
    kept.push(keep);
    if (strong[i]) onStrong++;
  }
  const free = freeLinks(t, melody.tension ?? 1, chosen.length);
  if (out) {
    out.eligible = chosen.length;
    // Step 6's count, read on the motif with every eligible link free (what Tension 1 frees), so Tension 0 does not
    // send a motif whose links would reach the floor into a redraw (W2 slice b).
    out.pitches = motifPitches(notes);
  }
  for (let k = chosen.length - 1; k >= free; k--) notes[chosen[k]] = kept[k];
  let strongLeft = strongFree - chosen.slice(0, free).filter((i) => strong[i]).length;
  // Step 5: one structural onset, not the first or last, may become an appoggiatura; the next onset takes its rung.
  if (melody.accented && t > ACCENTED_ABOVE && rng.next() < t) {
    const cands: number[] = [];
    // As before; with V1's cap on beats, only while a strong onset off the chord is left under `chordFloor`.
    // The tone after it takes its rung, so it must be a tone: a free link there stays free (W2).
    if (strongLeft > 0) for (let s = 1; s < n - 1; s++) if (strong[s] && notes[s].role === "tone" && notes[s - 1].role === "tone" && notes[s + 1].role === "tone") cands.push(s);
    const start = cands.length ? rng.int(cands.length) : 0;
    for (let k = 0; k < cands.length; k++) {
      const s = cands[(start + k) % cands.length];
      const keep = [notes[s], notes[s + 1]];
      notes[s] = { ...notes[s], role: "appoggiatura" };
      notes[s + 1] = { ...notes[s + 1], role: "tone", offset: notes[s].offset };
      if (ok() && motifPitches(notes) <= melody.pitches[1]) {
        strongLeft--;
        break;
      }
      [notes[s], notes[s + 1]] = keep;
    }
  }
  return notes;
}

/**
 * The unit's onsets (4.2 steps 1 and 2): the cell after `busyCell`, laid over the unit. Where Busy leaves fewer than
 * two, the cell's last onset is kept as well, and a single onset left is split in two (as Busy fills), so the motif
 * has the two structural onsets step 2 asks for.
 */
export function motifOnsets(cell: Pick<CellDef, "beats" | "onsets">, busy: number, melody: Pick<MelodyDef, "motifBars">, rng: Rng): Onset[] {
  const steps = unitSteps(cell, melody);
  let thin = busyCell(cell, busy, rng);
  const last = cell.onsets[cell.onsets.length - 1];
  if (thin.length < 2 && last && !thin.some((o) => o.at === last.at)) thin = [...thin, { at: last.at, len: last.len, accent: !!last.accent }];
  if (thin.length === 1 && thin[0].len >= 2) {
    // Row N1 slice c (C51, Drift Busy): under Busy 0.5 the first note holds longer, up to three quarters at Busy 0, so
    // a thinned cell is not the two notes Busy 1's fill gives (at 0.5 and above, the half, as before).
    const b = Math.max(0, Math.min(0.5, busy));
    const h = Math.max(1, Math.min(thin[0].len - 1, Math.floor(thin[0].len * (0.75 - b / 2))));
    thin = [{ ...thin[0], len: h }, { at: thin[0].at + h, len: thin[0].len - h, accent: false }];
  }
  return tileCell(thin, cellSteps(cell), steps);
}

let shapeFallbacks = 0;
/**
 * How many motifs were set to FALLBACK_SHAPE (4.2 step 6) since the last reset: the fixed shape, which plays as a
 * motif and so was not counted by `motifFallbacks` (row W1). Module state, a counter only: `drawMotif` returns the
 * same motif whether it is read or not.
 */
export function motifShapeFallbacks(): number {
  return shapeFallbacks;
}
export function resetMotifShapeFallbacks(): void {
  shapeFallbacks = 0;
}

/**
 * The motif (MELODY-SPEC 4.2 as V1 rewrote it): the unit's onsets (`motifOnsets`); pillars and links, every onset a
 * tone on a seeded walk of rungs; then round(Tension x tension x E) of the E eligible links free (a figure that takes
 * its pitch from the tone after it), off-beat first, beats capped by `chordFloor` (the kept `chordTones` band's low
 * end); none at Tension 0; above Tension 0.66, where the profile allows, one appoggiatura, as before. Drawn again while it holds fewer than `pitches[0]` or more than `pitches[1]`
 * pitches (cap MOTIF_DRAWS), then set to FALLBACK_SHAPE (counted, `motifShapeFallbacks`). `draws` counts the draws made. Every draw comes from `rng`.
 */
export function drawMotif(cell: Pick<CellDef, "beats" | "onsets">, knobs: Pick<LeadKnobs, "busy" | "tension">, melody: MelodyDef, rng: Rng, lean?: LeadShape, chordFloor?: number, hook?: LeadShape): Motif {
  const steps = unitSteps(cell, melody);
  const ons = motifOnsets(cell, knobs.busy, melody, rng);
  const strong = strongOnsets(ons.map((x) => x.at));
  if (strong.length) strong[0] = strong[strong.length - 1] = true;
  // Step 6 (V1): `pitches[0]` is read as no more than the unit's onsets; MOTIF_DRAWS draws, then MOTIF_DRAWS more with
  // `reach` one rung wider (the motif carries it, so its moves keep the walk it was drawn on), then the fixed shape.
  const least = Math.min(melody.pitches[0], ons.length);
  const reach = Math.max(0, Math.floor(melody.reach ?? 2));
  let draws = 0;
  // Shape in a Hook (4.6, W3 fix): the draws are made under Shape's net and contour first; where none keeps them (a
  // motif of two tones has no Arch, Valley or Flat), the same draws are made with the lean toward the contour, as before.
  for (const shaped of hook ? [hook, undefined] : [undefined])
  for (const wide of [0, 1]) {
    const mel = wide ? { ...melody, reach: reach + 1 } : melody;
    for (let k = 0; k < MOTIF_DRAWS; k++) {
      draws++;
      const e: { eligible: number; pitches?: number } = { eligible: 0 };
      const notes = drawOnce(ons, strong, knobs.tension, mel, rng, shaped ? undefined : (lean ?? hook), chordFloor, e, shaped);
      const p = notes ? motifPitches(notes) : 0;
      if (notes && (e.pitches ?? p) >= least && p <= melody.pitches[1]) return { steps, notes, draws, fallback: false, eligible: e.eligible, pitches: e.pitches ?? p, ...(wide ? { reach: reach + 1 } : {}), ...(shaped ? { hook: shaped } : {}) };
    }
  }
  shapeFallbacks++;
  return {
    steps,
    notes: ons.map((x, i) => ({ at: x.at, len: x.len, accent: x.accent, role: "tone", offset: FALLBACK_SHAPE[i % FALLBACK_SHAPE.length] })),
    draws,
    fallback: true,
  };
}

/**
 * Drift's figure (MELODY-SPEC 4.5, Drift: "its figures are the held-over tone that steps down"; section 5, Dub techno
 * and Ambient: the held tone over a chord change), counted as 4.2 step 4 counts free links (W2 slice b; was a chance
 * `figures.anticipation` x Tension, at most one per unit). A tone after the first, two sixteenths or longer, that starts
 * on or sounds over a bar line (where the chord changes; else, since row N1 slice c, the half bar it sounds over; else,
 * since W3 slice b (4.5, V2), a tone of four sixteenths or more, split at its middle; the unit's last note among them,
 * and the phrase's last onset never held: `endNotes` joins a held tone there back into one) is eligible where splitting it after that line keeps `motifOk`
 * and the profile's `pitches[1]`: two notes, the first one stair step above the second (realised as `appoggiatura`,
 * 4.3), held over the change, the second the tone, so the line steps down by step onto the new chord's tone. Of the E
 * eligible tones, `freeLinks(Tension, tension, E)` are split, in a seeded order drawn whatever Tension is. With
 * `figures.anticipation` 0 none is eligible. Every draw from `rng`.
 */
export function suspendMotif(motif: Motif, tension: number, melody: MelodyDef, rng: Rng): Motif {
  const t = Math.max(0, Math.min(1, tension));
  const split = (ns: readonly MotifNote[], i: number): MotifNote[] | null => {
    const n = ns[i];
    if (n.role !== "tone" || n.len < 2) return null;
    const end = n.at + n.len;
    const line = Math.ceil(n.at / 16) * 16;
    const half = Math.floor(n.at / 8) * 8 + 8;
    // W3 slice b (4.5, V2): any tone after the unit's first, its last among them. Over a bar line, else over a half
    // bar, it is split after that line; over neither, a tone of four sixteenths or more is split at its middle.
    const bar = line < end ? line : half < end ? half : n.len >= 4 ? n.at : end;
    if (bar >= end || (bar === n.at && n.len < 4 && line !== n.at)) return null;
    const h = bar === n.at ? Math.floor(n.len / 2) : bar - n.at + Math.floor((end - bar) / 2);
    // The tone it steps down onto lasts two sixteenths or more (W2 slice b: with the count, a one-sixteenth tone after
    // the held one raised Drift's owed steps back into the closed ending 8 to 14 and left a Lock 0 seed unchangeable).
    if (n.len - h < 2) return null;
    return [...ns.slice(0, i), { ...n, len: h, role: "appoggiatura" as const }, { ...n, at: n.at + h, len: n.len - h, accent: false }, ...ns.slice(i + 1)];
  };
  const fits = (notes: MotifNote[] | null): notes is MotifNote[] => !!notes && motifOk({ ...motif, notes }, melody) && motifPitches(notes) <= melody.pitches[1];
  const ns = motif.notes;
  const cands = melody.figures.anticipation > 0 ? ns.map((_, i) => i).filter((i) => i >= 1 && fits(split(ns, i))) : [];
  const order = shuffled(cands, rng);
  const n = freeLinks(t, melody.tension ?? 1, order.length);
  // Split from the last onset back, so earlier indices stay put; one that no longer fits beside the others is skipped.
  let notes = [...ns];
  for (const i of order.slice(0, n).sort((x, y) => y - x)) {
    const next = split(notes, i);
    if (fits(next)) notes = next;
  }
  return { ...motif, notes: notes.length === ns.length ? motif.notes : notes, held: order.length };
}

// ---- 4.3: realising a unit ------------------------------------------------------------------------------------------

/** A realised note: a line note and the motif role it came from. */
export interface RealizedNote extends LineNote {
  role: MotifRole;
}

/**
 * A realised unit. `anchor`: the anchor pitch used. `tries`: how many times it was realised again one rung nearer the
 * note before. `plain`: 0 the motif as drawn; 1 a plain restatement (tones only, each move one rung in the motif's
 * direction, turning back after a leap). `breaks`: the leap rule's breaks (`wide` plus `back`) left in the notes
 * returned, 0 unless even the plain restatement could not keep it: a counted failure for the phrase's fallback (M3).
 */
export interface RealizedUnit {
  notes: RealizedNote[];
  anchor: number;
  tries: number;
  plain: 0 | 1;
  breaks: number;
}

const sameChord = (a: readonly number[], b: readonly number[]): boolean => {
  const x = [...new Set(a.map(pc))].sort((p, q) => p - q);
  const y = [...new Set(b.map(pc))].sort((p, q) => p - q);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

function place(notes: readonly MotifNote[], anchor: number, chordAt: (step: number) => readonly number[], ctx: Window): RealizedNote[] {
  const st = stair(ctx);
  const out: RealizedNote[] = notes.map((n) => {
    if (n.role !== "tone") return { at: n.at, len: n.len, accent: n.accent, role: n.role, midi: 0 };
    const l = ladder(chordAt(n.at), ctx);
    const i = Math.max(0, Math.min(l.length - 1, nearestIndex(l, anchor) + n.offset));
    return { at: n.at, len: n.len, accent: n.accent, role: n.role, midi: l[i] };
  });
  const step = (b: number, d: number): number => {
    const j = st.indexOf(b);
    return st[j + d] ?? st[j - d] ?? b;
  };
  const scale = [...ctx.scale].map(pc).sort((x, y) => x - y);
  const height = (m: number): number => Math.floor(m / 12) * scale.length + scale.filter((p) => p < pc(m)).length;
  const scaleSteps = (x: number, y: number): number => Math.abs(height(x) - height(y));
  // A figure is heard as one where it is no tone of the chord sounding and one scale step from the tone it resolves to.
  const heard = (m: number, b: number, at: number): boolean => m !== b && scaleSteps(m, b) === 1 && !chordAt(at).map(pc).includes(pc(m));
  out.forEach((n, i) => {
    if (n.role === "tone") return;
    const next = out[i + 1];
    const b = next?.midi ?? out[i - 1]?.midi ?? anchor;
    // An appoggiatura sits one stair step above the tone it resolves to (the next onset, which takes its rung).
    if (n.role === "appoggiatura") n.midi = step(b, 1);
    else if (n.role === "anticipation") {
      // An anticipation only before a tone on a new chord (4.2 step 4); before the same chord it is a neighbour.
      if (next && sameChord(chordAt(n.at), chordAt(next.at))) {
        n.role = "neighbour";
        n.midi = step(b, 1);
      } else n.midi = b;
    } else if (n.role === "neighbour") {
      // Row N1 slice c (C52a): the drawn side, unless it is a tone of the chord sounding (no figure is heard) or more
      // than one scale step from the tone it resolves to (a pentatonic stair) and the other side is neither.
      const d = notes[i].offset >= 0 ? 1 : -1;
      n.midi = step(b, d);
      const other = step(b, -d);
      if (!heard(n.midi, b, n.at) && heard(other, b, n.at)) n.midi = other;
    } else {
      // Passing: the stair note before the tone, on the side of the tone before. Where the two tones are one stair step
      // apart (or the same pitch) there is no note between: the figure is a neighbour of the tone after it.
      const a = out[i - 1].midi;
      const d = sign(b - a) || 1;
      const near = step(b, -d);
      if (near === a || a === b) {
        n.role = "neighbour";
        n.midi = a === b ? near : step(b, d);
      } else n.midi = near;
    }
    // Row N1 slice c: a figure off the chord and more than one scale step from the tone after it (a pentatonic stair)
    // would not resolve (4.3, nctResolved); it sounds that tone early instead, a tone (an anticipation where the chord
    // changes under it). One on a tone of its chord is no non-chord tone and stays.
    if (n.role !== "appoggiatura" && n.midi !== b && scaleSteps(n.midi, b) !== 1 && !chordAt(n.at).map(pc).includes(pc(n.midi))) {
      n.role = "tone";
      n.midi = b;
    }
  });
  return out;
}

/** The unit's breaks of the leap rule (lineBreaks' `wide` plus `back`), counted from the note before when given. */
function leapBreaks(notes: readonly LineNote[], chordAt: (step: number) => readonly number[], ctx: LineContext, prev?: number): number {
  const shift = prev === undefined ? 0 : 1;
  const ns = [...(prev === undefined ? [] : [{ at: 0, len: 1, accent: false, midi: prev }]), ...notes.map((n) => ({ ...n, at: n.at + shift }))];
  const c: LineContext = { ...ctx, chordAt: (s) => chordAt(Math.max(0, s - shift)), end: false, bigAt: undefined, bigLeaps: undefined };
  const b = lineBreaks({ steps: Math.max(1, ...ns.map((n) => n.at + n.len)), notes: ns }, c);
  return b.wide + b.back;
}

/**
 * The plain restatement (4.3): the motif's tones alone, from the rung nearest `start`, each move one rung of its chord's
 * ladder in the motif's direction (a repeat stays), except that after a move over LEAP_OVER (from `prev` too) the next
 * move turns back, as spec 10.3's step back asks: onto a chord tone a fourth away at most, else one stair step. `flips`
 * counts the moves that turned against the motif's direction.
 */
function plainRestatement(motif: readonly MotifNote[], start: number, chordAt: (step: number) => readonly number[], ctx: Window, prev?: number, hold = false, onChord = false): { notes: RealizedNote[]; flips: number } {
  const tones = motif.map((n, i) => {
    if (n.role === "tone") return n;
    const next = motif.slice(i + 1).find((x) => x.role === "tone") ?? n;
    return { ...n, offset: n.role === "appoggiatura" ? n.offset : next.offset };
  });
  const out: RealizedNote[] = [];
  const stairs = stair(ctx);
  let pending = 0;
  let flips = 0;
  tones.forEach((n, i) => {
    const l = ladder(chordAt(n.at), ctx);
    const p = i === 0 ? prev : out[i - 1].midi;
    let m: number;
    if (i === 0) m = l[nearestIndex(l, start)];
    else {
      const want = sign(n.offset - tones[i - 1].offset);
      const d = pending || want;
      if (d !== want) flips++;
      const q = p as number;
      const way = d > 0 ? l.filter((x) => x > q) : d < 0 ? l.filter((x) => x < q).reverse() : [];
      m = way.length ? way[0] : l[nearestIndex(l, q)];
      // `onChord` (W2 slice b): a leap after which the next tone could step back only off its chord (a diminished
      // triad's tritone) turns the other way where that is no leap, so every note stays a chord tone.
      const nx = tones[i + 1];
      if (onChord && !pending && nx) {
        const nl = ladder(chordAt(nx.at), ctx);
        const backs = (x: number): boolean => Math.abs(x - q) <= LEAP_OVER || nl.some((y) => sign(y - x) === -sign(x - q) && Math.abs(y - x) <= BACK_MAX);
        if (!backs(m)) {
          const other = (d > 0 ? l.filter((x) => x < q).reverse() : l.filter((x) => x > q))[0];
          const alt = [other, l.includes(q) ? q : undefined].find((x): x is number => x !== undefined && Math.abs(x - q) <= MAX_LEAP && backs(x));
          if (alt !== undefined) {
            m = alt;
            flips++;
          }
        }
      }
      // The step back after a leap: onto a chord tone a fourth away at most, else one stair step (spec 10.3).
      if (pending && Math.abs(m - q) > BACK_MAX) m = stairs[stairs.indexOf(q) + pending] ?? m;
      // `hold`: where the chord's ladder has one pitch class in the window (a pool that leaves the chord's other tones
      // out), a rung is an octave: the tone holds the pitch before instead of leaping (row N1, C52b).
      if (hold && Math.abs(m - q) > MAX_LEAP && l.includes(q)) m = q;
    }
    if (p !== undefined) pending = pending ? 0 : Math.abs(m - p) > LEAP_OVER ? -sign(m - p) : 0;
    out.push({ at: n.at, len: n.len, accent: n.accent, role: "tone", midi: m });
  });
  return { notes: out, flips };
}

/**
 * Realise a unit (MELODY-SPEC 4.3). A tone with offset r at step t takes the ladder of t's chord, finds the rung
 * nearest `anchor` (ties down) and moves r rungs, clamped to the ladder: a tonal sequence. A figure takes its pitch
 * from the tones beside it on the stair, so the note after it is a chord tone one stair step away (the same pitch for
 * an anticipation). A unit that breaks the leap rule (a fifth at most, an octave where `ctx.octave`, then a step back
 * after a move over LEAP_OVER; both counted with lineBreaks, from `prev`, the note before the unit, when given) is
 * realised again one rung nearer `prev` (cap REALIZE_TRIES), then replaced by a plain restatement at the anchor reached,
 * else at the rung nearest `prev`. `chordAt` and the notes' `at` count from the unit's top.
 */
export function realizeUnit(motif: Pick<Motif, "notes">, anchor: number, chordAt: (step: number) => readonly number[], ctx: LineContext, prev?: number): RealizedUnit {
  let a = anchor;
  let tries = 0;
  for (;;) {
    const notes = place(motif.notes, a, chordAt, ctx);
    if (leapBreaks(notes, chordAt, ctx, prev) === 0) return { notes, anchor: a, tries, plain: 0, breaks: 0 };
    if (tries >= REALIZE_TRIES) break;
    const l = ladder(chordAt(0), ctx);
    const i = nearestIndex(l, a);
    // Nearer the note before; with none (the song's first unit), one rung down, then one rung up from the anchor.
    const k = nearestIndex(l, anchor);
    const j = prev === undefined ? (tries === 0 ? k - 1 : k + 1) : l[i] < prev ? i + 1 : l[i] > prev ? i - 1 : i;
    if (j === i || j < 0 || j >= l.length) break;
    a = l[j];
    tries++;
  }
  // The plain restatement at the anchor reached, then a rung either side of it, then at the note before: the first that
  // keeps the leap rule and every move's direction, else the first that keeps the leap rule, else the fewest breaks.
  const l = ladder(chordAt(motif.notes[0]?.at ?? 0), ctx);
  const k = nearestIndex(l, a);
  const starts = [l[k], l[k - 1], l[k + 1], ...(prev === undefined ? [] : [prev])].filter((x): x is number => x !== undefined);
  let best: (RealizedUnit & { flips: number }) | null = null;
  for (const start of starts) {
    const { notes, flips } = plainRestatement(motif.notes, start, chordAt, ctx, prev);
    const breaks = leapBreaks(notes, chordAt, ctx, prev);
    if (!best || breaks < best.breaks || (breaks === best.breaks && flips < best.flips)) best = { notes, anchor: start, tries, plain: 1, breaks, flips };
    if (breaks === 0 && flips === 0) break;
  }
  // Where the restatement chosen plays a step back off the chord (a stair step after a leap on a diminished triad:
  // generic Phrase, major, seed 182138 at Tension 0), the same starts again turning such a leap the other way; the first
  // that keeps the leap rule as well and plays chord tones only (W2 slice b, 4.2: at Tension 0 every onset a chord tone).
  const off = (ns: readonly RealizedNote[]): number => ns.filter((n) => !chordAt(n.at).map(pc).includes(pc(n.midi))).length;
  if (best && off(best.notes) > 0)
    for (const start of starts) {
      const { notes, flips } = plainRestatement(motif.notes, start, chordAt, ctx, prev, false, true);
      const breaks = leapBreaks(notes, chordAt, ctx, prev);
      if (breaks <= best.breaks && off(notes) === 0) {
        best = { notes, anchor: start, tries, plain: 1, breaks, flips };
        break;
      }
    }
  // Last, where every start still breaks the leap rule: the plain restatement that holds a pitch rather than leap.
  // Turning a leap that would step back off the chord the other way is tried first (W2 slice b).
  if (best && best.breaks > 0)
    for (const oc of [true, false]) {
      for (const start of starts) {
        const { notes, flips } = plainRestatement(motif.notes, start, chordAt, ctx, prev, true, oc);
        const breaks = leapBreaks(notes, chordAt, ctx, prev);
        if (breaks < best.breaks || (breaks === best.breaks && flips < best.flips)) best = { notes, anchor: start, tries, plain: 1, breaks, flips };
        if (best.breaks === 0) break;
      }
      if (best.breaks === 0) break;
    }
  const { flips: _, ...unit } = best as RealizedUnit & { flips: number };
  return unit;
}

// ---- 4.4: development moves (row M3) --------------------------------------------------------------------------------

/** A development move (MELODY-SPEC 4.4). */
export type Move = MelodyMove;

/** A move's result: the developed motif and, for `sequence`, the rungs the unit's anchor moves. */
export interface Developed {
  move: Move;
  motif: Motif;
  shift: number;
}

const clone = (m: Motif, notes: MotifNote[]): Motif => ({ ...m, notes });

/**
 * Whether a motif keeps the rules a move must keep (4.2 and 4.3): at least one note, the first a tone, every figure
 * followed by a note inside the unit (its resolution), notes in time order on distinct onsets inside the unit, and its
 * tones on a walk that keeps 4.2 step 3 (reach, no three equal, the turn back, a move, `net`) and the triad leap rule.
 */
export function motifOk(m: Pick<Motif, "notes" | "steps">, melody: MelodyDef): boolean {
  const ns = m.notes;
  if (!ns.length || ns[0].role !== "tone") return false;
  for (let i = 0; i < ns.length; i++) {
    if (ns[i].at < 0 || ns[i].at >= m.steps || ns[i].len < 1) return false;
    if (i > 0 && ns[i].at <= ns[i - 1].at) return false;
    if (ns[i].role !== "tone" && i === ns.length - 1) return false;
  }
  const t = toneOffsets(ns);
  const reach = Math.max(0, Math.floor(melody.reach ?? 2));
  if (t.length < 2) return t.length === 1 && t[0] === 0 && ns.length >= 2;
  return walkOk(t, reach, melody.net ?? [-1, 0, 1], true) && triadFeasible(t);
}

/** Tone indices of a motif's notes. */
const toneIdx = (ns: readonly MotifNote[]): number[] => ns.flatMap((n, i) => (n.role === "tone" ? [i] : []));

/**
 * Draw tone offsets again from tone `from` on (4.2 step 3's rules), depth first in a seeded order, capped; `want`
 * filters the whole walk. Null when none keeps the rules within the cap.
 */
function redrawTones(t: readonly number[], from: number, melody: MelodyDef, rng: Rng, want: (w: number[]) => boolean): number[] | null {
  const reach = Math.max(0, Math.floor(melody.reach ?? 2));
  const net = melody.net ?? [-1, 0, 1];
  let visits = 0;
  const go = (w: number[]): number[] | null => {
    if (++visits > 400) return null;
    if (w.length === t.length) return walkOk(w, reach, net, true) && triadFeasible(w) && want(w) ? w : null;
    const cands: number[] = [];
    for (let c = -reach; c <= reach; c++) cands.push(c);
    for (let i = cands.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [cands[i], cands[j]] = [cands[j], cands[i]];
    }
    for (const c of cands) {
      const x = [...w, c];
      if (!walkOk(x, reach, net, false) || !triadFeasible(x)) continue;
      const r = go(x);
      if (r) return r;
    }
    return null;
  };
  return go(t.slice(0, from));
}

const setTones = (ns: readonly MotifNote[], t: readonly number[]): MotifNote[] => {
  const idx = toneIdx(ns);
  return ns.map((n, i) => (n.role === "tone" ? { ...n, offset: t[idx.indexOf(i)] } : { ...n }));
};

/**
 * Apply one move (MELODY-SPEC 4.4) to a motif: one change each, nothing else. A move that cannot be made, or whose
 * result breaks `motifOk`, comes back as `repeat`. Every draw from `rng`. `displace` moves an onset, as 4.4 names, and
 * also shortens the moved note where it moves later, so it ends by the next onset (4.4 names the onset only).
 */
export function applyMove(move: Move, motif: Motif, melody: MelodyDef, rng: Rng): Developed {
  const ns = motif.notes;
  const same: Developed = { move: "repeat", motif, shift: 0 };
  const done = (notes: MotifNote[], shift = 0): Developed => {
    const m = clone(motif, notes);
    return motifOk(m, melody) ? { move, motif: m, shift } : same;
  };
  const half = motif.steps / 2;
  switch (move) {
    case "repeat":
      return same;
    case "sequence":
      return { move, motif, shift: rng.next() < 0.5 ? -1 : 1 };
    case "tail": {
      const t = toneOffsets(ns);
      if (t.length < 3) return same;
      const k = t.length >= 4 && rng.next() < 0.5 ? 2 : 1;
      const w = redrawTones(t, t.length - k, melody, rng, (w) => w.some((x, i) => x !== t[i]));
      return w ? done(setTones(ns, w)) : same;
    }
    case "displace": {
      const opts: { i: number; at: number }[] = [];
      for (let i = 1; i < ns.length; i++)
        for (const d of [-2, -1, 1, 2]) {
          const at = ns[i].at + d;
          const prevEnd = ns[i - 1].at + ns[i - 1].len;
          const next = ns[i + 1]?.at ?? motif.steps;
          if (at >= prevEnd && at < next && at < motif.steps) opts.push({ i, at });
        }
      if (!opts.length) return same;
      const o = rng.pick(opts);
      const next = ns[o.i + 1]?.at ?? motif.steps;
      return done(ns.map((n, i) => (i === o.i ? { ...n, at: o.at, len: Math.max(1, Math.min(n.len, next - o.at)) } : { ...n })));
    }
    case "split": {
      const c = toneIdx(ns).filter((i) => ns[i].len >= 2);
      for (const i of shuffled(c, rng)) {
        const n = ns[i];
        const h = Math.floor(n.len / 2);
        const out = done([...ns.slice(0, i), { ...n, len: h }, { ...n, at: n.at + h, len: n.len - h, accent: false }, ...ns.slice(i + 1)]);
        if (out.move === "split") return out;
      }
      return same;
    }
    case "merge": {
      const c: number[] = [];
      for (let i = 0; i + 1 < ns.length; i++) if (ns[i].role === "tone" && ns[i + 1].role === "tone") c.push(i);
      for (const i of shuffled(c, rng)) {
        const n = ns[i];
        const out = done([...ns.slice(0, i), { ...n, len: ns[i + 1].at + ns[i + 1].len - n.at }, ...ns.slice(i + 2)]);
        if (out.move === "merge") return out;
      }
      return same;
    }
    case "fragment": {
      const first = ns.filter((n) => n.at < half).map((n) => ({ ...n, len: Math.min(n.len, half - n.at) }));
      if (first.length < 2) return same;
      return done([...first, ...first.map((n) => ({ ...n, at: n.at + half }))]);
    }
    case "invert":
      return done(ns.map((n) => ({ ...n, offset: n.offset === 0 ? 0 : -n.offset })));
    case "augment": {
      const kept = ns.filter((_, i) => i % 2 === 0).map((n) => ({ ...n, len: Math.min(2 * n.len, motif.steps - n.at) }));
      return kept.length < 2 ? same : done(kept);
    }
    case "answer": {
      const t = toneOffsets(ns);
      if (t.length < 2) return same;
      const call = t[t.length - 1];
      const w = redrawTones(t, 1, melody, rng, (w) => (call === 0 ? w[w.length - 1] !== 0 : sign(w[w.length - 1]) === -sign(call)));
      return w ? done(setTones(ns, w)) : same;
    }
    case "rest": {
      const first = ns.filter((n) => n.at < half).map((n) => ({ ...n, len: Math.min(n.len, half - n.at) }));
      return first.length === ns.length ? same : done(first);
    }
  }
}

/**
 * `tail` on the motif's last tone alone (4.5, V1: a developed slot always differs; W3 slice d): its offset drawn again
 * under 4.2's rules, to another rung. `repeat` where no other rung keeps them.
 */
export function tailLast(motif: Motif, melody: MelodyDef, rng: Rng): Developed {
  const t = toneOffsets(motif.notes);
  const same: Developed = { move: "repeat", motif, shift: 0 };
  if (t.length < 2) return same;
  const w = redrawTones(t, t.length - 1, melody, rng, (w) => w[w.length - 1] !== t[t.length - 1]);
  if (!w) return same;
  const m = clone(motif, setTones(motif.notes, w));
  return motifOk(m, melody) ? { move: "tail", motif: m, shift: 0 } : same;
}

/**
 * B in a two-unit Phrase keeps A's first half (4.5, V1; W3 slice d): `answer` redraws only the tones of the second
 * half (the call is the motif's last tone, as `applyMove` reads it), `fragment` is the second half's first half twice;
 * every other move is `applyMove`'s. The first half's notes are A's, onset for onset and offset for offset.
 */
export function halfMove(move: Move, motif: Motif, melody: MelodyDef, rng: Rng): Developed {
  const ns = motif.notes;
  const half = motif.steps / 2;
  const same: Developed = { move: "repeat", motif, shift: 0 };
  const done = (notes: MotifNote[]): Developed => {
    const m = clone(motif, notes);
    return motifOk(m, melody) && JSON.stringify(notes) !== JSON.stringify(ns) ? { move, motif: m, shift: 0 } : same;
  };
  if (move === "answer") {
    const t = toneOffsets(ns);
    const from = ns.filter((n) => n.role === "tone" && n.at < half).length;
    if (from < 1 || from >= t.length) return same;
    const call = t[t.length - 1];
    const w = redrawTones(t, from, melody, rng, (w) => (call === 0 ? w[w.length - 1] !== 0 : sign(w[w.length - 1]) === -sign(call)));
    return w ? done(setTones(ns, w)) : same;
  }
  if (move === "fragment") {
    const q = half / 2;
    const head = ns.filter((n) => n.at < half).map((n) => ({ ...n, len: Math.min(n.len, half - n.at) }));
    const bit = ns.filter((n) => n.at >= half && n.at < half + q).map((n) => ({ ...n, len: Math.min(n.len, half + q - n.at) }));
    if (!bit.length || bit[0].role !== "tone") return same;
    return done([...head, ...bit, ...bit.map((n) => ({ ...n, at: n.at + q }))]);
  }
  return applyMove(move, motif, melody, rng);
}

/**
 * A move that leaves its unit breaking a rule of 4.3 (realised only as a plain restatement, or with leap breaks left)
 * is replaced by `repeat` (4.4): the unit is realised from the motif as stated instead.
 */
export function guardMove<T extends Pick<RealizedUnit, "plain" | "breaks">>(dev: Developed, motif: Motif, realise: (m: Motif, shift: number) => T): { dev: Developed; unit: T } {
  const unit = realise(dev.motif, dev.shift);
  if (dev.move === "repeat" || (!unit.plain && !unit.breaks)) return { dev, unit };
  return { dev: { move: "repeat", motif, shift: 0 }, unit: realise(motif, 0) };
}

export function shuffled<T>(xs: readonly T[], rng: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- 4.5: forms -----------------------------------------------------------------------------------------------------

/** A form's slot (4.5): `a`/`A` the motif as stated; `a′`/`A′` primed; `v` developed; `B` the contrasting unit. */
export type Slot = "a" | "A" | "a′" | "A′" | "v" | "B";
/** One unit of a form: its slot and whether it ends a half (4.7). */
export interface FormUnit {
  slot: Slot;
  cad: "open" | "closed" | null;
}

const FORMS: Record<PlannedStyle, Record<1 | 2 | 4 | 8, Slot[]>> = {
  hook: { 1: ["a"], 2: ["a", "a′"], 4: ["a", "a", "a", "a′"], 8: ["a", "a", "a", "a", "a", "a", "a", "a′"] },
  phrase: { 1: ["A"], 2: ["A", "B"], 4: ["A", "A′", "A", "B"], 8: ["A", "A′", "v", "v", "A", "A′", "v", "B"] },
  roll: { 1: ["a"], 2: ["a", "a′"], 4: ["a", "a", "a", "a′"], 8: ["a", "a", "a", "a′", "a", "a", "a", "a′"] },
  drift: { 1: ["a"], 2: ["a", "a′"], 4: ["a", "v", "a", "v"], 8: ["a", "v", "a", "v", "a", "v", "a", "v"] },
};

/**
 * The form of a phrase of `units` units (4.5): each unit's slot, the first half's last unit ending open and the last
 * closed. Hook at U = 8 is U = 4 twice with only the last unit developed (spec 8.5: it changes only at the end of a
 * phrase), the first time ending open by its last note alone.
 */
export function formOf(style: PlannedStyle, units: number): FormUnit[] {
  // U = 16 (4.5, V1): the U = 8 form twice, the first time ending open (Phrase: on the third), the second closed. Hook's
  // first time keeps its last unit stated (spec 8.5: only the phrase's last unit is developed; the half-way point differs
  // by its last note alone).
  if (units >= 16) {
    const eight = FORMS[style][8];
    const first = style === "hook" ? eight.map(() => "a" as Slot) : eight;
    return [...first, ...eight].map((slot, i) => ({ slot, cad: i === 15 ? "closed" : i === 7 ? "open" : null }));
  }
  const u = (units >= 8 ? 8 : units >= 4 ? 4 : units >= 2 ? 2 : 1) as 1 | 2 | 4 | 8;
  return FORMS[style][u].map((slot, i) => ({ slot, cad: i === u - 1 ? "closed" : u >= 2 && i === u / 2 - 1 ? "open" : null }));
}

/** The moves a slot may take, by style (4.5): A′ `sequence` or `tail`, B `answer` or `fragment`, Drift `sequence` or `augment`. */
export function slotMoves(style: PlannedStyle, slot: Slot): Move[] {
  if (slot === "a" || slot === "A") return ["repeat"];
  if (style === "drift") return ["sequence", "augment"];
  if (slot === "A′") return ["sequence", "tail"];
  if (slot === "B") return ["answer", "fragment"];
  return MELODY_MOVES.filter((m) => m !== "repeat");
}

/**
 * Each unit's move (4.5): `a`/`A` slots `repeat`; of the other slots, ceil(Variation x their count) are developed,
 * from the last backwards, the rest `repeat`. A developed slot draws one of its moves by the profile's weights (0 or
 * absent forbids); where none has weight, `repeat`. Hook at Variation 2/3 or more adds a `displace` to its last unit.
 */
export function formMoves(style: PlannedStyle, form: readonly FormUnit[], variation: number, melody: MelodyDef, rng: Rng): Move[][] {
  const dev = form.flatMap((f, i) => (f.slot === "a" || f.slot === "A" ? [] : [i]));
  const n = Math.ceil(Math.max(0, Math.min(1, variation)) * dev.length - 1e-9);
  const on = new Set(dev.slice(dev.length - n));
  return form.map((f, i) => {
    const draw = rng.next();
    if (!on.has(i)) return ["repeat"];
    const cands = slotMoves(style, f.slot).filter((m) => (melody.moves[m] ?? 0) > 0);
    // A developed slot always differs (4.5, V1; W3 slice d): where the profile weights none of its moves, `sequence`.
    if (!cands.length) return ["sequence"];
    const total = cands.reduce((s, m) => s + (melody.moves[m] ?? 0), 0);
    let r = draw * total;
    let pick = cands[cands.length - 1];
    for (const m of cands) if ((r -= melody.moves[m] ?? 0) < 0) {
      pick = m;
      break;
    }
    return style === "hook" && variation >= 2 / 3 && pick !== "displace" ? [pick, "displace"] : [pick];
  });
}

/**
 * Roll's `sequence` on every chord change (MELODY-SPEC 4.5, Roll: "`sequence` on every chord change"; 4.4: the motif
 * unchanged, the unit's anchor a rung up or down): for each stated slot (`a`) after the first whose chord at its top is
 * not the chord at the top of the unit before, a shift of one rung, up or down as `rng` draws, else 0; where the
 * profile weights `sequence` above 0. Other styles: all 0. The slot stays `a` (the motif as stated, at a new height),
 * so its move is recorded as `repeat`.
 */
export function rollSequence(style: PlannedStyle, form: readonly FormUnit[], melody: MelodyDef, us: number, input: Pick<PlanInput, "chordAt">, rng: Rng): number[] {
  return form.map((f, u) => {
    const draw = rng.next();
    if (style !== "roll" || !((melody.moves.sequence ?? 0) > 0) || u === 0 || !isStated(f.slot)) return 0;
    return sameChord(input.chordAt(u * us), input.chordAt((u - 1) * us)) ? 0 : draw < 0.5 ? -1 : 1;
  });
}

// ---- 4.6: contour ---------------------------------------------------------------------------------------------------

/**
 * The anchors' path (4.6), as rung indices of a ladder of `rungs` rungs: each unit's rung is the one nearest
 * base + (contour(shape, u / (U - 1)) - lo) x span over the whole ladder (the realisation clamps the motif at its
 * ends; nothing is reserved). The span is the widest (in quarter rungs) for which
 * every rung lies within one rung of its target, no unit moves more than `stride` rungs from the one before, and the
 * path moves; for that span, the base nearest the ladder's centre.
 * `pinned` units (Phrase's stated A, 4.5) share one rung, the one nearest their targets' middle, so A is restated at
 * one height while its rung still lies within one rung of the contour. Flat holds one rung. `target` is the unrounded
 * height. `reach` is not used (kept for the call sites).
 */
export function anchorPath(shape: LeadShape, units: number, rungs: number, stride: number, _reach = 0, pinned?: readonly boolean[]): { rungs: number[]; target: number[] } {
  const c = Array.from({ length: units }, (_, u) => contour(shape === "free" ? "arch" : shape, units === 1 ? 0.5 : u / (units - 1), 0.5));
  const lo = Math.min(...c);
  const hi = Math.max(...c);
  const usable = Math.max(0, rungs - 1);
  const pins = c.flatMap((_, u) => (pinned?.[u] ? [u] : []));
  const fit = (span: number, base: number): { rungs: number[]; target: number[] } | null => {
    const target = c.map((x) => base + (x - lo) * span);
    const out = target.map((t) => Math.max(0, Math.min(usable, Math.round(t))));
    if (pins.length) {
      const mid = (Math.min(...pins.map((u) => target[u])) + Math.max(...pins.map((u) => target[u]))) / 2;
      const r = [Math.round(mid), Math.floor(mid), Math.ceil(mid)].find((x) => x >= 0 && x <= usable && pins.every((u) => Math.abs(x - target[u]) <= 1));
      if (r === undefined) return null;
      for (const u of pins) out[u] = r;
    }
    for (let u = 0; u < units; u++) {
      if (Math.abs(out[u] - target[u]) > 1) return null;
      if (u > 0 && Math.abs(out[u] - out[u - 1]) > stride) return null;
    }
    return { rungs: out, target };
  };
  // Widest span first (quarter rungs); for each, the base nearest the ladder's centre whose rounded path moves.
  for (let span = hi > lo ? usable : 0; span > 0; span -= 0.25) {
    const room = usable - span * (hi - lo);
    const bases: number[] = [];
    for (let b = 0; b <= room + 1e-9; b += 0.25) bases.push(b);
    bases.sort((x, y) => Math.abs(x - room / 2) - Math.abs(y - room / 2) || x - y);
    for (const b of bases) {
      const got = fit(span, b);
      if (got && Math.max(...got.rungs) > Math.min(...got.rungs)) return got;
    }
  }
  return fit(0, usable / 2) as { rungs: number[]; target: number[] };
}

/** The shape Free plays (4.6): drawn once per seed from the profile's `contours` weights (default arch, fall, rise). */
export function freeShape(melody: MelodyDef, seed: number): LeadShape {
  const w = melody.contours && Object.keys(melody.contours).length ? melody.contours : { arch: 3, fall: 2, rise: 1 };
  const shapes = (Object.keys(w) as LeadShape[]).filter((s) => s !== "free" && (w[s] ?? 0) > 0);
  if (!shapes.length) return "arch";
  const rng = createRng(deriveSeed(seed, MOTIF_STREAMS.contour));
  return shapes[Math.floor(weighted(shapes.map((_, i) => i), (i) => w[shapes[i]] ?? 0, rng))];
}

// ---- 4.7 and the phrase: planMotifPhrase ----------------------------------------------------------------------------

/** Attempts at a phrase before the fallback ladder's last rung, version 3's `planPhrase` (MELODY-SPEC 3.1). */
export const PLAN_TRIES = 8;
/** How many times a unit is realised one rung lower to keep the one peak (4.6), at most. */
export const PEAK_TRIES = 8;

/** A version 4 profile: the planner's profile and its `melody` block (GENERIC_MELODY for its style when absent). */
export type MotifProfile = LeadProfile;

/** What planMotifPhrase planned, beside the line: for the tests and the audit. */
export interface MotifPlan {
  motif: Motif;
  form: FormUnit[];
  /**
   * Each unit's moves as drawn, and as played (a move that broke a rule of 4.3 is `repeat`). Roll's `a` unit restated a
   * rung up or down on a chord change (4.5, `rollSequence`) is recorded `repeat` too: read `sequenced` beside `moves` to
   * tell it moved (no reader of `moves` does yet: Lock and the lab read neither; N1 review m3).
   */
  drawn: Move[][];
  moves: Move[][];
  /** The shape the anchors follow (Free resolved), each unit's planned anchor (MIDI) and its rung on the phrase's first ladder. */
  shape: LeadShape;
  anchors: number[];
  rungs: number[];
  /** Roll's `sequence` on a chord change (4.5): each unit's anchor shift in rungs from `rungs`, 0 where none. */
  sequenced: number[];
  /** Units in sixteenths, and how many. */
  unitSteps: number;
  units: number;
  /** Units realised as a plain restatement (4.3). */
  plain: number;
  /** Which attempt was kept (0 the first). */
  attempt: number;
  /** The note before the closed ending as realised, which the ending's reach is measured from (4.7), and the open ending's pitch. */
  beforeEnd: number;
  openMidi?: number;
  /** The roles of the phrase's last unit as realised, before the endings place pitches (4.5, V2: its last onset is a tone; E2). */
  endRoles?: MotifRole[];
}

/** A planned phrase: the line and its context (leadKit.ts), the plan, and the fallback level used (0 none, 1 an all-repeat form, 2 version 3). */
export interface MotifPhrase {
  line: Line;
  ctx: LineContext;
  plan: MotifPlan | null;
  fallback: 0 | 1 | 2;
}

let v3Fallbacks = 0;
/**
 * How many phrases fell back to version 3's planPhrase since the last reset (the audit's count, 3.1). Module state;
 * counts the ladder's level 2 only: level 1 (the all-repeat form) is reported in `MotifPhrase.fallback`, not here.
 */
export function motifFallbacks(): number {
  return v3Fallbacks;
}
export function resetMotifFallbacks(): void {
  v3Fallbacks = 0;
}

const isStated = (s: Slot): boolean => s === "a" || s === "A";

/**
 * The phrase's last onset is never a held tone (4.5, V2: the ending owns its pitch): a held tone split onto the unit's
 * last note (an appoggiatura sounding up to the tone) is joined back into one tone.
 */
export function unheld(ns: readonly MotifNote[]): MotifNote[] {
  const n = ns.length;
  if (n < 2) return [...ns];
  const p = ns[n - 2];
  const l = ns[n - 1];
  if (p.role !== "appoggiatura" || l.role !== "tone" || p.at + p.len !== l.at || p.offset !== l.offset) return [...ns];
  return [...ns.slice(0, n - 2), { ...l, at: p.at, len: p.len + l.len, accent: p.accent }];
}

/** The last onset ends the phrase: the longest of its half, rest after it (4.7, spec 10.3). Late onsets are dropped. */
function endUnit(ns: readonly MotifNote[], top: number, steps: number, minRest: number, halfLongest: number): MotifNote[] {
  let out = ns.map((n) => ({ ...n }));
  while (out.length) {
    const last = out[out.length - 1];
    const others = Math.max(halfLongest, ...out.slice(0, -1).map((n) => n.len));
    const room = steps - minRest - (top + last.at);
    const want = Math.max(others + 1, 2, last.len);
    if (room >= Math.max(others + 1, 2) || out.length === 1) {
      last.len = Math.max(1, Math.min(room, want));
      if (last.role !== "tone") out[out.length - 1] = { ...last, role: "tone", offset: last.role === "appoggiatura" ? last.offset : 0 };
      return out;
    }
    out = out.slice(0, -1);
  }
  return out;
}

/**
 * One phrase of lead version 4 (MELODY-SPEC 4): the motif from the profile's cell, its form, the anchors' path, each
 * unit the motif under its move restated on the chords under it, the open and closed endings, the one peak. A phrase
 * that breaks a rule (outside, wide or ending breaks by lineBreaks, the one peak, the endings) is planned again with
 * the next draw of moves (cap PLAN_TRIES, the last with every unit `repeat`), then is version 3's `planPhrase` for the
 * seed, counted (`motifFallbacks`). `opts.tries` forces the cap (0: version 3 at once). Pure but for the counter.
 */
export function planMotifPhrase(k: LeadKnobs, profile: MotifProfile, input: PlanInput, seed: number, opts: { tries?: number } = {}): MotifPhrase {
  const style = profile.style;
  // "v3" (Drone) is played by version 3's planner in the lead (leadStyles.ts); called here, it plans the generic block.
  const melody0 = profile.melody && profile.melody !== "v3" ? profile.melody : GENERIC_MELODY[style];
  const steps = 16 * plannedBars(k, profile);
  const fit = profile.cells.filter((c) => c.styles.includes(style));
  const cell = motifCell(fit.length ? fit : GENERIC_CELLS[style], seed);
  const full = unitSteps(cell, melody0);
  const us = full > steps ? steps : full;
  const units = Math.max(1, Math.floor(steps / us));
  const shape = k.shape === "free" ? freeShape(melody0, seed) : k.shape;
  // Shape shapes the motif itself where the phrase is one unit (4.6, last bullet), and in Hook at every U: its units
  // hold one height (spec 8.5) and its contour sits "inside the motif" (MELODY-SPEC 5, every Hook profile).
  // Shape in a Hook (4.6, V1) is built in `drawMotif` (`hook`, `hookNet`, `hookShapeOk`) but not wired here: wired, it
  // turned kept lines red on Breakbeat and Hook (docs/reviews/W3.md, Open; owner V3). The lean stays.
  const lean = units === 1 || style === "hook" ? shape : undefined;
  const mr = motifRng(seed);
  const drawn0 = drawMotif(cell, k, us < full ? { ...melody0, motifBars: 1 } : melody0, mr, lean, profile.chordFloor);
  // 4.2 step 6: a motif drawn with a wider reach is developed and checked on that reach.
  const melody = drawn0.reach !== undefined ? { ...melody0, reach: drawn0.reach } : melody0;
  const m = style === "drift" ? suspendMotif(drawn0, k.tension, melody, mr) : drawn0;
  const motif: Motif = { ...m, steps: us, notes: m.notes.filter((n) => n.at < us).map((n) => ({ ...n, len: Math.min(n.len, us - n.at) })) };
  const base = lineContext(k, profile, input, 0.5);
  const ctx: LineContext = { ...base, bigAt: undefined, bigLeaps: undefined };
  const form = formOf(style, units);
  const ref = ladder(input.chordAt(0), ctx);
  const stride = Math.max(1, Math.floor(melody.stride ?? 2));
  const reach = Math.max(0, Math.floor(melody.reach ?? 2));
  // Hook repeats its motif at one height (spec 8.5); Phrase states A at one height each time (4.5), on the contour.
  const pinned = style === "phrase" ? form.map((f) => isStated(f.slot)) : undefined;
  const rungs = anchorPath(style === "hook" ? "flat" : shape, units, ref.length, stride, reach, pinned).rungs;
  const anchors = rungs.map((r) => ref[r]);
  // Roll: `sequence` on every chord change (4.5), a rung from the contour's anchor for that unit.
  const sequenced = rollSequence(style, form, melody, us, input, createRng(deriveSeed(seed, MOTIF_STREAMS.realize)));
  const played = rungs.map((r, u) => Math.max(0, Math.min(ref.length - 1, r + sequenced[u])));
  const minRest = profile.endRest ?? Math.max(2, Math.round(steps / 16));
  const moveRng = createRng(deriveSeed(seed, MOTIF_STREAMS.moves));
  const cap = Math.max(0, Math.min(PLAN_TRIES, opts.tries ?? PLAN_TRIES));
  // The leap's direction toward the contour: the slope of the shape the anchors follow (Hook's flat holds none).
  const aimShape: LeadShape = style === "hook" ? "flat" : shape;
  const aimAt = (x: number): number => sign(contour(aimShape, Math.min(1, x + 0.01), 0.5) - contour(aimShape, Math.max(0, x - 0.01), 0.5));
  type Got = { got: NonNullable<ReturnType<typeof buildPhrase>>; attempt: number; drawn: Move[][] };
  const done = (line: Line, g: Got): MotifPhrase => {
    const out: LineContext = profile.bigLeapBars ? { ...base, bigAt: undefined, bigLeaps: countBig(line) } : ctx;
    return { line, ctx: out, fallback: g.attempt === cap - 1 ? 1 : 0, plan: { motif, form, drawn: g.drawn, moves: g.got.moves, shape, anchors, rungs, sequenced, unitSteps: us, units, plain: g.got.plain, attempt: g.attempt, beforeEnd: g.got.beforeEnd, openMidi: g.got.openMidi, endRoles: g.got.endRoles } };
  };
  const gots: Got[] = [];
  let done0 = false;
  // Version 3's rhythm where the profile lays a chain of cells (4.9): the onsets of version 3's phrase for the seed, its
  // Variation pass included (that pass splits a note where it moves no pitch, so the bare chain is not enough).
  const chain = profile.chain && fit.length ? planPhrase(k, profile, input, seed).line.notes : null;
  // W3 slice b (4.3): every attempt first keeps the step back owed inside a unit; where none can, the attempts run again
  // without that check (as before W3), rather than fall back to version 3.
  for (const loose of [false, true])
  for (let attempt = 0; attempt < cap; attempt++) {
    if (loose && (gots.length || done0)) break;
    // The cap's last attempt (8, or `opts.tries`) is the all-repeat form, the ladder's level 1.
    const allRepeat = attempt === cap - 1;
    const drawn = allRepeat ? form.map((): Move[] => ["repeat"]) : formMoves(style, form, k.variation, melody, moveRng);
    const devRng = createRng(deriveSeed(seed + attempt, MOTIF_STREAMS.form));
    const args: BuildArgs = { k, melody, style, motif, form, drawn, rungs: played, ref, ctx, input, steps, us, units, minRest, stride, rng: devRng, loose };
    // A restatement is copied from the first statement where it can be; where that keeps the one peak from holding,
    // the phrase is realised unit by unit instead (the peak first).
    const got = buildPhrase(args) ?? buildPhrase({ ...args, rng: createRng(deriveSeed(seed + attempt, MOTIF_STREAMS.form)) }, false);
    if (!got) continue;
    // Row N1 slice c: a figure an ending or a later unit left unresolved is resolved (4.3), or becomes a chord tone.
    got.line = resolveFigures(got.line, ctx);
    // Row N1 slice d (4.9, C54c): Ambient keeps version 3's chain for its rhythm; the planned line gives the pitches.
    if (chain) {
      const on = onChain(got.line, chain, ctx);
      const b = lineBreaks(on, ctx);
      if (b.outside || b.wide || b.ending) continue;
      got.line = on;
    }
    if (!profile.bigLeapBars) return done(got.line, { got, attempt, drawn });
    done0 = true;
    gots.push({ got, attempt, drawn });
  }
  if (profile.bigLeapBars && gots.length) {
    // The profile's big leap (4.3, last bullet; Drum and bass): one sixth or octave per `bigLeapBars`, then a step
    // back. Every attempt's phrase is planned; the first that holds it in the best way of BIG_TRIES keeps it; where
    // none does, the first phrase is kept without it.
    // A unit boundary first (4.3: "at a unit boundary"), in every way and attempt; then a developed unit's onsets; a
    // stated unit's last, only where nothing else keeps the rules (docs/reviews/N1-review.md, E3: carried).
    for (const inner of [0, 1, 2] as const)
      for (const mode of BIG_TRIES)
        for (const g of gots) {
          const big = placeBigLeaps(g.got.line, profile.bigLeapBars, form, us, melody, ctx, input, aimAt, [mode], inner, k.tension <= 0);
          if (big) return done(big, g);
        }
    return done(gots[0].got.line, gots[0]);
  }
  v3Fallbacks++;
  const v3 = planPhrase(k, profile, input, seed);
  return { ...v3, plan: null, fallback: 2 };
}

/**
 * Row N1 slice d (MELODY-SPEC 4.9, C54c): a planned line laid on a chain's onsets (Ambient: version 3's rhythm, the
 * unit the chain cell). Each onset takes the pitch the planned line sounds at its step (the first note's before it);
 * a strong onset whose pitch is not a tone of its chord takes the nearest note of the chord's ladder; the last onset
 * takes the planned closed ending's pitch, or the nearest of its chord's root, third or fifth where that is not one.
 * Every move is kept within a fifth: a pitch further from the note before takes the nearest candidate within a fifth.
 * Lengths, accents and onsets are the chain's. Deterministic: no draw.
 */
export function onChain(line: Line, chain: readonly Onset[], ctx: LineContext): Line {
  const ns = line.notes;
  if (!ns.length || !chain.length) return line;
  const strong = strongOnsets(chain.map((o) => o.at));
  const st = stair(ctx);
  const out: LineNote[] = [];
  chain.forEach((o, i) => {
    let j = 0;
    while (j + 1 < ns.length && ns[j + 1].at <= o.at) j++;
    const last = i === chain.length - 1;
    const chord = ctx.chordAt(o.at);
    const tones = (last ? chord.slice(0, 3) : chord).map(pc);
    let want = last ? ns[ns.length - 1].midi : ns[j].midi;
    let cands = st;
    if (last || strong[i]) {
      const lad = ladder(last ? chord.slice(0, 3) : chord, ctx).filter((m) => tones.includes(pc(m)));
      if (lad.length) cands = lad;
      if (!tones.includes(pc(want)) && lad.length) want = lad[nearestIndex(lad, want)];
    }
    const prev = out.length ? out[out.length - 1].midi : undefined;
    if (prev !== undefined && Math.abs(want - prev) > MAX_LEAP) {
      const near = cands.filter((m) => Math.abs(m - prev) <= MAX_LEAP);
      if (near.length) want = near[nearestIndex(near, want)];
    }
    out.push({ at: o.at, len: o.len, accent: o.accent, midi: want });
  });
  return { steps: line.steps, notes: out };
}

/**
 * Row N1 slice c (C51, C52a; MELODY-SPEC 4.3: a figure's "resolution is therefore always there"): every non-chord tone
 * of a planned line whose next onset is not a chord tone one scale step away (or the same pitch, a chord tone of its
 * own chord), as `nctResolved` counts it, is moved, from the last back: to a stair note off its chord one scale step
 * from that next note (still a figure), else to the next note's pitch, else to the nearest tone of its own chord. Each a
 * fifth at most from the note before; the first that leaves lineBreaks no worse, the top pitch no higher and sounding
 * in no more bars is kept; where none does, the note stays. The last two notes are the closed ending's and stay. Such a figure is left by an ending that moved the tone it
 * resolved into (4.7), or by a pool whose stair steps are wider than a scale step. Deterministic: no draw.
 */
export function resolveFigures(line: Line, ctx: LineContext): Line {
  const scale = [...ctx.scale].map(pc).sort((x, y) => x - y);
  const height = (m: number): number => Math.floor(m / 12) * scale.length + scale.filter((p) => p < pc(m)).length;
  const inScale = (m: number): boolean => scale.includes(pc(m));
  const tone = (m: number, at: number): boolean => ctx.chordAt(at).map(pc).includes(pc(m));
  const resolved = (ns: readonly LineNote[], i: number): boolean => {
    const n = ns[i];
    if (tone(n.midi, n.at)) return true;
    const next = ns[i + 1];
    if (!next || !tone(next.midi, next.at)) return false;
    return (inScale(n.midi) && inScale(next.midi) && Math.abs(height(next.midi) - height(n.midi)) === 1) || (next.midi === n.midi && inScale(n.midi));
  };
  let notes = line.notes.map((n) => ({ ...n }));
  if (notes.every((_, i) => resolved(notes, i))) return line;
  const top = (ns: readonly LineNote[]): number => Math.max(...ns.map((n) => n.midi));
  const peakUnits = (ns: readonly LineNote[]): number => new Set(ns.filter((n) => n.midi === top(ns)).map((n) => Math.floor(n.at / 16))).size;
  const st = stair(ctx);
  // The closed ending and the note before it are the endings' own (4.7, `endings`): left as they are.
  for (let i = notes.length - 3; i >= 0; i--) {
    if (resolved(notes, i)) continue;
    const n = notes[i];
    const next = notes[i + 1];
    const prev = notes[i - 1]?.midi;
    const chordTones = ladder(ctx.chordAt(n.at), ctx).filter((m) => tone(m, n.at)).sort((x, y) => Math.abs(x - n.midi) - Math.abs(y - n.midi));
    const figs = next && tone(next.midi, next.at) ? st.filter((m) => !tone(m, n.at) && Math.abs(height(m) - height(next.midi)) === 1).sort((x, y) => Math.abs(x - n.midi) - Math.abs(y - n.midi)) : [];
    const cands = [...figs, ...(next && tone(next.midi, next.at) ? [next.midi] : []), ...chordTones].filter((m) => prev === undefined || Math.abs(m - prev) <= MAX_LEAP);
    const before = lineBreaks({ steps: line.steps, notes }, ctx);
    for (const m of cands) {
      const trial = notes.map((x, j) => (j === i ? { ...x, midi: m } : x));
      if (!resolved(trial, i) || top(trial) > top(notes) || (top(trial) === top(notes) && peakUnits(trial) > peakUnits(notes))) continue;
      if (!noWorse(before, lineBreaks({ steps: line.steps, notes: trial }, ctx))) continue;
      notes = trial;
      break;
    }
  }
  return { ...line, notes };
}

/**
 * The profile's big leap (MELODY-SPEC 4.3, last bullet; section 5, Drum and bass: "the one big leap of a sixth or
 * octave opens B, then steps back"), placed on a planned line: in each stretch of `every` bars, one move of a sixth or
 * an octave (BIG_LEAPS) from a chord tone onto a tone of the chord sounding there, and the next note stepping back the
 * other way: one stair step (two semitones at most), or where `modes` allow it, a chord tone a fourth away at most
 * (spec 10.3's step back, as lineBreaks counts it). Onsets are tried at the start of a B unit, then of any developed
 * unit, then of any unit (4.3: "at a unit boundary"); with `inner` 1 then a developed unit's other onsets nearest the
 * stretch's middle, with 2 a stated unit's too (the last resort: A is heard again as A, 4.5). Each mode is [toward the contour
 * (`aimAt`, the shape's slope where the leap sounds; 0 takes either way), a chord-tone step back allowed, developed
 * units only]; for each onset the pitches nearest the note as planned. Neither ending is moved (one may be the step back
 * as it stands). Kept only where the line keeps every rule it kept (lineBreaks' outside, wide, ending, no worse back,
 * the big leaps counted exactly), a step back on a strong onset is a chord tone, one that is not resolves by a stair
 * step into the next note, and the one peak still holds. Deterministic: no draw. Null where a stretch finds none.
 */
export function placeBigLeaps(line: Line, every: number, form: readonly FormUnit[], us: number, melody: MelodyDef, ctx: LineContext, input: PlanInput, aimAt: (x: number) => number, modes: readonly (readonly [boolean, boolean, boolean])[], inner: 0 | 1 | 2 = 2, onChord = false): Line | null {
  const count = Math.max(1, Math.floor(line.steps / (16 * every)));
  const st = stair(ctx);
  const isTone = (m: number, at: number): boolean => input.chordAt(at).map(pc).includes(pc(m));
  const breaks = (l: Line, n: number) => lineBreaks(l, { ...ctx, end: true, bigAt: undefined, bigLeaps: n });
  const units = form.length;
  const h = form.findIndex((f) => f.cad === "open");
  const fixed = new Set([line.notes.length - 1, h >= 0 ? lastOf(line.notes, h, us) : -1]);
  const peakOk = (l: Line): boolean => {
    if (melody.peak !== "once" || units < 2) return true;
    const top = Math.max(...l.notes.map((n) => n.midi));
    return new Set(l.notes.filter((n) => n.midi === top).map((n) => Math.floor(n.at / us))).size === 1;
  };
  let cur = line;
  for (let b = 0; b < count; b++) {
    const from = (b * line.steps) / count;
    const to = ((b + 1) * line.steps) / count;
    const ns = cur.notes;
    const backBefore = breaks(cur, b).back;
    const strong = strongOnsets(ns.map((n) => n.at));
    const starts = (want: (u: number) => boolean): number[] =>
      form.flatMap((_, u) => {
        const i = ns.findIndex((n) => n.at >= u * us && n.at < (u + 1) * us);
        return want(u) && i >= 0 && ns[i].at >= from && ns[i].at < to ? [i] : [];
      });
    const mid = (from + to) / 2;
    const rest = ns.map((_, i) => i).filter((i) => ns[i].at >= from && ns[i].at < to).sort((x, y) => Math.abs(ns[x].at - mid) - Math.abs(ns[y].at - mid) || x - y);
    // A stated unit (a, A) is heard again as stated (4.5): its onsets come last.
    const inDev = (i: number): boolean => !isStated(form[Math.min(units - 1, Math.floor(ns[i].at / us))].slot);
    // Unit starts first (4.3: "at a unit boundary"; B's, then a developed unit's, then any); with `inner` 1 a developed
    // unit's other onsets, with 2 a stated unit's too (A is heard again as A, 4.5: the last resort).
    const order = [...new Set([...starts((u) => form[u].slot === "B"), ...starts((u) => !isStated(form[u].slot)), ...starts(() => true), ...(inner >= 1 ? rest.filter(inDev) : []), ...(inner >= 2 ? rest : [])])];
    let placed: Line | null = null;
    // First a leap toward the contour (up where the unit's anchor sits above the one before, down where below), at
    // any onset in the order; then a leap either way.
    for (const [pass, chordBack, devOnly] of modes) {
      for (const i of devOnly ? order.filter(inDev) : order) {
        // An ending is not moved: it may be the step back only as it stands.
        if (i < 1 || i + 1 >= ns.length || fixed.has(i)) continue;
        const p = ns[i - 1].midi;
        if (!isTone(p, ns[i - 1].at)) continue;
        const aim = aimAt(ns[i].at / line.steps);
        const cands = ladder(input.chordAt(ns[i].at), ctx)
          .filter((m) => BIG_LEAPS.includes(Math.abs(m - p)) && (!pass || aim === 0 || sign(m - p) === aim))
          .sort((x, y) => Math.abs(x - ns[i].midi) - Math.abs(y - ns[i].midi) || x - y);
        for (const m of cands) {
          // The step back: one stair step (two semitones at most); with `chordBack`, else a chord tone a fourth away at
          // most, as lineBreaks counts it (spec 10.3).
          const step = st[st.indexOf(m) - sign(m - p)];
          const tone = ladder(input.chordAt(ns[i + 1].at), ctx).filter((x) => sign(x - m) === -sign(m - p) && Math.abs(x - m) <= BACK_MAX).sort((x, y) => Math.abs(x - m) - Math.abs(y - m))[0];
          let back = step !== undefined && Math.abs(step - m) <= 2 && (!chordBack || !strong[i + 1] || isTone(step, ns[i + 1].at)) ? step : chordBack ? tone : undefined;
          // `onChord` (Tension 0, W2 slice b: every onset a chord tone): a stair step back off the chord gives way to
          // the chord tone a fourth away at most, or the leap is not placed here.
          if (onChord && back !== undefined && !isTone(back, ns[i + 1].at)) back = tone;
          if (back === undefined) continue;
          if (fixed.has(i + 1) && back !== ns[i + 1].midi) continue;
          if (strong[i + 1] && !isTone(back, ns[i + 1].at)) continue;
          const after = ns[i + 2];
          // The note after the step back is a chord tone, or the step back resolves into it by one stair step (or holds).
          if (!isTone(back, ns[i + 1].at) && !(after && isTone(after.midi, after.at) && (after.midi === back || Math.abs(st.indexOf(after.midi) - st.indexOf(back)) === 1))) continue;
          const next: Line = { ...cur, notes: ns.map((n, j) => (j === i ? { ...n, midi: m } : j === i + 1 ? { ...n, midi: back } : n)) };
          const x = breaks(next, b + 1);
          if (x.outside || x.wide || x.ending || x.big || x.back > backBefore || !peakOk(next)) continue;
          placed = next;
          break;
        }
        if (placed) break;
      }
      if (placed) break;
    }
    if (!placed) return null;
    cur = placed;
  }
  return cur;
}

/**
 * The big leap's ways, best first, each tried on every attempt's phrase before the next: [toward the contour, a chord
 * tone a fourth away at most may be the step back, in a developed unit only]. A stair step back comes before any
 * chord-tone step back, a developed unit (B, A′) before a stated one (A is heard again as A, 4.5), the contour's way
 * before the other.
 */
const BIG_TRIES: readonly (readonly [boolean, boolean, boolean])[] = [
  [true, false, true], [true, false, false], [true, true, true], [true, true, false],
  [false, false, true], [false, false, false], [false, true, true], [false, true, false],
];

interface BuildArgs {
  k: LeadKnobs;
  melody: MelodyDef;
  style: PlannedStyle;
  motif: Motif;
  form: FormUnit[];
  drawn: Move[][];
  rungs: number[];
  ref: number[];
  ctx: LineContext;
  input: PlanInput;
  steps: number;
  us: number;
  units: number;
  minRest: number;
  stride: number;
  rng: Rng;
  /** Skip the step back owed inside a unit (W3 slice b), for the second run of attempts only. */
  loose?: boolean;
}

/** Realise a unit at an anchor: as the motif lies where the note before allows it (no leap break), else by realizeUnit from it. */
function realizeFrom(motif: Motif, anchor: number, chordAt: (s: number) => readonly number[], ctx: LineContext, prev?: number, stated = false): RealizedUnit {
  const free = realizeUnit(motif, anchor, chordAt, ctx);
  if (prev === undefined || (free.plain === 0 && free.breaks === 0 && leapBreaks(free.notes, chordAt, ctx, prev) === 0)) return free;
  // A restatement of the motif as stated (a, A) keeps its notes where the move into it is a fifth at most: the
  // step back after a leap into it is not asked at the unit boundary, so A is heard again as A (4.5).
  const d = Math.abs((free.notes[0]?.midi ?? prev) - prev);
  if (stated && free.breaks === 0 && (d <= MAX_LEAP || (ctx.octave && d === OCTAVE))) return free;
  return realizeUnit(motif, anchor, chordAt, ctx, prev);
}

function buildPhrase(a: BuildArgs, allowCopy = true): { line: Line; moves: Move[][]; plain: number; beforeEnd: number; openMidi?: number; endRoles?: MotifRole[] } | null {
  const { melody, motif, form, ctx, input, us, units, steps } = a;
  // Each unit's motif under its moves, then the closed ending's rhythm on the last unit.
  const devs = form.map((_, u) => {
    let d: Developed = { move: "repeat", motif, shift: 0 };
    const used: Move[] = [];
    // B in a two-unit Phrase keeps A's first half (4.5, V1; Lo-fi, Downtempo): its move is made of the second half only.
    const keepHalf = a.style === "phrase" && units === 2 && form[u].slot === "B" && motif.steps >= 32;
    const mover = (mv: Move, m: Motif): Developed => (keepHalf ? halfMove(mv, m, melody, a.rng) : applyMove(mv, m, melody, a.rng));
    for (const mv of a.drawn[u]) {
      const next = mover(mv, d.motif);
      // A move that comes back as repeat leaves the moves before it standing (Hook's tail, then displace).
      d = { move: next.move === "repeat" ? d.move : next.move, motif: next.motif, shift: d.shift + next.shift };
      if (next.move !== "repeat") used.push(next.move);
    }
    // Where the move drawn breaks a rule of 4.3, or leaves the unit as stated, the slot's other moves (and `sequence`
    // the other way) are tried before the unit falls back to `repeat` (4.4), so Variation stays audible: a pair
    // (Hook's tail and displace) one move at a time, then the other moves, then each drawing move drawn again (cap
    // MOTIF_DRAWS in all), `displace` last. Drawn once, before the passes.
    const alts: Developed[] = [];
    // A developed slot always differs (4.5, V1; W3 slice d): a drawn move that came back as `repeat` is a slot to
    // develop too, and after the slot's own moves it takes `sequence` by one rung (either way), then `tail` on its last
    // tone alone; only then `repeat`, which `moves` records.
    if (a.drawn[u][0] !== "repeat") {
      const seen = new Set<string>([JSON.stringify(d.motif.notes)]);
      const add = (x: Developed): void => {
        const key = JSON.stringify(x.motif.notes) + (x.move === "sequence" ? x.shift : "");
        if (x.move !== "repeat" && !seen.has(key)) alts.push(x), seen.add(key);
      };
      const lastDisplace = (xs: Move[]): Move[] => [...xs].sort((x, y) => (x === "displace" ? 1 : 0) - (y === "displace" ? 1 : 0));
      if (a.drawn[u].length > 1) for (const mv of lastDisplace(a.drawn[u])) add(mover(mv, motif));
      if (d.move === "sequence" && a.drawn[u].length === 1) alts.push({ ...d, shift: -d.shift });
      const others = slotMoves(a.style, form[u].slot).filter((mv) => mv !== a.drawn[u][0] && (melody.moves[mv] ?? 0) > 0);
      for (const mv of others) add(mover(mv, motif));
      const redraw = lastDisplace([...new Set([...a.drawn[u], ...others])]).filter((mv) => mv !== "sequence" && mv !== "repeat");
      for (let t = 1; t < MOTIF_DRAWS; t++) for (const mv of redraw) add(mover(mv, motif));
      // The way the contour moves into this unit first, so Shape stays heard (Lo-fi: Rise against Fall).
      const way = u > 0 && a.rungs[u] < a.rungs[u - 1] ? -1 : 1;
      for (const shift of [way, -way]) add({ move: "sequence", motif, shift });
      add(tailLast(motif, melody, a.rng));
    }
    return { d, used: used.length ? used : (["repeat"] as Move[]), alts };
  });
  const halfFrom = units >= 2 ? units / 2 : 0;
  const halfLongest = Math.max(0, ...devs.slice(halfFrom, units - 1).flatMap((x) => x.d.motif.notes.map((n) => n.len)));
  const endNotes = (dm: Motif): Motif => ({ ...dm, notes: endUnit(a.style === "drift" ? unheld(dm.notes) : dm.notes, (units - 1) * us, steps, a.minRest, halfLongest) });
  // One peak gives way where the window is under an octave (4.6, V1: Range near 0).
  const peakOnce = melody.peak === "once" && units >= 2 && ctx.hi - ctx.lo >= OCTAVE;
  const lastNotes = endNotes(devs[units - 1].d.motif).notes;
  const endAt = (units - 1) * us + (lastNotes[lastNotes.length - 1]?.at ?? 0);
  let ceiling: number | undefined;
  let peakUnit = -1;
  for (let pass = 0; pass < 6; pass++) {
    const notes: RealizedNote[] = [];
    const unitMax: number[] = [];
    const moves: Move[][] = [];
    let plain = 0;
    let endRoles: MotifRole[] | undefined;
    let prev: number | undefined;
    const copied: number[] = [];
    for (let u = 0; u < units; u++) {
      const top = u * us;
      const cAt = (s: number): readonly number[] => input.chordAt(top + s);
      // Where the motif is stated next, this unit's last note lies a fifth at most from its first note, so it is heard
      // as stated: a unit that is not itself a copy is realised up to two rungs toward it where it would not.
      const q = u + 1 < units && isStated(form[u + 1].slot) ? notes[0]?.midi : undefined;
      const one = (extra: number, strict = true, yieldRepeat = false, relax = false) => {
        const realiseWith = (dm: Motif, shift: number, lower: number): RealizedUnit => {
          const r = Math.max(0, Math.min(a.ref.length - 1, a.rungs[u] + shift + extra - lower));
          const mm = u === units - 1 ? endNotes(dm) : dm;
          return realizeFrom(mm, a.ref[r], cAt, ctx, prev, isStated(form[u].slot) && dm === motif);
        };
        // A developed unit whose notes are the statement's is not developed (4.5: Variation is heard), so it is
        // treated as a move that broke a rule: the slot's other moves are tried before `repeat`.
        // A unit that ends a half has its last pitch set by the ending (4.7), and a figure into it follows it, so
        // neither pitch is counted.
        const develop = devs[u].d.move !== "repeat" || devs[u].alts.length > 0;
        const stated = develop ? realiseWith(motif, 0, 0).notes : null;
        const setByEnd = (i: number, n: number): boolean => form[u].cad !== null && (i === n - 1 || (i === n - 2 && stated![i].role !== "tone"));
        const asStated = (x: RealizedUnit): boolean =>
          stated !== null &&
          x.notes.length === stated.length &&
          x.notes.every((n, i) => n.at === stated[i].at && n.len === stated[i].len && (n.midi === stated[i].midi || setByEnd(i, stated.length)));
        // `yieldRepeat` (W3 slice b, 4.3): the unit before a statement yields, as the motif restated, where no move of
        // it leaves the statement within a fifth.
        const own: { d: Developed; used: Move[] } = yieldRepeat ? { d: { move: "repeat", motif, shift: 0 }, used: ["repeat"] } : devs[u];
        let g = guardMove(own.d, motif, (m, shift) => realiseWith(m, shift, 0));
        let dev: { d: Developed; used: Move[] } = own;
        if (!yieldRepeat && develop && (g.dev.move === "repeat" || asStated(g.unit))) {
          // First a move heard as developed; where none is, a move that keeps 4.3 (as before), else what was drawn.
          const reverted = g.dev.move === "repeat";
          if (reverted) dev = { d: g.dev, used: ["repeat"] };
          let found = false;
          for (const heard of reverted ? [true, false] : [true]) {
            for (const alt of devs[u].alts) {
              const h = guardMove(alt, motif, (m, shift) => realiseWith(m, shift, 0));
              if (h.dev.move === "repeat" || (heard && asStated(h.unit))) continue;
              g = h;
              dev = { d: alt, used: [alt.move] };
              found = true;
              break;
            }
            if (found) break;
          }
          // W3 slice d (4.5, V1: a developed slot always differs): where the motif as stated is itself realised only
          // as 4.3's plain restatement at this anchor, a move realised the same way, with no leap break, is no worse
          // than `repeat`; the first whose notes are not the statement's is played.
          if (!found && reverted && g.unit.plain > 0)
            for (const alt of devs[u].alts) {
              const x = realiseWith(alt.motif, alt.shift, 0);
              if (x.breaks || asStated(x)) continue;
              g = { dev: alt, unit: x };
              dev = { d: alt, used: [alt.move] };
              break;
            }
        }
        let unit = g.unit;
        if (ceiling !== undefined && u !== peakUnit) {
          const c = ceiling;
          const high = (x: RealizedUnit): boolean => Math.max(...x.notes.map((n) => n.midi)) >= c;
          for (let lower = 1; lower <= PEAK_TRIES && high(unit); lower++) {
            const x = realiseWith(dev.d.motif, dev.d.shift, lower);
            if (!high(x)) unit = x;
            else {
              // The redo toward the note before can climb back: the unit as it lies at the lower anchor, where the
              // move into it is no wider than a fifth.
              const r = Math.max(0, Math.min(a.ref.length - 1, a.rungs[u] + dev.d.shift + extra - lower));
              const y = realizeUnit(u === units - 1 ? endNotes(dev.d.motif) : dev.d.motif, a.ref[r], cAt, ctx);
              if (!high(y) && !y.breaks && (prev === undefined || Math.abs(y.notes[0].midi - prev) <= MAX_LEAP)) unit = y;
            }
          }
        }
        const out = unit.notes.map((n) => ({ ...n, at: n.at + top }));
        if (form[u].cad === "open" && out.length) {
          const i = out.length - 1;
          // The note before the one before the open ending: a leap into that note owes the step back (4.3).
          const pp = i >= 2 ? out[i - 2].midi : i === 1 ? prev : notes[notes.length - 2]?.midi;
          const open = openPitch(out[i], out[i - 1]?.midi ?? prev, ctx, input, endAt, ceiling !== undefined && peakUnit !== u ? ceiling : undefined, q, i >= 1 ? pp : undefined, strict, relax, a.style === "phrase" && units >= 16);
          if (open === undefined) return null;
          out[i] = { ...out[i], midi: open, role: "tone" };
          followEnding(out, i, stair(ctx), prev, ctx.scale);
        }
        return { unit, dev, out };
      };
      // A restatement on the same chords as the first statement is the first statement's notes, where the move into
      // it is a fifth at most: A is heard again as A (4.5), at whatever height the one peak left it.
      const copy = (): ReturnType<typeof one> => {
        if (!allowCopy || u === 0 || !isStated(form[u].slot) || devs[u].d.motif !== motif || u === units - 1 || form[0].cad) return null;
        for (let s = 0; s < us; s++) if (!sameChord(input.chordAt(s), cAt(s))) return null;
        const first = notes.filter((n) => n.at < us);
        if (!first.length || (prev !== undefined && Math.abs(first[0].midi - prev) > MAX_LEAP)) return null;
        if (form[u].cad === "open") return null;
        copied.push(u);
        return { unit: { notes: first, anchor: 0, tries: 0, plain: 0, breaks: 0 }, dev: devs[u], out: first.map((n) => ({ ...n, at: n.at + top })) };
      };
      const copiedHere = copy();
      let got = copiedHere ?? one(0);
      const far = (x: typeof got): boolean => !!x && q !== undefined && Math.abs(x.out[x.out.length - 1].midi - q) > MAX_LEAP;
      if (far(got) && !copiedHere) {
        const dir = sign((q as number) - (got as NonNullable<typeof got>).out[(got as NonNullable<typeof got>).out.length - 1].midi);
        let near = false;
        for (const extra of [dir, 2 * dir]) {
          const x = one(extra);
          if (x && !x.unit.breaks && !far(x)) {
            got = x;
            near = true;
            break;
          }
        }
        // A statement is never bent (4.3, V1; C49a): where the anchor's two rungs toward it do not bring it within a
        // fifth, the unit before it becomes `repeat`, at its anchor and the same two rungs.
        if (!near && devs[u].d.move !== "repeat")
          for (const extra of [0, dir, 2 * dir]) {
            const x = one(extra, true, true);
            if (x && !x.unit.breaks && !far(x)) {
              got = x;
              break;
            }
          }
      }
      // Where the open ending finds no third or fifth within a fifth of the note before it at this anchor, a rung
      // either side (W2 slice b: Lo-fi at Tension 0, seed 1871238375, fell back to version 3 for want of one).
      if (!got && !copiedHere) got = one(-1) ?? one(1);
      // W3 slice b (4.3): an open ending that cannot be the step back owed before it, at any of the three anchors, is
      // placed as before; the phrase's check then refuses it where the step back is owed inside the unit.
      if (!got && !copiedHere) got = one(0, false) ?? one(-1, false) ?? one(1, false);
      // W3 slice c (4.7): a window under an octave, or Register clamped at the edge, may hold no fifth or third in
      // reach: the open ending then takes any ladder note, the closing pitch last.
      if (!got && !copiedHere) got = one(0, false, false, true) ?? one(-1, false, false, true) ?? one(1, false, false, true);
      if (!got) return null;
      const { unit, dev } = got;
      if (unit.plain) plain++;
      if (unit.breaks) return null;
      notes.push(...got.out);
      if (u === units - 1) endRoles = got.out.map((n) => (n as RealizedNote).role);
      unitMax.push(Math.max(...unit.notes.map((n) => n.midi)));
      moves.push(dev.used);
      prev = notes[notes.length - 1]?.midi;
    }
    if (ceiling !== undefined) {
      lowerPeaks(notes, us, peakUnit, ceiling, a);
      // A copied restatement follows its first statement note for note, as the peak left it.
      const first = notes.filter((n) => n.at < us);
      for (const u of copied) {
        const at = notes.findIndex((n) => Math.floor(n.at / us) === u);
        first.forEach((n, j) => (notes[at + j] = { ...n, at: n.at + u * us }));
      }
    }
    const ended = endings(notes, form, us, a, ceiling !== undefined ? { unit: peakUnit, below: ceiling } : undefined);
    if (!ended) return null;
    // W3 slice c (4.7): the closed ending relaxed past root, third and fifth (a window with none in reach); returned by
    // `endings` with the line and passed to `check`, not left on the shared args (W3 fix, M5).
    const { relaxedEnd, ...line } = ended;
    const h = form.findIndex((f) => f.cad === "open");
    const extra = { beforeEnd: notes[notes.length - 2]?.midi ?? notes[notes.length - 1].midi, openMidi: h >= 0 ? line.notes[lastOf(line.notes, h, us)]?.midi : undefined, endRoles };
    if (!peakOnce) return check(line, a, relaxedEnd) ? { line, moves, plain, ...extra } : null;
    const top = Math.max(...line.notes.map((n) => n.midi));
    const holders = new Set(line.notes.filter((n) => n.midi === top).map((n) => Math.floor(n.at / us)));
    if (holders.size === 1) return check(line, a, relaxedEnd) ? { line, moves, plain, ...extra } : null;
    // The one peak: the holder with the highest planned anchor keeps it, the others are realised lower.
    // A stated unit (A) is heard again as itself, so it keeps the peak only where no other unit can.
    const dev = [...holders].filter((u) => !isStated(form[u].slot));
    // Where only stated units reach it, they all go lower and the developed unit that sounds highest takes the peak.
    const others = form.flatMap((f, u) => (isStated(f.slot) ? [] : [u]));
    peakUnit = dev.length
      ? dev.sort((x, y) => a.rungs[y] - a.rungs[x] || x - y)[0]
      : allowCopy && others.length && holders.size > 1
        ? others.sort((x, y) => unitMax[y] - unitMax[x] || x - y)[0]
        : [...holders].sort((x, y) => a.rungs[y] - a.rungs[x] || x - y)[0];
    ceiling = top;
  }
  return null;
}

/**
 * The one peak's last resort (4.6): where a unit other than the peak's still reaches the peak pitch after being
 * realised lower (its window too narrow to lower it whole), each such tone not resolving a figure moves down its
 * chord's ladder, a rung at a time (at most two), and each such figure becomes the neighbour below the tone it
 * resolves to, keeping every move a fifth at most.
 */
function lowerPeaks(notes: RealizedNote[], us: number, peakUnit: number, ceiling: number, a: BuildArgs): void {
  notes.forEach((n, i) => {
    if (Math.floor(n.at / us) === peakUnit || n.midi < ceiling) return;
    const st = stair(a.ctx);
    const next = notes[i + 1];
    if (n.role !== "tone") {
      // A figure on the peak pitch becomes the neighbour below the tone it resolves to.
      const below = next ? st[st.indexOf(next.midi) - 1] : undefined;
      if (below !== undefined && below < ceiling && (!notes[i - 1] || Math.abs(below - notes[i - 1].midi) <= MAX_LEAP)) notes[i] = { ...n, role: "neighbour", midi: below };
      return;
    }
    const fig = notes[i - 1] && notes[i - 1].role !== "tone" ? i - 1 : -1;
    const l = ladder(a.input.chordAt(n.at), a.ctx);
    for (const m of l.filter((x) => x < ceiling).reverse().slice(0, 2)) {
      // A figure resolving into the tone moves with it: the neighbour below its new pitch.
      const f = fig >= 0 ? st[st.indexOf(m) - 1] : undefined;
      if (fig >= 0 && (f === undefined || (notes[fig - 1] && Math.abs(f - notes[fig - 1].midi) > MAX_LEAP))) continue;
      const before = fig >= 0 ? (f as number) : notes[i - 1]?.midi;
      if ((before === undefined || Math.abs(m - before) <= MAX_LEAP) && (!notes[i + 1] || Math.abs(m - notes[i + 1].midi) <= MAX_LEAP)) {
        notes[i] = { ...n, midi: m };
        if (fig >= 0) notes[fig] = { ...notes[fig], role: "neighbour", midi: f as number };
        return;
      }
    }
  });
}

/**
 * The steps back owed inside a unit and not taken (MELODY-SPEC 4.3, V1; C49e): lineBreaks' `back`, counted where the
 * note that should step back lies in the same unit as the leap's landing note, and is neither the phrase's last note
 * (the closed ending: the root wins) nor the leap's landing on a stated unit's first note (the restatement wins). The
 * indices of the notes that should have stepped back.
 */
export function unitBackBreaks(line: Line, ctx: LineContext, form: readonly FormUnit[], us: number): number[] {
  const ns = line.notes;
  const c: LineContext = { ...ctx, end: false, bigAt: undefined, bigLeaps: undefined };
  const out: number[] = [];
  const u = (j: number): number => Math.min(form.length - 1, Math.floor(ns[j].at / us));
  let before = 0;
  for (let i = 1; i < ns.length; i++) {
    const b = lineBreaks({ ...line, notes: ns.slice(0, i + 1) }, c).back;
    if (b > before && i < ns.length - 1 && i >= 2 && u(i - 1) === u(i)) {
      const landsOnStated = u(i - 2) !== u(i - 1) && isStated(form[u(i - 1)].slot);
      if (!landsOnStated) out.push(i);
    }
    before = b;
  }
  return out;
}

export const lastOf = (ns: readonly LineNote[], u: number, us: number): number => ns.map((n, i) => (Math.floor(n.at / us) === u ? i : -1)).filter((i) => i >= 0).pop() ?? -1;

/**
 * The open ending (4.7): the fifth or the third of the chord under the first half's last note, a fifth at most from
 * the note before, nearest the note as realised; never on the pitch class the phrase will close on where another
 * fits (the last chord's root, then its third), and under the peak's pitch when another unit holds it.
 */
function openPitch(n: LineNote, p: number | undefined, ctx: LineContext, input: PlanInput, endAt: number, below?: number, q?: number, pp?: number, strict = true, relax = false, third = false): number | undefined {
  const c = input.chordAt(n.at);
  const fin = input.chordAt(endAt);
  const l = ladder(c, ctx);
  // W3 slice c (4.7, a window under an octave, or Register clamped at the instrument's edge): where neither the fifth
  // nor the third is in reach, any ladder note (the closing pitch last, by the cost below).
  const cands = l
    .filter((m) => relax || pc(m) === pc(c[2] ?? -1) || pc(m) === pc(c[1] ?? -1))
    .filter((m) => (p === undefined || Math.abs(m - p) <= MAX_LEAP) && (below === undefined || m < below));
  // W3 slice b (4.3): where the note before it was reached by a leap, the open ending is the step back (a chord tone
  // the other way, a fourth at most), inside its unit.
  const owed = p !== undefined && pp !== undefined && Math.abs(p - pp) > LEAP_OVER ? -sign(p - pp) : 0;
  const noBack = (m: number): boolean => owed !== 0 && !(sign(m - (p as number)) === owed && Math.abs(m - (p as number)) <= BACK_MAX);
  // Phrase at U = 16 (4.5): the first period closes on the third, so the third comes first there.
  const cost = (m: number): number =>
    (q !== undefined && Math.abs(m - q) > MAX_LEAP ? 200 : 0) +
    (relax && pc(m) !== pc(c[2] ?? -1) && pc(m) !== pc(c[1] ?? -1) ? 300 : 0) +
    (third ? (pc(m) === pc(c[1] ?? -1) ? 0 : 150) : pc(m) === pc(fin[0]) ? 100 : pc(m) === pc(fin[1] ?? -1) ? 50 : 0) +
    Math.abs(m - n.midi);
  const backs = cands.filter((m) => !noBack(m));
  return (backs.length || strict ? backs : cands).sort((x, y) => cost(x) - cost(y) || x - y)[0];
}

/** The endings (4.7) set on a realised phrase: the closed one on its last note, the open one at the first half's end. */
/**
 * A figure whose tone an ending moved (4.7) follows it, so it still resolves by step (4.2 step 4, 4.3: "its resolution
 * is therefore always there"): an anticipation takes the new pitch; an appoggiatura or neighbour the stair step above
 * (else below) it; a passing figure the stair step before it on the side of the note before. Kept a fifth at most from
 * the note before; where no pitch is, the figure is left as it was.
 */
function followEnding(notes: RealizedNote[], i: number, st: readonly number[], prev?: number, scale?: readonly number[]): void {
  const f = notes[i - 1];
  if (!f || f.role === "tone") return;
  const to = notes[i].midi;
  const j = st.indexOf(to);
  if (j < 0) return;
  // W2: resolved as nctResolved hears it, one scale step from the tone (a stair step on a pentatonic pool may be two).
  const sc = (scale ?? []).map(pc).sort((x, y) => x - y);
  const height = (m: number): number => Math.floor(m / 12) * sc.length + sc.filter((p) => p < pc(m)).length;
  const one = (x: number): boolean => !sc.length || Math.abs(height(x) - height(to)) === 1;
  const k = st.indexOf(f.midi);
  if (f.midi === to || (k >= 0 && Math.abs(k - j) === 1 && one(f.midi))) return;
  const b = notes[i - 2]?.midi ?? prev;
  const d = b === undefined ? 1 : sign(b - to) || 1;
  const cands = f.role === "anticipation" ? [to] : f.role === "passing" ? [st[j + d], st[j - d]] : [st[j + 1], st[j - 1]];
  const m = cands.find((x) => x !== undefined && one(x) && (b === undefined || Math.abs(x - b) <= MAX_LEAP));
  if (m !== undefined) notes[i - 1] = { ...f, midi: m };
  // No figure one scale step from the moved tone: the link sounds that tone early, as 4.3 does on a pentatonic stair.
  else if (sc.length && (b === undefined || Math.abs(to - b) <= MAX_LEAP)) notes[i - 1] = { ...f, midi: to, role: "tone" };
}

function endings(ns: RealizedNote[], form: readonly FormUnit[], us: number, a: BuildArgs, peak?: { unit: number; below: number }): (Line & { relaxedEnd: boolean }) | null {
  const under = (m: number, at: number): boolean => !peak || Math.floor(at / us) === peak.unit || m < peak.below;
  const { ctx, input, stride, melody } = a;
  const notes = ns.map((n) => ({ ...n }));
  if (!notes.length) return null;
  const st = stair(ctx);
  const last = notes.length - 1;
  const before = notes[last - 1]?.midi ?? notes[last].midi;
  const chord = input.chordAt(notes[last].at);
  const l = ladder(chord, ctx);
  const near = (want: number): number[] => l.filter((m) => pc(m) === pc(want) && Math.abs(m - before) <= MAX_LEAP && under(m, notes[last].at)).sort((x, y) => Math.abs(x - before) - Math.abs(y - before));
  const rung = (m: number): number => nearestIndex(l, m);
  const inStride = (m: number): boolean => Math.abs(l.indexOf(m) - rung(before)) <= stride;
  const h = form.findIndex((f) => f.cad === "open");
  const openAt = h >= 0 ? lastOf(notes, h, us) : -1;
  const openMidi = openAt >= 0 ? notes[openAt].midi : undefined;
  const third = chord[1] !== undefined ? near(chord[1]) : [];
  const high = melody.closed === "high" ? [...near(chord[0]), ...(chord[2] !== undefined ? near(chord[2]) : [])].filter(inStride).sort((x, y) => y - x) : [];
  // Where the ladder holds neither the root nor the third in reach (a pool that leaves them out, Minimal techno's
  // [0, 3, 7] over a chord on another degree), the fifth: spec 10.3's ending is the root, third or fifth (row N1, C52b).
  const fifth = chord[2] !== undefined ? near(chord[2]) : [];
  const pref = [...high, ...near(chord[0]).filter(inStride), ...third, ...near(chord[0])];
  // W3 slice c (4.7, a window under an octave or Register at the edge): then the ladder note nearest the note before.
  const nearest = l.filter((m) => Math.abs(m - before) <= MAX_LEAP && under(m, notes[last].at)).sort((x, y) => Math.abs(x - before) - Math.abs(y - before) || x - y);
  const all = [...pref, ...fifth, ...nearest];
  // The closed ending set on `ns`: its last note, the approach by one stair step through a weak onset, and the figure
  // before it following it (4.7, 4.3).
  const closeOn = (ns: RealizedNote[], m: number): void => {
    ns[last] = { ...ns[last], midi: m, role: "tone" };
    // Approached by one stair step from the side opposite the move before, through a weak onset (a passing figure).
    if (last >= 2) {
      const strong = strongOnsets(ns.map((n) => n.at));
      const j = st.indexOf(m);
      const pen = ns[last - 1].midi;
      if (!strong[last - 1] && j >= 0 && Math.abs(st.indexOf(pen) - j) !== 1) {
        const d = sign(pen - ns[last - 2].midi) || 1;
        const cand = st[j + d] ?? st[j - d];
        // At Tension 0 no note leaves the chord (W2, 4.2 step 4, 4.10): the approach only where it is a chord tone, and
        // then a tone, which `followEnding` leaves where it is (W2 slice b: it moved Breakbeat's D over B minor to A).
        const fits = (c: number): boolean => a.k.tension > 0 || a.input.chordAt(ns[last - 1].at).map(pc).includes(pc(c));
        // W3 slice b (4.3): not where the note before it was reached by a leap and the approach would not step back.
        const p2 = ns[last - 2].midi;
        const p3 = ns[last - 3]?.midi;
        const backOk = (c: number): boolean =>
          p3 === undefined || Math.abs(p2 - p3) <= LEAP_OVER || (sign(c - p2) === -sign(p2 - p3) && (Math.abs(st.indexOf(c) - st.indexOf(p2)) === 1 || (a.input.chordAt(ns[last - 1].at).map(pc).includes(pc(c)) && Math.abs(c - p2) <= BACK_MAX)));
        if (cand !== undefined && fits(cand) && backOk(cand) && Math.abs(cand - ns[last - 2].midi) <= MAX_LEAP && under(cand, ns[last - 1].at)) ns[last - 1] = { ...ns[last - 1], midi: cand, role: a.k.tension > 0 ? "passing" : "tone" };
      }
    }
    followEnding(ns, last, st, undefined, a.ctx.scale);
  };
  // Where the note before the ending is not a chord tone, an ending it resolves into by step (or holds into) comes
  // first: a closing pitch the figure cannot follow within a fifth would leave it unresolved (row N1, C51: Roll's
  // seed 42596 left B over F major a tritone from the closing F).
  const resolves = (m: number): boolean => {
    const ns = notes.map((n) => ({ ...n }));
    closeOn(ns, m);
    const f = ns[last - 1];
    if (!f || input.chordAt(f.at).map(pc).includes(pc(f.midi))) return true;
    const k = st.indexOf(f.midi);
    return f.midi === m || (k >= 0 && Math.abs(st.indexOf(m) - k) === 1);
  };
  // Of the first's pitch class (the root, or the third where it comes first), the one that leaves the fewest steps back
  // owed after a leap (4.3, spec 10.3: "then a step back"), the first where they tie.
  const backs = (m: number): number => {
    const ns = notes.map((n) => ({ ...n }));
    closeOn(ns, m);
    return lineBreaks({ steps: a.steps, notes: ns }, { ...ctx, end: false }).back;
  };
  const ok = pref.filter((m) => m !== openMidi && resolves(m));
  const tier = ok.filter((m) => pc(m) === pc(ok[0]));
  const least = tier.length ? Math.min(...tier.map(backs)) : 0;
  const close = tier.find((m) => backs(m) === least) ?? all.find((m) => m !== openMidi) ?? all[0];
  const relaxedEnd = close !== undefined && !pref.includes(close) && !fifth.includes(close);
  if (close === undefined) return null;
  if (close === openMidi) {
    // The only ending in reach is the open ending's pitch: the open ending moves to its chord's other tone (4.7).
    const c = input.chordAt(notes[openAt].at);
    const p = notes[openAt - 1]?.midi;
    const q = notes[openAt + 1]?.midi;
    const other = ladder(c, ctx)
      .filter((m) => m !== close && (pc(m) === pc(c[1] ?? -1) || pc(m) === pc(c[2] ?? -1)) && under(m, notes[openAt].at))
      .filter((m) => (p === undefined || Math.abs(m - p) <= MAX_LEAP) && (q === undefined || Math.abs(m - q) <= MAX_LEAP))
      .sort((x, y) => Math.abs(x - close) - Math.abs(y - close))[0];
    // W3 slice c (4.7): then any ladder note that is not the closing pitch, then the closing pitch itself, held
    // shorter than the close.
    const any = other ?? ladder(c, ctx)
      .filter((m) => m !== close && under(m, notes[openAt].at))
      .filter((m) => (p === undefined || Math.abs(m - p) <= MAX_LEAP) && (q === undefined || Math.abs(m - q) <= MAX_LEAP))
      .sort((x, y) => Math.abs(x - close) - Math.abs(y - close))[0];
    if (any !== undefined) notes[openAt] = { ...notes[openAt], midi: any };
    else if (notes[openAt].len >= notes[last].len) {
      if (notes[last].len < 2) return null;
      notes[openAt] = { ...notes[openAt], len: notes[last].len - 1 };
    }
  }
  closeOn(notes, close);
  if (openAt > 0) followEnding(notes, openAt, st, undefined, a.ctx.scale);
  return { steps: a.steps, notes: notes.map(({ at, len, accent, midi }) => ({ at, len, accent, midi })), relaxedEnd };
}

/**
 * The phrase's rules (Done-when of M3), checked on the finished line: no outside, wide or ending break (the
 * realisation already keeps out wide and ending; this is a check, not the guard), and the last note rests and is the
 * longest of its half.
 */
function check(line: Line, a: BuildArgs, relaxedEnd = false): boolean {
  // W3 slice c (4.7): a closed ending relaxed to the nearest ladder note is not an ending break.
  const b = lineBreaks(line, relaxedEnd ? { ...a.ctx, end: false } : a.ctx);
  if (b.outside || b.wide || b.ending) return false;
  // W3 slice b (4.3): the step back is owed inside a unit, always.
  if (!a.loose && unitBackBreaks(line, a.ctx, a.form, a.us).length) return false;
  const ns = line.notes;
  const last = ns[ns.length - 1];
  // W3 slice c (4.7, spec 10.3): a phrase whose only onset lies late in it (Dub techno at Phrase 1: one onset at step
  // 12 of 16, endRest 4) rests for what the phrase leaves after it.
  const rest = ns.length === 1 ? Math.min(a.minRest, a.steps - last.at - 1) : a.minRest;
  if (last.at + last.len > a.steps - rest) return false;
  const half = a.units >= 2 ? a.steps / 2 : 0;
  return ns.slice(0, -1).every((n) => n.at < half || n.len < last.len);
}

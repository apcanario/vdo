/**
 * Lead version 4's Lock (MELODY-SPEC 4.8, row M4): a phrase loops unchanged; when Lock lets it change, one note, one
 * onset or the ending changes, never the first unit while the phrase has more than one. Apart from leadMotif.ts because
 * its stream is 6000 plus the loop (3.1), not one of MOTIF_STREAMS, which leadMotif.ts draws from alone (M2's test).
 * Pure and seeded.
 */
import { lineBreaks, mayChange, MAX_LEAP, noWorse, type Line, type LineChange, type LineContext, type LineNote } from "./leadKit.ts";
import { ladder, lastOf, shuffled, stair, type MotifPlan } from "./leadMotif.ts";
import { createRng, deriveSeed, type Rng } from "./random.ts";

const pc = (m: number): number => ((m % 12) + 12) % 12;

/** Version 4's Lock stream: 6000 plus the loop (MELODY-SPEC 3.1), none shared with version 3's 5000 plus the loop. */
export const LOCK_STREAM = 6000;
// W3 slice d (4.8, V1: "a change point that draws a change gets one"): LOCK_TRIES (8 candidates a kind) is gone;
// every candidate is tried, in seeded order, bounded by the line's own notes.

/** Index of each MIDI note on the song's scale (all octaves), for "one scale step" (section 6). */
function scaleIndex(ctx: Pick<LineContext, "scale">): (m: number) => number {
  const notes: number[] = [];
  for (let m = 0; m < 128; m++) if (ctx.scale.includes(pc(m))) notes.push(m);
  return (m) => notes.indexOf(m);
}

/**
 * Non-chord tones whose next onset is not a chord tone one scale step away (or the same pitch as a chord tone of its own
 * chord): the figures left unresolved, as `nctResolved` (melodyMeasure.ts) counts them.
 */
export function unresolvedFigures(line: Line, ctx: Pick<LineContext, "scale" | "chordAt">): number {
  const idx = scaleIndex(ctx);
  const ns = line.notes;
  const isTone = (n: LineNote): boolean => ctx.chordAt(n.at).map(pc).includes(pc(n.midi));
  let out = 0;
  ns.forEach((n, i) => {
    if (isTone(n)) return;
    const next = ns[i + 1];
    if (!next || !isTone(next)) return void out++;
    const d = Math.abs(idx(next.midi) - idx(n.midi));
    if (!(d === 1 || (next.midi === n.midi && idx(n.midi) >= 0))) out++;
  });
  return out;
}

/** Units that sound the line's highest pitch. */
export function peakUnits(line: Line, unitSteps: number): number {
  if (!line.notes.length) return 0;
  const top = Math.max(...line.notes.map((n) => n.midi));
  return new Set(line.notes.filter((n) => n.midi === top).map((n) => Math.floor(n.at / unitSteps))).size;
}

/** What Lock reads of a version 4 phrase: its plan's units and form, and the line's context. */
export interface LockInput {
  plan: Pick<MotifPlan, "unitSteps" | "units" | "form">;
  ctx: LineContext;
}

/**
 * One change of a version 4 line (4.8): a note in a unit after the first moves one rung on its chord's ladder (a chord
 * tone) or to the other side of the tone it resolves to (a figure); or one onset in a unit after the first is displaced
 * by one or two sixteenths, split or merged; or the ending moves: the closed one among root, third and fifth, the open
 * one between third and fifth. The first unit never changes while the phrase has more than one. A change is kept only
 * where `lineBreaks` counts no worse, no figure is left unresolved that was resolved, and the peak sounds in no more
 * units than before. Kinds in a random order; every candidate of each, in seeded order (W3 slice d, 4.8). `change` is null
 * where none held.
 */
export function changeMotifOne(line: Line, input: LockInput, rng: Rng, kinds: readonly LineChange[] = ["note", "onset", "ending"]): { line: Line; change: LineChange | null } {
  const { plan, ctx } = input;
  const us = plan.unitSteps;
  const ns = line.notes;
  const last = ns.length - 1;
  if (last < 0) return { line, change: null };
  const unitOf = (at: number): number => Math.floor(at / us);
  const free = (i: number): boolean => plan.units === 1 || unitOf(ns[i].at) >= 1;
  const h = plan.form.findIndex((f) => f.cad === "open");
  const openAt = h >= 0 && plan.units > 1 ? lastOf(ns, h, us) : -1;
  const before = lineBreaks(line, ctx);
  const unres = unresolvedFigures(line, ctx);
  const peaks = peakUnits(line, us);
  const st = stair(ctx);
  const ok = (notes: LineNote[]): Line | null => {
    const l: Line = { steps: line.steps, notes };
    if (!noWorse(before, lineBreaks(l, ctx))) return null;
    if (unresolvedFigures(l, ctx) > unres) return null;
    if (peakUnits(l, us) > peaks) return null;
    return l;
  };
  const isTone = (n: LineNote): boolean => ctx.chordAt(n.at).map(pc).includes(pc(n.midi));
  const withNote = (i: number, midi: number): LineNote[] => ns.map((n, k) => (k === i ? { ...n, midi } : n));
  const cands: Record<LineChange, (() => LineNote[] | null)[]> = { note: [], onset: [], ending: [] };
  for (let i = 0; i < last; i++) {
    if (!free(i) || i === openAt) continue;
    const n = ns[i];
    if (isTone(n)) {
      const l = ladder(ctx.chordAt(n.at), ctx);
      const r = l.indexOf(n.midi);
      for (const d of [-1, 1]) if (r >= 0 && l[r + d] !== undefined) cands.note.push(() => withNote(i, l[r + d]));
    } else {
      const next = ns[i + 1];
      const j = st.indexOf(next.midi);
      const other = n.midi > next.midi ? st[j - 1] : st[j + 1];
      if (j >= 0 && other !== undefined && other !== n.midi) cands.note.push(() => withNote(i, other));
    }
  }
  for (let i = 1; i < last; i++) {
    if (!free(i)) continue;
    const n = ns[i];
    const u = unitOf(n.at);
    const lo = Math.max(u * us, ns[i - 1].at + 1);
    const hi = Math.min((u + 1) * us, ns[i + 1].at) - 1;
    // Not the unit's first onset (4.4's `displace`).
    if (ns[i - 1] && unitOf(ns[i - 1].at) === u)
      for (const d of [-2, -1, 1, 2]) {
        const at = n.at + d;
        if (at < lo || at > hi) continue;
        cands.onset.push(() =>
          ns.map((x, k) => (k === i - 1 && x.at + x.len > at ? { ...x, len: Math.max(1, at - x.at) } : k === i ? { ...x, at, len: Math.max(1, Math.min(x.len, ns[i + 1].at - at)) } : x)),
        );
      }
    if (n.len >= 2) {
      const half = Math.floor(n.len / 2);
      cands.onset.push(() => [...ns.slice(0, i), { ...n, len: half }, { ...n, at: n.at + half, len: n.len - half, accent: false }, ...ns.slice(i + 1)]);
    }
    if (i + 1 < last && unitOf(ns[i + 1].at) === u && i !== openAt && i + 1 !== openAt)
      cands.onset.push(() => [...ns.slice(0, i), { ...n, len: ns[i + 1].at + ns[i + 1].len - n.at }, ...ns.slice(i + 2)]);
  }
  // The open ending is never the pitch the phrase closes on (4.7), so neither ending moves onto the other's pitch.
  const endCands = (i: number, which: number[], not?: number): void => {
    const chord = ctx.chordAt(ns[i].at);
    const p = ns[i - 1]?.midi;
    const want = which.map((w) => chord[w]).filter((x) => x !== undefined).map(pc);
    for (const m of ladder(chord, ctx))
      if (m !== ns[i].midi && m !== not && want.includes(pc(m)) && (p === undefined || Math.abs(m - p) <= MAX_LEAP) && (ns[i + 1] === undefined || Math.abs(m - ns[i + 1].midi) <= MAX_LEAP))
        cands.ending.push(() => withNote(i, m));
  };
  const openMidi = openAt >= 0 ? ns[openAt].midi : undefined;
  if (plan.units === 1 || unitOf(ns[last].at) >= 1) endCands(last, [0, 1, 2], openMidi);
  if (openAt > 0 && unitOf(ns[openAt].at) >= 1) endCands(openAt, [1, 2], ns[last].midi);
  for (const kind of shuffled<LineChange>(["note", "onset", "ending"], rng)) {
    if (!kinds.includes(kind)) continue;
    for (const f of shuffled(cands[kind], rng)) {
      const notes = f();
      const l = notes && ok(notes);
      if (l) return { line: l, change: kind };
    }
  }
  return { line, change: null };
}

/**
 * Lock at a version 4 phrase's top (4.8, loop > 0): with the chance Lock gives (`mutationChance`, stream 6000 plus the
 * loop) one thing changes (`changeMotifOne`), else the line as it was. `kinds`: the profile's `changes`.
 */
export function lockChangeMotif(line: Line, input: LockInput, lock: number, seed: number, loop: number, kinds?: readonly LineChange[]): Line {
  const rng = createRng(deriveSeed(seed, LOCK_STREAM + loop));
  if (!mayChange(lock, rng)) return line;
  return changeMotifOne(line, input, rng, kinds).line;
}

/**
 * The five measures of spec 10.3, taken over one phrase of a lead. Pure: notes in, numbers out.
 *
 * - **Steps:** share of moves that are steps. A move is a pitch change between one onset and the next (a repeated
 *   pitch is not a move); a step is one scale step of the song's scale. Null when the phrase has no move.
 * - **Chord tones:** share of strong onsets on a tone of the chord sounding then. An onset is strong when it is on a
 *   beat (every fourth sixteenth of the bar) or is the first or last onset of its bar. Null when there is no onset.
 * - **Bar reuse:** share of the bars after the first whose rhythm (the onset positions in the bar) is the first
 *   bar's. Null for a one-bar phrase.
 * - **Range:** lowest to highest note, in scale steps. 0 with fewer than two notes.
 * - **Rest:** share of the phrase's sixteenths where no note sounds (a note sounds from its onset for its length,
 *   cut at the phrase's end).
 */

/** A note as the measures see it: its start in sixteenths from the phrase's top, its pitch, its length in sixteenths. */
export interface MeasuredNote {
  at: number;
  midi: number;
  len: number;
}

export interface MeasureContext {
  /** The phrase's length in sixteenths. */
  steps: number;
  /** Pitch classes of the song's scale, in any order. */
  scale: readonly number[];
  /** Pitch classes of the chord sounding at a step of the phrase. */
  chordAt: (step: number) => readonly number[];
}

export interface LeadMeasures {
  steps: number | null;
  chordTones: number | null;
  barReuse: number | null;
  range: number;
  rest: number;
}

export const MEASURES = ["steps", "chordTones", "barReuse", "range", "rest"] as const;
export type MeasureName = (typeof MEASURES)[number];

/**
 * A note's height in scale steps (octave times scale size plus its place in the scale). A note outside the scale
 * sits half a step below the scale note above it.
 */
export function scaleHeight(midi: number, scale: readonly number[]): number {
  const pcs = [...new Set(scale.map((p) => ((p % 12) + 12) % 12))].sort((a, b) => a - b);
  const pc = ((midi % 12) + 12) % 12;
  const below = pcs.filter((p) => p < pc).length;
  return Math.floor(midi / 12) * pcs.length + below - (pcs.includes(pc) ? 0 : 0.5);
}

/** Whether an onset at this place in its bar is strong: on a beat, or the bar's first or last onset. */
function strong(at: number, i: number, inBar: number[]): boolean {
  return at % 4 === 0 || i === 0 || i === inBar.length - 1;
}

/** The five measures of one phrase. Notes at or past the phrase's end are ignored. */
export function measurePhrase(notes: readonly MeasuredNote[], ctx: MeasureContext): LeadMeasures {
  const steps = Math.max(1, Math.round(ctx.steps));
  const ns = notes.filter((n) => n.at >= 0 && n.at < steps).sort((a, b) => a.at - b.at || a.midi - b.midi);
  const heights = ns.map((n) => scaleHeight(n.midi, ctx.scale));

  // Steps.
  let moves = 0;
  let stepMoves = 0;
  for (let i = 1; i < heights.length; i++) {
    const d = Math.abs(heights[i] - heights[i - 1]);
    if (d === 0) continue;
    moves++;
    if (d <= 1) stepMoves++;
  }

  // Chord tones on strong onsets, bar by bar.
  const bars = Math.ceil(steps / 16);
  const byBar: MeasuredNote[][] = Array.from({ length: bars }, () => []);
  for (const n of ns) byBar[Math.floor(n.at / 16)].push(n);
  let strongCount = 0;
  let onChord = 0;
  for (const bar of byBar) {
    const ats = bar.map((n) => n.at);
    bar.forEach((n, i) => {
      if (!strong(n.at, i, ats)) return;
      strongCount++;
      const tones = ctx.chordAt(n.at).map((p) => ((p % 12) + 12) % 12);
      if (tones.includes(((n.midi % 12) + 12) % 12)) onChord++;
    });
  }

  // Bar reuse.
  const rhythm = (bar: MeasuredNote[]) => [...new Set(bar.map((n) => n.at % 16))].sort((a, b) => a - b).join(",");
  const first = rhythm(byBar[0]);
  const reused = byBar.slice(1).filter((b) => rhythm(b) === first).length;

  // Range.
  const range = heights.length < 2 ? 0 : Math.max(...heights) - Math.min(...heights);

  // Rest: the part of the phrase no note covers.
  const spans = ns.map((n) => [n.at, Math.min(steps, n.at + Math.max(0, n.len))] as const).sort((a, b) => a[0] - b[0]);
  let covered = 0;
  let end = 0;
  for (const [a, b] of spans) {
    const from = Math.max(a, end);
    if (b > from) {
      covered += b - from;
      end = b;
    }
  }

  return {
    steps: moves === 0 ? null : stepMoves / moves,
    chordTones: strongCount === 0 ? null : onChord / strongCount,
    barReuse: bars < 2 ? null : reused / (bars - 1),
    range,
    rest: 1 - covered / steps,
  };
}

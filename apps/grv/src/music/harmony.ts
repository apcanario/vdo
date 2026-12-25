/**
 * The harmony pad (spec 10.4), pure: the lanes from the chord sounding now and the song's scale, the lane under a
 * finger's height, and how each following instrument takes the touched note. No audio dependency.
 */
import { WINDOW_LIMITS } from "./leadKit.ts";

/** A finger on the pad: height 0 (bottom) to 1 (top) picks the lane, expression 0 (left) to 1 (right). */
export interface HarmonyPos {
  height: number;
  expression: number;
}

/** What follows the finger (spec 10.4's chips). The bass never does, so it has no switch. */
export interface HarmonyFollow {
  lead: boolean;
  arp: boolean;
  synth: boolean;
  pad: boolean;
}
/** G7: the Pad chip starts on (spec 10.4 had it off): in most vibes the pad is the loudest chord heard. */
export const FOLLOW_DEFAULT: HarmonyFollow = { lead: true, arp: true, synth: true, pad: true };

/** A slide glides sounding notes to the new pitch over about this many seconds. */
export const HARMONY_GLIDE = 0.06;
/** A tap jumps: the shortest glide the held voices take. */
export const HARMONY_JUMP = 0.005;
/**
 * The lanes span an octave from the chord's root, root to root (spec 10.4, F5 slice c): with the triad's tones wide
 * and three times as tall as the scale notes between, every wide lane is at least 48 px on every target size.
 */
export const LANE_SPAN = 12;
/**
 * G7: the lanes sit this many semitones over the chord's root as voiced (A3..G#4), so their octave runs from the
 * root above. The Synth is voiced under the touched note and a pad opens up to it; from the voiced root's own
 * octave the top half of the pad was at or under where they already sound and moved nothing (docs/reviews/G7.md).
 */
export const LANE_LIFT = 12;
/** Wide lanes are this many times as tall as thin ones. */
export const WIDE_WEIGHT = 3;
/** The cap on wide lanes: the chord's first three tones (root, 3rd, 5th) are wide; a 7th or 9th is a thin lane. */
export const WIDE_TONES = 3;

export type LaneRole = "root" | "3rd" | "5th" | "7th" | "9th";
const ROLES: LaneRole[] = ["root", "3rd", "5th", "7th", "9th"];

export interface Lane {
  midi: number;
  /** One of the chord's first WIDE_TONES tones (its triad). */
  wide: boolean;
  /** Its role in the chord (a thin lane can carry a 7th or 9th); null on a scale note outside the chord. */
  role: LaneRole | null;
}

const pc = (m: number): number => ((m % 12) + 12) % 12;

/**
 * The pad's lanes, low first: every note of the scale from the chord's root an octave over its voicing (A4..G#5) up an octave, and
 * any chord tone off the scale. Wide lanes are the triad's tones (at most WIDE_TONES pitch classes, four lanes with
 * the root on top); thin lanes are the notes between, a 7th or 9th among them with its role.
 */
export function harmonyLanes(chord: { notes: readonly number[]; tones: readonly number[] }, scale: readonly number[]): Lane[] {
  const lo = chord.notes[0] + LANE_LIFT;
  const lanes: Lane[] = [];
  for (let m = lo; m <= lo + LANE_SPAN; m++) {
    const c = pc(m);
    const ti = chord.tones.indexOf(c);
    if (ti >= 0) lanes.push({ midi: m, wide: ti < WIDE_TONES, role: ROLES[ti] ?? null });
    else if (scale.includes(c)) lanes.push({ midi: m, wide: false, role: null });
  }
  return lanes;
}

/** Each lane's band of height, bottom and top, 0..1 (wide lanes WIDE_WEIGHT times as tall as thin). */
export function laneBands(lanes: readonly Lane[]): { lo: number; hi: number }[] {
  const w = lanes.map((l) => (l.wide ? WIDE_WEIGHT : 1));
  const total = w.reduce((a, b) => a + b, 0);
  let at = 0;
  return w.map((x) => {
    const b = { lo: at / total, hi: (at + x) / total };
    at += x;
    return b;
  });
}

/** The index of the lane under a height 0..1 (clamped). */
export function laneIndexAt(lanes: readonly Lane[], height: number): number {
  const h = Math.max(0, Math.min(1, Number.isFinite(height) ? height : 0));
  const bands = laneBands(lanes);
  for (let i = 0; i < bands.length; i++) if (h < bands[i].hi) return i;
  return lanes.length - 1;
}

export function laneAt(lanes: readonly Lane[], height: number): Lane {
  return lanes[laneIndexAt(lanes, height)];
}

/** The touched note for a height over a chord: redrawn lanes, same height. */
export function touchedNote(chord: { notes: readonly number[]; tones: readonly number[] }, scale: readonly number[], height: number): number {
  return laneAt(harmonyLanes(chord, scale), height).midi;
}

/** The highest MIDI note at or under `top` with pitch class `c`. */
function atOrBelow(c: number, top: number): number {
  return top - pc(top - c);
}

/**
 * Synth (spec 10.4): re-voiced so its top note is the touched note or the nearest of its tones below, the rest
 * closed under it. Same pitch classes, same count.
 */
export function voiceUnder(notes: readonly number[], target: number): number[] {
  if (!notes.length) return [];
  const pcs = [...notes].sort((a, b) => b - a).map(pc);
  let topPc = pcs[0];
  let best = -Infinity;
  for (const c of pcs) {
    const m = atOrBelow(c, target);
    if (m > best) {
      best = m;
      topPc = c;
    }
  }
  const rest = [...pcs];
  rest.splice(rest.indexOf(topPc), 1);
  const out = [best];
  let prev = best;
  for (const c of rest) {
    const m = atOrBelow(c, prev - 1);
    out.push(m);
    prev = m;
  }
  return out.sort((a, b) => a - b);
}

/** Pad and Drone: the voicing opens upward to the touched note; the lowest note stays. Nothing below it moves. */
export function openUp(notes: readonly number[], target: number): number[] {
  const s = [...notes].sort((a, b) => a - b);
  if (s.length < 2 || target <= s[s.length - 1]) return s;
  const low = s[0];
  const upper = voiceUnder(s.slice(1), target).map((n) => (n <= low ? n + 12 * Math.ceil((low - n + 1) / 12) : n));
  return [low, ...upper].sort((a, b) => a - b);
}

/** Arp (spec 10.4): its octave range centres on the touched note. The chord's tones from half the range under it. */
export function arpAround(notes: readonly number[], octaves: number, target: number): number[] {
  const base = Math.round(target - (12 * octaves) / 2);
  return [...new Set(notes.map(pc))].map((c) => base + pc(c - base)).sort((a, b) => a - b);
}

/** Every MIDI note of the scale, low to high. */
function lattice(scale: readonly number[]): number[] {
  const out: number[] = [];
  for (let m = 0; m <= 127; m++) if (scale.includes(pc(m))) out.push(m);
  return out;
}

/** The index in the scale lattice of the scale note nearest `midi` (ties go down). */
function nearestIndex(lat: readonly number[], midi: number): number {
  let best = 0;
  for (let i = 0; i < lat.length; i++) if (Math.abs(lat[i] - midi) < Math.abs(lat[best] - midi)) best = i;
  return best;
}

/** Scale steps from `from` to `to` (each snapped to its nearest scale note). */
export function scaleSteps(from: number, to: number, scale: readonly number[]): number {
  const lat = lattice(scale);
  return nearestIndex(lat, to) - nearestIndex(lat, from);
}

/**
 * Move a note `steps` scale steps. A note off the scale moves by the semitones its nearest scale note moves, so
 * it keeps its distance. Kept inside the leads' limits by whole octaves.
 */
export function shiftInScale(midi: number, steps: number, scale: readonly number[]): number {
  if (!steps) return midi;
  const lat = lattice(scale);
  const i = nearestIndex(lat, midi);
  const j = Math.max(0, Math.min(lat.length - 1, i + steps));
  let out = midi + (lat[j] - lat[i]);
  while (out > WINDOW_LIMITS.hi) out -= 12;
  while (out < WINDOW_LIMITS.lo) out += 12;
  return out;
}

/**
 * Lead (spec 10.4): its pitch window centres on the touched note; rhythm and contour stay. The whole line moves
 * by the scale steps from its window's own centre to the touched note, so every note stays in the scale.
 */
export function leadSteps(windowCentre: number, target: number, scale: readonly number[]): number {
  return scaleSteps(windowCentre, target, scale);
}

/**
 * Left to right is expression (spec 10.4): soft and dark at the left, open and bright at the right. The offset
 * added to a following instrument's filter (in cents, through its detune) and its level (a gain factor). The
 * middle adds nothing; release takes it off.
 */
export function expressionOffset(x: number): { cents: number; gain: number } {
  const o = 2 * Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0.5)) - 1;
  const db = o < 0 ? 6 * o : 2 * o;
  return { cents: Math.round(1200 * o), gain: Math.pow(10, db / 20) };
}

/** Release returns home over one beat: the seconds it takes at `bpm`. */
export function releaseSeconds(bpm: number): number {
  return 60 / Math.max(1, bpm);
}

/** A position clamped into 0..1, or null for anything else. */
export function cleanPos(p: unknown): HarmonyPos | null {
  if (typeof p !== "object" || p === null) return null;
  const { height, expression } = p as Record<string, unknown>;
  if (typeof height !== "number" || !Number.isFinite(height)) return null;
  const e = typeof expression === "number" && Number.isFinite(expression) ? expression : 0.5;
  return { height: Math.max(0, Math.min(1, height)), expression: Math.max(0, Math.min(1, e)) };
}

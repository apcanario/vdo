// Bloom engine. Pure maths: no audio, no DOM, no clock, no state.
// Time is in TURNS (laps), the same turns the other engines use.
//
//   stage    8 pitches, one per pad voice, low to high; fractions allowed (60.5 is a quarter tone)
//   timeline stage number n = floor(T / stageLaps), looping through the progression;
//            before turn 0 every voice is on the start (one note, or the cluster) with unison on, on stage 1 with it off
//   change   voice k:  x = clamp((T - t0 - off_k) / glide, 0, 1);  pitch = from + (to - from) * (3x^2 - 2x^3)
//            off_k = stagger * glide * rank_k / 7; glide is shortened so glide * (1 + stagger) fits inside the stage
//   order    rank_k: together, low to high, high to low, largest leap first, largest leap last, random (from the seed)
//   bass     the lowest pitch class of the stage, in the octave nearest `bass`, on voice 0's curve
//   pool     the stage's pitch classes for the rings; ring i of N reads the old stage's until the change is i/N through (halfway with no ring)

export const ORDERS = ['together', 'low to high', 'high to low', 'largest leap first', 'largest leap last', 'random'];

// Six progressions, written for rdr. `start` is the unison note, or 8 pitches for the cluster.
// `parallel` marks planing: every voice moves by the same interval, so every voice moves.
export const PROGRESSIONS = [
  { name: 'Line cliché', key: 'A minor', start: 57, stages: [  // Am, Am(maj7), Am7, Am6, Fmaj7, E7: the line is in the bass
    [45, 52, 57, 60, 64, 69, 72, 76], [44, 52, 57, 60, 64, 69, 72, 76], [43, 52, 57, 60, 64, 69, 72, 76],
    [42, 52, 57, 60, 64, 69, 72, 76], [41, 52, 57, 60, 64, 69, 72, 76], [40, 52, 56, 62, 64, 68, 71, 76]] },
  { name: 'Modal bloom', key: 'C', start: 60, stages: [        // C, Dbmaj7, Bbm9, Abmaj13, Cmaj13: C6 held on top
    [36, 48, 55, 60, 64, 67, 72, 84], [37, 48, 56, 60, 65, 68, 72, 84], [34, 48, 56, 61, 65, 68, 72, 84],
    [32, 48, 56, 63, 65, 67, 70, 84], [36, 48, 57, 62, 64, 67, 71, 84]] },
  { name: 'Top-note pedal', key: 'Eb', start: 63, stages: [    // Ebmaj9, Cm11, Abmaj9, Bb13sus4: Bb5 held on top
    [51, 55, 58, 62, 65, 75, 79, 82], [48, 55, 58, 62, 65, 75, 79, 82],
    [44, 55, 58, 60, 67, 75, 79, 82], [46, 55, 58, 60, 65, 75, 80, 82]] },
  { name: 'Planing', key: 'lydian', start: 55, parallel: true, stages: [ // Ebmaj7#11, Fmaj7#11, Gmaj7#11, Dbmaj7#11
    [39, 46, 50, 55, 57, 62, 67, 69], [41, 48, 52, 57, 59, 64, 69, 71],
    [43, 50, 54, 59, 61, 66, 71, 73], [37, 44, 48, 53, 55, 60, 65, 67]] },
  { name: 'ii-V-I', key: 'C major', start: 60, stages: [       // Dm9, G13, Cmaj9, Am9: F and C hold or step as guide tones
    [38, 52, 57, 60, 64, 65, 69, 72], [43, 52, 57, 59, 64, 65, 69, 74],
    [48, 52, 55, 59, 64, 67, 71, 74], [45, 52, 55, 59, 64, 67, 71, 72]] },
  { name: 'Cluster', key: 'D major', start: [61.75, 61.82, 61.89, 61.96, 62.04, 62.11, 62.18, 62.25], stages: [ // D, Bm9, Gmaj9#11, Dadd9
    [50, 54, 57, 62, 66, 69, 74, 78], [47, 54, 57, 62, 66, 69, 73, 78],
    [43, 54, 59, 62, 66, 69, 73, 78], [50, 54, 57, 62, 66, 69, 76, 78]] },
];

export const DEFAULTS = {
  progression: 0,   // index into PROGRESSIONS, or a progression object { start, stages }
  stageLaps: 4,     // laps per stage
  glide: 2,         // laps one voice takes to glide
  stagger: 0.6,     // 0..1: how far apart the voices start, as a share of the glide
  order: 'largest leap last',
  unison: true,     // start on one note (or the cluster) and bloom
  bass: 36,         // the pitch the bass note stays near (36 = C2)
  seed: 1,
};

const mod = (a, n) => ((a % n) + n) % n;
const pcOf = (p) => mod(Math.round(p), 12);
const prog = (b) => (typeof b.progression === 'object' ? b.progression : PROGRESSIONS[mod(b.progression, PROGRESSIONS.length)]);
const lag = (b) => (b.order === 'together' ? 0 : Math.max(0, Math.min(1, b.stagger)));

// The pitches of stage n. n < 0 = the start.
export function stage(b, n) {
  const p = prog(b);
  if (n >= 0) return p.stages[mod(n, p.stages.length)];
  if (!b.unison) return p.stages[0];
  return Array.isArray(p.start) ? p.start : p.stages[0].map(() => p.start);
}

// Pitch classes (0..11) of stage n, low to high without repeats.
export const pcs = (b, n) => [...new Set(stage(b, n).map(pcOf))];

// One voice's glide, in laps, after it is shortened so the whole change ends inside the stage.
export const glideLaps = (b) => Math.max(0, Math.min(b.glide, b.stageLaps / (1 + lag(b))));

// A seeded number in 0..1 for (seed, change, i).
function rand(seed, n, i) {
  let h = Math.imul(seed | 0, 374761393) ^ Math.imul(n | 0, 668265263) ^ Math.imul(i + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Rank of every voice (0 starts first) in the change into stage n.
export function ranks(b, n, from, to) {
  const K = to.length, idx = Array.from({ length: K }, (_, k) => k), leap = (k) => Math.abs(to[k] - from[k]);
  if (b.order === 'together') return idx.map(() => 0);
  if (b.order === 'high to low') idx.reverse();
  else if (b.order === 'largest leap first') idx.sort((i, j) => leap(j) - leap(i) || i - j);
  else if (b.order === 'largest leap last') idx.sort((i, j) => leap(i) - leap(j) || i - j);
  else if (b.order === 'random') for (let i = K - 1; i > 0; i--) { const j = Math.floor(rand(b.seed, n, i) * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const r = new Array(K); idx.forEach((k, i) => (r[k] = i)); return r;
}

// The change into stage n: when it starts, from where, to where, each voice's offset, the glide.
export function change(b, n) {
  const from = stage(b, n - 1), to = stage(b, n), g = glideLaps(b), K = to.length;
  const offs = ranks(b, n, from, to).map((r) => (K > 1 ? lag(b) * g * r / (K - 1) : 0));
  return { t0: n * b.stageLaps, from, to, offs, glide: g };
}

const shape = (c, T, k) => { const x = c.glide > 0 ? Math.min(1, Math.max(0, (T - c.t0 - c.offs[k]) / c.glide)) : (T >= c.t0 + c.offs[k] ? 1 : 0); return x * x * (3 - 2 * x); };

// Pitch of every voice at turn T, in fractional MIDI notes.
export function voicesAt(b, T) {
  const n = Math.floor(T / b.stageLaps);
  if (n < 0) return stage(b, -1).slice();
  const c = change(b, n);
  return c.to.map((q, k) => c.from[k] + (q - c.from[k]) * shape(c, T, k));
}

// Pitch of the bass note at turn T: the stage's lowest pitch class near `bass`, on voice 0's curve.
export function bassAt(b, T) {
  const n = Math.floor(T / b.stageLaps), at = (s) => b.bass + mod(pcOf(Math.min(...s)) - b.bass + 6, 12) - 6;
  if (n < 0) return at(stage(b, -1));
  const c = change(b, n), a = at(c.from);
  return a + (at(c.to) - a) * shape(c, T, 0);
}

// The pitch classes ring `ring` of `rings` reads at turn T: the old stage's until the change is ring/rings of the way through,
// so low rings switch first and the top ring last, as on the radar. With no ring given: the old stage's until the change is halfway.
export function poolAt(b, T, ring, rings) {
  const n = Math.floor(T / b.stageLaps);
  if (n < 0) return pcs(b, -1);
  const span = glideLaps(b) * (1 + lag(b)), at = rings ? ring / Math.max(1, rings) : 0.5;
  return (span > 0 ? (T - n * b.stageLaps) / span : 1) < at ? pcs(b, n - 1) : pcs(b, n);
}

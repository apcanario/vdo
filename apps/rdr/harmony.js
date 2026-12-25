// Harmony engine. Pure maths: no audio, no DOM, no clock, no state.
// Time is in TURNS, the same turns the melody engine uses.
//
//   chord    built on scale degree d by stacking every other scale note:  tone_j = scale[d + 2j],  j = 0..tones-1
//   timeline chord number  n = floor(T / chordLaps);  before turn 0 there is no chord, only the root note (unison)
//   voices   a fixed set of sustained voices. Voice k has a home pitch:  x = 2k/(K-1) - 1,
//            home_k = centre + sign(x) * |x|^(1 - 0.75*gap) * span * 6     (same range formula as the melody rings)
//            Its target in a chord is the chord note nearest its home (voice 0 always takes the chord root),
//            so notes two chords share do not move, and the rest move as little as possible.
//   glide    g = clamp((T - n*chordLaps) / glide, 0, 1);  pitch_k = from + (to - from) * (3g^2 - 2g^3)
//   bass     one more voice: the chord's root, in the octave nearest `bass`, gliding with the same curve as the rest
//   melody   ring i of N reads the new chord once g >= i/N, the old one before that: low rings switch first

export const DEFAULTS = {
  root: 9,                       // pitch class, 9 = A
  scale: [0, 2, 3, 5, 7, 8, 10], // natural minor
  degrees: [0, 5, 2, 6],         // the progression, as scale degrees
  tones: 4,                      // notes per chord
  voices: 8,
  bass: 36,                      // the pitch the bass note stays near (36 = C2)
  centre: 57, span: 3, gap: 0,   // where the voices sit: middle pitch, octaves covered, hollow middle
  chordLaps: 4,                  // laps per chord
  glide: 2,                      // laps a chord change takes (capped at chordLaps)
};

const mod = (a, n) => ((a % n) + n) % n;

// Pitch classes (0..11) of chord number n. n < 0 = unison on the root.
export function chordPcs(h, n) {
  if (n < 0) return [mod(h.root, 12)];
  const d = h.degrees[mod(n, h.degrees.length)], L = h.scale.length, out = [];
  for (let j = 0; j < h.tones; j++) out.push(mod(h.root + h.scale[mod(d + 2 * j, L)], 12));
  return out;
}

// Nearest pitch to `p` whose pitch class is in `pcs`. A tie goes to the lower note.
export function nearest(p, pcs) {
  const r = Math.round(p);
  for (let d = 0; d <= 6; d++) {
    if (pcs.includes(mod(r - d, 12))) return r - d;
    if (pcs.includes(mod(r + d, 12))) return r + d;
  }
  return r;
}

// Where every voice rests in chord number n.
export function targets(h, n) {
  const pcs = chordPcs(h, n), out = [];
  if (n < 0) { const c = nearest(h.centre, pcs); return Array.from({ length: h.voices }, () => c); }
  for (let k = 0; k < h.voices; k++) {
    const x = h.voices > 1 ? (2 * k) / (h.voices - 1) - 1 : 0;
    const home = h.centre + Math.sign(x) * Math.pow(Math.abs(x), 1 - 0.75 * h.gap) * h.span * 6;
    out.push(k === 0 ? nearest(home, [pcs[0]]) : nearest(home, pcs));
  }
  return out;
}

// Which chord we are in at turn T, and how far through its glide (0..1, linear).
export function progress(h, T) {
  const n = Math.floor(T / h.chordLaps), gl = Math.min(h.glide, h.chordLaps);
  return { n, g: gl > 0 ? Math.min(1, (T - n * h.chordLaps) / gl) : 1 };
}

// Pitch of every voice at turn T, in fractional MIDI notes (60.5 = halfway between C and C#).
export function voicesAt(h, T) {
  const { n, g } = progress(h, T), e = g * g * (3 - 2 * g), a = targets(h, n - 1), b = targets(h, n);
  return a.map((p, k) => p + (b[k] - p) * e);
}

// Pitch of the bass note at turn T: the root of the chord, near `bass`, gliding like the voices.
export function bassAt(h, T) {
  const { n, g } = progress(h, T), e = g * g * (3 - 2 * g), at = (m) => nearest(h.bass, [chordPcs(h, m)[0]]);
  return at(n - 1) + (at(n) - at(n - 1)) * e;
}

// The chord a melody ring reads at turn T. Low rings switch first, the top ring last.
export function poolAt(h, T, ring, rings) {
  const { n, g } = progress(h, T);
  return chordPcs(h, g >= ring / Math.max(1, rings) ? n : n - 1);
}

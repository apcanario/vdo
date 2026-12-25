// A mood = one button. It sets the scale and the shape of the melody. The ambient layers are separate.
// scene: the mood's scene (SPEC §7, engine/visual.js). palette: the mood's palette of engine/theme.js for "follow mood" (SPEC §11.5).
// steps: 16th-note steps in a 10 s breath at speed 1 (SPEC §15). density: how much of the bass and melody cells sounds.
// formula: the mood's own musical rules, read by engine/gen.js (melody), engine/pan.js (attack, tapGain) and engine/main.js
// (speedRange, wet, decayScale). SPEC §12 and §15.
// chords, stable: indices into the scale's tone fields (engine/pan.js SCALES), -1 = the ding. The chord moves on each breath.
// contour: where the melody goes over a breath. intervalWeights: how far a note moves, in tone fields. chordBias: how much
// chord notes are preferred. clashWindow: seconds in which two notes a semitone apart are kept away from each other.
// group: steps in a beat. bar: steps in a bar. bassCell, melodyCell, tapCell: the steps of a bar where the left hand, the
// melody and the shell taps may fall. dyadProb, dingDyadProb: two-hand notes on a melody accent, on a ding. strumMs: the
// time between the two hands. rollProb, rollStyle: ornaments between the steps. ghostProb: how many taps of tapCell sound.
// speedRange: the step count × this, from the slow end of the slider to the fast end. wet: reverb level. decayScale: tail
// length × this. attack: seconds. tapGain: hand noise.
const iw = (a, b, c, d, e) => ({ 0: a, 1: b, 2: c, 3: d, 4: e });
export const MOODS = {
  calm:   { name: 'Calm',   scene: 'tide', title: ['Slow', 'water'],   scale: 'D Kurd',      steps: 48, density: 0.40, span: 8, bright: 1.0,  tone: 7000, pan: 0.85, palette: 'lagoon',
    formula: { group: 8, bar: 16, style: 'tresillo', bassCell: [0, 6, 12], melodyCell: [3, 8, 10, 14], tapCell: [4, 12],
      chords: [[-1, 0, 3, 5, 7], [1, 3, 5], [2, 4, 6], [-1, 0, 3, 5]], stable: [-1, 0, 3], contour: 'arch', intervalWeights: iw(0.08, 0.42, 0.32, 0.13, 0.05), chordBias: 2.3, clashWindow: 2.0,
      dyadProb: 0.48, dingDyadProb: 0.55, strumMs: 16, rollProb: 0.25, rollStyle: 'pickup', ghostProb: 0.16, speedRange: [0.75, 1.50],
      wet: 0.44, decayScale: 0.80, attack: 0.005, tapGain: 0.34 } },                                                        // Dm, B♭, C, Dm; 3-3-2
  relax:  { name: 'Relax',  scene: 'rings', title: ['Low', 'tide'],     scale: 'D Celtic',    steps: 48, density: 0.35, span: 8, bright: 1.05, tone: 7200, pan: 0.8,  palette: 'reef',
    formula: { group: 6, bar: 12, style: 'waltz68', bassCell: [0, 6], melodyCell: [2, 4, 7, 9, 11], tapCell: [3, 9],
      chords: [[-1, 0, 1, 2, 4, 6], [1, 2, 3, 5, 7]], stable: [-1, 0, 2], contour: 'pendulum', intervalWeights: iw(0.06, 0.46, 0.34, 0.10, 0.04), chordBias: 2.2, clashWindow: 1.8,
      dyadProb: 0.55, dingDyadProb: 0.65, strumMs: 22, rollProb: 0.30, rollStyle: 'arp3', ghostProb: 0.10, speedRange: [0.75, 1.35],
      wet: 0.50, decayScale: 0.88, attack: 0.006, tapGain: 0.28 } },                                                        // Dm7, Cadd9; 6/8
  happy:  { name: 'Happy',  scene: 'light', title: ['First', 'light'],  scale: 'D SaBye',     steps: 64, density: 0.52, span: 8, bright: 1.15, tone: 8000, pan: 0.8,  palette: 'sunset',
    formula: { group: 8, bar: 16, style: 'groove16', bassCell: [0, 3, 6, 10, 12], melodyCell: [2, 5, 8, 11, 14, 15], tapCell: [4, 7, 12, 14],
      chords: [[-1, 1, 4, 6, 7], [0, 2, 4], [2, 4, 6], [1, 3, 5, 7]], stable: [-1, 1, 4, 7], contour: 'ascend', intervalWeights: iw(0.05, 0.35, 0.38, 0.16, 0.06), chordBias: 2.5, clashWindow: 1.2,
      dyadProb: 0.48, dingDyadProb: 0.52, strumMs: 12, rollProb: 0.35, rollStyle: 'upRun', ghostProb: 0.34, speedRange: [0.75, 1.35],
      wet: 0.28, decayScale: 0.58, attack: 0.004, tapGain: 0.46 } },                                                        // D, G, Bm, A
  energy: { name: 'Energy', scene: 'wind', title: ['Desert', 'wind'],  scale: 'D Hijaz',     steps: 64, density: 0.64, span: 8, bright: 1.25, tone: 9000, pan: 0.85, palette: 'dusk',
    formula: { group: 8, bar: 16, style: 'ostinato', bassCell: [0, 3, 6, 8, 11, 14], melodyCell: [2, 5, 9, 12, 13, 15], tapCell: [4, 7, 10, 12, 15],
      chords: [[-1, 0, 2, 4, 6], [-1, 1, 3, 5, 7]], stable: [-1, 0, 2], contour: 'ostinato', intervalWeights: iw(0.10, 0.36, 0.28, 0.18, 0.08), chordBias: 1.9, clashWindow: 0.7,
      dyadProb: 0.38, dingDyadProb: 0.48, strumMs: 8, rollProb: 0.50, rollStyle: 'fastRoll', ghostProb: 0.48, speedRange: [0.75, 1.40],
      wet: 0.20, decayScale: 0.46, attack: 0.003, tapGain: 0.58 } },                                                        // D, Cm over D
  mystic: { name: 'Mystic', scene: 'ink', title: ['Quiet', 'dawn'],   scale: 'D Akebono',   steps: 48, density: 0.30, span: 8, bright: 0.95, tone: 6500, pan: 0.8,  palette: 'aurora',
    formula: { group: 6, bar: 24, style: 'rubato', bassCell: [0, 11], melodyCell: [5, 11, 17, 21], tapCell: [],
      chords: [[-1, 0, 2, 5, 7], [1, 4, 6], [-1, 2, 3, 5]], stable: [-1, 0, 2, 5], contour: 'wide', intervalWeights: iw(0.05, 0.18, 0.44, 0.23, 0.10), chordBias: 2.8, clashWindow: 2.5,
      dyadProb: 0.75, dingDyadProb: 0.70, strumMs: 28, rollProb: 0.45, rollStyle: 'cascade', ghostProb: 0.0, speedRange: [0.75, 1.15],
      wet: 0.62, decayScale: 1.05, attack: 0.009, tapGain: 0.18 } },                                                        // open fifths and fourths; no steady beat
  sleep:  { name: 'Sleep',  scene: 'drift', title: ['Night', 'swell'],  scale: 'F Low Pygmy', steps: 32, density: 0.22, span: 6, bright: 0.55, tone: 3200, pan: 0.6,  palette: 'night',
    formula: { group: 8, bar: 16, style: 'swell', bassCell: [0], melodyCell: [5, 11], tapCell: [],
      chords: [[-1, 2, 4, 5], [1, 2, 3, 4], [-1, 2, 4], [-1, 0, 2, 3]], stable: [-1, 2, 4], contour: 'descend', intervalWeights: iw(0.05, 0.28, 0.48, 0.15, 0.04), chordBias: 3.5, clashWindow: 3.5,
      dyadProb: 0.85, dingDyadProb: 0.85, strumMs: 48, rollProb: 0.15, rollStyle: 'echo', ghostProb: 0.0, speedRange: [0.75, 1.15],
      wet: 0.68, decayScale: 1.15, attack: 0.018, tapGain: 0.08 } },                                                        // rolled chords only; G3 and A♭3 never in one chord
};

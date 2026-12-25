import type { StyleDef } from "../music/data.ts";

/** Downtempo: a lazy swung head-nod, a walking bass, keys broken into single notes, a soft sine line and a tape pad. */
export default {
  order: 4,
  name: "Downtempo",
  family: "slow",
  bpm: 92,
  top: true,
  bpmRange: [86, 100],
  key: "A",
  mood: "house",
  // F5 (spec 10.4): the Colour stops this vibe allows, darkest and brightest.
  colour: [-1, 2],
  // F2 (spec 10.3's Drums, 10.5): Downtempo: a gentle kick, a little click; Root tunes the kick to the song's key.
  patches: {
    drums: { patch: "dusty", kick: { kickPunch: 0.4, kickClick: 0.15, kickRoot: 1 } },
    bass: "warmBass",
    synth: "softKeys",
    layer1: "softSine",
    layer2: "tapePad",
  },
  mix: { sweep: -0.05, pump: 0.25, saturation: 0.2 },
  leads: {
    layer1: { style: "phrase", phrase: 4, density: 0.5, shape: "arch", range: 0.4, register: 0.55, noteLength: 0.3, slide: 0.2, accent: 0.15 },
    layer2: { style: "drift", register: 0.45, noteLength: 0.85, density: 0.35 },
  },
  // F4 (spec 10.3, docs/reviews/F4-after.md): Phrase, 4 bars, long gaps: two-bar cells of a short phrase and a bar
  // or more of rest.
  lead: {
    style: "phrase",
    cells: ["downtempo"],
    phrase: 4,
    changeBars: 8,
    changes: ["note", "ending"],
    bands: { steps: [0.45, 1], chordTones: [0.6, 1], barReuse: [0.3, 0.7], range: [1, 9], rest: [0.45, 0.85] },
  },
  // M7 (MELODY-SPEC 5, 7): version 4's profile, read only by version 4. Phrase, a 2-bar motif of 3 to 4 notes, A, B
  // (answer); Free an arch; passing figures, weak; closed on root. B keeps A's first half (W3, 4.5). W4 slice b:
  // `tension` 1.5 (section 5's rule, 0.35 x 1.5 = 0.525) and `reach` 1 (a choice, docs/reviews/W4.md): the motif stays
  // within a rung of its anchor, so B's second half moves with Tension and Tension is audible (45 of 64 before).
  melody: {
    tension: 1.5,
    reach: 1,
    motifBars: 2,
    pitches: [3, 4],
    // B is `answer` (MELODY-SPEC 5 after N2: `answer` or `fragment`; `rest` dropped by N3).
    moves: { answer: 1 },
    contours: { arch: 1 },
    peak: "once",
    figures: { passing: 1, neighbour: 0, anticipation: 0 },
    accented: false,
    closed: "root",
    // W4 slice c (MELODY-SPEC 7.1): every band set once from the 64-seed table, first phrase and every loop to the
    // fourth change point at both Locks; before, after and the table row of each move in docs/reviews/W4.md.
    bands4: {
      motifRhythm: [0.75, 0.8], motifShape: [0.6, 1], distinct: [4, 7], nctShare: [0, 0.3], nctResolved: [1, 1], endLong: [1, 4], endClosed: [0.25, 1],
    },
  },
  // Crushed drums, chorused keys, an echo on the line.
  fx: {
    drums: [{ effect: "crush", on: true, knobs: [0.5, 0.55, 0.35] }, { effect: "echo" }],
    bass: [{ effect: "chorus" }, { effect: "fuzz" }],
    synth: [{ effect: "chorus", on: true, knobs: [0.5, 0.25, 0.55] }, { effect: "tremolo" }],
    layer1: [{ effect: "echo", on: true, knobs: [0.35, 0.6, 0.45] }, { effect: "vowel" }],
    layer2: [{ effect: "phaser" }, { effect: "chorus" }],
  },
  // P10 (spec 8.9): a short riser under a held chord, a soft sub hit.
  drop: {
    build: 2,
    parts: { sweep: "low", roll: false, riser: true, reverb: true, climb: false, hatsOut: false, kickOut: true },
    cliff: "hold",
    cliffLength: "beat",
    impact: { sweep: false, sub: true, burst: false },
    layers: { synth: 0.7, bass: 0.4, drums: 0.5, leads: 0.6 },
    width: 0.7,
    pump: 0.05,
    wind: 2,
    bloom: false,
  },
  sections: [
    {
      name: "Intro",
      on: ["synth", "layer2"],
      chords: [[0, 2], [5, 2]],
      beat: "downtempo",
      bass: "walking",
      synth: "broken",
      layer1: { mode: "generative" },
      layer2: { mode: "pad", pad: { attack: 1.5, release: 3 } },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[0, 1], [5, 1], [3, 1], [4, 1]],
      beat: "downtempo",
      bass: "walking",
      synth: "broken",
      layer1: { mode: "generative" },
      layer2: { mode: "pad", pad: { brightness: 0.3 } },
    },
    {
      name: "Break",
      on: ["synth", "layer1"],
      chords: [[5, 2], [0, 2]],
      beat: "downtempo",
      bass: "long",
      synth: "sustained",
      layer1: { mode: "generative", gen: { style: "drift", density: 0.4 } },
      layer2: { mode: "pad" },
    },
    {
      name: "Outro",
      on: ["drums", "bass", "layer2"],
      chords: [[0, 2], [5, 2]],
      beat: "downtempo",
      bass: "walking",
      synth: "broken",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
  ],
} satisfies StyleDef;

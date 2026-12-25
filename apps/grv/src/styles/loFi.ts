import type { StyleDef } from "../music/data.ts";

/**
 * Lo-fi: slow and swung, jazzy sevenths, a crunchy boom bap, long bass notes, soft keys and a quiet sine lead.
 * P8: through the lo-fi master (bit-crush, slow pitch wobble, noise; spec 8.7), the pad a wobbling tape pad, and the
 * bass walking in the break.
 */
export default {
  order: 1,
  name: "Lo-fi",
  family: "slow",
  bpm: 80,
  top: true,
  bpmRange: [74, 88],
  key: "D",
  mood: "deep",
  // F5 (spec 10.4): the Colour stops this vibe allows, darkest and brightest.
  colour: [-1, 1],
  // F2 (spec 10.3's Drums, 10.5): Boom bap, soft kick: a shallow sweep, no click;
  // Root tunes the kick to the song's key.
  patches: {
    drums: { patch: "crunchy", kick: { kickPunch: 0.25, kickClick: 0, kickRoot: 1 } },
    bass: "warmBass",
    synth: "softKeys",
    layer1: "softSine",
    layer2: { patch: "tapePad", set: { cutoff: 0.35 } },
  },
  mix: { sweep: -0.2, pump: 0.2, saturation: 0.35, lofi: 1 },
  // P6: a lazy, sliding line over four bars that rests between phrases; Drift in the break; the pad layer drifts.
  leads: {
    layer1: { style: "phrase", phrase: 4, density: 0.45, shape: "valley", range: 0.4, register: 0.5, noteLength: 0.6, slide: 0.3, accent: 0.1 },
    layer2: { style: "drift", register: 0.4, noteLength: 0.85, density: 0.4 },
  },
  // F4 (spec 10.3, docs/reviews/F4-after.md): Phrase, lazy, behind the beat, pentatonic: two-bar cells whose notes
  // fall a sixteenth after the beat, on the minor pentatonic.
  lead: {
    style: "phrase",
    cells: ["loFi"],
    pool: [0, 3, 5, 7, 10],
    phrase: 4,
    changeBars: 8,
    bands: { steps: [0.45, 1], chordTones: [0.6, 1], barReuse: [0.3, 0.7], range: [2, 10], rest: [0.15, 0.5] },
  },
  // M6 (MELODY-SPEC 5, 7): version 4's profile, read only by version 4. Phrase over 4 bars: a two-bar motif behind the
  // beat, 4 to 6 pentatonic pitches, A then B (answer, then the cadence); falling; weak neighbour figures; closed on the
  // root or third by a step down. Reach 1 and net -1 (the motif falls): chosen at M6, fallbacks 4 of 64 seeds at the
  // defaults, 0 here (docs/reviews/M6-after.md).
  // W4 slice b: `tension` 1 (section 5's rule at the file's Tension 0.5; 1.5 fell back on 4 of 64) and `stride` 1 (a
  // choice, docs/reviews/W4.md): the anchor moves one rung between units, so Tension's top end no longer falls back
  // (0 / 6 before) and every knob is audible.
  melody: {
    tension: 1,
    stride: 1,
    motifBars: 2,
    pitches: [4, 6],
    reach: 1,
    net: [-1],
    moves: { answer: 1 },
    contours: { fall: 1 },
    peak: "once",
    figures: { passing: 0, neighbour: 1, anticipation: 0 },
    accented: false,
    closed: "root",
    // W4 slice c (MELODY-SPEC 7.1): every band set once from the 64-seed table, first phrase and every loop to the
    // fourth change point at both Locks; before, after and the table row of each move in docs/reviews/W4.md.
    bands4: {
      motifRhythm: [0.25, 1], motifShape: [0.6, 1], distinct: [3, 7], nctShare: [0, 0.3], nctResolved: [1, 1], endLong: [1, 2.5],
    },
  },
  // P9 (spec 8.8): Crush and Chorus on the keys; the pad wobbles with a slow tremolo.
  fx: {
    drums: [{ effect: "crush" }, { effect: "echo" }],
    bass: [{ effect: "chorus" }, { effect: "fuzz" }],
    synth: [{ effect: "crush", on: true, knobs: [0.4, 0.35, 0.5] }, { effect: "chorus", on: true, knobs: [0.6, 0.25, 0.6] }],
    layer1: [{ effect: "echo" }, { effect: "vowel" }],
    layer2: [{ effect: "tremolo", on: true, knobs: [0.35, 0.43, 0] }, { effect: "chorus" }],
  },
  // P10 (spec 8.9): a filter-down and the beat falling back in.
  drop: {
    build: 2,
    parts: { sweep: "low", roll: false, riser: false, reverb: false, climb: false, hatsOut: true, kickOut: true },
    cliff: "none",
    cliffLength: "beat",
    impact: { sweep: false, sub: false, burst: false },
    layers: { synth: 0.5, bass: 0.3, drums: 0.4, leads: 0.6 },
    width: 0.6,
    pump: 0.0,
    wind: 2,
    bloom: false,
  },
  sections: [
    {
      name: "Intro",
      on: ["synth", "layer2"],
      chords: [[3, 1], [4, 1], [0, 2]],
      beat: "boomBap",
      bass: "long",
      synth: "sustained",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[3, 1], [4, 1], [0, 2]],
      beat: "boomBap",
      bass: "long",
      synth: "sustained",
      layer1: { mode: "generative", gen: { density: 0.55, tension: 0.5 } },
      layer2: { mode: "pad", pad: { brightness: 0.3 } },
    },
    {
      name: "Break",
      on: ["synth", "layer1"],
      chords: [[5, 2], [4, 2]],
      beat: "boomBap",
      bass: "walking",
      synth: "sustained",
      layer1: { mode: "generative", gen: { style: "drift", density: 0.4 } },
      layer2: { mode: "pad" },
    },
    {
      name: "Outro",
      on: ["drums", "synth"],
      chords: [[3, 1], [4, 1], [0, 2]],
      beat: "boomBap",
      bass: "long",
      synth: "sustained",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
  ],
} satisfies StyleDef;

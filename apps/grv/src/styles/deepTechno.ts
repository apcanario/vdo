import type { StyleDef } from "../music/data.ts";

/** Deep techno: a dark mode held on two chords, a dub beat and bass, echoing chords and a dark pad. */
export default {
  order: 1,
  name: "Deep techno",
  family: "techno",
  bpm: 124,
  top: true,
  key: "F",
  mood: "dark",
  // F5 (spec 10.4): the Colour stops this vibe allows, darkest and brightest.
  colour: [0, 1],
  // F2 (spec 10.3's Drums, 10.5): Thump, long dark kick, sparse hats: a soft sweep, no click, a longer tail;
  // Root tunes the kick to the song's key.
  patches: {
    drums: { patch: "deep", set: { kickDecay: 0.8 }, kick: { kickPunch: 0.35, kickClick: 0, kickRoot: 1 } },
    bass: "sub",
    synth: "dubChord",
    layer1: "softSine",
    layer2: "darkPad",
  },
  mix: { sweep: -0.1, pump: 0.5, saturation: 0.15 },
  // F3 (spec 10.3): Layer 1 plays the profile's Hook, low and clipped, one note changing every 8 bars (Lock 0 lets
  // every chance through); P6's Pulse settings stay for when it is switched back. The pad layer drifts dark.
  leads: {
    layer1: { style: "hook", lock: 0, phrase: 4, register: 0.45, range: 0.35, noteLength: 0.3, accent: 0.2 },
    layer2: { style: "drift", register: 0.3, range: 0.3, noteLength: 0.75, density: 0.4 },
  },
  // F3 (spec 10.3, docs/reviews/F3-bands.md): a one-bar cell of 2 to 4 notes on root, flat third, fifth and flat seventh,
  // repeated over a 4-bar phrase; one note changes every 8 bars.
  lead: {
    style: "hook",
    cells: ["deepTechno"],
    pool: [0, 3, 7, 10],
    phrase: 4,
    changeBars: 8,
    changes: ["note"],
    bands: { steps: [0, 0.75], chordTones: [0.75, 1], barReuse: [0.66, 1], range: [2, 7], rest: [0.3, 0.9] },
  },
  // Version 4's profile (M5; retuned W4 slice a, MELODY-SPEC 5), read only by version 4 (`#lab`). A one-bar motif of 3
  // to 4 pitches on the pool: pillars on chord tones, links between them; a, a, a, a′ with the last unit's tail drawn
  // again; the pool's tone outside the chord as a weak neighbour or passing link, about half the links free at the
  // file's Tension (`tension` 2.5); open at bar 2, closed on the root at bar 4; Lock changes one note every 8 bars.
  melody: {
    // `tension` 2.5 (W4 slice a, MELODY-SPEC 5): Tension 0.2 x 2.5 = 0.5, about half the links free; no knob line or
    // fallback cost (docs/reviews/W4.md). Tension itself is exempt by name (4.10).
    tension: 2.5,
    motifBars: 1,
    pitches: [3, 4],
    moves: { tail: 1 },
    contours: { flat: 1 },
    peak: "any",
    figures: { passing: 1, neighbour: 1, anticipation: 0 },
    accented: false,
    closed: "root",
    // W4 slice c (MELODY-SPEC 7.1): every band set once from the 64-seed table, first phrase and every loop to the
    // fourth change point at both Locks; before, after and the table row of each move in docs/reviews/W4.md.
    bands4: {
      motifRhythm: [0.8, 1], motifShape: [0.6, 1], distinct: [3, 4], nctShare: [0, 0.3], nctResolved: [1, 1], endLong: [0.74, 2], cadencePair: [0.75, 1],
    },
  },
  // P9: Dub techno's echo on the chords, a little grit on the bass, the lead phased, the hats echoed.
  fx: {
    drums: [{ effect: "echo", on: true, knobs: [0.25, 0.4, 0.4] }, { effect: "crush" }],
    bass: [{ effect: "fuzz", on: true, knobs: [0.25, 0.4, 0.4] }, { effect: "phaser" }],
    synth: [{ effect: "echo", on: true, knobs: [0.5, 0.4, 0.6] }, { effect: "flanger" }],
    layer1: [{ effect: "phaser", on: true }, { effect: "shifter" }],
    layer2: [{ effect: "vowel" }, { effect: "tremolo" }],
  },
  // P10 (spec 8.9): restrained: hats out, filter down, kick back in, wider chords.
  drop: {
    build: 4,
    parts: { sweep: "low", roll: false, riser: false, reverb: true, climb: false, hatsOut: true, kickOut: true },
    cliff: "hold",
    cliffLength: "beat",
    impact: { sweep: false, sub: false, burst: false },
    layers: { synth: 1.0, bass: 0.0, drums: 0.4, leads: 0.4 },
    width: 0.9,
    pump: 0.05,
    wind: 4,
    bloom: false,
  },
  sections: [
    {
      name: "Intro",
      on: ["drums", "bass"],
      chords: [[0, 2], [6, 2]],
      beat: "thump",
      bass: "dub",
      synth: "dubChord",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[0, 2], [6, 2]],
      beat: "dub",
      bass: "dub",
      synth: "dubChord",
      layer1: { mode: "generative", gen: { hits: 3, length: 11, density: 0.5, tension: 0.2 } },
      layer2: { mode: "pad", pad: { brightness: 0.3, motion: 0.5 } },
    },
    {
      name: "Break",
      on: ["synth", "layer2"],
      chords: [[0, 2], [1, 2]],
      beat: "dub",
      bass: "long",
      synth: "dubChord",
      layer1: { mode: "generative" },
      layer2: { mode: "pad", pad: { brightness: 0.25, motion: 0.7 } },
    },
    {
      name: "Outro",
      on: ["drums", "bass", "synth"],
      chords: [[0, 2], [6, 2]],
      beat: "thump",
      bass: "dub",
      synth: "dubChord",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
  ],
} satisfies StyleDef;

import type { StyleDef } from "../music/data.ts";

/** 2-step: a swung skipping beat and bass, organ chords pushed ahead of the beat, a bell lead over a pad. */
export default {
  order: 2,
  name: "2-step",
  family: "breaks",
  bpm: 132,
  top: true,
  key: "G",
  mood: "house",
  // F5 (spec 10.4): the Colour stops this vibe allows, darkest and brightest.
  colour: [-1, 2],
  // F2 (spec 10.3's Drums, 10.5): 2-step: a firm kick with click; Root tunes the kick to the song's key.
  patches: {
    drums: { patch: "punchy", kick: { kickPunch: 0.6, kickClick: 0.35, kickRoot: 1 } },
    bass: "round",
    synth: "organ",
    layer1: "bell",
    layer2: "warmPad",
  },
  mix: { sweep: 0, pump: 0.45, saturation: 0.05 },
  // P6: a choppy one-bar hook with quick repeats, swung by the beat; the pad layer drifts.
  leads: {
    layer1: { style: "hook", phrase: 4, density: 0.6, shape: "zigzag", range: 0.05, register: 0.6, noteLength: 0.65, repeats: 0.15, accent: 0.3 },
    layer2: { style: "drift", register: 0.45, noteLength: 0.8, density: 0.45 },
  },
  // F4 (spec 10.3, docs/reviews/F4-after.md): Hook, short and syncopated, a two-bar call and response. Bright: the
  // pool leaves out the minor sixth, so the line reads as dorian over the vibe's minor chords.
  lead: {
    style: "hook",
    cells: ["twoStep"],
    pool: [0, 2, 3, 5, 7, 10],
    phrase: 4,
    changeBars: 8,
    bands: { steps: [0.5, 1], chordTones: [0.6, 1], barReuse: [0.3, 0.7], range: [2, 9], rest: [0.5, 0.9] },
  },
  // Version 4's profile (M5; W4 slice a kept it, MELODY-SPEC 5), read only by version 4 (`#lab`). A two-bar motif,
  // short and off the beat, 3 to 5 pitches, a, a′ with one onset displaced a sixteenth; zigzag inside the motif; weak
  // neighbour and passing links, most free at the file's Tension (`tension` 2); closed on the root or third. The knobs
  // F4 narrowed (Range 0.05, Note length 0.65) stay.
  melody: {
    // `tension` 2 (W2 slice c, docs/reviews/W2.md): nctShare 0.05 or more on 45 of 64 (26 at 1), 64 seeds at the file's Tension.
    // W4 slice a (MELODY-SPEC 5): Tension 0.45 makes 1.5 the rule's value (0.675), under W2's 2, so 2 stays (0.9).
    tension: 2,
    motifBars: 2,
    pitches: [3, 5],
    // W4 slice a, a choice (docs/reviews/W4.md "Choices"): `net` [-1, 1], the motif always ends a rung off where it
    // began; floorShape under 0.6 on 22 of 64 (34 before).
    net: [-1, 1],
    moves: { displace: 1 },
    contours: { zigzag: 1 },
    peak: "any",
    // N3: passing beside section 5's neighbour (N1's figure roles take whichever the tones allow), so Tension is audible.
    figures: { passing: 1, neighbour: 1, anticipation: 0 },
    accented: false,
    closed: "root",
    // W4 slice c (MELODY-SPEC 7.1): every band set once from the 64-seed table, first phrase and every loop to the
    // fourth change point at both Locks; before, after and the table row of each move in docs/reviews/W4.md.
    bands4: {
      motifRhythm: [0.25, 1], motifShape: [0.6, 1], distinct: [3, 5], nctShare: [0, 0.35], nctResolved: [1, 1], endLong: [2, 2],
    },
  },
  // P9: the bass chorused, the stabs echoed, the lead in dotted eighths, the pad chorused.
  fx: {
    drums: [{ effect: "echo" }, { effect: "crush" }],
    bass: [{ effect: "chorus", on: true, knobs: [0.5, 0.3, 0.4] }, { effect: "fuzz" }],
    synth: [{ effect: "echo", on: true, knobs: [0.3, 0.4, 0.35] }, { effect: "tremolo" }],
    layer1: [{ effect: "ring" }, { effect: "echo", on: true, knobs: [0.3, 0.4, 0.35] }],
    layer2: [{ effect: "vowel" }, { effect: "chorus", on: true }],
  },
  // P10 (spec 8.9): a clap roll, a beat of silence, a sweep and a sub hit.
  drop: {
    build: 4,
    parts: { sweep: "high", roll: true, riser: true, reverb: true, climb: true, hatsOut: false, kickOut: true },
    cliff: "gap",
    cliffLength: "beat",
    impact: { sweep: true, sub: true, burst: false },
    layers: { synth: 0.8, bass: 0.6, drums: 0.9, leads: 0.7 },
    width: 1.0,
    pump: 0.12,
    wind: 2,
    bloom: false,
  },
  sections: [
    {
      name: "Intro",
      on: ["drums", "synth"],
      chords: [[0, 1], [5, 1], [3, 1], [4, 1]],
      beat: "twoStep",
      bass: "garageSkip",
      synth: "push",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[0, 1], [5, 1], [3, 1], [4, 1]],
      beat: "twoStep",
      bass: "garageSkip",
      synth: "push",
      layer1: { mode: "generative", gen: { tension: 0.45, density: 0.7 } },
      layer2: { mode: "pad" },
    },
    {
      name: "Break",
      on: ["synth", "layer2"],
      chords: [[3, 2], [4, 2]],
      beat: "twoStep",
      bass: "long",
      synth: "sustained",
      layer1: { mode: "generative" },
      layer2: { mode: "pad", pad: { brightness: 0.55 } },
    },
    {
      name: "Outro",
      on: ["drums", "bass", "layer1"],
      chords: [[0, 1], [5, 1], [3, 1], [4, 1]],
      beat: "twoStep",
      bass: "garageSkip",
      synth: "push",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
  ],
} satisfies StyleDef;

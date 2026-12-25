import type { StyleDef } from "../music/data.ts";

/** Deep house: dorian sevenths and ninths, a shuffled beat, offbeat bass, warm stabs, a bell lead over a pad. */
export default {
  order: 1,
  name: "Deep house",
  family: "house",
  bpm: 122,
  top: true,
  key: "F",
  mood: "deep",
  // F5 (spec 10.4): the Colour stops this vibe allows, darkest and brightest.
  colour: [-2, 1],
  // F2 (spec 10.3's Drums, 10.5): Thump or House shuffle, round kick: a middle sweep, a touch of click;
  // Root tunes the kick to the song's key.
  patches: {
    drums: { patch: "punchy", kick: { kickPunch: 0.45, kickClick: 0.1, kickRoot: 1 } },
    bass: "round",
    synth: "warmStab",
    layer1: "bell",
    layer2: "warmPad",
  },
  mix: { sweep: 0, pump: 0.6, saturation: 0.1 },
  // P6: a short bell hook over two bars on Layer 1; the pad layer, switched to Lead, drifts in long notes.
  leads: {
    layer1: { style: "hook", phrase: 4, density: 0.65, shape: "arch", range: 0.35, register: 0.6, noteLength: 0.45, slide: 0.1, accent: 0.25 },
    layer2: { style: "drift", register: 0.4, noteLength: 0.8, density: 0.5 },
  },
  // F3 (spec 10.3, docs/reviews/F3-bands.md): a two-bar call and response, short notes, minor pentatonic, at least 40%
  // rest, over a 4-bar phrase (call, answer, call, answer ending); Lock may change one thing every 8 bars.
  lead: {
    style: "hook",
    cells: ["deepHouse"],
    pool: [0, 3, 5, 7, 10],
    phrase: 4,
    changeBars: 8,
    bands: { steps: [0.5, 1], chordTones: [0.8, 1], barReuse: [0.3, 0.7], range: [2, 9], rest: [0.4, 0.85] },
  },
  // Version 4's profile (M5; retuned W4 slice a, MELODY-SPEC 5), read only by version 4 (`#lab`). A two-bar call and
  // answer of 4 to 6 pitches on the minor pentatonic, a, a′ with the answer's tail drawn again; arch inside the motif;
  // weak passing links, about half free at the file's Tension (`tension` 1.5); the answer open at bar 2, closed at bar 4.
  melody: {
    // `tension` 1.5 (W4 slice a, MELODY-SPEC 5): Tension 0.35 x 1.5 = 0.525, about half the links free; no knob line
    // or fallback cost (docs/reviews/W4.md).
    tension: 1.5,
    motifBars: 2,
    // W4: `pitches` [4, 4] (section 5's 4 to 6; slice a set [4, 5], the fix pass [4, 4]) and, a choice
    // (docs/reviews/W4.md "Choices"), `reach` 1: the answer keeps the call's moves, floorShape under 0.6 on 6 of 64 (22
    // before slice a, 8 at [4, 5]); every knob audible, fallbacks 0.
    pitches: [4, 4],
    reach: 1,
    moves: { tail: 1 },
    contours: { arch: 1 },
    peak: "any",
    figures: { passing: 1, neighbour: 0, anticipation: 0 },
    accented: false,
    closed: "root",
    // W4 slice c (MELODY-SPEC 7.1): every band set once from the 64-seed table, first phrase and every loop to the
    // fourth change point at both Locks; before, after and the table row of each move in docs/reviews/W4.md.
    bands4: {
      motifRhythm: [0.45, 1], motifShape: [0.6, 1], distinct: [3, 7], nctShare: [0, 0.13], nctResolved: [1, 1], endLong: [1, 3], cadencePair: [0.75, 1],
    },
  },
  // P9: a dub echo on the stabs and the lead, the pad chorused.
  fx: {
    drums: [{ effect: "crush" }, { effect: "echo" }],
    bass: [{ effect: "chorus" }, { effect: "fuzz" }],
    synth: [{ effect: "echo", on: true, knobs: [0.35, 0.4, 0.45] }, { effect: "chorus" }],
    layer1: [{ effect: "echo", on: true, knobs: [0.3, 0.6, 0.35] }, { effect: "phaser" }],
    layer2: [{ effect: "chorus", on: true }, { effect: "tremolo" }],
  },
  // P10 (spec 8.9): a four-bar build with a clap roll and a riser, a beat of silence, a sweep and a sub hit.
  drop: {
    build: 4,
    parts: { sweep: "high", roll: true, riser: true, reverb: true, climb: true, hatsOut: false, kickOut: true },
    cliff: "gap",
    cliffLength: "beat",
    impact: { sweep: true, sub: true, burst: false },
    layers: { synth: 0.8, bass: 0.5, drums: 0.6, leads: 0.6 },
    width: 0.75,
    pump: 0.12,
    wind: 2,
    bloom: false,
  },
  sections: [
    {
      name: "Intro",
      on: ["drums", "layer2"],
      chords: [[0, 2], [3, 2]],
      beat: "thump",
      bass: "offbeat",
      synth: "stabs",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[0, 1], [3, 1], [2, 1], [3, 1]],
      beat: "houseShuffle",
      bass: "offbeat",
      synth: "stabs",
      layer1: { mode: "generative", gen: { density: 0.8, variation: 0.4 } },
      layer2: { mode: "pad" },
    },
    {
      name: "Break",
      on: ["synth", "layer1", "layer2"],
      chords: [[5, 2], [3, 2]],
      beat: "houseShuffle",
      bass: "long",
      synth: "sustained",
      layer1: { mode: "arp", arp: { direction: "updown", rate: 2, octaves: 2 } },
      layer2: { mode: "pad", pad: { attack: 1.2, release: 2.5 } },
    },
    {
      name: "Outro",
      on: ["drums", "bass", "layer2"],
      chords: [[0, 2], [3, 2]],
      beat: "houseShuffle",
      bass: "offbeat",
      synth: "stabs",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
  ],
} satisfies StyleDef;

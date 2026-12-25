import type { StyleDef } from "../music/data.ts";

/** Dub techno: a soft four on the floor, a deep sub, minor-seventh dub chords echoing into the reverb, a tape pad. */
export default {
  order: 4,
  name: "Dub techno",
  family: "techno",
  bpm: 118,
  top: true,
  key: "C",
  mood: "house",
  // F5 (spec 10.4): the Colour stops this vibe allows, darkest and brightest.
  colour: [-1, 1],
  // F2 (spec 10.3's Drums, 10.5): Dub, soft round kick: a shallow sweep, no click;
  // Root tunes the kick to the song's key.
  patches: {
    drums: { patch: "deep", kick: { kickPunch: 0.3, kickClick: 0, kickRoot: 1 } },
    bass: "sub",
    synth: "dubChord",
    layer1: "driftPad",
    layer2: "tapePad",
  },
  mix: { sweep: -0.1, pump: 0.35, saturation: 0.15, reverbDecay: 4 },
  leads: {
    layer1: { style: "drift", phrase: 8, register: 0.6, range: 0.5, noteLength: 0.5, density: 0.35, slide: 0 },
    layer2: { style: "drift", register: 0.4, noteLength: 0.95, density: 0.3 },
  },
  // F4 (spec 10.3, docs/reviews/F4-after.md): Drift, nearly absent: no section plays it in Lead mode, the echoing
  // chord is the melody. Switched to Lead, Layer 1 plays two half-bar notes in two bars, nothing sliding. One note in
  // two bars read nearer the words but left Range, Tension and Shape unheard on some seeds (spec 8.5): a mismatch.
  lead: {
    style: "drift",
    cells: ["dubTechno"],
    phrase: 8,
    changeBars: 8,
    endRest: 4,
    bands: { steps: [0.4, 1], chordTones: [0.6, 1], barReuse: [0.4, 1], range: [1, 5], rest: [0.4, 0.7] },
  },
  // M7 (MELODY-SPEC 5, 7): version 4's profile, read only by version 4. Drift, a 2-bar motif of two notes, a, a′
  // (sequence one rung), a, a″; Free falls; the held tone over a chord change steps down; closed on root or third.
  // W4 slice b: `tension` 1.5 (section 5's rule, 0.35 x 1.5 = 0.525; no knob line or fallback lost).
  melody: {
    tension: 1.5,
    motifBars: 2,
    pitches: [2, 3],
    net: [-1],
    moves: { sequence: 2, augment: 1 },
    contours: { fall: 1 },
    stride: 1,
    peak: "any",
    figures: { passing: 0, neighbour: 0, anticipation: 1 },
    accented: false,
    closed: "root",
    bands4: {},
  },
  // Spec 8.8's example: Echo on the chords, here with a slow phaser; the pad chorused, the drift layer echoed.
  fx: {
    drums: [{ effect: "echo" }, { effect: "pan" }],
    bass: [{ effect: "chorus" }, { effect: "phaser" }],
    synth: [{ effect: "echo", on: true, knobs: [0.55, 0.4, 0.7] }, { effect: "phaser", on: true, knobs: [0.35, 0.1, 0.5] }],
    layer1: [{ effect: "echo", on: true, knobs: [0.35, 0.6, 0.5] }, { effect: "vowel" }],
    layer2: [{ effect: "chorus", on: true }, { effect: "tremolo" }],
  },
  // P10 (spec 8.9): the filter closes into a held dub chord, then wider chords.
  drop: {
    build: 4,
    parts: { sweep: "low", roll: false, riser: false, reverb: true, climb: false, hatsOut: true, kickOut: true },
    cliff: "hold",
    cliffLength: "half",
    impact: { sweep: false, sub: true, burst: false },
    layers: { synth: 1.0, bass: 0.2, drums: 0.4, leads: 0.4 },
    width: 0.85,
    pump: 0.05,
    wind: 4,
    bloom: false,
  },
  sections: [
    {
      name: "Intro",
      on: ["drums", "synth"],
      chords: [[0, 2], [5, 2]],
      // F4 (spec 10.3's Drums: Dub): the Intro too plays Dub; was Four floor.
      beat: "dub",
      bass: "long",
      synth: "dubChord",
      layer1: { mode: "pad" },
      layer2: { mode: "pad" },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[0, 2], [5, 2], [2, 2], [6, 2]],
      beat: "dub",
      bass: "long",
      synth: "dubChord",
      layer1: { mode: "pad", pad: { attack: 1.5, release: 4, motion: 0.5 } },
      layer2: { mode: "pad", pad: { brightness: 0.3 } },
    },
    {
      name: "Break",
      on: ["synth", "layer1", "layer2"],
      chords: [[5, 2], [0, 2]],
      beat: "dub",
      bass: "pedal",
      synth: "dubChord",
      layer1: { mode: "pad", pad: { attack: 3, release: 6, motion: 0.6 } },
      layer2: { mode: "pad", pad: { attack: 3, release: 6 } },
    },
    {
      name: "Outro",
      on: ["drums", "bass", "synth"],
      chords: [[0, 2], [5, 2]],
      beat: "dub",
      bass: "long",
      synth: "dubChord",
      layer1: { mode: "pad" },
      layer2: { mode: "pad" },
    },
  ],
} satisfies StyleDef;

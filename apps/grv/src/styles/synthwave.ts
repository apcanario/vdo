import type { StyleDef } from "../music/data.ts";

/** Synthwave: an eighties beat with a big snare, an octave bass, slow brass chords, a saw lead and strings. */
export default {
  order: 5,
  name: "Synthwave",
  family: "slow",
  bpm: 100,
  top: true,
  key: "A",
  mood: "minor",
  // F5 (spec 10.4): the Colour stops this vibe allows, darkest and brightest.
  colour: [-1, 1],
  // F2 (spec 10.3's Drums, 10.5): Synthwave: a firm kick with click; Root tunes the kick to the song's key.
  patches: {
    drums: { patch: "bigRoom", kick: { kickPunch: 0.65, kickClick: 0.35, kickRoot: 1 } },
    bass: "pluckBass",
    synth: "brass",
    layer1: "sawLead",
    layer2: "strings",
  },
  mix: { sweep: 0, pump: 0.3, saturation: 0.2, reverbDecay: 3 },
  leads: {
    layer1: { style: "hook", phrase: 4, density: 0.5, shape: "arch", range: 0.5, register: 0.6, noteLength: 0.6, slide: 0.15, accent: 0.25 },
    layer2: { style: "drift", register: 0.5, noteLength: 0.85, density: 0.4 },
  },
  // F4 (spec 10.3, docs/reviews/F4-after.md): Hook, 4 bars, eighth notes, heavy repetition: cells of straight
  // eighths, most one bar long, tiled through the four bars.
  lead: {
    style: "hook",
    cells: ["synthwave"],
    phrase: 4,
    changeBars: 8,
    bands: { steps: [0.5, 1], chordTones: [0.6, 1], barReuse: [0.66, 1], range: [2, 12], rest: [0.05, 0.4] },
  },
  // M6 (MELODY-SPEC 5, 7): version 4's profile, read only by version 4. Hook over 4 bars: a one-bar motif of eighths,
  // 5 to 7 pitches within 3 rungs that ends where it began (`net` [0], W4 slice c, choice 8), a, a, a, a′ with the last
  // unit's tail drawn again; arch inside the motif; weak neighbour and passing links, nearly all free at the file's
  // Tension (`tension` 2.5); closed on the root at bar 4. cadencePair's band is the share of the 8 seeds.
  melody: {
    // `tension` 2.5 (W2 slice c, docs/reviews/W2.md; W4 slice b keeps it, the rule's floor): kept Steps inside its band on
    // 61 of 64 (36 at 1), 64 seeds at the file's Tension. Every knob audible, fallbacks 0 of 64 (W4 slice b).
    tension: 2.5,
    // Reach 3 (N3 slice b; section 5 names none): the motif is drawn, not the fallback shape 0, +1, 0, on 23 of 64
    // seeds (9 at reach 2).
    motifBars: 1,
    pitches: [5, 7],
    reach: 3,
    // W4 slice c, a choice (docs/reviews/W4.md "Choices" 8; section 5 names no net): the motif ends where it began, so
    // bars 2 to 4 restate bar 1's moves: floorShape under 0.6 on 0 of 64 (12 before).
    net: [0],
    moves: { tail: 1 },
    contours: { arch: 1 },
    peak: "any",
    figures: { passing: 1, neighbour: 1, anticipation: 0 },
    accented: false,
    closed: "root",
    // W4 slice c (MELODY-SPEC 7.1): every band set once from the 64-seed table, first phrase and every loop to the
    // fourth change point at both Locks; before, after and the table row of each move in docs/reviews/W4.md.
    bands4: {
      motifRhythm: [0.59, 1], motifShape: [0.6, 1], distinct: [5, 8], nctShare: [0, 0.43], nctResolved: [1, 1], endLong: [1.5, 1.5], cadencePair: [0.75, 1],
    },
  },
  // Chorused brass, the lead echoed, the strings through a slow flanger.
  fx: {
    drums: [{ effect: "echo" }, { effect: "gate" }],
    bass: [{ effect: "chorus" }, { effect: "phaser" }],
    synth: [{ effect: "chorus", on: true, knobs: [0.55, 0.3, 0.6] }, { effect: "echo" }],
    layer1: [{ effect: "echo", on: true, knobs: [0.35, 0.6, 0.45] }, { effect: "chorus" }],
    layer2: [{ effect: "flanger", on: true, knobs: [0.3, 0.3, 0.3] }, { effect: "phaser" }],
  },
  // P10 (spec 8.9): a snare roll, a beat of silence, the full impact, wide synths.
  drop: {
    build: 4,
    parts: { sweep: "high", roll: true, riser: true, reverb: true, climb: true, hatsOut: false, kickOut: true },
    cliff: "gap",
    cliffLength: "beat",
    impact: { sweep: true, sub: true, burst: true },
    layers: { synth: 0.9, bass: 0.5, drums: 0.6, leads: 0.8 },
    width: 0.85,
    pump: 0.1,
    wind: 2,
    bloom: false,
  },
  sections: [
    {
      name: "Intro",
      on: ["synth", "layer2"],
      chords: [[0, 2], [5, 2], [3, 2], [4, 2]],
      beat: "synthwave",
      bass: "octave",
      synth: "sustained",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[0, 1], [6, 1], [3, 1], [0, 1]],
      beat: "synthwave",
      bass: "octave",
      synth: "push",
      layer1: { mode: "generative" },
      layer2: { mode: "pad", pad: { brightness: 0.45 } },
    },
    {
      name: "Break",
      on: ["synth", "layer1", "layer2"],
      chords: [[5, 1], [6, 1], [2, 1], [0, 1]],
      beat: "synthwave",
      bass: "long",
      synth: "sustained",
      layer1: { mode: "arp", arp: { direction: "up", rate: 4, octaves: 2 } },
      layer2: { mode: "pad", pad: { attack: 1.5, release: 3 } },
    },
    {
      name: "Outro",
      on: ["drums", "bass", "layer1"],
      chords: [[0, 2], [5, 2], [3, 2], [4, 2]],
      beat: "synthwave",
      bass: "octave",
      synth: "push",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
  ],
} satisfies StyleDef;

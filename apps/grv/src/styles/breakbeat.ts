import type { StyleDef } from "../music/data.ts";

/** Breakbeat: a funky broken beat at 130, a bouncing octave bass, organ pushes, a saw hook and a dark pad. */
export default {
  order: 3,
  name: "Breakbeat",
  family: "breaks",
  bpm: 130,
  top: true,
  key: "E",
  mood: "minor",
  // F5 (spec 10.4): the Colour stops this vibe allows, darkest and brightest.
  colour: [-1, 1],
  // F2 (spec 10.3's Drums, 10.5): Breakbeat: a hard kick with click; Root tunes the kick to the song's key.
  patches: {
    drums: { patch: "dusty", kick: { kickPunch: 0.65, kickClick: 0.4, kickRoot: 1 } },
    bass: "pluckBass",
    synth: "organ",
    layer1: "sawLead",
    layer2: "darkPad",
  },
  mix: { sweep: 0, pump: 0.35, saturation: 0.3 },
  leads: {
    layer1: { style: "hook", phrase: 4, density: 0.5, shape: "fall", range: 0.45, register: 0.55, noteLength: 0.35, slide: 0.15, accent: 0.45 },
    layer2: { style: "drift", register: 0.4, noteLength: 0.8, density: 0.4 },
  },
  // F4 (spec 10.3, docs/reviews/F4-after.md): Hook, a pentatonic riff in call and response: two-bar cells, the call
  // in the first bar and the answer in the second, on the minor pentatonic; Phrase 4 so the call comes round again.
  lead: {
    style: "hook",
    cells: ["breakbeat"],
    pool: [0, 3, 5, 7, 10],
    phrase: 4,
    changeBars: 8,
    bands: { steps: [0.25, 0.8], chordTones: [0.6, 1], barReuse: [0.3, 0.7], range: [2, 9], rest: [0.4, 0.85] },
  },
  // M6 (MELODY-SPEC 5, 7): version 4's profile, read only by version 4. Hook over 4 bars: a two-bar call and response
  // of 4 to 6 pitches on the pentatonic, a, a′ with the last unit a fragment of the call; arch inside the motif; weak
  // passing links, about half free at the file's Tension (`tension` 1.5); open at bar 2, closed at bar 4. cadencePair's band is the share of the 8 seeds. Reach 1 and net 0:
  // chosen at M6, fallbacks 40 of 64 seeds at the defaults, 0 of 64 here (W4; docs/reviews/M6-after.md).
  melody: {
    // `tension` 1.5 (W2 slice c, docs/reviews/W2.md; W4 slice b: section 5's rule, 0.35 x 1.5 = 0.525): kept Steps inside
    // its band on 38 of 64 (35 at 1), 64 seeds at the file's Tension. Every knob audible, fallbacks 0 of 64 (W4 slice b).
    tension: 1.5,
    motifBars: 2,
    pitches: [4, 6],
    reach: 1,
    net: [0],
    moves: { fragment: 1 },
    contours: { arch: 1 },
    peak: "any",
    figures: { passing: 1, neighbour: 0, anticipation: 0 },
    accented: false,
    closed: "root",
    // W4 slice c (MELODY-SPEC 7.1): every band set once from the 64-seed table, first phrase and every loop to the
    // fourth change point at both Locks; before, after and the table row of each move in docs/reviews/W4.md.
    bands4: {
      motifRhythm: [0.25, 1], motifShape: [0.6, 1], distinct: [4, 6], nctShare: [0, 0.35], nctResolved: [1, 1], endLong: [1, 4], cadencePair: [0.75, 1],
    },
  },
  // Fuzz on the breaks, the organ echoed, the saw lead flanged.
  fx: {
    drums: [{ effect: "fuzz", on: true, knobs: [0.25, 0.5, 0.35] }, { effect: "crush" }],
    bass: [{ effect: "phaser" }, { effect: "chorus" }],
    synth: [{ effect: "echo", on: true, knobs: [0.3, 0.4, 0.4] }, { effect: "tremolo" }],
    layer1: [{ effect: "flanger", on: true, knobs: [0.4, 0.75, 0.45] }, { effect: "echo" }],
    layer2: [{ effect: "chorus" }, { effect: "phaser" }],
  },
  // P10 (spec 8.9): a snare roll, half a bar of silence, the full impact.
  drop: {
    build: 4,
    parts: { sweep: "high", roll: true, riser: true, reverb: true, climb: true, hatsOut: false, kickOut: true },
    cliff: "gap",
    cliffLength: "half",
    impact: { sweep: true, sub: true, burst: true },
    layers: { synth: 0.6, bass: 0.6, drums: 0.9, leads: 0.5 },
    width: 0.8,
    pump: 0.12,
    wind: 2,
    bloom: false,
  },
  sections: [
    {
      name: "Intro",
      on: ["drums", "synth"],
      chords: [[0, 2], [3, 2]],
      beat: "breakbeat",
      bass: "octave",
      synth: "push",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[0, 1], [5, 1], [3, 1], [4, 1]],
      beat: "breakbeat",
      bass: "octave",
      synth: "push",
      layer1: { mode: "generative", gen: { density: 0.5 } },
      layer2: { mode: "pad", pad: { brightness: 0.35 } },
    },
    {
      name: "Break",
      on: ["synth", "layer1", "layer2"],
      chords: [[0, 2], [5, 2]],
      beat: "breakbeat",
      bass: "long",
      synth: "sustained",
      layer1: { mode: "arp", arp: { direction: "down", rate: 2, octaves: 2 } },
      layer2: { mode: "pad", pad: { attack: 1.5, release: 3 } },
    },
    {
      name: "Outro",
      on: ["drums", "bass", "layer1"],
      chords: [[0, 2], [3, 2]],
      beat: "breakbeat",
      bass: "octave",
      synth: "push",
      layer1: { mode: "generative" },
      layer2: { mode: "pad" },
    },
  ],
} satisfies StyleDef;

import type { StyleDef } from "../music/data.ts";

/**
 * F7 (spec 10.2): Signature, Pedro's own vibe. Simple drums, a whooshing pad, a sharp bright hook over long sub roots.
 * Built from spec 10.2's table and written descriptions of the artists its brief names, not from their audio; the
 * choices and the mood notes from the reference tracks are in docs/reviews/F7.md.
 */
export default {
  order: 0,
  name: "Signature",
  family: "house",
  bpm: 123,
  bpmRange: [121, 125],
  top: true,
  signature: true,
  key: "A",
  mood: "minor",
  // Spec 10.2: dark-to-neutral. One stop darker than minor, none brighter.
  colour: [-1, 0],
  // Thump plus a quiet offbeat hat; a round tuned kick (a shallow sweep, a touch of click, Root on), a medium tail.
  patches: {
    drums: { patch: "punchy", set: { kickDecay: 0.6 }, kick: { kickPunch: 0.4, kickClick: 0.05, kickRoot: 1 } },
    bass: "sub",
    // Pluck eighths, quiet, the filter mostly closed; the Drop opens it.
    synth: { patch: "pluck", set: { cutoff: 0.3, level: 0.6 } },
    // The hook: a bright bell, instant attack, short decay, little reverb; the dotted-eighth echo is its effect slot.
    layer1: { patch: "bell", set: { reverb: 0.15, delay: 0.2 } },
    // The air: an airy pad, wide and long in the reverb.
    layer2: { patch: "airyPad", set: { reverb: 0.9 } },
  },
  // Pump high so the pad breathes around the kick; the air layer on; a long reverb.
  mix: { sweep: 0, pump: 0.75, saturation: 0.05, air: 0.35, reverbDecay: 6 },
  leads: {
    layer1: { style: "hook", phrase: 8, density: 0.6, shape: "arch", range: 0.4, register: 0.7, noteLength: 0.3, slide: 0, accent: 0.3 },
    layer2: { style: "drift", register: 0.4, noteLength: 0.8, density: 0.5 },
  },
  // Spec 10.2: a 2-bar hook of 4 or 5 notes in an 8-bar phrase. Natural minor without its sixth; Lock may change one
  // thing every 8 bars. Bands: docs/reviews/F7.md.
  lead: {
    style: "hook",
    cells: ["signature"],
    pool: [0, 2, 3, 5, 7, 10],
    phrase: 8,
    changeBars: 8,
    bands: { steps: [0.5, 1], chordTones: [0.6, 1], barReuse: [0.4, 1], range: [2, 9], rest: [0.45, 0.9] },
  },
  // Version 4 plays version 3's planner for Signature (lead version 3 is what a new jam stores).
  melody: "v3",
  // The hook's echo in dotted eighths, the plucks' quieter in dotted eighths too; the pad chorused wide.
  fx: {
    drums: [{ effect: "crush" }, { effect: "echo" }],
    bass: [{ effect: "chorus" }, { effect: "fuzz" }],
    synth: [{ effect: "echo", on: true, knobs: [0.25, 0.3, 0.3] }, { effect: "chorus" }],
    layer1: [{ effect: "echo", on: true, knobs: [0.3, 0.45, 0.35] }, { effect: "phaser" }],
    layer2: [{ effect: "chorus", on: true }, { effect: "pan" }],
  },
  // Spec 10.2: the synth's filter opens, the hats come up, the pad widens, the lead doubled an octave up. Bigger by
  // width, not level: no clap roll (no clap in this vibe), no sub hit, no burst, little extra pump, the width full.
  drop: {
    build: 8,
    parts: { sweep: "high", roll: false, riser: true, reverb: true, climb: false, hatsOut: false, kickOut: true },
    cliff: "hold",
    cliffLength: "beat",
    impact: { sweep: true, sub: false, burst: false },
    layers: { synth: 0.8, bass: 0, drums: 0.5, leads: 0.8 },
    width: 1,
    pump: 0.05,
    wind: 4,
    bloom: false,
  },
  // Spec 10.2: Morph on by default, slow: narrow drift, Lock eased a little, sections every 32 bars when switched on.
  morph: {
    on: true,
    bright: [0.35, 0.65],
    space: [0.4, 0.8],
    lock: 0.25,
    voicing: [1 / 3, 2 / 3],
    drop: ["synth", "layer1"],
    sections: 32,
  },
  sections: [
    {
      // Pad and lead; the kick enters with the Groove.
      name: "Intro",
      on: ["layer1", "layer2"],
      chords: [[0, 2], [5, 2]],
      beat: "signature",
      bass: "long",
      synth: "pluck",
      layer1: { mode: "generative" },
      layer2: { mode: "pad", pad: { attack: 3, release: 5, motion: 0.85 } },
    },
    {
      name: "Groove",
      on: ["drums", "bass", "synth", "layer1", "layer2"],
      chords: [[0, 2], [5, 2], [2, 2], [6, 2]],
      beat: "signature",
      bass: "long",
      synth: "pluck",
      layer1: { mode: "generative" },
      layer2: { mode: "pad", pad: { attack: 2, release: 5, motion: 0.85 } },
    },
    {
      // Kick out, the pad wide open, the lead an octave lower (register 0.7 to 0.2: 12 semitones, leadWindow) and sparser.
      name: "Break",
      on: ["bass", "synth", "layer1", "layer2"],
      chords: [[5, 2], [6, 2], [0, 2], [2, 2]],
      beat: "signature",
      bass: "long",
      synth: "pluck",
      layer1: { mode: "generative", gen: { register: 0.2, density: 0.35 } },
      layer2: { mode: "pad", pad: { attack: 3, release: 8, motion: 1, brightness: 1 } },
    },
    {
      // Kick and pad.
      name: "Outro",
      on: ["drums", "layer2"],
      chords: [[0, 2], [5, 2]],
      beat: "signature",
      bass: "long",
      synth: "pluck",
      layer1: { mode: "generative" },
      layer2: { mode: "pad", pad: { attack: 2, release: 6, motion: 0.85 } },
    },
  ],
} satisfies StyleDef;

/** Version 4's generic profiles (MELODY-SPEC 4.9), apart from leadMotif.ts so leadPlanned.ts can read them without an import cycle. Pure data. */
import type { MelodyDef } from "./data.ts";
import type { PlannedStyle } from "./leadPlanned.ts";

/**
 * The version 4 profile a lead style plays where its vibe has no `melody` block (MELODY-SPEC 4.9). Starting values,
 * not tested by ear. Drift's cells hold one or two long notes a unit (two or three after Busy), so two pitches.
 */
export const GENERIC_MELODY: Readonly<Record<PlannedStyle, MelodyDef>> = {
  hook: {
    pitches: [3, 5],
    moves: { repeat: 1, tail: 2, displace: 1 },
    contours: { arch: 3, fall: 2, rise: 1 },
    peak: "any",
    figures: { passing: 0.5, neighbour: 0.5, anticipation: 0.3 },
    accented: false,
    closed: "root",
    bands4: {},
  },
  phrase: {
    pitches: [4, 8],
    moves: { repeat: 1, sequence: 2, tail: 2, answer: 2, fragment: 1 },
    contours: { arch: 3, fall: 2, rise: 1 },
    peak: "once",
    figures: { passing: 0.6, neighbour: 0.4, anticipation: 0.3 },
    accented: true,
    closed: "root",
    bands4: {},
  },
  roll: {
    motifBars: 1,
    pitches: [3, 6],
    moves: { repeat: 1, sequence: 3 },
    contours: { zigzag: 3, arch: 1 },
    peak: "any",
    figures: { passing: 0.3, neighbour: 0.7, anticipation: 0.2 },
    accented: false,
    closed: "root",
    bands4: {},
  },
  drift: {
    pitches: [2, 3],
    reach: 1,
    moves: { repeat: 1, sequence: 2, augment: 1 },
    contours: { arch: 3, fall: 2, rise: 1 },
    stride: 1,
    peak: "any",
    figures: { passing: 0.3, neighbour: 0, anticipation: 0.5 },
    accented: false,
    closed: "root",
    bands4: {},
  },
};

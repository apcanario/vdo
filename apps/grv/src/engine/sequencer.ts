/**
 * Step sequencer: turns the song into note events one sixteenth at a time and applies queued
 * switches on the bar line. Pure: no audio dependency, so it is unit-tested. The Tone layer only
 * renders what this returns, at audio-clock times computed ahead.
 */
import { ARP_DIRECTIONS, arpNote, type ArpParams } from "../music/arp.ts";
import { buildChord, hitBass, hitNotes, type Chord } from "../music/chords.ts";
import { LEAD_SHAPES, LEAD_STYLES, PHRASE_BARS, nextSeed, type LeadParams } from "../music/lead.ts";
import { Lead, phraseBar } from "../music/leadStyles.ts";
import {
  BASS_PRESETS,
  BASS_RHYTHMS,
  DRUM_PATTERNS,
  DRUM_PRESETS,
  DRUM_VOICES,
  SEQ_STEPS,
  SEQ_STEPS_16,
  SEQ_VELOCITY,
  SYNTH_HOLD,
  SYNTH_PRESETS,
  SYNTH_RHYTHMS,
  copyGrid,
  toggleEighth,
  toggleSixteenth,
  nextHitGap,
  type BassPreset,
  type DrumPreset,
  type DrumVoice,
  type SynthPreset,
} from "../music/presets.ts";
import { createRng, deriveSeed, type Rng } from "../music/random.ts";
import {
  FOLLOW_DEFAULT,
  HARMONY_GLIDE,
  HARMONY_JUMP,
  arpAround,
  cleanPos,
  leadSteps,
  openUp,
  releaseSeconds,
  shiftInScale,
  touchedNote,
  voiceUnder,
  type HarmonyFollow,
  type HarmonyPos,
} from "../music/harmony.ts";
import { leadKnobs, leadWindow } from "../music/leadKit.ts";
import { voiceNotes, voicingShift } from "../music/morph.ts";
import { DRONE_SWOOP, PAD_TRIM, swoopSeconds } from "../music/sound.ts";
import { MOODS, scalePitchClasses, type KeyName, type Mood } from "../music/scales.ts";
import { colourMood, songColour, type ColourClamp } from "../music/colour.ts";
import { STYLES } from "../music/styles.ts";
import { SwitchQueue, type Pending, type PendingChords } from "./queue.ts";
import {
  cloneSong,
  INSTRUMENTS,
  LAYER_IDS,
  LAYER_MODES,
  LIMITS,
  MAX_SECTION_NAME,
  newSection,
  sectionDrumGrid,
  sectionRoll,
  sectionSwing,
  MAX_PAD_TIME,
  MAX_SWING,
  SEED_HISTORY,
  validChords,
  type ChordStep,
  type InstrumentId,
  type LayerInstrument,
  type DroneParams,
  type LayerMode,
  type PadParams,
  type Section,
  type Song,
} from "./song.ts";

export const STEPS_PER_BAR = 16;

/**
 * One note or hit. `shift` is the swing delay in sixteenths: on odd steps of a swung section every
 * instrument carries the drum pattern's swing, so bass and synth stay with the hats.
 */
/** setGen's values: any of the lead's knobs but the seed; an optional (P5) knob set to undefined or null is cleared. */
export type GenValues = { [K in keyof Omit<LeadParams, "seed">]?: LeadParams[K] | (undefined extends LeadParams[K] ? null : never) };

export type NoteEvent =
  | {
      inst: "drums";
      voice: DrumVoice;
      vel: number;
      shift: number;
      gap: number;
      /** P7: a roll, 2..4 quick hits inside this sixteenth. */
      repeat?: number;
    }
  | { inst: "bass"; midi: number; len: number; vel: number; shift: number }
  | {
      inst: "synth";
      notes: number[];
      len: number;
      vel: number;
      shift: number;
      /** F5 slice c (harmony pad): the chord sounding glides to these notes over `glide` seconds; nothing restarts. */
      bend?: boolean;
      glide?: number;
      /** The Synth never holds (only a layer does); here so `"glide" in e` still reads `e.hold`. */
      hold?: never;
    }
  | {
      inst: LayerInstrument;
      mode: LayerMode;
      notes: number[];
      len: number;
      vel: number;
      shift: number;
      /** Lead only (P5): the previous note slides into this one from this MIDI note. */
      glideFrom?: number;
      /** Lead only (P5): louder (in `vel`) and brighter. */
      accent?: boolean;
      /** Lead only (P5): a quick double (2) or triple (3) inside the first sixteenth. */
      repeat?: number;
      /** P7, Drone and a pad with Swoop: the notes start and are held until the layer lets go (len is only drawn). */
      hold?: boolean;
      /** P7, Drone and a pad with Swoop: the held notes glide to these over this many seconds; nothing restarts. */
      glide?: number;
      /** F5 slice c: the glide is the harmony pad's (a finger's move or its release), not a chord change's Swoop. */
      hand?: boolean;
      /** F5 slice c: a plain pad's chord sounding glides to `notes` over `glide` seconds (no attack, no hold). */
      bend?: boolean;
    };

export interface StepResult {
  /** Bars since play, counting from 0. */
  bar: number;
  /** Position in the bar, 0..15. */
  step: number;
  /** Section playing at this step. */
  section: number;
  /** F5: steps into the playing section at this step (its chord position; the harmony pad's chord strip). */
  sectionStep?: number;
  events: NoteEvent[];
  /** Switches that landed on this step (only ever on step 0). */
  applied: Pending | null;
  /** Instruments that stopped sounding at this step: their notes should be released. */
  stopped: InstrumentId[];
  /**
   * The key, mood or chord sequence of the playing section changed since the last step: held
   * chords and pads should let go, and this step restarts them on the new chord.
   */
  retrigger: boolean;
  /**
   * Bass or synth whose rhythm preset changed in the playing section since the last step: held
   * notes should let go, and this step restarts any note the new rhythm holds now.
   */
  restarted: InstrumentId[];
  /**
   * Per layer, the pad settings when the playing section has it in Pad or Drone mode (P7), else null: the engine
   * sets the layer's envelope and pad filter from this on every step, so pad dials act at once.
   */
  pads: Record<LayerInstrument, PadParams | null>;
  /** P7: layers whose held notes (Drone, a pad with Swoop) must let go at this step; a new attack may follow. */
  letGo: LayerInstrument[];
  /** P7: layers that keep holding their notes over this step (they glide, never restart): no section or chord change releases them. */
  kept: LayerInstrument[];
  /** A queued song (queueSong) landed on this step: every held note lets go and the new patches apply here. */
  loaded: boolean;
}

/**
 * One note of an instrument's lane (spec 8.12): where it starts in the bar (`step`, 0..15, plus the swing
 * `shift`), how long it sounds in sixteenths (cut at the bar's end only when drawn), and what it is: a
 * pitch (MIDI) or a drum voice. A note held over from the bar before starts at step 0 with `held` set.
 */
export interface LaneNote {
  step: number;
  len: number;
  shift: number;
  vel: number;
  pitch?: number;
  voice?: DrumVoice;
  held?: boolean;
}

export type LaneNotes = Record<InstrumentId, LaneNote[]>;

/**
 * One bar of every instrument as notes, for the lanes. `on`: which instruments sound in this bar. For
 * those, `notes` is what the scheduler plays (or will play, as the song stands now); for an instrument
 * that is off, `notes` is what it would play if it were on, drawn greyed.
 */
export interface LaneBar {
  /** Bars since play, from 0 (0 when stopped: the bar Play starts with). */
  bar: number;
  section: number;
  playing: boolean;
  on: Record<InstrumentId, boolean>;
  notes: LaneNotes;
  /**
   * Each layer in Lead mode (P6, spec 8.5's step row): which bar of its phrase this bar is (0-based) and how
   * many bars the phrase has, with the knobs as they stand now; null for a layer in another mode.
   */
  phrase: Record<LayerInstrument, LanePhrase | null>;
}

/** Where a bar sits in its lead's phrase: bar `bar` (0-based) of `of`. */
export interface LanePhrase {
  bar: number;
  of: number;
}

interface BarRecord {
  bar: number;
  section: number;
  on: Record<InstrumentId, boolean>;
  notes: LaneNotes;
  /** Each layer's lead counter at this bar's line (Lead.barCounter); null when the layer is not in Lead mode. */
  leadAt: Record<LayerInstrument, number | null>;
  /** The sequencer as it stood just before this bar's first step (for the off instruments' preview). */
  snap: Sequencer | null;
}

function emptyNotes(): LaneNotes {
  return { drums: [], bass: [], synth: [], layer1: [], layer2: [] };
}

/** Events of one step as lane notes. */
function laneNotes(step: number, events: NoteEvent[], into: LaneNotes): void {
  for (const e of events) {
    if (e.inst === "drums") into.drums.push({ step, len: 1, shift: e.shift, vel: e.vel, voice: e.voice });
    else if (e.inst === "bass") into.bass.push({ step, len: e.len, shift: e.shift, vel: e.vel, pitch: e.midi });
    else for (const n of e.notes) into[e.inst].push({ step, len: e.len, shift: e.shift, vel: e.vel, pitch: n });
  }
}

function cloneNotes(n: LaneNotes): LaneNotes {
  const out = emptyNotes();
  for (const id of INSTRUMENTS) out[id] = n[id].map((x) => ({ ...x }));
  return out;
}

/**
 * A drone's notes (P7, spec 8.10): the chord's root an octave under the pads, and its fifth (the chord's own, so a
 * diminished chord's stays in key) unless switched off.
 */
export function droneNotes(chord: Chord, d: DroneParams | undefined): number[] {
  const root = chord.notes[0] - 12;
  return d?.fifth === false ? [root] : [root, chord.notes[2] - 12];
}

function sameNotes(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((n, i) => n === b[i]);
}

/** Clamp a number into [lo, hi]; null for anything that is not a finite number. */
function num(v: unknown, lo: number, hi: number, int = false): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  const x = Math.max(lo, Math.min(hi, v));
  return int ? Math.round(x) : x;
}

export interface ChordPosition {
  chord: Chord;
  /** True on the first step of this chord. */
  starts: boolean;
  /** Steps left in this chord, this one included. */
  remaining: number;
  /** Steps of this chord already played before this one. */
  elapsed: number;
}

/** Which chord of a section plays `sectionStep` steps after the section started. */
export function chordAt(song: Song, section: Section, sectionStep: number): ChordPosition {
  const lens = section.chords.map((c) => Math.round(c.bars * STEPS_PER_BAR));
  const total = lens.reduce((a, b) => a + b, 0);
  let pos = ((sectionStep % total) + total) % total;
  for (let i = 0; i < lens.length; i++) {
    if (pos < lens[i]) {
      return { chord: buildChord(song.key, song.mood, section.chords[i].degree), starts: pos === 0, remaining: lens[i] - pos, elapsed: pos };
    }
    pos -= lens[i];
  }
  throw new Error("unreachable");
}

export class Sequencer {
  song: Song;
  private queue = new SwitchQueue();
  private running = false;
  private current = 0;
  private globalStep = 0;
  private sectionStep = 0;
  /**
   * Generative leads by section and layer ("2:layer1"). A section entered again keeps its notes
   * (rewound to the bar); Play, a load and a section insert or delete start every lead from its seed.
   */
  private leads = new Map<string, Lead>();
  private arpIndex = new Map<LayerInstrument, number>();
  private arpRng = new Map<LayerInstrument, Rng>();
  /** Instruments that were sounding at the previous step. */
  private sounding = new Set<InstrumentId>();
  /** Set by a key, mood or chord change; consumed by the next step. */
  private retrigger = false;
  /** Bass or synth rhythm changed in the playing section; consumed by the next step. */
  private restart = new Set<"bass" | "synth" | LayerInstrument>();
  /** The bar being scheduled and the one before, as notes (spec 8.12, the lanes). */
  private rec: BarRecord | null = null;
  private prevRec: BarRecord | null = null;
  /** Look-ahead copies keep their record but take no snapshots of their own. */
  private snaps = true;
  /** A whole song waiting for the next bar line (P3: a vibe loaded while playing), and the section it starts in. */
  private nextSong: { song: Song; section: number } | null = null;
  /** P7: per layer, the mode whose notes it holds now (Drone, or Pad with Swoop), and those notes; absent when none. */
  private holding = new Map<LayerInstrument, { mode: LayerMode; notes: number[] }>();
  /** F5 (spec 10.4): the finger on the harmony pad (null: none), what follows it, and the touched note last step. */
  private harmFinger: HarmonyPos | null = null;
  private harmFollow: HarmonyFollow = { ...FOLLOW_DEFAULT };
  private harmLast: number | null = null;
  /**
   * F5 slice c: the chord the Synth and each plain pad struck last, as written (before the pad's voicing), and the
   * global step it ends on: a harmony move while it sounds glides it at once (a `bend` event) instead of waiting for
   * the next attack. Only read when the pad moves, so with the pad off nothing changes.
   */
  private struck = new Map<"synth" | LayerInstrument, { notes: number[]; until: number; vel: number; line?: Line }>();
  /** F5 fix S3: follow chips switched off since the last step; what they moved goes home on the next step. */
  private harmOff = new Set<keyof HarmonyFollow>();
  /** The finger came down from nothing: held voices jump rather than slide (a tap jumps). */
  private harmJump = false;

  constructor(song: Song) {
    this.song = song;
  }

  get section(): number {
    return this.current;
  }

  get isRunning(): boolean {
    return this.running;
  }

  /** Start from bar 0 of the current section. Anything pending lands at once. */
  start(): void {
    this.applyPending(this.queue.flush());
    this.running = true;
    this.globalStep = 0;
    this.leads.clear();
    this.enterSection(this.current);
  }

  stop(): void {
    this.running = false;
    this.nextSong = null;
    this.holding.clear();
    this.struck.clear();
    this.rec = null;
    this.prevRec = null;
    this.sounding.clear();
    this.retrigger = false;
    this.restart.clear();
  }

  /** Pick a section's drum preset. Acts at once and drops any sequencer edit of that section. */
  setDrumPreset(section: number, preset: DrumPreset): boolean {
    const s = this.song.sections[section];
    if (!s || !(DRUM_PRESETS as readonly string[]).includes(preset)) return false;
    // A swing set by hand stays with the section (the Swing dial shows it); the beat changes under it.
    s.drums = s.drums.swing === undefined ? { preset } : { preset, swing: s.drums.swing };
    return true;
  }

  /** Set a section's swing by hand, 0..MAX_SWING sixteenths (the Swing dial). Acts at once. */
  setSwing(section: number, swing: number): boolean {
    const s = this.song.sections[section];
    const v = num(swing, 0, MAX_SWING, false);
    if (!s || v === null) return false;
    s.drums = { ...s.drums, swing: v };
    return true;
  }

  /**
   * Flip one of the eight sequencer steps of a drum voice. The first edit opens the section's preset
   * in the sequencer (copies its grid); the preset's swing stays. Acts at once.
   */
  toggleDrumStep(section: number, voice: DrumVoice, step: number, sixteen = false): boolean {
    const s = this.song.sections[section];
    const n = sixteen ? SEQ_STEPS_16 : SEQ_STEPS;
    if (!s || !(DRUM_VOICES as readonly string[]).includes(voice) || !Number.isInteger(step) || step < 0 || step >= n) return false;
    const grid = copyGrid(s.drums.grid ?? DRUM_PATTERNS[s.drums.preset].grid);
    const preset = DRUM_PATTERNS[s.drums.preset].grid[voice];
    grid[voice] = sixteen ? toggleSixteenth(grid[voice], step, SEQ_VELOCITY[voice], preset) : toggleEighth(grid[voice], step, SEQ_VELOCITY[voice], preset);
    s.drums.grid = grid;
    return true;
  }

  /** Drop a section's sequencer edit: it plays its preset again. */
  revertDrums(section: number): boolean {
    const s = this.song.sections[section];
    if (!s || !s.drums.grid) return false;
    const { grid: _edit, ...rest } = s.drums;
    s.drums = rest;
    return true;
  }

  /** Pick a section's bass rhythm. Acts at once; in the playing section held bass notes restart. */
  setBassRhythm(section: number, rhythm: BassPreset): boolean {
    const s = this.song.sections[section];
    if (!s || !(BASS_PRESETS as readonly string[]).includes(rhythm)) return false;
    if (s.bass.rhythm === rhythm) return true;
    s.bass.rhythm = rhythm;
    if (this.running && section === this.current) this.restart.add("bass");
    return true;
  }

  /** Pick a section's synth rhythm. Acts at once; in the playing section held chords restart. */
  setSynthRhythm(section: number, rhythm: SynthPreset): boolean {
    const s = this.song.sections[section];
    if (!s || !(SYNTH_PRESETS as readonly string[]).includes(rhythm)) return false;
    if (s.synth.rhythm === rhythm) return true;
    s.synth.rhythm = rhythm;
    if (this.running && section === this.current) this.restart.add("synth");
    return true;
  }

  // ---- Layers (G4) ------------------------------------------------------------------

  /** Switch a layer's mode in a section. Acts at once; in the playing section held notes let go. */
  setLayerMode(section: number, id: LayerInstrument, mode: LayerMode): boolean {
    const s = this.song.sections[section];
    if (!s || !(LAYER_IDS as readonly string[]).includes(id) || !(LAYER_MODES as readonly string[]).includes(mode)) return false;
    if (s[id].mode === mode) return true;
    s[id].mode = mode;
    if (this.running && section === this.current) this.restart.add(id);
    return true;
  }

  /** Change arp settings. Acts from the next step; unknown or out-of-range values are refused. */
  setArp(section: number, id: LayerInstrument, values: Partial<ArpParams>): boolean {
    const s = this.song.sections[section];
    if (!s || !(LAYER_IDS as readonly string[]).includes(id)) return false;
    const a = { ...s[id].arp };
    if (values.direction !== undefined) {
      if (!(ARP_DIRECTIONS as readonly string[]).includes(values.direction)) return false;
      a.direction = values.direction;
    }
    if (values.rate !== undefined) {
      if (![1, 2, 4].includes(values.rate)) return false;
      a.rate = values.rate;
    }
    if (values.octaves !== undefined) {
      if (![1, 2, 3].includes(values.octaves)) return false;
      a.octaves = values.octaves;
    }
    if (values.gate !== undefined) {
      const g = num(values.gate, 0.1, 1);
      if (g === null) return false;
      a.gate = g;
    }
    s[id].arp = a;
    return true;
  }

  /** Change pad settings. Attack and release reach the held chord at once; brightness and motion ramp. */
  setPad(section: number, id: LayerInstrument, values: Partial<PadParams>): boolean {
    const s = this.song.sections[section];
    if (!s || !(LAYER_IDS as readonly string[]).includes(id)) return false;
    const ranges: Record<keyof PadParams, [number, number]> = {
      attack: [0.001, MAX_PAD_TIME],
      release: [0.01, MAX_PAD_TIME],
      brightness: [0, 1],
      motion: [0, 1],
      swoop: [0, 1],
      voicing: [0, 1],
    };
    const pad = { ...s[id].pad };
    for (const k of Object.keys(values) as (keyof PadParams)[]) {
      if (!(k in ranges)) return false;
      const v = num(values[k], ...ranges[k]);
      if (v === null) return false;
      pad[k] = v;
    }
    const revoiced = values.voicing !== undefined && voicingShift(pad.voicing) !== voicingShift(s[id].pad.voicing);
    s[id].pad = pad;
    // P11: a new voicing reaches a held drone or swooping pad of the playing section at once, gliding.
    if (revoiced && this.running && section === this.current) this.reshape.add(id);
    return true;
  }

  /** Drone mode's notes (P7): the root alone, or root and fifth. Acts from the next chord (the held notes glide). */
  setDrone(section: number, id: LayerInstrument, values: Partial<DroneParams>): boolean {
    const s = this.song.sections[section];
    if (!s || !(LAYER_IDS as readonly string[]).includes(id)) return false;
    if (values.fifth !== undefined && typeof values.fifth !== "boolean") return false;
    s[id].drone = { fifth: values.fifth ?? s[id].drone?.fifth ?? true };
    // In the playing section the drone moves to its new notes at once, gliding.
    if (this.running && section === this.current) this.reshape.add(id);
    return true;
  }

  /** P7: layers whose held notes should move to the section's notes on the next step (a drone's fifth switched). */
  private reshape = new Set<LayerInstrument>();

  /**
   * Change the lead knobs (not the seed). The lead keeps its random draws: only Lock rewrites them, so a knob
   * reshapes the same line (Pulse: Hits, Rotate, Length, Tension or Busy never draw a new melody). P5 adds the
   * style, the shared knobs of spec 8.5 (0..1) and the Shape and Phrase selectors.
   */
  setGen(section: number, id: LayerInstrument, values: GenValues): boolean {
    const s = this.song.sections[section];
    if (!s || !(LAYER_IDS as readonly string[]).includes(id)) return false;
    const ranges: Record<string, [number, number, boolean]> = {
      lock: [0, 1, false],
      hits: [1, 16, true],
      rotate: [0, 15, true],
      length: [2, 16, true],
      tension: [0, 1, false],
      density: [0, 1, false],
      range: [0, 1, false],
      register: [0, 1, false],
      noteLength: [0, 1, false],
      variation: [0, 1, false],
      repeats: [0, 1, false],
      slide: [0, 1, false],
      accent: [0, 1, false],
    };
    // The P5 selectors: a style, a shape, a phrase of 1, 2, 4 or 8 bars.
    const choices: Record<string, readonly unknown[]> = { style: LEAD_STYLES, shape: LEAD_SHAPES, phrase: PHRASE_BARS };
    // The P5 knobs are optional: undefined (or null, as the event log saves it) clears one back to "unset",
    // its style's default (P5 review M4). The six G4 knobs are required and cannot be cleared.
    const optional = ["style", "shape", "phrase", "range", "register", "noteLength", "variation", "repeats", "slide", "accent"];
    const g: Record<string, unknown> = { ...s[id].gen };
    for (const k of Object.keys(values)) {
      const raw = (values as Record<string, unknown>)[k];
      if ((raw === undefined || raw === null) && optional.includes(k)) {
        delete g[k];
        continue;
      }
      if (k in choices) {
        if (!choices[k].includes(raw)) return false;
        g[k] = raw;
        continue;
      }
      if (!(k in ranges)) return false;
      const [lo, hi, int] = ranges[k];
      const v = num(raw, lo, hi, int);
      if (v === null) return false;
      g[k] = v;
    }
    s[id].gen = g as unknown as LeadParams;
    return true;
  }

  /** A new seed for a layer's generative lead: new notes from the next step. Returns the seed. */
  newSeed(section: number, id: LayerInstrument): number | null {
    const s = this.song.sections[section];
    if (!s || !(LAYER_IDS as readonly string[]).includes(id)) return null;
    const seeds = [...(s[id].seeds ?? []), s[id].gen.seed].slice(-SEED_HISTORY);
    s[id] = { ...s[id], seeds, gen: { ...s[id].gen, seed: nextSeed(s[id].gen.seed) } };
    this.reseedArp(section, id);
    return s[id].gen.seed;
  }

  /**
   * A random arp draws its notes from the layer's seed: a new seed (New idea, Back) in the playing section
   * reseeds it at once, so the change is heard there too (P2 review S3), not only from the next section entry.
   */
  private reseedArp(section: number, id: LayerInstrument): void {
    if (section === this.current) this.arpRng.set(id, createRng(deriveSeed(this.song.sections[section][id].gen.seed, 7)));
  }

  /**
   * Back (spec 8.3): the layer's previous seed, from the last eight. The lead starts again from that seed,
   * so it plays the notes it played before, note for note. Returns the seed, or null when there is none.
   */
  prevSeed(section: number, id: LayerInstrument): number | null {
    const s = this.song.sections[section];
    if (!s || !(LAYER_IDS as readonly string[]).includes(id)) return null;
    const seeds = s[id].seeds ?? [];
    if (!seeds.length) return null;
    const seed = seeds[seeds.length - 1];
    const rest = seeds.slice(0, -1);
    const next = { ...s[id], gen: { ...s[id].gen, seed } };
    if (rest.length) next.seeds = rest;
    else delete next.seeds;
    s[id] = next;
    // Start the lead from the seed even when the same seed is cached (it may have drifted with Lock).
    this.leads.delete(`${section}:${id}`);
    this.reseedArp(section, id);
    return seed;
  }

  /** Change the song's key and mood. Acts at once: held chords restart on the next step. */
  setKeyMood(key: KeyName, mood: Mood): void {
    this.song.key = key;
    // F5: a mood picked by hand is the new home of the Colour strip.
    if (mood !== this.song.mood) delete this.song.colour;
    this.song.mood = mood;
    if (this.running) this.retrigger = true;
  }

  /**
   * Replace a section's chord sequence. Acts at once; for the playing section, held chords restart
   * on the next step. Returns false (and changes nothing) for a sequence that is not 1..8 valid chords.
   */
  setChords(section: number, chords: ChordStep[]): boolean {
    const s = this.song.sections[section];
    if (!s || !validChords(chords)) return false;
    s.chords = chords.map((c) => ({ degree: c.degree, bars: c.bars }));
    if (this.running && section === this.current) this.retrigger = true;
    return true;
  }

  /**
   * Play a progression (P4, a Simple Chords card): the song's mood and a section's chords, together. While
   * running it waits for the next bar line, where the section starts it from its first chord if it is playing;
   * the same progression tapped again before then cancels it, another replaces it. Stopped, it acts at once.
   * Returns false (and changes nothing) for an unknown mood or section or a sequence that is not 1..8 valid chords,
   * and while a song waits for the bar line (it would replace the song there, so the progression could never play).
   */
  setProgression(section: number, mood: Mood, chords: ChordStep[]): boolean {
    const s = this.song.sections[section];
    if (this.nextSong || !s || !MOODS.includes(mood) || !validChords(chords)) return false;
    const p = { section, mood, chords: chords.map((c) => ({ degree: c.degree, bars: c.bars })) };
    if (this.running) this.queue.queueChords(p);
    else this.landChords(p);
    return true;
  }

  private landChords(p: PendingChords): void {
    const s = this.song.sections[p.section];
    if (!s) return;
    if (p.mood !== this.song.mood) delete this.song.colour;
    this.song.mood = p.mood;
    s.chords = p.chords.map((c) => ({ degree: c.degree, bars: c.bars }));
    if (!this.running) return;
    // Every held chord restarts in the new mood; the playing section starts the progression from its first chord.
    this.retrigger = true;
    if (p.section === this.current) this.sectionStep = 0;
  }

  /** F5 (spec 10.4): the vibe's Colour clamp, if the song's vibe has one. */
  colourClamp(): ColourClamp | undefined {
    return this.song.style ? STYLES[this.song.style]?.colour : undefined;
  }

  /**
   * F5 (spec 10.4): move the song's mood to a Colour stop (-2 darkest .. 2 brightest) around its home mood, the root
   * unchanged. It changes the scale, so while running it lands on the next bar line (the same stop again before then
   * cancels it); stopped, at once. Returns false for a stop with no mood (past the ladder or the vibe's clamp) and
   * while a song waits for the bar line.
   */
  setColour(stop: number): boolean {
    if (this.nextSong || !colourMood(songColour(this.song).home, stop, this.colourClamp())) return false;
    if (this.running) this.queue.queueColour(stop);
    else this.landColour(stop);
    return true;
  }

  private landColour(stop: number): void {
    const { home } = songColour(this.song);
    const mood = colourMood(home, stop, this.colourClamp());
    if (!mood) return;
    if (stop === 0) delete this.song.colour;
    else this.song.colour = { home, stop };
    if (mood === this.song.mood) return;
    this.song.mood = mood;
    // Every held chord restarts in the new scale, as a progression landing does.
    if (this.running) this.retrigger = true;
  }

  /** Rename a section. Empty or blank names are refused. */
  renameSection(index: number, name: string): boolean {
    const s = this.song.sections[index];
    const n = name.trim().slice(0, MAX_SECTION_NAME);
    if (!s || !n) return false;
    s.name = n;
    return true;
  }

  /** Append a new section (up to four): one chord on the tonic, drums, bass and synth on. Returns its index or -1. */
  addSection(): number {
    const sections = this.song.sections;
    if (sections.length >= LIMITS.sections[1]) return -1;
    const seed = 1 + sections.reduce((m, s) => Math.max(m, s.layer1.gen.seed, s.layer2.gen.seed), 0);
    sections.push(newSection(`Section ${String.fromCharCode(65 + sections.length)}`, seed));
    this.leads.clear();
    return sections.length - 1;
  }

  /** Insert a copy of a section right after it (up to four). Returns the copy's index or -1. */
  copySection(index: number): number {
    const sections = this.song.sections;
    const s = sections[index];
    if (!s || sections.length >= LIMITS.sections[1]) return -1;
    const copy = JSON.parse(JSON.stringify(s)) as Section;
    copy.name = `${s.name} 2`.slice(0, MAX_SECTION_NAME);
    sections.splice(index + 1, 0, copy);
    this.remap((i) => (i > index ? i + 1 : i));
    return index + 1;
  }

  /**
   * Delete a section. Refused for the last one left and for the section playing now; a switch
   * queued to it is dropped. Returns whether it was deleted.
   */
  deleteSection(index: number): boolean {
    const sections = this.song.sections;
    if (index < 0 || index >= sections.length || sections.length <= LIMITS.sections[0]) return false;
    if (this.running && index === this.current) return false;
    sections.splice(index, 1);
    if (!this.running && index === this.current) {
      this.current = Math.min(index, sections.length - 1);
      this.leads.clear();
      this.enterSection(this.current);
      this.queue.clear();
      return true;
    }
    this.remap((i) => (i === index ? null : i > index ? i - 1 : i));
    return true;
  }

  /** Move the playing index and every queued switch after sections were inserted or removed. */
  private remap(fn: (i: number) => number | null): void {
    this.leads.clear();
    this.current = fn(this.current) ?? this.current;
    this.queue.remap(fn);
  }

  /** Replace the song at once; `section`: the section to play from (else the current one, if it still exists). */
  load(song: Song, section?: number): void {
    this.song = song;
    this.nextSong = null;
    this.holding.clear();
    this.struck.clear();
    this.leads.clear();
    this.queue.clear();
    this.current = Math.max(0, Math.min(section ?? this.current, song.sections.length - 1));
    this.enterSection(this.current);
  }

  /**
   * Replace the whole song on the next bar line (P3: a vibe loads as a new song and lands on the bar), starting
   * in `section`. While stopped it loads at once. Switches queued for the old song are dropped; a second song
   * queued before the bar line replaces the first.
   */
  queueSong(song: Song, section = 0): void {
    if (!this.running) return this.load(song, section);
    this.nextSong = { song, section: Math.max(0, Math.min(section, song.sections.length - 1)) };
    this.queue.clear();
  }

  /** A song is waiting for the next bar line. */
  get songQueued(): boolean {
    return this.nextSong !== null;
  }

  /** Switch section: on the next bar line while running, at once when stopped. */
  switchSection(index: number): void {
    if (index < 0 || index >= this.song.sections.length) return;
    if (!this.running) {
      this.current = index;
      this.enterSection(index);
      return;
    }
    this.queue.queueSection(index, this.current);
  }

  /**
   * Turn an instrument on or off in a section. For the playing section, while running, it lands on
   * the next bar line; tapping again before then cancels. Other sections change at once (silently).
   */
  toggleInstrument(section: number, inst: InstrumentId): void {
    const s = this.song.sections[section];
    if (!s) return;
    if (this.running && section === this.current) this.queue.queueToggle(section, inst);
    else s.on[inst] = !s.on[inst];
  }

  pending(): Pending {
    return this.queue.pending();
  }

  /** P10: the bar and step the next call to `next` produces (the Drop's conductor runs on its bar lines). */
  /** P11: bars the playing section has played before the next step (0 on its first bar). */
  get sectionBar(): number {
    return Math.floor(this.sectionStep / STEPS_PER_BAR);
  }

  get upcoming(): { bar: number; step: number } {
    return { bar: Math.floor(this.globalStep / STEPS_PER_BAR), step: this.globalStep % STEPS_PER_BAR };
  }

  /** P10 review M5: the chord the playing section plays `ahead` steps after the next one (the Drop's Hold hangs it), as MIDI notes. */
  chordAhead(ahead = 0): number[] {
    const section = this.song.sections[this.current];
    return section ? chordAt(this.song, section, this.sectionStep + ahead).chord.notes.slice() : [];
  }

  // ---- F5: the harmony pad (spec 10.4) -------------------------------------------------

  /**
   * The finger on the harmony pad, or null when it lifts. `latch` true stores the position with the playing section
   * (a lifted finger then leaves it there); false clears the section's latched position; left out, a lift returns to
   * the latched position if there is one, else home. `follow` switches what follows. Acts from the next step.
   */
  setHarmony(pos: HarmonyPos | null, opts: { latch?: boolean; follow?: Partial<HarmonyFollow> } = {}): void {
    if (opts.follow)
      for (const k of Object.keys(FOLLOW_DEFAULT) as (keyof HarmonyFollow)[])
        if (typeof opts.follow[k] === "boolean") {
          if (this.harmFollow[k] && !opts.follow[k]) this.harmOff.add(k);
          if (opts.follow[k]) this.harmOff.delete(k);
          this.harmFollow[k] = opts.follow[k]!;
        }
    const section = this.song.sections[this.current];
    const p = pos === null ? null : cleanPos(pos);
    if (pos !== null && !p) return;
    if (p) {
      this.harmJump = this.harmFinger === null && !section?.harmony;
      this.harmFinger = p;
      if (opts.latch && section) section.harmony = { ...p };
    } else {
      if (opts.latch && this.harmFinger && section) section.harmony = { ...this.harmFinger };
      this.harmFinger = null;
    }
    if (opts.latch === false && section) delete section.harmony;
  }

  /** The position acting now: the finger, else the playing section's latched one, else null (home). */
  harmonyNow(): HarmonyPos | null {
    return this.harmFinger ?? this.song.sections[this.current]?.harmony ?? null;
  }

  harmonyFollow(): HarmonyFollow {
    return { ...this.harmFollow };
  }

  /** Produce the events of the next sixteenth. */
  next(): StepResult {
    const step = this.globalStep % STEPS_PER_BAR;
    const bar = Math.floor(this.globalStep / STEPS_PER_BAR);
    // The state at the bar line, kept for the lanes of the instruments that are off (a few small copies a bar).
    const snap = step === 0 && this.snaps ? this.copy(this.song) : null;
    let applied: Pending | null = null;
    let loaded = false;
    if (step === 0 && this.nextSong) {
      // A queued song lands on this bar line: it replaces the old one whole and starts its section afresh.
      const { song, section } = this.nextSong;
      this.nextSong = null;
      this.song = song;
      this.holding.clear(); // the engine lets every held note go here
      this.struck.clear();
      this.leads.clear();
      this.queue.clear();
      this.retrigger = false;
      this.restart.clear();
      this.enterSection(section);
      applied = { section, toggles: [] };
      loaded = true;
    } else if (step === 0 && !this.queue.empty) {
      applied = this.queue.flush();
      this.applyPending(applied);
    }
    const retrigger = this.retrigger;
    this.retrigger = false;
    // A section switch on this step starts its own rhythms; a restart queued before it is moot.
    const restart = applied?.section != null ? new Set<"bass" | "synth" | LayerInstrument>() : new Set(this.restart);
    this.restart.clear();
    const section = this.song.sections[this.current];
    const events: NoteEvent[] = [];
    const now = new Set<InstrumentId>(INSTRUMENTS.filter((id) => section.on[id]));
    const stopped = [...this.sounding].filter((id) => !now.has(id));
    const entered = new Set([...now].filter((id) => !this.sounding.has(id)));
    this.sounding = now;

    const pos = chordAt(this.song, section, this.sectionStep);
    const chordStart = pos.starts || retrigger;
    const swing = sectionSwing(section);
    const shift = step % 2 === 1 ? swing : 0;
    // F5: the touched note over the chord sounding now (the lanes redrawn, the height kept); the bass never follows.
    const hp = this.harmonyNow();
    const target = hp ? touchedNote(pos.chord, scalePitchClasses(this.song.key, this.song.mood), hp.height) : null;
    // F5 fix S3: a chip switched off while the pad is away from home takes its instrument home, over the release's glide.
    const home = new Set(target !== null ? this.harmOff : []);
    this.harmOff.clear();
    const harm = {
      target,
      moved: target !== this.harmLast,
      glide: target === null ? releaseSeconds(this.song.bpm) : this.harmJump ? HARMONY_JUMP : HARMONY_GLIDE,
      home,
      homeGlide: releaseSeconds(this.song.bpm),
    };
    this.harmLast = target;
    this.harmJump = false;
    const synthNotes = (n: number[]): number[] => (target !== null && this.harmFollow.synth ? voiceUnder(n, target) : n);

    if (now.has("drums")) {
      const grid = sectionDrumGrid(section);
      for (const voice of DRUM_VOICES) {
        const vel = grid[voice][step];
        // `gap`: sixteenths to this voice's next hit, so its tail can end before it.
        if (vel > 0) {
          const roll = sectionRoll(section, voice, step);
          const e: NoteEvent = { inst: "drums", voice, vel, shift, gap: nextHitGap(grid[voice], step, swing) };
          events.push(roll > 1 ? { ...e, repeat: roll } : e);
        }
      }
    }

    if (now.has("bass")) {
      for (const hit of BASS_RHYTHMS[section.bass.rhythm]) {
        if (hit.step === step) events.push({ inst: "bass", midi: hitBass(pos.chord, hit), len: Math.min(hit.len, pos.remaining), vel: hit.vel, shift });
      }
      // A key, mood or chord edit cuts the held bass note (the engine releases it): a note that
      // started earlier in this chord and is still sounding goes on at the new root for the rest of its hit.
      if (retrigger || restart.has("bass")) {
        const held = BASS_RHYTHMS[section.bass.rhythm].find(
          (h) => h.step < step && step - h.step <= pos.elapsed && h.step + h.len > step,
        );
        if (held) {
          const len = Math.min(held.step + held.len - step, pos.remaining);
          events.push({ inst: "bass", midi: hitBass(pos.chord, held), len, vel: held.vel, shift });
        }
      }
    }

    if (now.has("synth")) {
      const rhythm = section.synth.rhythm;
      if (SYNTH_HOLD.has(rhythm)) {
        if (chordStart || entered.has("synth") || restart.has("synth")) {
          events.push({ inst: "synth", notes: synthNotes(pos.chord.notes), len: pos.remaining, vel: 0.7, shift });
          this.struck.set("synth", { notes: pos.chord.notes.slice(), until: this.globalStep + pos.remaining, vel: 0.7 });
        }
      } else {
        for (const hit of SYNTH_RHYTHMS[rhythm]) {
          if (hit.step === step) {
            const raw = hitNotes(pos.chord, hit);
            events.push({ inst: "synth", notes: synthNotes(raw), len: hit.len, vel: hit.vel, shift });
            this.struck.set("synth", { notes: raw, until: this.globalStep + hit.len, vel: hit.vel });
          }
        }
      }
    }

    const letGo: LayerInstrument[] = [];
    for (const id of LAYER_IDS) {
      if (!now.has(id)) {
        this.holding.delete(id);
        continue;
      }
      const fresh = entered.has(id) || restart.has(id);
      const ev = this.layerEvent(id, section, step, pos, chordStart || fresh, shift, fresh, chordStart || this.reshape.has(id), letGo, harm);
      if (ev) events.push(ev);
    }
    this.reshape.clear();
    if (harm.moved || harm.home.size) this.bends(events, now, harm, shift);
    const kept = LAYER_IDS.filter((id) => this.holding.has(id) && !events.some((e) => e.inst === id && "hold" in e && e.hold));

    const atSectionStep = this.sectionStep;
    this.globalStep++;
    this.sectionStep++;
    const restarted = [...restart].filter((id) => now.has(id));
    const pads = {} as Record<LayerInstrument, PadParams | null>;
    for (const id of LAYER_IDS) pads[id] = section[id].mode === "pad" || section[id].mode === "drone" ? { ...section[id].pad } : null;
    const result: StepResult = { bar, step, section: this.current, sectionStep: atSectionStep, events, applied, stopped, retrigger, restarted, pads, loaded, letGo, kept };
    this.record(result, now, snap);
    return result;
  }

  /**
   * F5 slice c (spec 10.4, "at once, with a glide and no retrigger"): on a step where the touched note moves (a
   * slide, a tap, the release home, or the chord change under a held finger), the Synth's chord and a plain pad's
   * chord still sounding from an earlier attack glide to the new voicing. An instrument that attacks on this step
   * already plays the new voicing. Only called on a move, so with the pad off nothing here runs.
   */
  private bends(events: NoteEvent[], now: Set<InstrumentId>, harm: Harm, shift: number): void {
    const f = this.harmFollow;
    const section = this.song.sections[this.current];
    // Followed and moved: to the new place at the move's glide. Switched off on this step (S3): home, at the release's.
    const how = (on: boolean, chip: keyof HarmonyFollow): { t: number | null; glide: number } | null =>
      on ? (harm.moved ? { t: harm.target, glide: harm.glide } : null) : harm.home.has(chip) ? { t: null, glide: harm.homeGlide } : null;
    for (const [id, s] of this.struck) {
      if (s.until <= this.globalStep || !now.has(id) || events.some((e) => e.inst === id)) continue;
      const len = s.until - this.globalStep;
      if (id === "synth") {
        const h = how(f.synth, "synth");
        if (!h) continue;
        const notes = h.t !== null ? voiceUnder(s.notes, h.t) : s.notes.slice();
        events.push({ inst: "synth", notes, len, vel: s.vel, shift, bend: true, glide: h.glide });
      } else if (s.line) {
        // F5 fix S1: a lead or arp note already sounding glides to where the line now puts it.
        const p = section[id];
        const chip = s.line.kind === "lead" ? "lead" : "arp";
        if (p.mode !== (s.line.kind === "lead" ? "generative" : "arp")) continue;
        const h = how(f[chip], chip);
        if (!h) continue;
        const to = linePitch(s.line, h.t, p);
        if (to === s.notes[0]) continue;
        s.notes = [to];
        events.push({ inst: id, mode: p.mode, notes: [to], len, vel: s.vel, shift, bend: true, glide: h.glide });
      } else {
        const p = section[id];
        if (p.mode !== "pad" || (p.pad.swoop ?? 0) > 0) continue;
        const h = how(f.pad, "pad");
        if (!h) continue;
        const notes = h.t !== null ? openUp(s.notes, h.t) : s.notes.slice();
        events.push({ inst: id, mode: "pad", notes, len, vel: s.vel, shift, bend: true, glide: h.glide });
      }
    }
  }

  // ---- Lanes (P1b) ------------------------------------------------------------------

  /**
   * Keep the bar's notes as they are scheduled. Notes cut short by the engine (an instrument stopping,
   * a rhythm restart, a new chord or section) are cut here too, so the lane shows what is heard.
   */
  private record(r: StepResult, now: Set<InstrumentId>, snap: Sequencer | null): void {
    if (r.step === 0 || !this.rec) {
      const notes = emptyNotes();
      // Notes still sounding over the bar line carry on from step 0.
      if (this.rec) {
        for (const id of INSTRUMENTS) {
          for (const n of this.rec.notes[id]) {
            const end = n.step + n.shift + n.len;
            if (end > STEPS_PER_BAR) notes[id].push({ ...n, step: 0, shift: 0, len: end - STEPS_PER_BAR, held: true });
          }
        }
      }
      const on = {} as Record<InstrumentId, boolean>;
      for (const id of INSTRUMENTS) on[id] = now.has(id);
      const leadAt = {} as Record<LayerInstrument, number | null>;
      const sec = this.song.sections[r.section];
      for (const id of LAYER_IDS) {
        const lead = sec?.[id].mode === "generative" ? this.leads.get(`${r.section}:${id}`) : undefined;
        leadAt[id] = lead && lead.seedValue === sec[id].gen.seed ? lead.barCounter : null;
      }
      this.prevRec = this.rec;
      this.rec = { bar: r.bar, section: r.section, on, notes, snap, leadAt };
    }
    const cut = new Set<InstrumentId>([...r.stopped, ...r.restarted]);
    if (r.retrigger || (r.applied && r.applied.section !== null)) for (const id of ["synth", "layer1", "layer2"] as const) cut.add(id);
    if (r.retrigger) cut.add("bass");
    for (const id of cut) {
      this.rec.notes[id] = this.rec.notes[id]
        .map((n) => (n.step + n.shift + n.len > r.step ? { ...n, len: r.step - n.step - n.shift } : n))
        .filter((n) => n.len > 0);
    }
    laneNotes(r.step, r.events, this.rec.notes);
  }

  /** A copy of the whole sequencer on `song`, in the same state: it plays the same notes from here. */
  private copy(song: Song, toggles = true): Sequencer {
    const c = new Sequencer(song);
    c.queue = this.queue.clone(toggles);
    c.running = this.running;
    c.current = this.current;
    c.globalStep = this.globalStep;
    c.sectionStep = this.sectionStep;
    c.leads = new Map([...this.leads].map(([k, l]) => [k, l.clone()]));
    c.arpIndex = new Map(this.arpIndex);
    c.arpRng = new Map([...this.arpRng].map(([k, r]) => [k, r.clone()]));
    c.sounding = new Set(this.sounding);
    c.retrigger = this.retrigger;
    c.restart = new Set(this.restart);
    c.harmFinger = this.harmFinger && { ...this.harmFinger };
    c.harmFollow = { ...this.harmFollow };
    c.harmLast = this.harmLast;
    c.harmJump = this.harmJump;
    c.struck = new Map([...this.struck].map(([k, v]) => [k, { ...v, notes: v.notes.slice() }]));
    c.harmOff = new Set(this.harmOff);
    c.nextSong = this.nextSong && { song: cloneSong(this.nextSong.song), section: this.nextSong.section };
    c.rec = this.rec && { ...this.rec, notes: cloneNotes(this.rec.notes), snap: null };
    c.prevRec = null;
    c.snaps = false;
    return c;
  }

  /** Run a copy to the end of its bar and return that bar's record. */
  private static finish(c: Sequencer): BarRecord {
    do c.next();
    while (c.globalStep % STEPS_PER_BAR !== 0);
    return c.rec!;
  }

  /** What every instrument would play from `from` (a copy at a bar line) with all of them switched on. */
  private ghost(from: Sequencer): BarRecord {
    const c = from.copy(cloneSong(this.song), false);
    for (const s of c.song.sections) for (const id of INSTRUMENTS) s.on[id] = true;
    c.rec = null;
    return Sequencer.finish(c);
  }

  /**
   * One bar of every instrument as notes (spec 8.12). While playing, `bar` is the bar shown (the one heard,
   * which trails the scheduler by the look-ahead): notes already scheduled as they were, the rest as the
   * song stands now. When stopped: the first bar Play would start with.
   */
  lanes(bar?: number): LaneBar {
    let actual: BarRecord;
    let from: Sequencer;
    const entry = this.running ? ([this.rec, this.prevRec].find((r) => r && r.bar === bar) ?? this.rec) : null;
    if (!entry) {
      const c = this.copy(cloneSong(this.song));
      c.rec = null;
      c.start();
      from = c.copy(c.song);
      actual = Sequencer.finish(c);
      actual.bar = 0;
    } else if (entry === this.rec && this.globalStep % STEPS_PER_BAR !== 0) {
      actual = Sequencer.finish(this.copy(cloneSong(this.song)));
      from = entry.snap ?? this.copy(this.song);
    } else {
      actual = entry;
      from = entry.snap ?? this.copy(this.song);
    }
    const ghost = INSTRUMENTS.some((id) => !actual.on[id]) ? this.ghost(from) : null;
    const notes = emptyNotes();
    for (const id of INSTRUMENTS) notes[id] = cloneNotes(actual.on[id] || !ghost ? actual.notes : ghost.notes)[id];
    const phrase = {} as Record<LayerInstrument, LanePhrase | null>;
    const sec = this.song.sections[actual.section];
    for (const id of LAYER_IDS) {
      const at = (actual.on[id] || !ghost ? actual : ghost).leadAt[id];
      phrase[id] = sec && sec[id].mode === "generative" && at !== null ? phraseBar(sec[id].gen, at) : null;
    }
    return { bar: actual.bar, section: actual.section, playing: this.running, on: { ...actual.on }, notes, phrase };
  }

  private layerEvent(
    id: LayerInstrument,
    section: Section,
    step: number,
    pos: ChordPosition,
    fresh: boolean,
    shift: number,
    entering = false,
    moving = false,
    letGo: LayerInstrument[] = [],
    harm: Harm = { target: null, moved: false, glide: HARMONY_GLIDE, home: new Set(), homeGlide: HARMONY_GLIDE },
  ): NoteEvent | null {
    const p = section[id];
    const held = this.holding.get(id);
    const f = this.harmFollow;
    const t = harm.target;
    // F5: Pad and Drone open upward to the touched note when switched in.
    const voiced = (n: number[]): number[] => (t !== null && f.pad ? openUp(n, t) : n);
    if (p.mode === "drone" || (p.mode === "pad" && (p.pad.swoop ?? 0) > 0)) {
      // P7 (spec 8.10): a drone, or a pad with Swoop, holds its notes and glides them to the next chord's; it starts
      // them only when it begins sounding (switched on, a new mode, Play, a vibe) or held something else before.
      const notes = voiced(voiceNotes(p.mode === "drone" ? droneNotes(pos.chord, p.drone) : pos.chord.notes.slice(0, 4), voicingShift(p.pad.voicing)));
      const vel = 0.7 * PAD_TRIM;
      if (held && held.mode !== p.mode) letGo.push(id);
      if (!held || held.mode !== p.mode || entering) {
        this.holding.set(id, { mode: p.mode, notes });
        return { inst: id, mode: p.mode, notes, len: pos.remaining, vel, shift, hold: true };
      }
      // F5: a move of the finger (or its release) glides the held notes at once; a chord change keeps its Swoop.
      const off = harm.home.has("pad") && !f.pad; // S3: the Pad chip switched off takes it home
      const byHand = !moving && ((harm.moved && f.pad) || off);
      if ((!moving && !byHand) || sameNotes(held.notes, notes)) return null;
      this.holding.set(id, { mode: p.mode, notes });
      const seconds = off ? harm.homeGlide : byHand ? harm.glide : swoopSeconds(p.pad.swoop ?? (p.mode === "drone" ? DRONE_SWOOP : 0));
      return byHand ? { inst: id, mode: p.mode, notes, len: pos.remaining, vel, shift, glide: seconds, hand: true } : { inst: id, mode: p.mode, notes, len: pos.remaining, vel, shift, glide: seconds };
    }
    if (held) {
      // Held notes of a drone or a swooping pad let go when the layer stops holding (a mode or Swoop change, a section).
      letGo.push(id);
      this.holding.delete(id);
      fresh = true;
    }
    if (p.mode === "pad") {
      if (!fresh) return null;
      const raw = voiceNotes(pos.chord.notes.slice(0, 4), voicingShift(p.pad.voicing));
      this.struck.set(id, { notes: raw, until: this.globalStep + pos.remaining, vel: 0.7 * PAD_TRIM });
      return {
        inst: id,
        mode: "pad",
        notes: voiced(raw),
        len: pos.remaining,
        vel: 0.7 * PAD_TRIM,
        shift,
      };
    }
    if (p.mode === "arp") {
      if (step % p.arp.rate !== 0) return null;
      const i = this.arpIndex.get(id) ?? 0;
      this.arpIndex.set(id, i + 1);
      const ref = t !== null && f.arp ? t : null;
      const chord = ref !== null ? arpAround(pos.chord.notes, p.arp.octaves, ref) : pos.chord.notes;
      const midi = arpNote(chord, p.arp, i, this.arpRng.get(id)!);
      const len = p.arp.rate * p.arp.gate;
      const vel = i % 4 === 0 ? 0.8 : 0.6;
      // F5 fix S1: kept so a harmony move while it sounds can glide it.
      this.struck.set(id, { notes: [midi], until: this.globalStep + Math.ceil(len), vel, line: { kind: "arp", emitted: midi, ref, centre: centreOf(pos.chord.notes) } });
      return { inst: id, mode: "arp", notes: [midi], len, vel, shift };
    }
    const key = `${this.current}:${id}`;
    let lead = this.leads.get(key);
    const song = this.song;
    const at = this.sectionStep;
    // F3 (spec 10.3): the new planner pitches a phrase against the chords under it; the old one never asks.
    const ahead = (from: number) => (n: number) => chordAt(song, section, from + n).chord.tones;
    const ctx = { chordTones: pos.chord.tones, scale: scalePitchClasses(song.key, song.mood), ahead: ahead(at) };
    if (!lead || lead.seedValue !== p.gen.seed) {
      // Made mid-bar (New idea, Back while playing): it runs silently through the steps before this one, so it
      // stands as if it had begun at the bar line, mutations included (G4 review M1). Back pressed mid-bar then
      // plays the old lead note for note from the next bar line (P2 review M1). A song saved before F3 has no
      // leadVersion and plays the old planner.
      lead = new Lead(p.gen.seed, 0, { version: song.leadVersion, vibe: song.style });
      for (let s = 0; s < step; s++) lead.step(s, p.gen, { ...ctx, ahead: ahead(at - step + s) });
      this.leads.set(key, lead);
    }
    const note = lead.step(step, p.gen, ctx);
    if (!note) return null;
    // F5: the lead's window centres on the touched note; the line moves by scale steps, rhythm and contour kept.
    let steps = 0;
    if (t !== null && f.lead) {
      const w = leadWindow(leadKnobs(p.gen).range, leadKnobs(p.gen).register);
      steps = leadSteps(Math.round((w.lo + w.hi) / 2), t, ctx.scale);
    }
    const mv = (m: number): number => shiftInScale(m, steps, ctx.scale);
    // F5 fix S2: a slide starts from the pitch the previous note actually sounded at (its own steps, or a bend since).
    const prev = this.struck.get(id);
    const from = note.glideFrom === undefined ? undefined : prev?.line?.kind === "lead" && prev.line.raw === note.glideFrom ? prev.notes[0] : mv(note.glideFrom);
    const midi = mv(note.midi);
    // F5 fix S1: kept so a harmony move while it sounds can glide it.
    this.struck.set(id, { notes: [midi], until: this.globalStep + Math.ceil(note.len), vel: note.vel, line: { kind: "lead", raw: note.midi, scale: ctx.scale } });
    return {
      inst: id,
      mode: "generative",
      notes: [midi],
      len: note.len,
      vel: note.vel,
      shift,
      ...(from !== undefined ? { glideFrom: from } : {}),
      ...(note.accent ? { accent: true } : {}),
      ...(note.repeat ? { repeat: note.repeat } : {}),
    };
  }

  private applyPending(p: Pending): void {
    for (const t of p.toggles) {
      const s = this.song.sections[t.section];
      if (s) s.on[t.instrument] = !s.on[t.instrument];
    }
    if (p.section !== null && p.section < this.song.sections.length) {
      this.current = p.section;
      this.enterSection(p.section);
    }
    if (p.chords) this.landChords(p.chords);
    if (p.colour !== undefined) this.landColour(p.colour);
  }

  /**
   * A section starts from its first chord; its arps restart from their seeds, and its generative
   * leads go back to the top of their loops with the notes they have now (Play starts them from the seed).
   */
  private enterSection(index: number): void {
    this.current = index;
    this.sectionStep = 0;
    const s = this.song.sections[index];
    for (const id of LAYER_IDS) this.leads.get(`${index}:${id}`)?.rewind();
    for (const id of LAYER_IDS) {
      this.arpIndex.set(id, 0);
      this.arpRng.set(id, createRng(deriveSeed(s[id].gen.seed, 7)));
    }
  }
}

/** F5 fix S1: a lead or arp note still sounding, enough to say where a harmony move puts it. */
type Line = { kind: "lead"; raw: number; scale: readonly number[] } | { kind: "arp"; emitted: number; ref: number | null; centre: number };

const centreOf = (n: readonly number[]): number => (n.length ? (Math.min(...n) + Math.max(...n)) / 2 : 60);

type Harm = { target: number | null; moved: boolean; glide: number; home: Set<keyof HarmonyFollow>; homeGlide: number };

/**
 * Where a sounding lead or arp note goes when the touched note is `t` (null: home). A lead note moves by scale steps,
 * as its line does (the same `leadSteps` from the window's centre). An arp note keeps its pitch class: struck at home it is
 * placed in the pad's window as `arpAround` places it; struck under the pad it moves with the touched note (or, going
 * home, to where it sits over the written chord), to the nearest note of its own pitch class.
 */
function linePitch(line: Line, t: number | null, p: Section["layer1"]): number {
  if (line.kind === "lead") {
    if (t === null) return line.raw;
    const w = leadWindow(leadKnobs(p.gen).range, leadKnobs(p.gen).register);
    return shiftInScale(line.raw, leadSteps(Math.round((w.lo + w.hi) / 2), t, line.scale), line.scale);
  }
  if (line.ref === null) return t === null ? line.emitted : arpAround([line.emitted], p.arp.octaves, t)[0];
  // Placed by the pad: it moves with the touched note, or home to where it sits over the written chord.
  const aim = t === null ? line.centre + (line.emitted - line.ref) : line.emitted + (t - line.ref);
  const d = (((Math.round(aim) - line.emitted) % 12) + 12) % 12;
  return d > 6 ? Math.round(aim) + 12 - d : Math.round(aim) - d;
}

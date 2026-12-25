// The types of what doors/grv.ts gives. Written from apps/grv/src; only what the suite reads.
export type Inst = 'drums' | 'bass' | 'synth' | 'layer1' | 'layer2';
export type LayerId = 'layer1' | 'layer2';
export type Voice = 'kick' | 'clap' | 'hat' | 'open' | 'perc' | 'shaker';
export type Mode = 'generative' | 'arp' | 'pad' | 'drone';
export type Key = string; export type Mood = string; export type Feel = string; export type Wave = string;
export interface ChordStep { degree: number; bars: 0.5 | 1 | 2 | 4 | 8 }
export type Patch = { wave: Wave; kickPunch?: number; kickClick?: number; kickRoot?: number } & Record<string, any>;
export interface Lead { style?: string; seed: number; [k: string]: any }
export interface Layer { mode: Mode; arp: { direction: string; rate: number; octaves: number; gate: number }; pad: { attack: number; release: number; brightness: number; motion: number; swoop?: number; voicing?: number }; gen: Lead; drone?: { fifth: boolean }; seeds?: number[] }
export interface Section { name: string; on: Record<Inst, boolean>; chords: ChordStep[]; drums: { preset: string; grid?: Record<Voice, number[]>; swing?: number }; bass: { rhythm: string }; synth: { rhythm: string }; layer1: Layer; layer2: Layer; macros?: Record<string, number>; harmony?: { height: number; expression: number } }
export interface Mix { sweep: number; pump: number; saturation: number; lofi?: number; air?: number; reverbDecay?: number }
export interface FxSlot { effect: string; on: boolean; knobs: [number, number, number] }
export interface DropSettings { build?: number; cliff?: string; wind?: number; width?: number }
export interface MorphSettings { on?: boolean; speed?: number; depth?: number; moves?: Record<string, boolean> }
export interface Song { version: 1; name: string; key: Key; mood: Mood; bpm: number; patches: Record<Inst, Patch>; sections: Section[]; mix?: Mix; log?: unknown; macros?: Record<string, number>; style?: string; fx?: Record<Inst, [FxSlot, FxSlot]>; drop?: DropSettings; morph?: MorphSettings; colour?: { home: Mood; stop: number }; leadVersion?: number }
export interface Pos { height: number; expression: number }
export interface Follow { lead: boolean; arp: boolean; synth: boolean; pad: boolean }
export interface LaneNote { step: number; len: number; shift: number; vel: number; pitch?: number; voice?: Voice; held?: boolean }
export interface LaneBar { bar: number; section: number; playing: boolean; on: Record<Inst, boolean>; notes: Record<Inst, LaneNote[]>; phrase: Record<LayerId, { bar: number; of: number } | null> }
export interface Pending { section: number | null; toggles: { section: number; instrument: Inst }[]; chords?: { section: number; mood: Mood; chords: ChordStep[] }; colour?: number }
export interface Position { playing: boolean; section: number; bar: number; step: number; sectionStep?: number }
export interface DropShown { phase: 'off' | 'build' | 'on' | 'wind'; index: number; length: number; barsLeft: number; intent: 'none' | 'on' | 'cancel' | 'off'; queued: number | null }
export interface PunchState { pad: string; held: boolean; start: number | null; end: number | null }
export interface Take { file: File; bytes: number; seconds: number; sampleRate: number; name: string }

export class Engine {
  constructor(song?: Song);
  init(hint?: string): Promise<void>; readonly ready: boolean; readonly playing: boolean; readonly running: boolean;
  play(): void; stop(): void; sleep(): boolean; wake(): void;
  getSong(): Song; getDocument(): Song; loadSong(s: Song, section?: number): void; loadAtBar(s: Song, section?: number): void; pendingLoad(): { name: string } | null;
  setParam(i: Inst, k: string, v: unknown): void; setParams(i: Inst, v: Record<string, unknown>): void; setPatch(i: Inst, id: string): boolean; patchIds(i: Inst): string[]; setMix(k: string, v: number): void; getMix(): Mix; bpm: number;
  setFx(i: Inst, slot: number, v: { effect?: string; on?: boolean; knobs?: number[] }): boolean; getFx(): Record<Inst, [FxSlot, FxSlot]>;
  switchSection(i: number): void; schedulerSection(): number; toggleInstrument(section: number, i: Inst): void; pending(): Pending; pendingShown(): Pending;
  setKeyMood(k: Key, m: Mood): void; setChords(section: number, c: ChordStep[]): boolean; setProgression(section: number, m: Mood, c: ChordStep[]): boolean; setColour(stop: number): boolean;
  setDrumPreset(section: number, id: string): boolean; toggleDrumStep(section: number, v: Voice, step: number, sixteen?: boolean): boolean; revertDrums(section: number): boolean; setBassRhythm(section: number, id: string): boolean; setSynthRhythm(section: number, id: string): boolean; setSwing(section: number, v: number): boolean;
  setLayerMode(section: number, l: LayerId, m: Mode): boolean; setArp(section: number, l: LayerId, v: Record<string, unknown>): boolean; setPad(section: number, l: LayerId, v: Record<string, number>): boolean; setDrone(section: number, l: LayerId, v: { fifth: boolean }): boolean; setGen(section: number, l: LayerId, v: Record<string, unknown>): boolean; newSeed(section: number, l: LayerId): number | null; prevSeed(section: number, l: LayerId): number | null;
  setMacro(section: number, i: Inst, id: string, pos: number): boolean; releaseMacros(i: Inst, key: string): boolean;
  renameSong(n: string): boolean; renameSection(i: number, n: string): boolean; addSection(): number; copySection(i: number): number; deleteSection(i: number): boolean;
  setDrop(v: DropSettings): boolean; drop(): void; dropRecipe(): { cliff: string; cliffLength?: string; bloom?: boolean; parts: { hatsOut?: boolean; kickOut?: boolean } }; dropShown(): DropShown; setMorph(v: MorphSettings): boolean;
  harmony(p: Pos | null, o?: { latch?: boolean; follow?: Partial<Follow> }): void; harmonyState(): { pos: Pos | null; follow: Follow };
  punch(pad: string, down: boolean): void; punchState(): PunchState[]; audioNow(): number;
  record(): void; recordInfo(): { state: 'off' | 'armed' | 'recording' | 'finishing'; error: string | null; seconds: number; bytes: number }; onTake(f: (t: Take) => void): () => void;
  lanes(bar?: number): LaneBar; position(): Position; onPosition(f: (p: Position) => void): () => void; onChange(f: () => void): () => void; onRunning(f: (on: boolean) => void): () => void;
  instrumentLevel(i: Inst): number;
}
export interface MacroTarget { kind: string; key?: string }
export function findMacro(i: string, id: string): { targets: MacroTarget[] } | undefined; export function macroKey(i: string, id: string): string; export function sectionScoped(d: { targets: MacroTarget[] }): boolean; export function targetValue(t: MacroTarget, p: number): number; export function targetNow(s: Song, section: number, i: Inst, t: MacroTarget): number; export function macroPosition(s: Song, section: number, i: Inst, id: string): number;
export interface Chord { notes: number[]; tones: number[]; label: string; bass: number; degree: number }
export function chordAt(s: Song, q: Section, step: number): { chord: Chord; remaining: number; elapsed: number }; export function degreeChords(k: Key, m: Mood): Chord[]; export function scalePitchClasses(k: Key, m: Mood): number[];
export interface Lane { midi: number; wide: boolean; role: string | null }
export function harmonyLanes(c: Chord, scale: number[]): Lane[]; export function laneBands(l: Lane[]): { lo: number; hi: number }[]; export function laneIndexAt(l: Lane[], h: number): number;
type Names = Record<string, { name: string; simple: string }>;
export const DRUM_PRESETS: string[]; export const BASS_PRESETS: string[]; export const SYNTH_PRESETS: string[]; export const BEAT_NAMES: Names; export const BASS_NAMES: Names; export const SYNTH_NAMES: Names; export const DRUM_VOICES: Voice[]; export const SEQ_STEPS: number; export function eighthOn(row: number[], i: number): boolean;
export const INSTRUMENTS: Inst[]; export const LAYER_IDS: LayerId[]; export const WAVES: string[]; export const LIMITS: { bpm: [number, number]; sections: [number, number]; chords: [number, number] }; export const MAX_SECTION_NAME: number; export const MAX_SONG_NAME: number; export const MAX_SWING: number; export const PATCH_KEYS: string[]; export const MIX_KEYS: string[]; export const MIX_RANGES: Record<string, [number, number]>; export const P7_PATCH_DEFAULTS: Record<string, number>;
export function mixValue(m: Mix, k: string): number; export function sectionDrumGrid(s: Section): Record<Voice, number[]>; export function sectionSwing(s: Section): number; export function songFx(s: Song): Record<Inst, [FxSlot, FxSlot]>; export function validateSong(s: unknown): string[]; export function migrateSong(s: Song): Song;
export const ARP_DIRECTIONS: string[]; export const LEAD_SHAPES: string[]; export const LEAD_STYLES: string[]; export const PHRASE_BARS: number[]; export function leadKnobs(g: Lead): Record<string, any>;
export const EFFECTS: string[]; export const EFFECT_DEFS: Record<string, { name: string; knobs: { label: string; text(v: number): string }[]; defaults: number[] }>;
export const KICK_DEFAULTS: Record<string, number>; export const KICK_KEYS: string[]; export function kickSetting(p: Patch, k: string): number;
export const FM_RATIOS: number[]; export const LFO_RATES: number[]; export const LFO_RATE_LABEL: string[]; export function driftPeriod(v: number): number; export function fmRatio(v: number): number; export function lfoRateIndex(v: number): number;
export const MOODS: Mood[]; export const MOOD_TABLE: Record<Mood, { label: string; simple: string; feel: Feel }>; export const NOTE_NAMES: Key[]; export function songColour(s: Song): { home: Mood; stop: number }; export function colourMoods(home: Mood, clamp?: [number, number]): (Mood | null)[];
export const FEELS: Feel[]; export const FEEL_LABEL: Record<Feel, string>; export interface Progression { name: string; mood: Mood; feels: Feel[] } export const PROGRESSIONS: Record<string, Progression>; export function findProgression(m: Mood, c: ChordStep[]): string | null; export function openingFeel(m: Mood, c: ChordStep[]): Feel; export function progressionChords(p: Progression): ChordStep[]; export function progressionsFor(vibe: string | undefined, f: Feel): string[];
export const PATCHES: Record<string, { name: string; simple?: string; instrument: string }>; export const STYLES: Record<string, { name: string; family: string; colour?: [number, number]; drop?: unknown; morph?: unknown }>; export const STYLE_IDS: string[]; export const TOP_IDS: string[]; export function drawVibe(id: string, seed: number): Song | null; export function patchFor(i: Inst): string; export function resolvePatch(i: Inst, id: string): Patch; export function vibeStart(id: string): number;
export const MORPH_THINGS: string[]; export const VOICING_STEPS: number; export function resolveMorph(r: unknown, s: MorphSettings | undefined, name: string): { on: boolean; speed: number; depth: number; moves: Record<string, boolean> }; export function voicingShift(v: number | undefined): number;
export const DROP_BUILDS: number[]; export const DROP_CLIFFS: string[]; export const DROP_WINDS: number[]; export function resolveDrop(r: unknown, s: DropSettings | undefined): { build: number; cliff: string; wind: number; width: number };
export const PUNCH_PADS: string[]; export function createRng(seed: number): { int(n: number): number; pick<T>(l: readonly T[]): T }; export function deriveSeed(seed: number, n: number): number;
export function awake(on: boolean): Promise<boolean>;
export function getContext(): { rawContext: AudioContext }; export function getDestination(): { volume: { rampTo(v: number, s: number): void; value: number } };

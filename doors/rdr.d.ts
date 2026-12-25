// The types of what doors/rdr.ts gives. The engine is plain JavaScript; here stands what the suite relies on.
/** The settings of the engine, by its own names. Shares are 0 to 1, times in laps or seconds, notes as MIDI numbers. */
export interface Settings {
  rings: number; maxDots: number; spread: number; grid: number; drift: number; bars: number[]; probability: number; centre: number; span: number; gap: number; root: number; seed: number;
  loop: number; len: number; space: number; pad: number; tone: number; drive: number; chorus: number; phaser: number; sweep: number; wobble: number; echo: number; noise: number; ncol: number; waves: number; wlen: number;
  drum: number; dHits: number; dRand: number; dSync: number; dBpm: number; dPunch: number; dLen: number; dOwn: number; dDrive: number; dTone: number; dRev: number; duck: number;
  chordLaps: number; glide: number; hCentre: number; hSpan: number; hGap: number; bass: number; bProg: number; stageLaps: number; bGlide: number; stagger: number; bOrder: string; unison: number; rOver: number; saw: number;
}
export interface Prog { name: string; key: string; start: number | number[]; stages: number[][] }
export interface Voice { born: number }
export interface Flash { ring: number; dot: number; at: number; turn: number; note: number }
type View = 'radar' | 'pad' | 'bloom';
/** The one state of the engine: it plays from it. */
export const C: { P: Settings & Record<string, any>; scaleKey: string; progKey: string; T: number; tS: number; D: number; manual: unknown; playing: boolean; view: View; mine: Prog[]; flashes: Flash[]; thumps: number[] };
export const SCALES: Record<string, number[]>; export const PROG: Record<string, number[]>;
export function fresh(): Settings & Record<string, any>;
export function change(apply: () => void): void; export function derive(): void; export function start(): void; export function stop(): void;
/** The eight voices, then the bass. */ export function padNow(turn: number): number[]; export function turnNow(): number;
export function padRange(): [number, number]; export function scalePcs(): number[]; export function padPitch(t: { p: number; target: number; moved: number }, now: number): number;
interface Harmony { root: number; scale: number[]; degrees: number[]; chordLaps: number; glide: number; centre: number; span: number; gap: number; voices: number; bass: number; tones: number }
interface Bloom { progression: number | Prog; stageLaps: number; glide: number; stagger: number; order: string; unison: boolean; seed: number; bass: number }
export function hp(): Harmony; export function bp(): Bloom;
export function layout(p: Partial<Settings>): number[][]; export function angle(p: Settings, ring: number, turn: number, a: number): number; export function home(p: Settings, ring: number): number;
export function events(p: Partial<Settings>, from: number, to: number): { turn: number; ring: number; dot: number; note: number; velocity: number }[];
export function hz(midi: number): number; export function saw(on: unknown): void; export function awake(on: boolean): Promise<boolean>; export function buzz(ms: number, apart?: number): void;
export const H: { DEFAULTS: Harmony; chordPcs(h: Harmony, n: number): number[]; nearest(p: number, pcs: number[]): number; progress(h: Harmony, turn: number): { n: number; g: number }; voicesAt(h: Harmony, turn: number): number[]; bassAt(h: Harmony, turn: number): number };
export const B: { DEFAULTS: Bloom; ORDERS: string[]; PROGRESSIONS: Prog[]; stage(b: Bloom, n: number): number[]; voicesAt(b: Bloom, turn: number): number[]; bassAt(b: Bloom, turn: number): number };
export const S: { ready(): boolean; now(): number; wake(): void; apply(p: Settings, playing: boolean): void; level(k: string, p: Settings): void; touch(): Voice; bright(v: Voice, x: number): void; begin(v: Voice, pitch: number): void; bend(v: Voice, pitch: number): void; lift(v: Voice): void };
export function open(settings: Settings, pitches: number[]): { ctx: AudioContext; out: GainNode };

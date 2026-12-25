// The types of what doors/esc.ts gives. Written from apps/esc/; only what the suite reads.
type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type RGB = number[];
export interface Formula { group: number; speedRange: [number, number]; wet?: number; decayScale?: number; attack: number; tapGain: number }
export interface Mood { name: string; scene: string; title: [string, string]; scale: string; steps: number; bright: number; tone: number; pan: number; palette: string; formula: Formula }
export const MOODS: Record<string, Mood>;
export interface Scale { ding: number; notes: number[]; kind: string }
export const SCALES: Record<string, Scale>;
export const NAMES: string[];
export interface Bus { input: GainNode; tone: BiquadFilterNode; wet: GainNode; master: GainNode; pre: DynamicsCompressorNode; room: AudioBuffer }
export function makeBus(ctx: BaseAudioContext, dest?: AudioNode, room?: AudioBuffer): Bus;
export function strike(ctx: BaseAudioContext, out: AudioNode, midi: number, t: number, vel?: number, o?: { ding?: boolean; bright?: number; pan?: number; attack?: number; tapGain?: number; decay?: number }): void;
export function tap(ctx: BaseAudioContext, out: AudioNode, t: number, vel?: number): void;
/** s: the step of the cycle. n: -2 a tap on the shell, -1 the low note, 0 to 7 a field. v: how hard. off: seconds after the step. */
export interface Event { s: number; n: number; v: number; off?: number; decay?: number }
export class Stream { constructor(seed: number, mood: object); set(mood: object): void; skip(): void; nextCycle(rate: number): Event[] }
export function speedFor(rate: number, range: [number, number]): number;
export class Ambient {
  constructor(ctx: BaseAudioContext, out: AudioNode); buffers: Record<string, AudioBuffer>; gain: Record<string, GainNode>;
  level(v: number, sec?: number): void; set(on: string[], sec?: number): void; breathe(t0: number, pattern: string): void; stop(): void;
}
export const LAYERS: string[];
export namespace breath {
  interface At { index: number; progress: number; kind: 'in' | 'hold' | 'out'; word: string; size: number }
  const DEFAULT: string;
  const NEEDS: Record<string, { name: string; line: string; pattern: string; min: number }>;
  const NEED_ORDER: string[];
  const PATTERNS: Record<string, { name: string; phases: { kind: string; sec: number; word: string }[] }>;
  function cycle(pattern: string): number;
  function at(pattern: string, time: number): At;
  function steps(moodSteps: number, pattern: string, group: number): number;
}
export function buzz(kind: string, v?: number): void;
export function setLevel(level: string): void;
export const CHOICES: { start: string[]; haptics: string[]; end: number[]; colour: string[]; scene: string[]; motion: string[]; autohide: boolean[] };
export const DEFAULTS: { start: string; haptics: string; end: number; colour: string; scene: string; motion: string; autohide: boolean; bg: number };
export const PALETTES: Record<string, { name: string; c: string[]; b: [string, string] }>;
export function colours(setting: string, mood: string): { c: string[]; b: string[] };
export function slots(c: string[]): string[];
export function rgb(hex: string): RGB;
export function mix(a: RGB, b: RGB, k: number): RGB;
export function lift(c: RGB, k: number): RGB;
export function css(c: RGB, a: number): string;
export interface Clock { start(at?: number): void; fill(): void; stop(): void }
export function clock(ctx: BaseAudioContext, pace: { ahead: number; every: number }, tick: (from: number, to: number) => void): Clock;
export function openSound(hint: AudioContextLatencyCategory | number): { ctx: AudioContext; wake(): Promise<boolean>; sleep(): Promise<boolean> } | null;
export function awake(on: boolean): Promise<boolean>;
export interface Note { n: number; t: number; v: number }
/** One frame of a scene. t: seconds. size: 0 to 1, how far the breath is in. c: the colours. */
export interface Frame { w: number; h: number; t: number; size: number; c: RGB[]; notes: Note[]; speed: number; drift: boolean }
export const SCENES: Record<string, (g: Pen, f: Frame) => void>;
export function under(g: Pen, f: Frame): void;
export const RECORDINGS: Record<string, () => string>;

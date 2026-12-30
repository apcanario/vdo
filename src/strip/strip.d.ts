// The types of strip.js.
import type { Ink } from '../contract.ts';
export interface Option {
  k: string; name: string; min: number; max: number; get(): number; set(v: number): void;
  range?(): { lo: number; hi: number }; say?(v: number): string; toggle?(v: number): void; block?(v: number): [word: string, on: boolean];
  /** A value that comes into sight. */ seen?(v: number): void;
  unit?: number; sub?: number; every?: number; step?: boolean; fig?: boolean; tk?(n: number): number; home?: number; lock?: string;
  pad?: { down(u: number, c: number): void; move(u: number, c: number): void; up(): void; draw(g: CanvasRenderingContext2D, strip: Strip, off: number): void };
  /** While it moves: the place, the whole value. */ p?: number; now?: number;
}
export interface StripSet { upright?: boolean; left?: boolean; still?: boolean; wordsLabel?: string; zoom?(): number; before?(w: Option): void; after?(w: Option, moved: boolean): void; chosen?(w: Option): void; log?(t: string): void }
export const NUM: Partial<Option>;
export const STEP: Partial<Option>;
export const COLOURS: Record<'dark' | 'light', Ink>;
export const FONT: string;
export const calm: () => boolean;
export const clamp: (v: number, a: number, b: number) => number;
export class Strip {
  constructor(o?: StripSet);
  box: HTMLElement; line: HTMLElement; rule: HTMLElement; words: Option[]; col: Ink; locked: Set<string>; W: number; H: number; L: number; R: number; O: number; o: StripSet;
  readonly V: boolean; readonly word: Option; readonly busy: boolean;
  set(words: Option[], k?: string): void; choose(k: string | number): void; follow(old?: number): void; paint(): void; size(): void; kick(): void; end(): void; aria(): void; /** Ends what a finger holds: the strip goes away under it. */ letGo(): void; destroy(): void;
}
export interface FrameAct { name: string; key?: string; main?: boolean; on?: boolean; off?: boolean; act(): void }
export interface FrameApp {
  name: string; work: HTMLElement; first: string; options(): Option[]; acts(): FrameAct[]; lead?: HTMLElement; top?: HTMLElement[];
  sections: { name: string; tabs: { name: string; fill(box: HTMLElement): void }[]; /** All groups under each other, each with a heading that has `data-tab`: for a tablet on its side. */ all?(box: HTMLElement): void }[];
  placeOf?(w: Option): { section: string; tab?: string } | undefined; optionOf?(section: string, tab: string | undefined, now: string): string | undefined;
  before?(w: Option): void; after?(w: Option, moved: boolean): void; chosen?(w: Option): void; onMode?(m: Mode): void; opened?(at: { section: string; tab?: string }): void;
}
export type Mode = 'simple' | 'advanced';
export interface Frame {
  strip: Strip; readonly mode: Mode; readonly chosen: string; setMode(m: Mode): void; open(section: string, tab?: string): void; close(): void;
  setSide(side: 'auto' | boolean, left?: boolean): void; setTheme(t: 'dark' | 'light' | null): void; refresh(): void; /** Reads the options again; `k`: the one that is chosen then. */ options(k?: string): void; destroy(): void; made?(part: number | null): void;
}
export function frame(root: HTMLElement, app: FrameApp, set?: { mode?: Mode; side?: 'auto' | boolean; left?: boolean; words?: Record<string, string>; zoom?(): number }): Frame;

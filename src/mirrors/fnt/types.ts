import type { Setting } from '#fnt';
import type { State } from '../../contract.ts';

export const VIEWS = ['letter', 'word', 'page'] as const;
export type View = typeof VIEWS[number];
export interface Work {
  /** The setting of the engine, in its own numbers. */
  s: Setting;
  text: string; title: string; para: string;
  /** The colours that the letters stand on: a place in SHEETS. */
  sheet: number;
  /** The letters that a person finds wrong in this setting. */
  marks: string[];
}
/** `was`: what a letter had before a box took it: [the form of the box, the form before]. */
export interface Desk { view: View; letter: string; was: Record<string, [string, string | null]> }
export interface Seen {
  note: string;
  /** Forms that do not work with this setting: letter and form, "A bent". */
  out: string[];
  /** Where the title ends on the page, 0 to 1 from the top. */
  split: number;
}
export type St = State<Work, Desk>;
/** The sheets: the ground, and the letters on it. */
export const SHEETS: { id: string; name: string; ground: string; ink: string }[] = [
  { id: 'yellow', name: 'Yellow', ground: '#f0bd3e', ink: '#161618' }, { id: 'orange', name: 'Orange', ground: '#ee6c33', ink: '#161618' }, { id: 'rose', name: 'Rose', ground: '#f0a9a2', ink: '#161618' }, { id: 'green', name: 'Green', ground: '#1f6b57', ink: '#f6f1e4' },
  { id: 'blue', name: 'Blue', ground: '#2b57a8', ink: '#f6f1e4' }, { id: 'sky', name: 'Sky', ground: '#9cc4dc', ink: '#161618' }, { id: 'paper', name: 'Paper', ground: '#efece2', ink: '#161618' }, { id: 'night', name: 'Night', ground: '#0c0c0e', ink: '#f2f2f0' },
];

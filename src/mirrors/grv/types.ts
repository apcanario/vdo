import type { Follow, Inst, Song, Voice } from '#grv';
import type { State } from '../../contract.ts';

/** What a person makes: the song of grv as its own document. `base`: the number that every new take is drawn from. */
export interface Work { song: Song; base: number }
export type View = 'jam' | 'song' | 'harmony';
/** How the hand plays it: no step of undo. */
export interface Desk {
  view: View;
  /** The section that was chosen last. `tap` counts the choices: Morph can move the section meanwhile, and the same choice again is one more. */
  section: number; tap: number;
  /** Edit without playing: the changes go to `edit` while another section plays. */
  apart: boolean; edit: number;
  feel: string | null;
  /** Which chord of the row is chosen, which drum and which steps are in the panel, which effect slot of each instrument. */
  chord: number | null; voice: Voice; grid: '8' | '16a' | '16b'; slot: Record<Inst, 0 | 1>;
  follow: Follow; latch: boolean;
  /** Record: what was asked for, and how many times. The engine ends a recording by itself with Stop. */ rec: boolean; asks: number;
  audio: 'interactive' | 'balanced' | 'playback'; still: boolean;
}
export type St = State<Work, Desk>;

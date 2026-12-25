// The shapes of the data that the engine hands on. No letter is drawn here.
import type { Deco } from './deco.ts';

/** One piece of an outline: a line to (x, y), or a curve with two handles to (x, y). */
export type Line = ['L', number, number];
export type Curve = ['C', number, number, number, number, number, number];
export type Seg = Line | Curve;
/** A closed outline. Outlines of one letter may overlap (fill: nonzero). Units: 1/1000 of the font size. */
export interface Contour { x: number; y: number; segs: Seg[]; bends?: Point[] } // bends: the corners that Smooth to square made; Corners rounds them more than the end of a stroke
export interface Letter { contours: Contour[]; width: number }
export type Point = [number, number];

export type SliderKey = 'weight' | 'width' | 'contrast' | 'serifs' | 'shape' | 'corners' | 'print' | 'spacing' | 'thick' | 'curve' | 'ap' | 'xh' | 'asc' | 'desc' | 'cap' | 'capw' | 'trap' | 'point' | 'bends' | 'cut';
/** What a person has set: each slider in the numbers inside (ENDS in sliders.ts; the page shows 0 to 100), and two forms: a (0: two storeys, 100: one) and g (0: one storey, 100: two; null: nobody chose, so it follows the serifs). */
export type Setting = Record<SliderKey | 'a', number> & { g: number | null; deco?: Deco }; // deco: the decorative forms; none when it is not there

/** The sliders in units: what a letter is drawn from. */
export interface Values {
  V: number;      // thickness of upright strokes
  U: number;      // thickness of level strokes
  wd: number;     // width: 1 is normal
  form: number;   // 0: circles, 1: squarer
  sL: number;     // length of the serifs
  bends: number;  // from smooth to square: 0 to 4, see STOPS in sliders.ts
  cutQ: number;   // the cut of open ends: -1 level, 0 square to the curve, 1 upright
  round: number;  // corners
  wear: number;   // old print
  track: number;  // spacing: -1 to 1, and past both ends
  aForm: number;  // 1: a with one storey
  gForm: number;  // 1: g with two storeys
  thick: number;  // serif thickness: 0 to 1, and past both ends
  curve: number;  // serif curve: 0 is square, 1 runs into the stem
  ap: number;     // aperture: 0 is nearly closed, 1 is wide open
  point: number;  // sharp points of A V W M v w: 0 is flat, 1 is sharp and goes past the line
  trapT: number;  // ink traps: 0 is none, 1 is as large as they go
  hair: number;   // 0 to 1: more contrast than the thin joins can take, so they are held apart
  far: number;    // 0 to 1: how far past the black of Weight 100
  wide: number;   // 0 to 1: how far past Width 100
  slim: number;   // 0 to 1: how far below Width 0
  trackW: number; // what very wide and very narrow letters take away from the spacing
  tight: number;  // 0 to 1: the low end of Spacing, where letters may touch
  h: { x: number; a: number; d: number; c: number; w: number }; // x-height, ascenders, descenders, capital height, capital widths: 0 is natural, -1 to 1 are the places 0 and 100 inside; the ends go past them
}

/**
 * What the other files read from the plan of a setting. `letters.ts` works out more, for itself.
 * Another `letters.ts` can take its place when it gives `plan(values)` with these, and `draw(character, plan)`.
 */
export interface Plan extends Values {
  xh: number;     // height of the small letters: always 500, the em changes around it
  cap: number;    // height of the capitals
  asc: number;    // the top of b, and (below zero) the foot of p
  desc: number;
  em: number;     // the em of the font, in parts of 1000
  line: Point;    // how far a line of text reaches up and down
  cN: number;     // the counter of n
  geo: number;    // how near to true circles
  Vo: number;     // thickness of the sides of o
  Vc: number;     // thickness of the strokes of the capitals, upright and level
  Uc: number;
  os: number;     // how far a round letter goes past the line
  sT: number;     // thickness of a serif, and how high its curve goes
  sBy: number;
}

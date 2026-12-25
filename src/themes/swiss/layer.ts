// A layer in words, and the numbers of it for the shader. Lengths are in shorter sides of the picture, the middle is 0, up is more; what
// belongs to a cell is in cells.
import type { Rgb } from '../../engine/types.ts';
import { SIZE } from './shader.ts';

export const FORM = { circle: 0, triangle: 1, square: 2, quarter: 3, corner: 4, half: 5, leaf: 6 } as const;
/** How the cells of a lattice stand: all the same, in circles of four, by turns, by rows, by chance, in steps, in the other circles, by columns. */
export const STAND = { same: 0, circles: 1, turns: 2, rows: 3, chance: 4, steps: 5, others: 6, columns: 7 } as const;
/** What a cell is at one end of a change. */
export interface Cell {
  /** Radius of a circle of this weight; a square of .5 fills its cell. For bands: half the width. */ r?: number;
  turn?: number; /** 0 to 1, a hole in the middle. */ hole?: number; /** Made long upwards; from .5 on the cells of a column join. */ long?: number;
  /** How much the field decides the radius. */ field?: number; /** How much of the accent the chosen cells have. */ tone?: number;
  /** What bass and high notes add, as a share. */ bass?: number; high?: number;
  form?: keyof typeof FORM; stand?: keyof typeof STAND; /** Rings: half the angle of an arc; none: whole. */ arc?: number;
}
export type Order = { line: [number, number] } | { point: [number, number] } | 'chance';
export interface Layer {
  kind?: 'cells' | 'bands' | 'rings'; pitch: number; /** Height of a row. */ tall?: number; /** Every other row stands aside by so much. */ brick?: number;
  angle?: number; x?: number; y?: number; /** Only the cell in the middle. */ alone?: boolean; /** Rows go to the left and to the right by turns; rings go out. */ slide?: number;
  /** Over what is there, or its negative, or together with it. */ how?: 'over' | 'turn' | 'join';
  a: Cell; b?: Cell; /** From a to b, 0 to 1. */ e?: number; /** 0: all cells together. */ spread?: number; order?: Order;
  field?: { kind: 'wave' | 'ramp' | 'ball' | 'out'; x: number; y: number; at: number; long: number; lo: number; hi: number };
  /** Only what is inside of a circle. */ inside?: { r: number; x?: number; y?: number; bass?: number };
  ink: Rgb; accent?: Rgb; /** The share of the cells that can have the accent. */ share?: number; /** Chance of the accent, and of where arcs stand. */ seed?: number;
}
const MODE = { cells: 0, bands: 1, rings: 2 }, HOW = { over: 0, turn: 1, join: 2 }, FIELD = { wave: 1, ramp: 2, ball: 3, out: 4 };
const cell = (o: Float32Array, i: number, c: Cell, seed: number) => o.set([c.r ?? 0, c.turn ?? 0, c.hole ?? 0, c.long ?? 0, c.field ?? 0, c.tone ?? 0, c.bass ?? 0, c.high ?? 0, FORM[c.form ?? 'circle'], STAND[c.stand ?? 'same'], c.arc ?? 9, seed], i * 4);
export function layer(l: Layer): Float32Array {
  const o = new Float32Array(SIZE * 4), f = l.field, q = l.order ?? { line: [1, 0] as [number, number] }, by = q === 'chance' ? [2, 0, 0] : 'line' in q ? [0, ...q.line] : [1, ...q.point], m = l.inside, seed = l.seed ?? 1;
  o.set([MODE[l.kind ?? 'cells'], l.pitch, l.tall ?? 1, l.brick ?? 0, l.angle ?? 0, l.x ?? 0, l.y ?? 0, l.alone ? 1 : 0, l.slide ?? 0, 0, HOW[l.how ?? 'over'], l.e ?? 0, l.spread ?? 0, ...by]);
  if (f) o.set([FIELD[f.kind], f.x, f.y, f.at, f.long, f.lo, f.hi, 0], 16); if (m) o.set([m.r, m.x ?? 0, m.y ?? 0, m.bass ?? 0], 24);
  cell(o, 7, l.a, seed); cell(o, 10, l.b ?? l.a, seed); o.set([...l.ink, seed, ...(l.accent ?? l.ink), l.share ?? 0], 52); return o;
}

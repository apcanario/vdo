// A layer in words, and what the shader needs of it: a few numbers, and a table with how each cell stands at this moment. Lengths are in shorter
// sides of the picture, the middle is 0, up is more; what belongs to a cell is in cells.
import type { Baked, Ctx, Rgb } from '../../engine/types.ts';
import { SIZE } from './shader.ts';

const TAU = Math.PI * 2, FORM = { circle: 0, triangle: 1, square: 2, quarter: 3, corner: 4, half: 5, rhomb: 6 } as const;
/** How far a form reaches from its middle, for a radius of 1. A tile that stands straight reaches as far as its side. */ const REACH = [1, 1.56, 1, 1, 1, 1, 1.02];
type Form = keyof typeof FORM;
/** How the cells of a lattice stand: all the same, in circles of four, by turns, by rows. */
export type Stand = 'same' | 'circles' | 'turns' | 'rows';
/** What a cell is at one end of a change. */
export interface Cell {
  /** Radius of a circle of this weight; a square of .5 fills its cell. For bands: half the width. */ r?: number;
  turn?: number; /** Made long upwards; from .5 on the cells of a column join. */ long?: number;
  /** How much the field decides the radius. */ field?: number; /** How much of the accent the chosen cells have. */ tone?: number;
  /** What bass and high notes add, as a share. */ bass?: number; high?: number;
  form?: Form; stand?: Stand; /** Rings: half the angle of an arc; none: whole. */ arc?: number;
}
export type Order = { line: [number, number] } | { point: [number, number] };
/** `wave` goes along x, y; `rings` goes out from there; `ball` is lit from there, `at` towards the eye. */
interface Field { kind: 'wave' | 'ramp' | 'ball' | 'land' | 'rings'; x: number; y: number; at: number; long: number }
export interface Layer {
  kind?: 'cells' | 'bands' | 'rings'; pitch: number; /** Height of a row. */ tall?: number; /** Every other row stands aside by so much. */ brick?: number;
  angle?: number; x?: number; y?: number; /** Only the cell in the middle. */ alone?: boolean;
  /** Over what is there, or its negative, or together with it. */ how?: 'over' | 'turn' | 'join';
  a: Cell; b?: Cell; /** From a to b, 0 to 1. */ e?: number; /** 0: all cells together. */ spread?: number; order?: Order;
  /** `land`, for a ball: soft patches that go round with it, `long` cells once round; x, y and at move them. */ field?: Field & { lo: number; hi: number; /** Another one, so much of it in place of this. */ and?: Field; much?: number };
  /** Only what is inside of a circle. */ inside?: { r: number; x?: number; y?: number; bass?: number };
  /** A space that is not flat. `lift`: a ball lifts the plane. `ball`: the plane goes round a ball, `r` its radius, `tilt` how far it leans to the eye, `roll` to the side; it stands where `inside` is.
   *  `sheet`: waves. `cone`, for rings: the middles go aside. `corridor`, for rings: to its far end at x, y; `w`, `h` half of its mouth. */
  space?: { kind: 'lift'; x: number; y: number; r: number; much: number } | { kind: 'ball'; r: number; tilt: number; roll?: number } | { kind: 'sheet'; high: number; up: number; along: number; at: number } | { kind: 'cone'; x: number; y: number } | { kind: 'corridor'; w: number; h: number; steps: number; at: number };
  /** Drawn as fine lines, this far apart: a third tone where there are two colours. */ hatch?: number;
  ink: Rgb; accent?: Rgb; /** The share of the cells that can have the accent. */ share?: number; /** Chance of the accent. */ seed?: number; /** Those that have it next, and how far they are on the way: the accent leaves one form and comes to another. */ next?: { share: number; seed: number; k: number }; /** Chance of where arcs stand. */ lot?: number;
  /** In place of a share: the cells of this column (or band) and row, each `every` columns. */ chosen?: { i: number; j?: number; every?: number };
}
const MODE = { cells: 0, bands: 1, rings: 2 }, HOW = { over: 0, turn: 1, join: 2 };
/** Chance for a cell. */
export const hash = (x: number, y: number, s: number) => { let n = Math.imul(Math.imul(x + 4096, 1597334673) ^ Math.imul(y + 4096, -482951495) ^ Math.imul(s, 4099), 1597334673); n ^= n >>> 15; n = Math.imul(n, -2048144777); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
const mod = (a: number, n: number) => ((a % n) + n) % n, ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Quarter turns. */
const stands = (k: Stand, x: number, y: number) => { if (k === 'same') return 0; const a = mod(x, 2), b = mod(y, 2); return k === 'circles' ? (a ? (b ? 0 : 3) : b ? 1 : 2) : k === 'turns' ? mod(x + y, 2) * 2 : b * 2; };

const bend = (s: Layer['space']): number[] => !s ? [0, 0, 0, 0, 0] : s.kind === 'lift' ? [1, s.x, s.y, s.r, s.much] : s.kind === 'ball' ? [2, s.r, s.tilt, s.roll ?? 0, 0] : s.kind === 'sheet' ? [3, s.high, s.up, s.along, s.at] : s.kind === 'cone' ? [4, s.x, s.y, 0, 0] : [5, s.w, s.h, s.steps, s.at];
export function layer(l: Layer, c: Ctx): Baked {
  const kind = l.kind ?? 'cells', a = l.a, b = l.b ?? a, { pitch, tall = 1, brick = 0, angle = 0, x: X = 0, y: Y = 0, spread = 0, e = 0, seed = 1, share = 0, field: f, inside: m } = l, cos = Math.cos(angle), sin = Math.sin(angle), sp = l.space, W = sp?.kind === 'ball' ? sp.r * 3.2 : c.w / 2 + (sp?.kind === 'sheet' ? Math.abs(sp.high) : 0), H = sp?.kind === 'ball' ? sp.r * 1.6 : c.h / 2, cells = kind === 'cells';
  // which cells can be seen
  let i0 = 0, i1 = 0, j0 = 0, j1 = 0; if (sp?.kind === 'corridor') i1 = 1; else if (sp?.kind === 'cone') i1 = Math.ceil(2 / pitch / (1 - Math.hypot(sp.x, sp.y))); else if (!l.alone) { const far = Math.hypot(W + Math.abs(X), H + Math.abs(Y)); if (kind === 'rings') i1 = Math.ceil(far / pitch) + 1; else { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [p, q] of [[-W, -H], [W, -H], [-W, H], [W, H]]) { const u = (p - X) * cos + (q - Y) * sin, v = -(p - X) * sin + (q - Y) * cos; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); } i0 = Math.floor(x0 / pitch) - 2; i1 = Math.ceil(x1 / pitch) + 2; if (cells) { j0 = Math.floor(y0 / pitch / tall) - 1; j1 = Math.ceil(y1 / pitch / tall) + 1; } } }
  const cols = i1 - i0 + 1, rows = j1 - j0 + 1, table = new Float32Array(cols * rows * 8), order = l.order ?? { line: [1, 0] }, line = 'line' in order ? order.line : null, spot = 'point' in order ? order.point : [0, 0], span = line ? Math.abs(line[0]) * W + Math.abs(line[1]) * H + 1e-6 : Math.hypot(W + Math.abs(spot[0]), H + Math.abs(spot[1]));
  const value = (f: Field, i: number, v: number, x: number, y: number): number => {
    if (f.kind === 'wave') return .5 - .5 * Math.cos(TAU * ((x * f.x + y * f.y) / f.long - f.at)); if (f.kind === 'rings') return .5 - .5 * Math.cos(TAU * (Math.hypot(x - f.x, y - f.y) / f.long - f.at)); if (f.kind === 'ramp') return Math.max(0, Math.min(1, (x * f.x + y * f.y) / f.long + f.at));
    if (f.kind === 'land') { const lon = TAU * i / f.long, lat = TAU * (v + Y) / pitch / f.long; return ease(Math.max(0, Math.min(1, .5 + .93 * (.42 * Math.sin(lon + f.x + 1.3 * Math.sin(lat * 1.7 + f.y)) + .36 * Math.sin(2 * lon - f.y + 2.3 * lat) + .3 * Math.sin(3 * lon + f.at - 2.9 * lat + f.x) + .2 * Math.sin(5 * lon + 4 * lat - f.at))))); }
    const p = (x - (m?.x ?? 0)) / f.long, s = (y - (m?.y ?? 0)) / f.long, z = Math.sqrt(Math.max(0, 1 - p * p - s * s)); return 1 - Math.max(0, Math.min(1, (p * f.x + s * f.y + z * f.at) / Math.hypot(f.x, f.y, f.at)));
  };
  const ka = FORM[a.form ?? 'circle'], kb = FORM[b.form ?? 'circle'], fat = (k: number) => (k > 1 && k < 5) || k === 6 ? .5 : 0; let reach = 0, much = fat(ka) + fat(kb) > 0 || !cells;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const u = (i + brick * mod(j, 2)) * pitch, v = j * tall * pitch, x = kind === 'rings' ? u / .9 - .5 : u * cos - v * sin + X, y = kind === 'rings' ? 0 : u * sin + v * cos + Y;
    // when this cell goes: 0 first, 1 last
    const when = line ? (x * line[0] + y * line[1]) / span * .5 + .5 : Math.hypot(x - spot[0], y - spot[1]) / span, k = ease(Math.max(0, Math.min(1, e * (1 + spread) - spread * Math.max(0, Math.min(1, when)))));
    let r = mix(a.r ?? 0, b.r ?? 0, k); const by = mix(a.field ?? 0, b.field ?? 0, k);
    if (f && by > 0) { let q = value(f, i, v, x, y); if (f.and && f.much) q = mix(q, value(f.and, i, v, x, y), f.much); r = mix(r, f.lo + (f.hi - f.lo) * q, by); }
    r *= 1 + mix(a.bass ?? 0, b.bass ?? 0, k) * c.ears.bass + mix(a.high ?? 0, b.high ?? 0, k) * c.ears.high * hash(i, j, 5); if (kind === 'rings' && i === 0 && (a.arc ?? 9) < 3) r *= (b.arc ?? 9) < 3 ? 0 : k;
    let turn = mix(a.turn ?? 0, b.turn ?? 0, k); if (kind === 'rings') turn = turn * (mod(i, 2) * 2 - 1) + hash(i, 0, l.lot ?? seed) * TAU; else if (a.stand || b.stand) { const s = stands(a.stand ?? 'same', i, j), z = stands(b.stand ?? 'same', i, j); turn += mix(s, s + mod(z - s + 1.5, 4) - 1.5, k) * TAU / 4; }
    const long = mix(a.long ?? 0, b.long ?? 0, k) * tall, of = l.chosen, picked = of ? (of.every ? mod(i, of.every) === of.i : i === of.i) && (of.j === undefined || j === of.j) : share > 0 && hash(i, j, seed) < share, g = l.next, t = (g ? mix(+picked, +(hash(i, j, g.seed) < g.share), g.k) : +picked) * mix(a.tone ?? 0, b.tone ?? 0, k), tone = t > .5 ? 1 : 0, o = ((j - j0) * cols + i - i0) * 8; if (long > 0 || tone > 0) much = true;
    // one form has one colour: to change it, the form goes to nothing and comes again
    if (t > 0) r *= Math.min(1, Math.abs(2 * t - 1) * 1.02);
   
    table[o] = r; table[o + 1] = cells ? Math.cos(turn) : mod(turn, TAU); table[o + 2] = Math.sin(turn); table[o + 3] = k; table[o + 4] = tone; table[o + 5] = kind === 'rings' ? mix(a.arc ?? 9, b.arc ?? 9, k) : long; table[o + 6] = sp?.kind === 'corridor' ? mix(a.tone ?? 0, b.tone ?? 0, k) : mix(fat(ka), fat(kb), k); const lean = fat(ka) + fat(kb) > 0 ? Math.abs(Math.cos(turn)) + Math.abs(Math.sin(turn)) : 1; reach = Math.max(reach, r * mix(REACH[ka], REACH[kb], k) * lean + long);
  }
  const d = new Float32Array(SIZE * 4); d.set([MODE[kind], pitch, tall, brick, cos, sin, X, Y, i0, j0, cols, rows, 0, HOW[l.how ?? 'over'], ka + kb * 8 + (much ? 64 : 0), reach > .501 ? reach + .02 : 0, m ? m.r * (1 + (m.bass ?? 0) * c.ears.bass) : 0, m?.x ?? 0, m?.y ?? 0, 0, ...l.ink, l.hatch ?? 0, ...(l.accent ?? l.ink), ...bend(l.space)]);
  return { numbers: d, row: 12, cols, rows, table };
}

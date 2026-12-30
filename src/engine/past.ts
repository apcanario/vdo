// What stands behind a picture. A theme of light draws over its last picture, so a picture depends on those before it. To stay a pure thing it
// depends on a fixed number of them, at fixed steps of time: a picture carries the numbers of its last steps with it, and whoever draws it can
// begin with nothing and draws the same. A glass that has the step before only draws the new one: that is quicker, and no other picture.
import type { Theme, Trail, Run } from './types.ts';
import type { Piece, Place, Walk } from './walk.ts';

/** Seconds of a step, and the most steps that are looked back. */
export const STEP = 1 / 30, MOST = 84;
/** `t`: the clock of the film then. */
export interface Mark { piece: Piece; u: number; t: number; run?: Run }
/** The marks as plain data, for Keep: the pieces, how many marks each has, and where each mark stands. */
export interface Behind { row: Piece[]; of: number[]; u: number[]; t?: number[]; part: number }
/** Where the film stood so many beats ago, when nobody knows it: the scene has gone round before, and what comes in has stood in its state. */
export function before(theme: Theme, p: Piece, at: number, back: number, clock = 0): Mark {
  const t = at - back; if (t >= 0) return { piece: p, u: t / p.beats, t: clock }; if (p.kind === 'in') return { piece: p, u: 0, t: clock };
  const beats = theme.scenes[p.visit.scene].beats, u = t / beats; return { piece: { kind: 'loop', visit: p.visit, beats }, u: u - Math.floor(u), t: clock };
}
/** Neighbours that are equal are one piece, also when they are two objects: those before the beginning are made one for each mark (`before`), and so were they stored once. */
export function join(row: Piece[], of: number[]): Pick<Behind, 'row' | 'of'> {
  const l: Piece[] = [], n: number[] = []; row.forEach((p, i) => { const q = l.at(-1); if (q && (q === p || JSON.stringify(q) === JSON.stringify(p))) n[n.length - 1] += of[i]; else { l.push(p); n.push(of[i]); } }); return { row: l, of: n };
}
let films = 0; const neat = (m: Mark): Mark => ({ piece: m.piece, u: Math.round(m.u * 1e6) / 1e6, t: Math.round(m.t * 1e4) / 1e4 });
export class Past {
  private film = ++films; private step = 0; private marks: Mark[] = []; private rows: Float32Array[] = []; private part = 0; private draw: (m: Mark, ahead: number) => Float32Array;
  /** `long`: seconds of a beat. `draw`: the numbers of a moment, with the values of now; `ahead`: seconds from where the film stood when it was asked to go on (`go`) to that moment, less than 0 for those that are over. */
  constructor(theme: Theme, from: Place, long: number, draw: (m: Mark, ahead: number) => Float32Array) {
    this.draw = draw; const b = from.past; if (b) { let i = 0; b.row.forEach((piece, k) => { for (let n = 0; n < b.of[k]; n++) this.marks.push({ piece, u: b.u[i], t: b.t?.[i] ?? from.t ?? 0 }), i++; }); this.part = b.part; }
    else for (let k = MOST - 1; k >= 0; k--) this.marks.push(neat(before(theme, from.row[0], from.at, k * STEP / long, (from.t ?? 0) - k * STEP)));
  }
  /** The last moments again with the values of now: for a film that stands. */ again() { this.rows = []; this.film = ++films; }
  get behind(): Behind { return { ...join(this.marks.map(m => m.piece), this.marks.map(() => 1)), u: this.marks.map(m => m.u), t: this.marks.map(m => m.t), part: this.part }; }
  /** Time goes on for walk and past together. `each`: called before each step is drawn, with the seconds since the last call. */
  go(walk: Walk, seconds: number, long: number, step = STEP, each?: (left: number) => void) {
    let left = seconds; this.fill(); for (;;) { const need = (1 - this.part) * step; if (left < need - 1e-7) { walk.go(left / long); this.part += left / step; return; } walk.go(need / long); left = Math.max(0, left - need); this.part = 0; each?.(left); this.add({ piece: walk.piece, u: walk.u, t: walk.t }, seconds - left); }
  }
  private fill() { if (this.rows.length < this.marks.length) this.rows = this.marks.map((m, i, l) => this.draw(m, -(l.length - 1 - i + this.part) * STEP)); }
  private add(m: Mark, ahead: number) { const n = neat(m); this.marks.push(n); this.rows.push(this.draw(n, ahead)); if (this.marks.length > MOST) { this.marks.shift(); this.rows.shift(); } this.step++; }
  trail(): Trail { this.fill(); const l = this.rows, n = l[0].length, list = new Float32Array(n * l.length); l.forEach((r, i) => list.set(r, i * n)); return { film: this.film, step: this.step, part: this.part, count: l.length, list }; }
}

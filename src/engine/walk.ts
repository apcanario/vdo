// The walk: which scene comes when, through which state, in which colours. It is a row of pieces, each a scene that loops, or a door on the way
// out or in. With the same seed and the same settings the row is the same, however large the steps of time are.
import { chance, pick } from './chance.ts';
import type { Door, Scene, Theme } from './types.ts';

/** Ground, form, accent. Each is a slot: 3 for each palette, counted from the one that is chosen, and the place in it. */
export type Inks = [number, number, number];
export interface Visit { scene: number; inks: Inks; v: number[] }
export interface Piece { kind: 'loop' | 'out' | 'in'; visit: Visit; beats: number; door?: Door }
export interface Rules {
  seed: number; /** 0 holds, 100 changes at each phrase. */ evolve: number;
  /** The scenes that may come, by their place. */ pool: number[]; /** 2 or 3 colours. */ colours: number; /** The place of the chosen palette, and if the walk may go to others. */ palette: number; wander: boolean;
}
/** Where a walk stands, as plain data: this piece and those that are fixed after it. A walk can begin there again. */
export interface Place { row: Piece[]; at: number; step: number; round: number }
export const DOOR = 4;
const FULL: Door[] = ['cover', 'clear'], same = (a: Inks, b: Inks) => a[0] === b[0] && a[1] === b[1];
/** How often a loop is played before the walk goes on. */
export function rounds(evolve: number, k: number): number { if (evolve <= 0) return Infinity; if (evolve >= 100) return 1; const q = (100 - evolve) / 100; return 1 + Math.floor(q * q * 11 + q * 1.2 + k * q); }
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
/** How far two colours stand apart, 1 to 21. */
export const apart = (a: string, b: string) => { const x = light(a) + .05, y = light(b) + .05; return x > y ? x / y : y / x; };
/** The colour of a slot. */
export const colour = (theme: Theme, palette: number, slot: number): string => theme.palettes[(palette + Math.floor(slot / 3)) % theme.palettes.length].colours[slot % 3];
/** Two colours that a form and its ground may have. */
const FAR = 2.4;

export interface Link { out: Door; in: Door; inks: Inks }
/** Each way from one visit into a scene, with the colours that it can have there. In a full screen one colour is seen: the others come from `next`, a palette. */
export function links(from: Visit, a: Scene, b: Scene, r: Pick<Rules, 'colours' | 'palette'>, theme: Theme, next = 0): Link[] {
  const l: Link[] = [], [g, f] = from.inks, hex = (s: number) => colour(theme, r.palette, s), far = (x: number, y: number) => apart(hex(x), hex(y));
  for (const d of ['one', 'dots', 'lines'] as const) if (a.doors[d] && b.doors[d]) l.push({ out: d, in: d, inks: from.inks });
  for (const out of FULL) if (a.doors[out]) { const c = out === 'cover' ? f : g; for (const into of FULL) if (b.doors[into]) for (let i = 0; i < r.colours; i++) {
    const o = next * 3 + i; if (hex(o) === hex(c) || far(o, c) < FAR) continue; const ground = into === 'clear' ? c : o, rest = [0, 1, 2].slice(0, r.colours).map(k => next * 3 + k).filter(k => hex(k) !== hex(o) && hex(k) !== hex(c) && far(k, ground) > 1.35);
    l.push({ out, in: into, inks: [ground, into === 'clear' ? o : c, rest[0] ?? (into === 'clear' ? o : c)] });
  } }
  return l;
}

export class Walk {
  piece: Piece; /** Beats since the piece began. */ at = 0; /** How many visits before this one. */ step = 0; /** Loops of this visit that are done. */ round = 0; /** Beats since the start. */ total = 0;
  /** A film that closes: from so many beats on it goes home, to its first visit. */ home: { after: number; visit: Visit } | null = null;
  private theme: Theme; private rules: () => Rules; private queue: Piece[] = []; private last: number[] = []; private want: { scene?: number; visit?: Visit } | null = null; private rate = 1; private through: Door | '' = '';
  constructor(theme: Theme, rules: () => Rules, from: Visit | Place) { this.theme = theme; this.rules = rules; if ('row' in from) { this.piece = from.row[0]; this.queue = from.row.slice(1); this.at = from.at; this.step = from.step; this.round = from.round; } else this.piece = this.loop(from); }
  get place(): Place { return { row: [this.piece, ...this.queue], at: this.at, step: this.step, round: this.round }; }
  private luck(seed: number, step: number) { return [0, 1, 2, 3].map(i => chance(seed, step, 7 + i)); }
  private loop(visit: Visit): Piece { return { kind: 'loop', visit, beats: this.theme.scenes[visit.scene].beats }; }
  /** The scene that is on, or that comes in. */
  get scene() { return this.piece.visit.scene; }
  get u() { return Math.min(1, this.at / this.piece.beats); }
  /** Something has been asked for and is not there yet. */ get waits() { return !!this.want; }

  /** On to another scene. It never cuts: the loop runs out fast, until a beat about `soon` beats from now, and then goes through a door. */
  next(want: { scene?: number; visit?: Visit } = {}, soon = 2) {
    if (want.scene !== undefined && want.scene === (this.queue.at(-1) ?? this.piece).visit.scene) { this.want = null; return; }
    this.want = want; if (this.piece.kind !== 'loop' || this.at === 0) return; const left = this.piece.beats - this.at, to = Math.max(1, Math.min(left, soon)); this.rate = left / to;
  }
  /** Time goes on, in beats. */
  go(beats: number) {
    let left = beats; for (let n = 0; n < 1e5; n++) {
      if (this.at === 0 && this.piece.kind === 'loop' && this.leaves()) { this.leave(); continue; }
      const need = (this.piece.beats - this.at) / this.rate; if (left < need - 1e-9) { this.at += left * this.rate; this.total += left; return; } left = Math.max(0, left - need); this.total += need; this.done();
      if (left <= 0 && !(this.at === 0 && this.piece.kind === 'loop' && this.leaves())) return;
    }
  }
  private leaves() { if (this.home && !this.want && this.step === 0 && this.total >= this.home.after - 1e-6) return false; if (this.home && !this.want && this.step > 0 && this.round > 0 && this.total >= this.home.after - 1e-6) this.want = { visit: this.home.visit }; return !!this.want || this.round >= rounds(this.rules().evolve, this.piece.visit.v[3]); }
  private done() { this.at = 0; this.rate = 1; if (this.piece.kind === 'loop') { this.round++; return; } this.piece = this.queue.shift()!; }
  private leave() {
    const r = this.rules(), from = this.piece.visit, S = this.theme.scenes, a = S[from.scene], step = ++this.step, k = (i: number) => chance(r.seed, step, i), goal = this.want?.visit, scene = goal?.scene ?? this.want?.scene ?? this.choose(r, from.scene, k(1)), b = S[scene];
    const next = r.wander && k(5) < .6 ? Math.floor(k(6) * this.theme.palettes.length) : 0; let ways = links(from, a, b, r, this.theme, goal ? 0 : next); if (!ways.length) ways = links(from, a, b, r, this.theme); if (goal) { const q = ways.filter(w => same(w.inks, goal.inks)); if (q.length) ways = q; }
    // the same state twice in a row is dull; and paper is the ground more often than not
    const other = ways.filter(w => w.out !== this.through), rank = (w: Link) => (FULL.includes(w.out) ? .55 : 1.5) * (w.inks[0] % 3 === 0 ? 1.5 : 1) * (w.out === 'cover' ? 1.5 : 1) * (w.in === 'cover' ? .7 : 1); if (other.length && !goal) ways = other;
    let at = k(2) * ways.reduce((n, w) => n + rank(w), 0), way = ways[0]; for (const w of ways) { way = w; at -= rank(w); if (at < 0) break; }
    const visit: Visit = goal ?? { scene, inks: way.inks, v: this.luck(r.seed, step) }; this.want = null; this.last = [from.scene, ...this.last].slice(0, 2); this.round = 0; this.through = way.out; this.queue = [];
    const add = (p: Piece) => { if (S[p.visit.scene].home !== p.door) this.queue.push(p); }; add({ kind: 'out', visit: from, beats: DOOR, door: way.out }); add({ kind: 'in', visit, beats: DOOR, door: way.in }); this.queue.push(this.loop(visit)); this.piece = this.queue.shift()!; this.at = 0;
  }
  private choose(r: Rules, now: number, k: number) { const all = r.pool.filter(i => i !== now), l = all.filter(i => !this.last.includes(i)); return pick(l.length ? l : all.length ? all : [now], k); }
}
/** The colours at the start: paper, and ink or accent on it. */
export const first = (r: Rules): Inks => [0, 1, r.colours > 2 ? 2 : 1];

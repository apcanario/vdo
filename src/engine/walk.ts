// The walk: which scene comes when, through which state, in which colours. It is a row of pieces, each a scene that loops, or a door on the way
// out or in. With the same seed and the same settings the row is the same, however large the steps of time are.
import { chance, pick } from './chance.ts';
import { lightOf, rgbOf } from './paint.ts';
import type { Behind } from './past.ts';
import type { Door, Scene, Theme } from './types.ts';

/** Ground, form, accent. Each is a slot: 3 for each palette, counted from the one that is chosen, and the place in it. */
export type Inks = [number, number, number];
export interface Visit { scene: number; inks: Inks; v: number[] }
export interface Piece { kind: 'loop' | 'out' | 'in'; visit: Visit; beats: number; door?: Door; /** For a theme of light: the colours of the state that it comes from. They go over into its own on the way. */ was?: Inks; /** It came in and has turned round: it goes back over the beats that it came. */ back?: number; /** It leaves its loop here, in beats, and not at its home. */ since?: number }
export interface Rules {
  seed: number; /** 0 holds, 100 changes at each phrase. */ evolve: number;
  /** The scenes that may come, by their place. */ pool: number[]; /** 2 or 3 colours. */ colours: number; /** Seconds of a beat: a door is never faster than the eye. */ long: number;
  /** The place of the chosen palette, and if the walk may go to others. */ palette: number; wander: boolean; /** The ground stays the ground: a person has picked it. Else a form may become it. */ firm?: boolean;
}
/** Where a walk stands, as plain data: this piece and those that are fixed after it. A walk can begin there again. */
export interface Place { row: Piece[]; at: number; step: number; round: number; /** Seconds of the film until here, for the effects that lie over it. */ time?: number; /** For a theme of light: what stands behind the picture. */ past?: Behind }
/** Beats of a door: the more the film evolves, the shorter. */
export const door = (evolve: number) => evolve >= 95 ? 2 : evolve >= 75 ? 3 : 4;
/** Seconds of a door, at least, and of one that a person has asked for. */
const LEAST = 1.35, SOON = 1.3;
/** Seconds from one turn that a person asks for to the next. */
const CALM = 1.2;
interface Want { scene?: number; visit?: Visit }
const FULL: Door[] = ['cover', 'clear'], same = (a: Inks, b: Inks) => a[0] === b[0] && a[1] === b[1];
/** How often a loop is played before the walk goes on. */
export function rounds(evolve: number, k: number): number { if (evolve <= 0) return Infinity; if (evolve >= 100) return 1; const q = (100 - evolve) / 100; return 1 + Math.floor(q * q * 11 + q * 1.2 + k * q); }
const lights = new Map<string, number>(), light = (hex: string) => { let l = lights.get(hex); if (l === undefined) lights.set(hex, l = lightOf(rgbOf(hex)) + .05); return l; };
/** How far two colours stand apart, 1 to 21. */
export const apart = (a: string, b: string) => { const x = light(a), y = light(b); return x > y ? x / y : y / x; };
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
  private theme: Theme; private rules: () => Rules; private queue: Piece[] = []; private last: number[] = []; private want: Want | null = null; private later: { want: Want; soon: () => number } | null = null; private turned = -1e9; private rate = 1; private through: Door | '' = '';
  constructor(theme: Theme, rules: () => Rules, from: Visit | Place) { this.theme = theme; this.rules = rules; if ('row' in from) { this.piece = from.row[0]; this.queue = from.row.slice(1); this.at = from.at; this.step = from.step; this.round = from.round; } else this.piece = this.loop(from); }
  get place(): Place { return { row: [this.piece, ...this.queue], at: this.at, step: this.step, round: this.round }; }
  private luck(seed: number, step: number) { return [0, 1, 2, 3].map(i => chance(seed, step, 7 + i)); }
  private loop(visit: Visit): Piece { return { kind: 'loop', visit, beats: this.theme.scenes[visit.scene].beats }; }
  /** The scene that is on, or that comes in. */
  get scene() { return this.piece.visit.scene; }
  get u() { return Math.min(1, this.at / this.piece.beats); }
  /** Something has been asked for and is not there yet. */ get waits() { return !!this.want || !!this.later; }

  private get quick() { return Math.max(1, Math.ceil(SOON / this.rules().long)); }
  /** How far it is to the home of this loop, forwards or back, 0 to .5. */
  get way() { return this.piece.kind === 'loop' ? Math.min(this.u, 1 - this.u) : 0; }
  /** One colour on the ground, or two: the scenes stay, what they have of the third colour goes or comes. */
  repaint(colours: number) {
    const fold = ([g, f, a]: Inks): Inks => { const n = g - g % 3, two = (x: number, not: number) => x % 3 < 2 ? x : n + (not % 3 === 1 ? 0 : 1); if (colours > 2) { const free = [0, 1, 2].map(i => n + i).find(i => i !== g && i !== f); return [g, f, free ?? a]; } const G = two(g, f), F = two(f, G); return [G, F === G ? n + (G % 3 === 1 ? 0 : 1) : F, F === G ? n + (G % 3 === 1 ? 0 : 1) : F]; }, done = new Map<Visit, Visit>(), one = (p: Piece): Piece => { let v = done.get(p.visit); if (!v) done.set(p.visit, v = { ...p.visit, inks: fold(p.visit.inks) }); return { ...p, visit: v, ...(p.was ? { was: fold(p.was) } : {}) }; };
    this.piece = one(this.piece); this.queue = this.queue.map(one);
  }
  /** The ground goes back to its place, where a form had taken it. */
  settle() { const down = ([g, f, a]: Inks): Inks => { const n = g - g % 3; return [n, f === n ? g : f, a === n ? g : a]; }, done = new Map<Visit, Visit>(), one = (p: Piece): Piece => { let v = done.get(p.visit); if (!v) done.set(p.visit, v = { ...p.visit, inks: down(p.visit.inks) }); return { ...p, visit: v, ...(p.was ? { was: down(p.was) } : {}) }; }; this.piece = one(this.piece); this.queue = this.queue.map(one); }
  /** The scene that it goes to. */
  get goal() { return this.later?.want.visit?.scene ?? this.later?.want.scene ?? this.want?.visit?.scene ?? this.want?.scene ?? (this.queue.at(-1) ?? this.piece).visit.scene; }

  /** On to another scene. It never cuts: a loop runs home fast, forwards or back, in `soon` beats, and goes through a door. A door on the way out leads to the new scene; one on the way in turns round. */
  next(want: Want = {}, soon: () => number = () => 1) {
    // taps faster than this do not make the film shake: the last one counts, a moment later
    if (this.total - this.turned < CALM / this.rules().long) { this.later = { want, soon }; return; } this.turned = this.total; this.later = null; const p = this.piece; if (want.scene !== undefined && p.kind !== 'out' && want.scene === p.visit.scene) { this.want = null; return; } this.want = want;
    if (p.kind === 'loop' && this.theme.free && !want.visit) { const since = this.at; this.leave(); if (this.piece.kind === 'out') this.piece = { ...this.piece, since }; return; }
    if (p.kind === 'loop') { if (this.at > 0) { const left = this.u < .5 ? -this.at : p.beats - this.at; this.rate = left / soon(); } return; }
    if (p.kind === 'in' && !want.visit) { const beats = this.quick; this.piece = { ...p, kind: 'out', beats, ...(this.theme.light ? {} : { back: p.beats }) }; this.at = (1 - this.at / p.beats) * beats; this.queue = []; this.round = 0; } else this.rate = Math.max(this.rate, p.beats / this.quick);
  }
  /** Takes back what has been asked for, when this visit is still on and has not begun to leave: then it stays. */
  stay(visit: Visit): boolean { const p = this.piece; if (p.kind !== 'loop' || JSON.stringify(p.visit) !== JSON.stringify(visit)) return false; this.want = this.later = null; return true; }
  /** Time goes on, in beats. */
  go(beats: number) {
    if (this.later && this.total - this.turned >= CALM / this.rules().long) this.next(this.later.want, this.later.soon);
    let left = beats; for (let n = 0; n < 1e5; n++) {
      if (this.at === 0 && this.piece.kind === 'loop' && this.leaves()) { this.leave(); continue; }
      const need = (this.rate < 0 ? -this.at : this.piece.beats - this.at) / this.rate; if (left < need - 1e-9) { this.at += left * this.rate; this.total += left; return; } left = Math.max(0, left - need); this.total += need; this.done();
      if (left <= 0 && !(this.at === 0 && this.piece.kind === 'loop' && this.leaves())) return;
    }
  }
  private leaves() { if (this.home && !this.want && this.step === 0 && this.total >= this.home.after - 1e-6) return false; if (this.home && !this.want && this.step > 0 && this.round > 0 && this.total >= this.home.after - 1e-6) this.want = { visit: this.home.visit }; return !!this.want || this.round >= rounds(this.rules().evolve, this.piece.visit.v[3]); }
  private done() {
    const p = this.piece; this.at = 0; this.rate = 1; if (p.kind === 'loop') { this.round++; return; } if (p.kind === 'out' && (this.want || !this.queue.length)) this.leave(p.door);
    else this.piece = this.queue.shift()!;
  }
  /** Out of the scene of now, or on from the state that it stands in. */
  private leave(stands?: Door) {
    const r = this.rules(), from = this.piece.visit, S = this.theme.scenes, a = S[from.scene], step = ++this.step, k = (i: number) => chance(r.seed, step, i), asked = this.want, goal = asked?.visit, beats = asked && goal !== this.home?.visit ? this.quick : Math.max(door(r.evolve), Math.ceil(LEAST / r.long)), next = r.wander && k(5) < .6 ? Math.floor(k(6) * this.theme.palettes.length) : 0;
    const into = (i: number, palette = goal ? 0 : next) => { const l = links(from, a, S[i], r, this.theme, palette).filter(w => !stands || w.out === stands), firm = r.firm ? l.filter(w => w.inks[0] % 3 === 0) : l; return firm.length ? firm : l; }, scene = goal?.scene ?? asked?.scene ?? this.choose(r, from.scene, k(1), k(7), i => into(i, 0));
    let ways = into(scene); if (!ways.length) ways = into(scene, 0); if (goal && !this.theme.light) { const q = ways.filter(w => same(w.inks, goal.inks)); if (q.length) ways = q; else if (stands) ways = []; }
    // the state has no way to it: what was meant to come comes, or the old scene again, and then it goes on
    if (!ways.length) { this.step--; if (!this.queue.length) this.queue = [{ kind: 'in', visit: from, beats: this.quick, door: stands }, this.loop(from)]; this.piece = this.queue.shift()!; return; }
    // a form that becomes another one is better than an empty screen; the same state twice in a row is dull; and paper is the ground more often than not
    const rank = (w: Link) => (FULL.includes(w.out) ? .06 : 1) * (w.out === this.through ? .3 : 1) * (w.inks[0] % 3 === 0 ? 1.5 : 1) * (w.out === 'cover' ? 2 : 1) * (w.in === 'cover' ? .7 : 1);
    let at = k(2) * ways.reduce((n, w) => n + rank(w), 0), way = ways[0]; for (const w of ways) { way = w; at -= rank(w); if (at < 0) break; }
    // light on black can go over into any other colour, so there every change may bring some
    const light = this.theme.light, glide = light && r.wander && k(8) < .75 ? way.inks.map(i => Math.floor(k(9) * this.theme.palettes.length) * 3 + i % 3) as Inks : way.inks;
    const visit: Visit = goal ?? { scene, inks: glide, v: this.luck(r.seed, step) }; this.want = null; this.last = [from.scene, ...this.last].slice(0, 3); this.round = 0; this.through = way.out; this.queue = [];
    const add = (p: Piece) => { if (S[p.visit.scene].home !== p.door) this.queue.push(p); }; if (!stands) add({ kind: 'out', visit: from, beats, door: way.out }); add({ kind: 'in', visit, beats, door: way.in, ...(light && visit.inks.join() !== from.inks.join() ? { was: from.inks } : {}) }); this.queue.push(this.loop(visit)); this.piece = this.queue.shift()!; this.at = 0;
  }
  /** Not one of the last, and most of the time one that this scene can become without an empty screen. */
  private choose(r: Rules, now: number, k: number, form: number, into: (i: number) => Link[]) {
    const all = r.pool.filter(i => i !== now && into(i).length), fresh = all.filter(i => !this.last.includes(i)), l = fresh.length ? fresh : all, close = l.filter(i => into(i).some(w => !FULL.includes(w.out))), other = close.filter(i => into(i).some(w => !FULL.includes(w.out) && w.out !== this.through)), near = other.length ? other : close; if (form < .92 && near.length) return pick(near, k); if (l.length) return pick(l, k);
    const any = this.theme.scenes.map((_, i) => i).filter(i => i !== now && into(i).length); return any.length && !r.pool.some(i => i !== now) ? now : any.length ? pick(any, k) : now;
  }
}
/** The colours at the start: paper, and ink or accent on it. */
export const first = (r: Rules): Inks => [0, 1, r.colours > 2 ? 2 : 1];

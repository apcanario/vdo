// The walk: which scene comes when, through which state, in which colours. It is a row of pieces, each a scene that loops, or a door on the way
// out or in. With the same seed and the same settings the row is the same, however large the steps of time are.
import { chance, pick } from './chance.ts';
import { lightOf, rgbOf } from './paint.ts';
import type { Behind } from './past.ts';
import type { Door, Run, Scene, Theme } from './types.ts';

/** Ground, form, accent. Each is a slot: 3 for each palette, counted from the one that is chosen, and the place in it. */
export type Inks = [number, number, number];
export interface Visit { scene: number; inks: Inks; v: number[]; /** The age of the scene less the clock of the film, in seconds. */ shift?: number }
/** How old a scene is at a time of the film. */
export const lifeOf = (v: Visit, t: number) => t + (v.shift ?? 0);
export interface Piece { kind: 'loop' | 'out' | 'in'; visit: Visit; beats: number; door?: Door; /** For a theme of light: the colours of the state that it comes from. They go over into its own on the way. */ was?: Inks; /** It came in and has turned round: it goes back over the beats that it came. */ back?: number; /** Which round of the loop it is; the clock of the film when it began, and for a door the clock when it stands at the home of its scene. */ turn?: number; clock?: number; /** It leaves its loop here, in beats, and not at its home. */ since?: number; /** A person has asked for it. */ brisk?: boolean }
export interface Rules {
  seed: number; /** How long a scene stays (`stays`). */ evolve: number;
  /** The scenes that may come, by their place. */ pool: number[]; /** 2 or 3 colours. */ colours: number; /** Seconds of a beat: a door is never faster than the eye. */ long: number;
  /** The place of the chosen palette, and if the walk may go to others. */ palette: number; wander: boolean; /** The ground stays the ground: a person has picked it. Else a form may become it. */ firm?: boolean; /** Play: beats of a door that a person has asked for, in place of the calm ones. */ quick?: number;
}
/** Where a walk stands, as plain data: this piece and those that are fixed after it. A walk can begin there again. */
export interface Place { row: Piece[]; at: number; step: number; round: number; /** The clock of the film, and how many seconds of the watch this scene is there. */ t?: number; stood?: number; /** Seconds of the film until here, for the effects that lie over it. */ time?: number; /** For a theme of light: what stands behind the picture. */ past?: Behind }
/** Beats of a door. A change is two doors: four bars, and three when the film evolves fast. */
export const door = (evolve: number) => evolve >= 75 ? 6 : 8;
/** Beats of a door that a person has asked for, and seconds of one, at least. */
const ASKED = 4, LEAST = 2, SOON = 1.7;
/** Seconds from one turn that a person asks for to the next. */
const CALM = 1.5;
interface Want { scene?: number; visit?: Visit }
const FULL: Door[] = ['cover', 'clear'], same = (a: Inks, b: Inks) => a[0] === b[0] && a[1] === b[1];
/** Seconds that a scene stays: 0 for good, 50 about four and a half minutes, 100 about 25 seconds. k: chance, a tenth more or less. */
export const stays = (evolve: number, k: number): number => evolve <= 0 ? Infinity : 270 * (evolve > 50 ? (25 / 270) ** ((evolve - 50) / 50) : 4 ** ((50 - evolve) / 25)) * (.9 + .2 * k);
/** Seconds of a life in a beat. A fast film lives faster, but not as much faster as it beats; and one that evolves fast shows more of a scene in the short time. */
const PACE = .65, pace = (r: Pick<Rules, 'long' | 'evolve'>) => Math.sqrt(PACE * r.long) * (1 + .5 * Math.max(0, r.evolve - 50) / 50);
/** Seconds in which the beginning of a closed film comes through its end, for a scene that goes only forward. */ const OVER = 2.5;
const neat = (t: number) => Math.round(t * 1e3) / 1e3;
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
  /** A film that closes: from so many beats on it goes home, to its first visit. */ home: { after: number; visit: Visit; /** Its length, when that is known, and where its clock begins: the clock goes on, turns round, and is there again. */ whole?: number; t?: number; /** The round that is on when it begins: it ends in the same one. */ first?: Piece } | null = null;
  /** Play: the moment, in beats since the start, at which the scene that was asked for has to stand. Until then each piece goes as fast as that needs. */ by: number | null = null;
  /** The clock of the film, in seconds of a life. */ t = 0; /** Seconds of the watch since this scene began to come. */ stood = 0;
  private theme: Theme; private rules: () => Rules; private queue: Piece[] = []; private last: number[] = []; private want: Want | null = null; private later: { want: Want; soon: () => number } | null = null; private turned = -1e9; private rate = 1; private through: Door | '' = '';
  constructor(theme: Theme, rules: () => Rules, from: Visit | Place) { this.theme = theme; this.rules = rules; if ('row' in from) { this.piece = from.row[0]; this.queue = from.row.slice(1); this.at = from.at; this.step = from.step; this.round = from.round; this.t = from.t ?? 0; this.stood = from.stood ?? 0; } else this.piece = this.begun(this.loop(from)); }
  get place(): Place { return { row: [this.piece, ...this.queue], at: this.at, step: this.step, round: this.round, t: this.t, stood: this.stood }; }
  /** All that it knows, as plain data: a second walk with it goes the same way, step by step. (`place` is where it stands, for a film that begins there.) */
  save() { return { place: this.place, total: this.total, last: this.last, want: this.want ?? this.later?.want ?? null, turned: this.turned, rate: this.rate, through: this.through }; }
  load(s: ReturnType<Walk['save']>) { this.total = s.total; this.last = s.last; this.want = s.want; this.later = null; this.turned = s.turned; this.rate = s.rate; this.through = s.through; }
  /** The same walk a second time, from where it stands. A piece never changes, so both can hold it. */
  fork(): Walk { const w: Walk = Object.assign(Object.create(Walk.prototype), this); w.queue = [...this.queue]; w.last = [...this.last]; return w; }
  private luck(seed: number, step: number) { return [0, 1, 2, 3].map(i => chance(seed, step, 7 + i)); }
  private loop(visit: Visit): Piece { return { kind: 'loop', visit, beats: this.theme.scenes[visit.scene].beats }; }
  /** A round of a loop as it begins: it knows its number and the time. */
  private begun(p: Piece): Piece { const h = this.home; if (h?.whole && h.first && p.kind === 'loop' && p.visit === h.visit && this.total + p.beats > h.whole + 1e-6) return { ...p, turn: h.first.turn, clock: h.first.clock }; return p.kind === 'loop' ? { ...p, turn: this.round, clock: neat(this.t) } : { ...p, clock: neat(this.t + (p.kind === 'in' ? p.beats * pace(this.rules()) : 0)) }; }
  /** So many beats have gone by. */
  private pass(beats: number) { const r = this.rules(), h = this.home; this.total += beats; this.stood += beats * r.long; if (h?.whole) this.t = Math.abs(this.total - h.whole) < 1e-6 ? h.t! : h.t! + h.whole * pace(r) / Math.PI * (.5 - .5 * Math.cos(Math.PI * 2 * this.total / h.whole)); else this.t += beats * pace(r); }
  /** When a visit was made: the clock and the beats. */ private born = new WeakMap<Visit, { t: number; at: number }>();
  /** In a film that closes: the age of the scene of now if time only went forward. Its first scene goes on until the end, and over the last moments what was before the beginning comes through it; one that has been away comes back at that age already. */
  get run(): Run | undefined {
    const h = this.home; if (!h?.whole) return undefined; const r = this.rules(), p = this.piece, home = p.visit === h.visit, one = pace(r), age = (at: number) => neat((home ? lifeOf(p.visit, h.t!) : lifeOf(p.visit, this.t)) + at * one); if (!home) { const b = this.born.get(p.visit); return { t: b ? neat(lifeOf(p.visit, b.t) + (this.total - b.at) * one) : age(0) }; }
    if (this.step > 0 && p.kind !== 'out') return { t: age(this.total - h.whole) }; const over = Math.min(h.whole * .3, OVER / r.long), k = Math.max(0, Math.min(1, (this.total - h.whole) / over + 1)); return k > 0 ? { t: age(this.total), t2: age(this.total - h.whole), k: k > 1 - 1e-9 ? 1 : k * k * (3 - 2 * k) } : { t: age(this.total) };
  }
  /** The scene that is on, or that comes in. */
  get scene() { return this.piece.visit.scene; }
  get u() { return Math.min(1, this.at / this.piece.beats); }
  /** Something has been asked for and is not there yet. */ get waits() { return !!this.want || !!this.later; }

  private get quick() { return this.rules().quick ?? Math.max(ASKED, Math.ceil(SOON / this.rules().long)); }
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
  /** How fast it has to go to be there in time (`by`): the way home, the door out and the door in share what is left. */
  private paced() {
    const p = this.piece, left = this.by! - this.total, q = this.quick; if (p.kind === 'loop' && !this.want && !this.later) { this.by = null; return; } if (left < 1e-6) { this.by = null; return; }
    if (p.kind === 'loop') { /* the end of the way home is a fixed moment: a share of what is left would never get there, and nothing would be left for the doors */ if (this.want) this.rate = (this.rate < 0 ? -this.at : p.beats - this.at) / Math.max(left - 2 * q, 1e-6); return; }
    this.rate = (p.beats - this.at + (this.want ? p.kind === 'in' ? 2 * q : q : this.queue.reduce((n, w) => n + (w.kind === 'loop' ? 0 : w.beats), 0))) / left;
  }
  /** Time goes on, in beats. */
  go(beats: number) {
    if (this.later && this.total - this.turned >= CALM / this.rules().long) this.next(this.later.want, this.later.soon);
    let left = beats; for (let n = 0; n < 1e5; n++) {
      if (this.at === 0 && this.piece.kind === 'loop' && this.leaves()) { this.leave(); continue; }
      if (this.by !== null) this.paced(); const need = (this.rate < 0 ? -this.at : this.piece.beats - this.at) / this.rate; if (left < need - 1e-9) { this.at += left * this.rate; this.pass(left); return; } left = Math.max(0, left - need); this.pass(need); this.done();
      if (left <= 0 && !(this.at === 0 && this.piece.kind === 'loop' && this.leaves())) return;
    }
  }
  private leaves() { if (this.home && !this.want && this.step === 0 && this.total >= this.home.after - 1e-6) return false; if (this.home && !this.want && this.step > 0 && this.round > 0 && this.total >= this.home.after - 1e-6) this.want = { visit: this.home.visit }; const r = this.rules(), p = this.piece; return !!this.want || (this.round > 0 && this.stood + p.beats * r.long / 2 >= stays(r.evolve, p.visit.v[3])); }
  private done() {
    const p = this.piece; this.at = 0; this.rate = 1; if (p.kind === 'loop') { this.round++; this.piece = this.begun(p); return; } if (p.kind === 'out' && (this.want || !this.queue.length)) this.leave(p.door);
    else this.shift();
  }
  /** The next piece begins. */
  private shift() { const was = this.piece; this.piece = this.queue.shift()!; if (this.piece.kind === 'in' || (this.piece.kind === 'loop' && was.kind !== 'in')) this.stood = 0; this.piece = this.begun(this.piece); }
  /** Out of the scene of now, or on from the state that it stands in. */
  private leave(stands?: Door) {
    const r = this.rules(), from = this.piece.visit, S = this.theme.scenes, a = S[from.scene], step = ++this.step, k = (i: number) => chance(r.seed, step, i), asked = this.want, goal = asked?.visit, beats = asked && (r.quick || goal !== this.home?.visit) ? this.quick : Math.max(door(r.evolve), Math.ceil(LEAST / r.long)), next = r.wander && k(5) < .6 ? Math.floor(k(6) * this.theme.palettes.length) : 0;
    const into = (i: number, palette = goal ? 0 : next) => { const l = links(from, a, S[i], r, this.theme, palette).filter(w => !stands || w.out === stands), firm = r.firm ? l.filter(w => w.inks[0] % 3 === 0) : l; return firm.length ? firm : l; }, scene = goal?.scene ?? asked?.scene ?? this.choose(r, from.scene, k(1), k(7), i => into(i, 0));
    let ways = into(scene); if (!ways.length) ways = into(scene, 0); if (goal && !this.theme.light) { const q = ways.filter(w => same(w.inks, goal.inks)); if (q.length) ways = q; else if (stands) ways = []; }
    // the state has no way to it: what was meant to come comes, or the old scene again, and then it goes on
    if (!ways.length) { this.step--; if (!this.queue.length) this.queue = [{ kind: 'in', visit: from, beats: this.quick, door: stands }, this.loop(from)]; this.shift(); return; }
    // a form that becomes another one is better than an empty screen; the same state twice in a row is dull; and paper is the ground more often than not
    const rank = (w: Link) => (FULL.includes(w.out) ? .06 : 1) * (w.out === this.through ? .3 : 1) * (w.inks[0] % 3 === 0 ? 1.5 : 1) * (w.out === 'cover' ? 2 : 1) * (w.in === 'cover' ? .7 : 1);
    let at = k(2) * ways.reduce((n, w) => n + rank(w), 0), way = ways[0]; for (const w of ways) { way = w; at -= rank(w); if (at < 0) break; }
    // light on black can go over into any other colour, so there every change may bring some
    const light = this.theme.light, glide = light && r.wander && k(8) < .75 ? way.inks.map(i => Math.floor(k(9) * this.theme.palettes.length) * 3 + i % 3) as Inks : way.inks;
    // a scene that stays long begins at its beginning; one that is there for half a minute shows any part of its life
    const v = goal?.v ?? this.luck(r.seed, step), stay = stays(r.evolve, v[3]), begins = neat((stay < 150 ? 210 * k(11) : 0) - this.t - (stands ? 0 : beats * pace(r))), visit: Visit = goal ? goal === this.home?.visit || goal.shift !== undefined ? goal : { ...goal, shift: begins } : { scene, inks: glide, v, shift: begins }; /* the clock of a closed film turns round: a scene that comes in it counts from here */ this.born.set(visit, { t: this.t, at: this.total }); this.want = null; this.last = [from.scene, ...this.last].slice(0, 3); this.round = 0; this.through = way.out; this.queue = [];
    const add = (p: Piece) => { if (S[p.visit.scene].home !== p.door) this.queue.push(p); }; if (!stands) add({ kind: 'out', visit: from, beats, door: way.out, ...(asked && goal !== this.home?.visit ? { brisk: true } : {}) }); add({ kind: 'in', visit, beats, door: way.in, ...(light && visit.inks.join() !== from.inks.join() ? { was: from.inks } : {}) }); this.queue.push(this.loop(visit)); this.shift(); this.at = 0;
  }
  /** Not one of the last, and most of the time one that this scene can become without an empty screen. */
  private choose(r: Rules, now: number, k: number, form: number, into: (i: number) => Link[]) {
    const all = r.pool.filter(i => i !== now && into(i).length), fresh = all.filter(i => !this.last.includes(i)), l = fresh.length ? fresh : all, close = l.filter(i => into(i).some(w => !FULL.includes(w.out))), other = close.filter(i => into(i).some(w => !FULL.includes(w.out) && w.out !== this.through)), near = other.length ? other : close; if (form < .92 && near.length) return pick(near, k); if (l.length) return pick(l, k);
    const any = this.theme.scenes.map((_, i) => i).filter(i => i !== now && into(i).length); return any.length && !r.pool.some(i => i !== now) ? now : any.length ? pick(any, k) : now;
  }
}
/** The colours at the start: paper, and ink or accent on it. */
export const first = (r: Rules): Inks => [0, 1, r.colours > 2 ? 2 : 1];

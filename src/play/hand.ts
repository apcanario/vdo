// The fingers on the picture, as numbers that a theme can answer to (`Touch`). No page here: a finger has a place and a time, and that is all.
// A finger that lets go does not end at once: what it did swings back, and stands still on a beat.
import type { Touch } from '../engine/types.ts';
import { HANDS, WAYS } from '../engine/feel.ts';

const TAU = Math.PI * 2, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** How much of it is there in the first picture, and seconds to the rest. */ const FIRST = .6, RISE = .06;
/** The way back, u from 0 to 1: `n` swings, smaller and smaller. */
export const swing = (u: number, n: number) => u >= 1 ? 0 : (1 - u) ** 2 * Math.cos(TAU * u * n);
/** The beat on which it stands still: at least a beat and three quarters from now, so one sees it swing. */
export const rests = (beat: number) => Math.ceil(beat + 1.75 - 1e-6);
/** Two fingers bring it between about 1/2 and 2 1/2 times, with no hard end: farther in, a flat scene is one colour. */
const soft = (z: number) => { const v = Math.log(z), end = v > 0 ? Math.log(2.6) : Math.log(2.1); return Math.exp(end * Math.tanh(v / end)); };
interface Free { from: number; beat: number; to: number }
const back = (f: Free, beat: number) => { const long = f.to - f.from; return swing((beat - f.from) / long, Math.max(1, Math.round(long))); };
interface Finger { id: number; x: number; y: number }
interface Way { x: number; y: number; /** Where this piece of the way began. */ x0: number; y0: number; t: number; done: number | null }
/** The whole picture turned and nearer, by two fingers: its middle, radians, how many times. */
export interface Turned { x: number; y: number; turn: number; zoom: number }
export class Fingers {
  private l: Finger[] = []; private at = { x: 0, y: 0 }; /** From the last place to the new one when another finger leads. */ private off = { x: 0, y: 0, t: -9 };
  private since = { t: 0, beat: 0, k: 0 }; private free: Free & { k: number } | null = null; private was = 0;
  private ways: Way[] = []; private pair: { d: number; a: number; zoom: number; turn: number } | null = null; private two: Turned = { x: 0, y: 0, turn: 0, zoom: 1 }; private twoFree: Free | null = null;
  /** Nobody lets go: what a finger did stays when it is lifted. */ stay = false; private kept = false; /** When the last tap was, in seconds. */ struck = -9; w = .5; h = .5; /** The same for the pad that the fingers are on. Another screen has another shape: there a corner of the pad is a corner of the picture. */ pad: [number, number] = [.5, .5];
  get on() { return this.l.length > 0 || this.kept; }
  /** What was kept goes back now. */ release(t: number, beat: number) { this.stay = false; if (!this.l.length && this.kept) { const k = this.much(t, beat); this.kept = false; this.free = { from: beat, beat, to: rests(beat), k }; this.was = beat - this.since.beat; } if (!this.pair && !this.twoFree && (this.two.zoom !== 1 || this.two.turn)) this.twoFree = { from: beat, beat, to: rests(beat) }; }
  /** Something of a hand is still to be seen. */
  alive(t: number, beat: number, long: number) { return this.on || !!(this.free && beat < this.free.to) || this.ways.some(w => w.done === null || t - w.done < this.life(long)) || !!(this.twoFree && beat < this.twoFree.to); }
  private life(long: number) { return clamp(long * 4, 1.4, 2.6); }
  private lead(t: number, beat: number, k: number) { const f = this.l[0], o = this.offset(t); this.off = k > .02 || k < -.02 ? { x: this.at.x + o.x - f.x, y: this.at.y + o.y - f.y, t } : { x: 0, y: 0, t: -9 }; this.at = { x: f.x, y: f.y }; this.since = { t, beat, k: clamp(k, 0, 1) }; }
  private offset(t: number) { const k = Math.exp(-(t - this.off.t) / .05); return { x: this.off.x * k, y: this.off.y * k }; }
  down(id: number, x: number, y: number, t: number, beat: number) {
    if (this.l.some(f => f.id === id) || this.l.length > 1) return; const first = !this.l.length, k = this.much(t, beat); this.kept = false; this.l.push({ id, x, y }); this.struck = t;
    if (first) { this.lead(t, beat, k); this.free = null; this.ways.push({ x, y, x0: x, y0: y, t, done: null }); } else { const s = this.span(), q = this.turned(beat); this.pair = { d: s.d, a: s.a, zoom: q.zoom, turn: q.turn }; this.two = { x: s.x, y: s.y, turn: q.turn, zoom: q.zoom }; this.twoFree = null; }
  }
  private span() { const [a, b] = this.l, x = b.x - a.x, y = b.y - a.y; return { d: Math.max(.05, Math.hypot(x, y)), a: Math.atan2(y, x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  move(id: number, x: number, y: number, t: number, long: number) {
    const f = this.l.find(f => f.id === id); if (!f) return; f.x = x; f.y = y;
    if (this.pair && this.l.length > 1) { const s = this.span(), p = this.pair; let a = s.a - p.a; a -= TAU * Math.round((a - (this.two.turn - p.turn)) / TAU); this.two = { x: s.x, y: s.y, turn: p.turn + a, zoom: soft(p.zoom * s.d / p.d) }; }
    if (f !== this.l[0]) return; this.at = { x, y }; const w = this.ways.at(-1); if (!w || w.done !== null) return; w.x = x; w.y = y; if (t - w.t > this.life(long) / WAYS) { w.done = t; this.ways.push({ x, y, x0: x, y0: y, t, done: null }); }
  }
  up(id: number, t: number, beat: number) {
    const i = this.l.findIndex(f => f.id === id); if (i < 0) return; const k = this.much(t, beat); this.l.splice(i, 1); if (this.pair) { this.pair = null; if (!this.stay) this.twoFree = { from: beat, beat, to: rests(beat) }; }
    if (!this.l.length && this.stay) this.kept = true; else if (!this.l.length) { this.free = { from: beat, beat, to: rests(beat), k }; this.was = beat - this.since.beat; } else if (i === 0) this.lead(t, beat, k); if (i === 0) { const w = this.ways.at(-1); if (w && w.done === null) w.done = t; if (this.l.length) this.ways.push({ x: this.at.x, y: this.at.y, x0: this.at.x, y0: this.at.y, t, done: null }); }
  }
  /** All fingers are away: the page has lost them. */ none(t: number, beat: number) { for (const f of [...this.l]) this.up(f.id, t, beat); }
  private much(t: number, beat: number): number { if (this.on) { const b = Math.max(FIRST, this.since.k); return 1 - (1 - b) * Math.exp(-(t - this.since.t) / RISE); } return this.free ? this.free.k * back(this.free, beat) : 0; }
  turned(beat: number): Turned { const f = this.twoFree, x = this.two.x * this.w / this.pad[0], y = this.two.y * this.h / this.pad[1]; if (!f) return { ...this.two, x, y }; const k = beat >= f.to ? 0 : back(f, beat); return { x, y, turn: this.two.turn * k, zoom: this.two.zoom ** k }; }
  touch(t: number, beat: number, long: number): Touch {
    const life = this.life(long), o = this.offset(t), X = this.w / this.pad[0], Y = this.h / this.pad[1]; this.ways = this.ways.filter(w => w.done === null || t - w.done < life).slice(-WAYS); if (this.twoFree && beat >= this.twoFree.to) { this.twoFree = null; this.two = { x: 0, y: 0, turn: 0, zoom: 1 }; }
    // a finger that rests pulls no longer: what it has pushed goes back, also while it stays
    const w = this.ways.at(-1); if (w && w.done === null && t - w.t > life / WAYS) { w.done = t; if (this.on) this.ways.push({ x: this.at.x, y: this.at.y, x0: this.at.x, y0: this.at.y, t, done: null }); }
    return { x: (this.at.x + o.x) * X, y: (this.at.y + o.y) * Y, k: this.much(t, beat), held: this.on ? beat - this.since.beat : this.was, w: this.w, h: this.h,
      way: this.ways.map(w => { const k = w.done === null ? 1 : swing((t - w.done) / life, 1), dx = w.x - w.x0, dy = w.y - w.y0, d = Math.hypot(dx, dy) + 1e-9, m = .2 * Math.tanh(d / .2) / d * k; return { x: w.x * X, y: w.y * Y, dx: dx * m, dy: dy * m, mark: (w.done === null ? 1 : 1 - (t - w.done) / life) * Math.min(1, d / .05) }; }) };
  }
}
/** As a shader takes it (engine/feel.ts). `near`: how much nearer the plane comes, `turn`: radians, `reach`: how far that goes. */
export function pack(t: Touch, near: number, turn: number, reach: number): Float32Array { const n = new Float32Array(HANDS * 4); n.set([t.x, t.y, t.k, 1, near * t.k, turn * t.k, 1 / reach ** 2, 0]); t.way.slice(-WAYS).forEach((w, i) => { n.set([w.x, w.y, w.dx, w.dy], (2 + i) * 4); n[(2 + WAYS) * 4 + i] = w.mark; }); return n; }

// A recorded bar that plays with nobody there: in Watch, in what is kept and in the export. No page here. What is kept is a `Bar`: the moves of the hand
// (loop.ts) as rows of numbers, and where in the bar the film stands. `Repeat` gives the hand at any moment of it. It is a pure function of that moment: the
// hand has gone round before, so what a finger has left behind it is there from the beginning, and each round is the same as the one before.
import type { Amounts, Ears, Frame, Theme, Touch } from '../engine/types.ts';
import { BAR } from './beat.ts';
import { Fingers, type Turned } from './hand.ts';
import { Loop, type Hand, type Moment } from './loop.ts';

/** `at`: beats from the start of the bar, for the film as it is kept. `moves`: the moments in their order. One number: the beat, and no finger is there. Five: the beat, x, y, how long it has been there, and 1 for a blow + 2 where another finger leads. Nine: where two fingers have turned the picture, radians, how many times nearer. */
export interface Bar { at: number; moves: number[][] }
/** So many moments are kept at most, and so far a finger may lie beside its way, in halves of the picture and in radians: less than a pixel of a phone. */ const MOST = 240, NEAR = .002;
const round = (v: number) => Math.round(v * 1e4) / 1e4;
const row = ({ at, hand: h }: Moment): number[] => h ? [round(at), h.x, h.y, h.held, (h.hit ?? 0) + 2 * (h.lead ?? 0), ...(h.two ?? [])] : [round(at)];
const moment = ([at, x, y, held, how, ...two]: number[]): Moment => ({ at, hand: x === undefined ? null : { x, y, held, ...(how & 1 ? { hit: 1 as const } : {}), ...(how & 2 ? { lead: 1 as const } : {}), ...(two.length ? { two: two as Hand['two'] } : {}) } });
/** Without the moments that lie on the straight way between two others: the loop goes that way by itself. Where something begins or ends each one stays. */
function thin(l: readonly Moment[], near: number): Moment[] {
  const fix = (i: number) => { const a = l[i - 1], m = l[i], b = l[i + 1]; return !a || !b || !m.hand || !a.hand || !b.hand || !!m.hand.hit || !!m.hand.lead || !!b.hand.hit || !!b.hand.lead || !a.hand.two !== !m.hand.two || !b.hand.two !== !m.hand.two; };
  const o: Moment[] = [], num = (h: Hand) => [h.x, h.y, ...(h.two ?? [])], cut = (a: number, b: number) => { const p = num(l[a].hand!), q = num(l[b].hand!), long = l[b].at - l[a].at || 1; let far = near, at = -1; for (let i = a + 1; i < b; i++) { const k = (l[i].at - l[a].at) / long, d = Math.max(...num(l[i].hand!).map((v, n) => Math.abs(v - p[n] - (q[n] - p[n]) * k))); if (d > far) { far = d; at = i; } } if (at < 0) return; cut(a, at); o.push(l[at]); cut(at, b); };
  for (let i = 0, was = 0; i < l.length; i++) if (fix(i)) { if (i > was + 1) cut(was, i); o.push(l[i]); was = i; } return o;
}
/** What the loop has recorded, for the state of the film. */
export function kept(loop: Loop): Bar | undefined { if (loop.state !== 'repeats') return undefined; let near = NEAR, l = thin(loop.moments, near); while (l.length > MOST && near < 2) l = thin(loop.moments, near *= 1.6); return { at: round(loop.pos) % BAR, moves: l.map(row) }; }
/** A stored one, or nothing when any number of it is none that a hand can give. */
export function bar(raw: unknown): Bar | undefined {
  const { at, moves } = (raw && typeof raw === 'object' ? raw : {}) as Partial<Bar>, n = (v: unknown, a: number, b: number) => typeof v === 'number' && v >= a && v <= b; let last = -1;
  const good = (m: unknown) => { if (!Array.isArray(m) || ![1, 5, 9].includes(m.length) || !n(m[0], 0, BAR) || m[0] < last) return false; last = m[0]; if (m.length === 1) return true; const [, x, y, held, how, a, b, turn, zoom] = m; return n(x, -9, 9) && n(y, -9, 9) && n(held, 0, 9) && [0, 1, 2, 3].includes(how) && (m.length === 5 || (n(a, -9, 9) && n(b, -9, 9) && n(turn, -1e3, 1e3) && n(zoom, .1, 9))); };
  return n(at, 0, BAR) && Array.isArray(moves) && moves.length > 0 && moves.length <= 4 * MOST && moves.every(good) && moves[0][0] === 0 && moves.some(m => m.length > 1) ? { at: at! % BAR, moves } : undefined;
}

/** Steps in a beat, and bars that it goes round before the first moment: longer than anything that a finger leaves behind it. */ const FINE = 64, ROUNDS = 2;
/** The hand at one moment: `touch` for the theme, or null when nothing of it is to be seen; `two`: the picture turned; `age`: seconds since a finger came down. */
export interface Now { touch: Touch | null; two: Turned; age: number; fingers: Fingers; loop: Loop; t: number; beat: number }
export class Repeat {
  /** The beat of now. A bar begins at each fourth. */ beat: number; readonly moves: number[][]; /** It turns the picture somewhere. */ readonly turns: boolean; private l: Moment[]; private f = new Fingers(); private loop = new Loop(); /** The step that is done, from the beginning; the seconds of it. */ private n = -Infinity; private t = 0; private size = ''; private last: Now | null = null; private key = '';
  constructor(b: Bar) { this.beat = b.at; this.moves = b.moves; this.l = b.moves.map(moment); this.turns = b.moves.some(m => m.length > 5); }
  /** Time goes on. */ go(beats: number) { this.beat += beats; }
  /** As it is kept now. */ get bar(): Bar { const at = round(this.beat - Math.floor(this.beat / BAR) * BAR) % BAR; return { at, moves: this.moves }; }
  private begin(beat: number) { this.n = (Math.floor(beat / BAR) - ROUNDS) * BAR * FINE; this.t = 0; this.f = new Fingers(); this.loop = new Loop(); this.loop.load(this.l, 0); }
  /** The hand so many beats after now, or before it. `w` and `h`: half of the picture, in shorter sides. `long`: seconds of a beat. */
  now(w: number, h: number, long: number, more = 0): Now {
    const beat = this.beat + more, key = `${beat} ${w} ${h} ${long}`; if (this.last && this.key === key) return this.last; const size = `${w} ${h}`, to = Math.floor(beat * FINE + 1e-6);
    // a moment before the last one, or one that is far on: it goes round from the beginning
    if (to < this.n || to - this.n > (ROUNDS + 1) * BAR * FINE || this.size !== size) { this.begin(beat); this.size = size; this.f.pad = [w, h]; this.f.w = w; this.f.h = h; }
    for (; this.n < to; this.n++) { this.loop.now(this.f, this.t, this.n / FINE, long); this.f.touch(this.t, this.n / FINE, long); this.t += long / FINE; this.loop.go(1 / FINE); }
    // between two steps a copy goes on, so the steps stay the same in each round
    const fingers = this.f.copy(), loop = Object.assign(new Loop(), this.loop), part = Math.max(0, beat - to / FINE), t = this.t + part * long; loop.go(part); loop.now(fingers, t, beat, long); this.key = key;
    return this.last = { touch: fingers.alive(t, beat, long) ? fingers.touch(t, beat, long) : null, two: fingers.turned(beat), age: t - fingers.struck, fingers, loop, t, beat };
  }
}
/** The picture of a theme with a hand in it. */
export function handed(theme: Theme, base: Amounts, hand: Touch | null, draw: (a: Amounts) => Frame): Frame { const a = theme.play; return hand && a ? a.hand(draw(a.look?.(base, hand) ?? base), hand) : draw(base); }
/** A finger that comes down is a blow, as a drum is. `age`: seconds since then. */
export function blow(e: Ears, age: number): Ears { if (age > 1.5) return e; const k = Math.exp(-age * 5); return { ...e, bass: e.bass + (1 - e.bass) * .6 * k, ...(age < (e.age ?? 9) ? { beat: Math.max(.85, e.beat ?? 0), age } : {}) }; }

// A bar of the hand, recorded and played again. No page here. It begins on a bar, lasts one bar, and then the same moves come in each bar until it is
// stopped. What is kept is the hand as it stood at each step, by its place in the bar: so another tempo, scene or theme changes nothing in it.
import { BAR, nextBar } from './beat.ts';
import type { Fingers } from './hand.ts';

export type LoopState = 'off' | 'waits' | 'records' | 'repeats';
/** The hand in one moment. x, y: in halves of the pad, so another shape of the screen has the same place. */
export interface Hand {
  x: number; y: number; /** A finger came down: a blow. */ hit?: 1; /** Another finger leads from here. */ lead?: 1; /** Beats that it has been there. */ held: number;
  /** Two fingers have turned the picture: where, radians, how many times nearer. */ two?: [x: number, y: number, turn: number, zoom: number];
}
export interface Moment { /** Beats from the start of the bar. */ at: number; hand: Hand | null }
const between = (a: number, b: number, k: number) => a + (b - a) * k;
export class Loop {
  state: LoopState = 'off'; /** The beat on which it begins to record. */ at = 0; /** Its own place in the bar, in beats. */ pos = 0;
  /** So far ahead of the bar: a tap has put the bar at another place. It goes there faster or slower, and never jumps. */ private slip = 0; /** It has ended by itself: no finger was there. */ empty = false;
  private l: Moment[] = []; /** The last moment that was played. */ private i = -1; private hits = 0; private leads = 0;
  /** The one key: it waits for the bar; again, in whatever state: it ends. */
  tap(beat: number) { if (this.state !== 'off') { this.end(); return; } this.state = 'waits'; this.empty = false; this.at = nextBar(beat); this.pos = this.slip = 0; this.l = []; this.i = -1; }
  end() { this.state = 'off'; this.l = []; this.i = -1; }
  /** What it has recorded. */ get moments(): readonly Moment[] { return this.l; }
  /** A bar that was recorded before repeats, from this place in it. */ load(l: Moment[], pos: number) { this.state = 'repeats'; this.l = l; this.i = -1; this.pos = pos; this.slip = 0; this.empty = false; }
  /** How far the wait or the bar has gone, 0 to 1. */
  part(beat: number) { return Math.max(0, Math.min(1, this.state === 'waits' ? 1 - (this.at - beat) / BAR : this.pos / BAR)); }
  /** The bar stands `d` beats farther: `beat` is the new place. */
  moved(d: number, beat: number) { if (this.state === 'waits') this.at = nextBar(beat, 0); else { this.slip -= d; this.slip -= BAR * Math.round(this.slip / BAR); } }
  /** The moment of now, before time goes on: it is recorded, or played. */
  now(f: Fingers, t: number, beat: number, long: number) {
    if (this.state === 'off') return; if (this.state === 'waits') { if (beat < this.at - 1e-9) { this.hits = f.hits; this.leads = f.leads; return; } this.state = 'records'; this.pos = Math.max(0, beat - this.at); }
    if (this.state === 'records') { if (this.pos < BAR - 1e-9) { this.keep(f, beat); return; } this.state = 'repeats'; if (!this.l.some(m => m.hand)) { this.end(); this.empty = true; return; } this.l[0].at = 0; this.pos -= BAR; }
    if (this.pos >= BAR - 1e-9) { this.to(BAR, f, t, beat, long); this.pos -= BAR; this.i = -1; } this.to(Math.max(0, this.pos), f, t, beat, long);
  }
  /** Time goes on by so many beats. */
  go(d: number) {
    if (this.state === 'records') this.pos += d; if (this.state !== 'repeats') return;
    const more = Math.max(-.5 * d, Math.min(d, -this.slip * (1 - Math.exp(-d / .5)))); this.slip = Math.abs(this.slip + more) < 1e-6 ? 0 : this.slip + more; this.pos += d + more;
  }
  private keep(f: Fingers, beat: number) {
    const hit = f.hits !== this.hits, lead = f.leads !== this.leads, hand = f.on || hit ? f.hand(beat) : null; this.hits = f.hits; this.leads = f.leads; if (hand && hit) hand.hit = 1; if (hand && lead) hand.lead = 1;
    if (hand || !this.l.length || this.l.at(-1)!.hand) this.l.push({ at: this.pos, hand });
  }
  /** All that came since the last moment, in its order; and between two moments the way from one to the other. */
  private to(pos: number, f: Fingers, t: number, beat: number, long: number) {
    const l = this.l; let first = this.i < 0; while (this.i + 1 < l.length && l[this.i + 1].at <= pos + 1e-9) { const { hand } = l[++this.i], next = l[this.i + 1]; /* what a slow picture has passed counts only where something began or ended */ if (first || !next || next.at > pos || !hand || hand.hit || hand.lead || !l[this.i - 1]?.hand || !next.hand) f.play(hand, t, beat, long, first); first = false; }
    const a = l[this.i], b = l[this.i + 1]; if (!a?.hand || !b?.hand || b.hand.hit || b.hand.lead) return; const k = Math.max(0, (pos - a.at) / (b.at - a.at)), p = a.hand, q = b.hand; f.play({ x: between(p.x, q.x, k), y: between(p.y, q.y, k), held: p.held, ...(p.two ? { two: q.two ? p.two.map((v, n) => between(v, q.two![n], k)) as Hand['two'] : p.two } : {}) }, t, beat, long);
  }
}

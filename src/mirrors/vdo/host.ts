// The film while it runs: time, the walk, the ear, and the values on their way to where a finger has put them.
import { address } from '../../bench/page.ts';
import type { Draw, Hand } from '../../contract.ts';
import { inkOf, picture, type Look, type Triple } from '../../engine/film.ts';
import { Glass } from '../../engine/glass.ts';
import { Stream } from '../../engine/stream.ts';
import type { Ears } from '../../engine/types.ts';
import { Walk, type Inks, type Piece, type Visit } from '../../engine/walk.ts';
import { Follower } from './ear.ts';
import { Sounds } from './sound.ts';
import { beatOf, paletteAt, rules, start, themeOf, visit, type Seen, type St } from './types.ts';

const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, SILENT: Ears = { bass: 0, high: 0 };
/** Seconds until the walk goes on after Next, at least, and for a whole loop that runs home: faster, it would flicker. */ const SOON = .3, OUT = 1.5;
export const NONE = 'This browser cannot draw the film: it has no WebGL 2';
export class Host {
  /** For the tests. */ readonly parts = { Walk, Follower, rules, themeOf, visit };
  on = false; readonly sounds = new Sounds(); private hand: Hand<St, Seen> | null = null; private s: St = start(); private walk: Walk | null = null; private glass: Glass | null = null; private stream: Stream | null = null;
  /** Beats since the start: the music, which Next does not move. */ private pos = 0; private last = 0; private ear = new Follower(); private away = false;
  private shown: { density: number; size: number; /** The colours of the last picture, and those from which it goes over to new ones. */ triple: Triple | null; was: Triple | null; fade: number } = { density: .5, size: .5, triple: null, was: null, fade: 1 };

  /** What the levels of the ear do to the picture. */
  ears(e: Follower['ears'], s: St): Ears { const w = s.work, k = w.react / 100; return { bass: e.bass * k * w.bass / 100, high: e.high * k * w.high / 100 }; }
  glassOf(s: St): Glass { return this.glass ??= new Glass(themeOf(s.work)); }
  private walkOf(s: St) { return this.walk ??= new Walk(themeOf(s.work), () => rules(this.s), s.work.from ?? visit(s)); }
  /** The state as it is on the screen, for Keep: opened again it begins there. */
  seen(s: St): St { const k = this.walkOf(s), t = themeOf(s.work); return { ...s, work: { ...s.work, scene: t.scenes[k.scene].id, from: k.place } }; }
  /** Where the film is, for an export that begins there: its scene as it is now. */
  get now(): Visit { return this.walkOf(this.s).piece.visit; }

  private quiet = false; private still_: HTMLCanvasElement | null = null;
  /** An export begins, or has ended. */
  hush(on: boolean) { this.quiet = on; this.still_ = null; this.last = 0; this.hand?.draw(); }
  meet(hand: Hand<St, Seen>) {
    this.hand = hand; this.s = hand.s; this.set(this.s);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.away) { this.away = false; this.begin(); } });
    if (!calm()) this.begin();
  }
  playing() { return this.on; }
  play(s: St) { this.s = s; this.begin(); void this.sound(); }
  private begin() { this.on = true; this.last = 0; this.hand?.draw(); }
  stop() { this.on = false; this.sounds.stop(); this.hand?.draw(); }
  /** The page is away. A film without sound goes on when the person is back. */
  leave() { this.away = this.on && this.sounds.on === 'none'; this.on = false; this.sounds.rest(); }
  private async sound() { const s = this.s; if (s.work.source === this.sounds.on) return; await this.sounds.start(s.work.source, this.pos); this.hand?.draw(); }
  private set(s: St) { this.shown = { density: s.work.density / 100, size: s.work.size / 100, triple: this.shown.triple, was: null, fade: 1 }; }
  private later = 0;
  follow(s: St) {
    const was = this.s; this.s = s; if (was === s) return; const a = was.work, b = s.work, p = paletteAt(b);
    if (p !== paletteAt(a) || a.inks !== b.inks) { this.shown.was = this.shown.triple; this.shown.fade = 0; if (a.inks !== b.inks) this.walk?.repaint(b.inks + 1); }
    if (a.scene !== b.scene || a.call !== b.call || a.from !== b.from || a.seed !== b.seed) { const to = visit(s); if (this.on) this.next({ visit: to }); else this.walk = null; }
    if (!this.on) this.set(s); if (a.source !== b.source && this.on) { clearTimeout(this.later); this.later = window.setTimeout(() => { if (this.on) void this.sound(); }, 300); }
  }
  /** Beats until a loop has run out when it is asked to: it ends on a beat. */
  soon(k: Walk, pos: number, long: number) { return Math.ceil(pos + Math.max(SOON, k.way * OUT) / long) - pos; }
  /** On to the next scene, on a beat. */
  next(want: { visit?: Visit } = {}) { const k = this.walkOf(this.s); k.next(want, () => this.soon(k, this.pos, beatOf(this.s.work))); if (!this.on) { this.begin(); void this.sound(); } }
  async choose(hand: Hand<St, Seen>) { const [f] = await hand.files('audio/*,video/mp4'); if (!f) return; try { await this.sounds.load(f); hand.put(s => ({ ...s, work: { ...s.work, source: 'file' } })); this.sounds.on = 'none'; this.begin(); await this.sound(); hand.say(f.name); } catch (e) { hand.say((e as Error).message); } hand.draw(); }

  private tick(moving: boolean) {
    const s = this.s, now = performance.now() / 1000, wait = this.stream?.ready && !this.stream.count, dt = this.last && !wait ? Math.min(.1, now - this.last) : 0, long = beatOf(s.work); this.last = now; this.pos += dt / long; this.walkOf(s).go(dt / long);
    this.sounds.tick(this.pos, long, s.work.seed); this.ear.step(dt, this.sounds.hear(), s.work.hold / 100);
    const q = this.shown, k = moving ? 1 - Math.exp(-dt / .03) : 1 - Math.exp(-dt / .12), to = (a: number, b: number) => Math.abs(b - a) < .0015 ? b : a + (b - a) * k; q.density = to(q.density, s.work.density / 100); q.size = to(q.size, s.work.size / 100); q.fade = Math.min(1, q.fade + dt / .45);
  }
  /** The colours now, while old ones go over into new ones. */
  private ink(s: St) { const q = this.shown, of = inkOf(themeOf(s.work), paletteAt(s.work)); return (l: Inks): Triple => { const to = of(l), k = q.fade * q.fade * (3 - 2 * q.fade), was = q.was; return q.triple = was && k < 1 ? to.map((c, i) => c.map((v, n) => was[i][n] + (v - was[i][n]) * k)) as Triple : to; }; }
  draw({ g, w, h, s, for: why }: Draw<St>): Seen | null {
    const t = themeOf(s.work);
    if (why === 'kept') { this.glassOf(s).copy(g, w, h, picture(t, s.work.from?.row[0] ?? { kind: 'loop', visit: visit(s), beats: 8 }, s.work.from ? s.work.from.at / s.work.from.row[0].beats : 0, { density: s.work.density / 100, size: s.work.size / 100, w, h, ears: SILENT }, inkOf(t, paletteAt(s.work)))); return null; }
    // while an export runs the film stands: one picture is drawn once, and the export has the whole machine
    if (this.still_ && this.still_.width === w && this.still_.height === h) { g.drawImage(this.still_, 0, 0); return null; }
    if (this.on && !this.quiet) this.tick(why === 'moving'); const k = this.walkOf(s), f = picture(t, k.piece, k.u, { density: this.shown.density, size: this.shown.size, w, h, ears: this.ears(this.ear.ears, s) }, this.ink(s)); let ok = true;
    if (this.on && !this.quiet && (this.stream ??= new Stream(address(), t.id)).ready) this.stream.flow(g, w, h, f); else ok = this.glassOf(s).copy(g, w, h, f); if (this.quiet) { const c = this.still_ = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(g.canvas, 0, 0); }
    return { scene: t.scenes[k.goal].id, note: !ok ? NONE : (s.work.source !== 'none' && this.sounds.note) || (s.desk.held && this.on ? 'Held. Tap the picture to go on' : '') };
  }
  /** For the tests and the contact picture: one moment of a piece, on any canvas, and many of them as pixels. */
  still(g: CanvasRenderingContext2D, w: number, h: number, piece: Piece, u: number, more: Partial<Look> = {}) { return this.glassOf(this.s).copy(g, w, h, this.moment(w, h, piece, u, more)); }
  sheet(w: number, h: number, cols: number, list: [Piece, number, Partial<Look>?][]) { return this.glassOf(this.s).sheet(w, h, cols, list.map(([p, u, more]) => this.moment(w, h, p, u, more))); }
  private moment(w: number, h: number, piece: Piece, u: number, more: Partial<Look> = {}) { const s = this.s; return picture(themeOf(s.work), piece, u, { density: .5, size: .5, ears: SILENT, ...more, w, h }, inkOf(themeOf(s.work), paletteAt(s.work))); }
  /** For the tests. */ get stats() { const k = this.walk; return { pictures: this.stream?.count ?? 0, sharp: this.stream?.pace.scale ?? 1, pos: this.pos, step: k?.step ?? 0, kind: k?.piece.kind, scene: k ? themeOf(this.s.work).scenes[k.scene].id : '', door: k?.piece.door, u: k?.u ?? 0, ears: { ...this.ear.ears }, on: this.sounds.on, audio: this.sounds.ctx?.state ?? '' }; }
}
export const host = new Host();

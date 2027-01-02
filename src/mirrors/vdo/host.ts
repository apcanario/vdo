// The film while it runs: time, the walk, the ear, and the values on their way to where a finger has put them.
import { address } from '../../bench/page.ts';
import type { Draw, Hand } from '../../contract.ts';
import { inkOf, picture, type Ink, type Look, type Triple } from '../../engine/film.ts';
import type { Glass } from '../../engine/glass.ts';
import type { Light } from '../../engine/light.ts';
import { Past, type Mark } from '../../engine/past.ts';
import { glassFor, Stream, type Live, type Put, type Room } from '../../engine/stream.ts';
import { EFFECTS, over, type Clock, type Strengths } from '../../effects/index.ts';
import { Calm, Held, MOST, SPAN } from '../../engine/calm.ts';
import { BAR } from '../../play/beat.ts';
import { laid } from '../../play/mix.ts';
import { blow, handed, Repeat, type Now } from '../../play/repeat.ts';
import type { Ears, Frame, Over, Theme } from '../../engine/types.ts';
import { Walk, type Inks, type Piece, type Place, type Visit } from '../../engine/walk.ts';
import { Follower } from './ear.ts';
import { Sounds } from './sound.ts';
import { beatOf, onward, paletteAt, rules, start, themeOf, undone, visit, type Seen, type St } from './types.ts';

/** 0 to 1 each. */ export const strengths = (s: St): Strengths => Object.fromEntries(EFFECTS.map(e => [e.id, s.work.over[e.id] / 100]));
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, SILENT: Ears = { bass: 0, high: 0 };
/** Seconds until the walk goes on after Next, at least, and for a whole loop that runs home: faster, it would flicker. */ const SOON = .3, OUT = 1.5;
export const NONE = 'This browser cannot draw the film: it has no WebGL 2';
/** The last picture of Play, and what has looked at its light where the page itself draws. */ export interface Last { picture: HTMLCanvasElement; calm: Calm }
/** What Play takes over. */ export interface Given { calm: Calm; /** The picture that stands on until the first one of Play: there is no room for black. Else Play begins black. */ stands: HTMLCanvasElement | null; /** The light was held, and it is held on. */ goes: boolean }
/** A picture for the limit of the light, which looks at few points of it. Nothing is read back here. */ const small = (c: HTMLCanvasElement): ImageBitmap | undefined => { if (typeof OffscreenCanvas === 'undefined') return undefined; const o = new OffscreenCanvas(Math.min(MOST, c.width), Math.min(MOST, c.height)), g = o.getContext('2d', { alpha: false })!; g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return o.transferToImageBitmap(); };
export class Host {
  /** For the tests. */ readonly parts = { Walk, Follower, Past, Held, rules, themeOf, visit };
  on = false; readonly sounds = new Sounds(); private hand: Hand<St, Seen> | null = null; private s: St = start(); private walk: Walk | null = null; private past: Past | null = null; private glass = new Map<string, Glass | Light>(); /** The last picture of the theme before, while it goes out. */ private old: { c: HTMLCanvasElement; left: number } | null = null; private stream: Stream | null = null; /** The picture that stood there when the film began: it stays until the worker has its first one. */ private first: HTMLCanvasElement | null = null;
  /** Beats since the start: the music, which Next does not move. */ private pos = 0; private last = 0; /** Seconds of the film, for the effects. */ private time = 0; private ear = new Follower(); private away = false;
  /** Width and height of the picture on the page, for a film in its shape. */ place: [number, number] = [1080, 1920];
  private shown: { density: number; size: number; trail: number; over: Strengths; /** The colours of the last picture, and those from which it goes over to new ones. */ triple: Triple | null; was: Triple | null; fade: number } = { density: .5, size: .5, trail: .6, over: {}, triple: null, was: null, fade: 1 };

  /** What the levels of the ear do to the picture. */
  ears(e: Follower['heard'], s: St): Ears { const w = s.work, k = w.react / 100; return { bass: e.bass * k * w.bass / 100, high: e.high * k * w.high / 100, middle: Math.min(1, e.middle * 1.8) * k * w.middle / 100, beat: e.beat * k * w.bass / 100, age: e.age }; }
  glassOf(s: St): Glass | Light { const t = themeOf(s.work); let g = this.glass.get(t.id); if (!g) this.glass.set(t.id, g = glassFor(t)); return g; }
  private walkOf(s: St) { return this.walk ??= this.fresh(s, s.work.from ?? visit(s)); }
  /** The effects of a moment, or nothing. `two`: a recorded bar turns the picture under them. */
  over(s: St, k: Strengths, t: number, loop: number, ears: Ears, w: number, h: number, two?: Now['two']): Over | undefined { const c: Clock = { seed: s.work.seed, t, loop, kick: s.work.kick / 100 }; return two ? laid(k, c, ears, w, h, { glitch: 0, zoom: 0, invert: 0, freeze: 0 }, two, { x: 0, y: 0 }, 0) : over(k, c, ears, w, h); }
  private bar: Repeat | null = null; /** What is on the screen while a bar repeats: a hand can make more flashes than the light may have (engine/calm.ts). */ private held: Held | null = null; private calm = new Calm(); /** How often the light has begun to be held. */ holds = 0; /** What stood on the screen before them. */ private stood: HTMLCanvasElement | null = null; /** That is a picture of Play, whose light is counted already: the hold goes on. */ private goesOn = false;
  /** Nothing makes flashes any more (the bar is gone, or Play), but those of the last second count still: the light is held on until the film has come whole for as long as the limit looks back. */ private tail = false; /** Since when each picture has come whole, s; 0: not yet. */ private whole = 0; /** Pictures up to this one can be of what was before. */ private from = 0;
  /** What there is room for, after the last picture that came. */ private room: Room = { black: true, spare: 1 }; /** What the page has put on the screen by itself, for the limit, and how much of it. */ private told: Put[] = []; private n = 0; private toldAt = 0;
  /** A picture has come under the limit. */ private came(much: number, n: number) { if (n <= this.from) return; const now = performance.now() / 1000; this.whole = much < 1 ? 0 : this.whole || now; this.tail = !this.whole || now - this.whole < SPAN; }
  /** The page has put this on the screen, or black: a step of the light like each other one. A picture that is still on its way was asked for before it and is shown no more: it would come over this one, and the limit counts them in the other order. */
  private tell(p: HTMLCanvasElement | null) { this.stream?.leave(); const n = ++this.n, now = performance.now() / 1000; this.calm.put(n, now, p); this.told.push({ n, p: p && small(p) || null }); this.toldAt = this.stream?.count ?? 0; const spare = this.room.spare - 1; this.room = { black: spare > 0, spare }; }
  /** For the worker, until it has surely heard of it: one picture is being made, one waits, and the third one brings it. */ get puts(): Put[] { if (this.told.length && (this.stream?.count ?? 0) >= this.toldAt + 3) this.told = []; return this.told; }
  /** A picture came, here or in Play. */ heard(r?: Room) { if (r) this.room = r; }

  /** The film was stopped at this second while its light was held. */ private stopped = 0; /** Its state is another one since then. */ private moved = false; /** The page has drawn it since then, with no limit. */ private bare = false; private due = 0; /** A picture has come under the limit, and the page has not drawn since. */ private unshown = false;
  /** There is a hold, or one that is about to go on. */ private get holding() { return !!this.held?.there || this.goesOn; }
  private halt() { if (this.on) { this.stopped = performance.now() / 1000; this.moved = this.bare = false; } this.on = false; this.old = null; }
  /** A film that does not run is drawn with no limit. Where that would be a turn too many the picture that a person sees stands, until it is another film; and that one waits until the last second is over. */
  private stands(w: number, h: number): boolean {
    const c = this.held; if (!c?.there) return false; if (this.on) return this.quiet; if (this.unshown) { /* it came just before the stop, and the limit has counted it: it is seen first, and a still of the page comes after it */ setTimeout(() => { if (!this.on) this.hand?.draw(); }); return true; } if (this.bare || (this.stream?.ready ? this.room.spare : this.calm.spare(performance.now() / 1000)) > 0) return false;
    if (!this.moved && c.canvas.width === w && c.canvas.height === h) return true; const left = this.stopped + SPAN - performance.now() / 1000; if (left <= 0) return false; clearTimeout(this.due); this.due = window.setTimeout(() => { if (!this.on) this.hand?.draw(); }, left * 1000 + 20); return true;
  }
  /** Play opens: this film stands. Its picture begins black, as long as that is no flash too many: the black is a step of the light too, and the limit has to know of it. */
  give(): Given {
    const p = this.stream, now = performance.now() / 1000, goes = this.holding, late = !this.on && now - this.stopped > SPAN; if (!goes) { this.holds++; this.told = []; this.calm.begin(this.holds, now); } else if (!this.on && this.bare) this.tell(this.shot());
    const black = !goes || late || (p?.ready ? this.room.black : this.calm.room(now)); const last = this.unshown && this.held ? this.held.canvas : this.canvas; this.on = this.goesOn = this.unshown = false; this.held = null; if (black) this.tell(null); return { calm: this.calm, stands: black ? null : last, goes };
  }
  /** The recorded bar of the film, where it is now. The music goes to its place in the bar, so a finger on the beat stays on it. */
  repeat(s: St): Repeat | null { if (!s.work.bar) return this.bar = null; if (!this.bar) { const b = this.bar = new Repeat(s.work.bar), d = (b.beat - this.pos) % BAR; this.pos += d < 0 ? d + BAR : d; } return this.bar; }
  /** The hand in a picture of w x h, so many seconds from now. */
  handOf(b: Repeat | null, w: number, h: number, long: number, ahead = 0): Now | null { if (!b) return null; const m = Math.min(w, h); return b.now(w / m / 2, h / m / 2, long, ahead / long); }
  /** The picture of a mark with the hand of that moment in it. */
  with(t: Theme, m: Mark, look: Look, ink: Ink, hand: Now | null): Frame { if (!hand) return picture(t, m.piece, m.u, look, ink); const { density, size, trail = 0 } = look, ears = blow(look.ears, hand.age); return handed(t, { density, size, trail }, hand.touch, a => picture(t, m.piece, m.u, { ...look, ...a, ears }, ink)); }
  private fresh(s: St, from: Place | Visit) { if ('row' in from) this.time = from.time ?? 0; const t = themeOf(s.work), k = new Walk(t, () => rules(this.s), from); this.past = t.light ? new Past(t, 'row' in from ? from : k.place, beatOf(s.work), (m, ahead) => this.numbers(m, ahead)) : null; return k; }
  private look(): Look { const [w, h] = this.place, q = this.shown; return { density: q.density, size: q.size, trail: q.trail, w, h, long: beatOf(this.s.work), ears: this.ears(this.ear.heard, this.s) }; }
  private numbers(m: Mark, ahead: number) { const s = this.s; return this.with(themeOf(s.work), m, { ...this.look(), t: m.t }, this.ink(s), this.handOf(this.repeat(s), ...this.place, beatOf(s.work), ahead)).layers[0].numbers; }
  /** A picture that stands for itself, with what stands behind it. */
  private alone(s: St, from: Place, look: Look, k: Strengths = {}): Frame { const t = themeOf(s.work), ink = inkOf(t, paletteAt(s.work), s.work.drift / 100), long = look.long ?? beatOf(s.work), b = s.work.bar ? new Repeat(s.work.bar) : null, of = (m: Mark, ahead = 0) => this.with(t, m, { long, ...look, t: m.t }, ink, this.handOf(b, look.w, look.h, long, ahead)), f = of({ piece: from.row[0], u: from.at / from.row[0].beats, t: from.t ?? 0 }); if (t.light && t.light.left(f.layers[0].numbers)) f.trail = new Past(t, from, beatOf(s.work), (m, ahead) => of(m, ahead).layers[0].numbers).trail(); f.over = this.over(s, k, from.time ?? 0, 0, look.ears, look.w, look.h, b?.turns ? this.handOf(b, look.w, look.h, long)!.two : undefined); return f; }
  /** The state as it is on the screen, for Keep: opened again it begins there. */
  seen(s: St): St { const k = this.walkOf(s), t = themeOf(s.work); return { ...s, work: { ...s.work, scene: t.scenes[k.scene].id, from: this.moment, ...(s.work.bar ? { bar: this.repeat(s)!.bar } : {}) } }; }
  /** Where the film is, for an export that begins there. */
  get moment(): Place { return { ...this.walkOf(this.s).place, time: this.time, ...(this.past ? { past: this.past.behind } : {}) }; }
  /** Its scene as it is now. */
  get now(): Visit { return this.walkOf(this.s).piece.visit; }

  private quiet = false; private still_: HTMLCanvasElement | null = null;
  /** An export begins, or has ended. */
  hush(on: boolean) { this.quiet = on; this.still_ = this.old = null; this.last = 0; this.hand?.draw(); }
  meet(hand: Hand<St, Seen>) {
    this.hand = hand; this.s = hand.s; this.set(this.s);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.away) { this.away = false; this.begin(); } });
    if (!calm()) this.begin();
  }
  playing() { return this.on; }
  play(s: St) { this.s = s; this.begin(); void this.sound(); }
  private begin(last?: Last) { if (!this.on && (!this.stream || (this.stream.ready && !this.stream.count))) this.first = this.shot(); if (!this.on) { const goes = !!last || this.holding; if (!last && goes && this.bare) this.tell(this.shot()); const shown = this.held; this.held = null; this.bare = this.moved = false; clearTimeout(this.due); this.tail = goes; this.whole = 0; this.from = (this.stream?.count ?? 0) + 2; if (goes || this.s.work.bar) { this.stood = this.shot(last?.picture ?? (goes && this.unshown && shown ? shown.canvas : this.canvas)); this.unshown = false; this.goesOn = goes; if (last) this.calm = last.calm.goOn(this.holds, performance.now() / 1000); } } this.on = true; this.last = 0; this.hand?.draw(); }
  /** Play is closed: the film of the page goes on. `last`: from the picture that Play showed last. The page itself still has the one from before Play, and a person who saw that one again would see a flash more. */ resume(last?: Last) { this.begin(last); this.sounds.again(this.pos); }
  /** What goes out over the film goes with it: nothing lies over one that stands. */
  stop() { this.halt(); this.sounds.stop(); this.hand?.draw(); }
  /** The page is away. A film without sound goes on when the person is back. */
  leave() { this.away = this.on && this.sounds.on === 'none'; this.halt(); this.sounds.rest(); }
  private async sound() { const s = this.s; if (s.work.source === this.sounds.on) return; await this.sounds.start(s.work.source, this.pos); this.hand?.draw(); }
  private set(s: St) { this.shown = { density: s.work.density / 100, size: s.work.size / 100, trail: s.work.trail / 100, over: strengths(s), triple: this.shown.triple, was: null, fade: 1 }; }
  private later = 0; /** The next change of the state is the one of Next. */ private asks = false;
  follow(s: St) {
    const was = this.s; this.s = s; if (was === s) return; const a = was.work, b = s.work; if (a !== b) this.moved = true; const p = paletteAt(b);
    // another recorded bar, or none any more. A new moment begins with its own place in the bar
    if (a.bar !== b.bar && JSON.stringify(a.bar?.moves) !== JSON.stringify(b.bar?.moves)) this.bar = null;
    if (a.theme !== b.theme) { if (b.from) this.bar = null; this.change(); this.set(s); if (!this.on) this.hand?.draw(); return; }
    if (p !== paletteAt(a) || a.inks !== b.inks || a.ground !== b.ground || a.first !== b.first) { this.shown.was = this.shown.triple; this.shown.fade = 0; if (a.inks !== b.inks) this.walk?.repaint(b.inks + 1); if (b.ground !== 'own') this.walk?.settle(); }
    const moment = a.from !== b.from && JSON.stringify(a.from) !== JSON.stringify(b.from);
    if (a.scene !== b.scene || a.call !== b.call || moment || a.seed !== b.seed) {
      // Next has asked the walk itself; a new moment is a new beginning, and the same one in another object is none; Undo after Next goes back to what was on the screen then
      if (this.asks) { /* it goes there already */ } else if (moment && b.from) this.again(); else { const old = undone(was, s), k = this.walk; if (old && k && k.stay(old)) { /* it had not left */ } else if (this.on) this.next({ visit: old ?? { ...visit(s), shift: undefined } }); else this.walk = old ? this.fresh(s, old) : null; }
      this.asks = false; }
    if (!this.on) { this.set(s); this.past?.again(); } if (a.source !== b.source && this.on) { clearTimeout(this.later); this.later = window.setTimeout(() => { if (this.on) void this.sound(); }, 300); }
  }
  /** Another theme, or another moment: its film begins, and the last picture of the old one goes out over it. */
  private change() { this.walk = this.past = null; this.asks = false; this.shown.triple = null; const c = this.on ? this.shot() : null; this.old = c && { c, left: 1 }; if (this.s.work.bar) this.stood = c; }
  /** The film begins again at the moment of the state (`from`), or with its scene when it has none; what was on the screen goes out over it. A film that stands stands there. */
  again() { if (!this.s.work.from) this.time = 0; this.bar = null; this.change(); this.set(this.s); this.moved = true; this.hand?.draw(); }
  /** What is on the screen, as a picture of its own. */
  private shot(from = this.canvas) { if (!from) return null; const c = document.createElement('canvas'); c.width = from.width; c.height = from.height; c.getContext('2d')!.drawImage(from, 0, 0); return c; }
  private canvas: HTMLCanvasElement | null = null;
  /** Beats until a loop has run out when it is asked to: it ends on a beat. */
  soon(k: Walk, pos: number, long: number) { return Math.ceil(pos + Math.max(SOON, k.way * OUT) / long) - pos; }
  /** On to the next scene, on a beat. */
  next(want: { visit?: Visit } = {}) { const k = this.walkOf(this.s); k.next(want, () => this.soon(k, this.pos, beatOf(this.s.work))); if (!this.on) { this.begin(); void this.sound(); } }
  /** Next, as a person taps it. The state that comes out is a step of undo. */
  onward(s: St): St { const on = this.now; this.next(); this.asks = true; return onward(s, on); }
  async choose(hand: Hand<St, Seen>) { const [f] = await hand.files('audio/*,video/mp4'); if (!f) return; try { await this.sounds.load(f); hand.put(s => ({ ...s, work: { ...s.work, source: 'file' } })); this.sounds.on = 'none'; this.begin(); await this.sound(); hand.say(f.name); } catch (e) { hand.say((e as Error).message); } hand.draw(); }

  private tick(moving: boolean) {
    const s = this.s, now = performance.now() / 1000, wait = this.stream?.ready && !this.stream.count, dt = this.last && !wait ? Math.min(.1, now - this.last) : 0, long = beatOf(s.work); this.last = now; this.pos += dt / long; this.time += dt; { const k = this.walkOf(s); if (this.past) this.past.go(k, dt, long); else k.go(dt / long); this.repeat(s)?.go(dt / long); } if (this.old && (this.old.left -= dt / .7) <= 0) this.old = null;
    this.sounds.tick(this.pos, long, s.work.seed); this.ear.step(dt, this.sounds.hear(), s.work.hold / 100);
    const q = this.shown, k = moving ? 1 - Math.exp(-dt / .03) : 1 - Math.exp(-dt / .12), to = (a: number, b: number) => Math.abs(b - a) < .0015 ? b : a + (b - a) * k; q.density = to(q.density, s.work.density / 100); q.size = to(q.size, s.work.size / 100); q.trail = to(q.trail, s.work.trail / 100); for (const { id } of EFFECTS) q.over[id] = to(q.over[id] ?? 0, s.work.over[id] / 100); q.fade = Math.min(1, q.fade + dt / .45);
  }
  /** The colours now, while old ones go over into new ones. */
  private ink(s: St) { const q = this.shown, of = inkOf(themeOf(s.work), paletteAt(s.work), s.work.drift / 100); return (l: Inks, t: number): Triple => { const to = of(l, t), k = q.fade * q.fade * (3 - 2 * q.fade), was = q.was; return q.triple = was && k < 1 ? to.map((c, i) => c.map((v, n) => was[i][n] + (v - was[i][n]) * k)) as Triple : to; }; }
  draw({ g, w, h, s, for: why }: Draw<St>): Seen | null {
    const t = themeOf(s.work);
    if (why === 'kept') { this.glassOf(s).copy(g, w, h, this.alone(s, s.work.from ?? { row: [{ kind: 'loop', visit: visit(s), beats: 8 }], at: 0, step: 0, round: 0 }, { density: s.work.density / 100, size: s.work.size / 100, trail: s.work.trail / 100, w, h, ears: SILENT }, strengths(s))); return null; }
    // while an export runs the film stands: one picture is drawn once, and the export has the whole machine
    if (this.still_ && this.still_.width === w && this.still_.height === h) { g.drawImage(this.still_, 0, 0); return null; }
    this.place = [w, h]; if (this.on && !this.quiet) this.tick(why === 'moving'); const k = this.walkOf(s), b = this.repeat(s), hand = this.handOf(b, w, h, beatOf(s.work)), f = this.with(t, { piece: k.piece, u: k.u, t: k.t }, { ...this.look(), t: k.t }, this.ink(s), hand); if (this.past) f.trail = this.past.trail(); f.over = this.over(s, this.shown.over, this.time, 0, this.ears(this.ear.heard, s), w, h, b?.turns ? hand!.two : undefined); const light = (!!b || this.tail) && this.on && !this.quiet; let ok = true; this.canvas = 'style' in g.canvas ? g.canvas : null;
    if (this.on && !this.quiet && (this.stream ??= new Stream(address())).ready) { if (this.stream.count) this.first = null; else if (this.first) { const c = this.first, z = Math.max(w / c.width, h / c.height); g.drawImage(c, (w - c.width * z) / 2, (h - c.height * z) / 2, c.width * z, c.height * z); } this.stream.flow(g, w, h, f, t.id, ...this.hold(!!b, w, h)); this.unshown = false; } else if (this.stands(w, h)) { g.drawImage(this.held!.canvas, 0, 0, w, h); this.unshown = false; } /* the picture that a person sees stands, and no other one that the limit does not know */ else { ok = this.glassOf(s).copy(g, w, h, f); if (!light && this.holding) { if (this.on && !this.quiet) this.held = null; /* the hold is over: what it had on the screen is old from now on */ else if (!this.bare) { this.bare = true; /* a picture that comes later is not seen: this one stands */ this.stream?.leave(); } } if (ok && !light && this.on && !this.quiet && this.canvas) this.calm.saw(this.canvas, performance.now() / 1000); if (ok && light) { if (b) { this.tail = true; this.whole = 0; } const c = g.canvas as HTMLCanvasElement, q = this.keep(w, h), now = performance.now() / 1000; this.calm.begin(this.holds, now, q.there ? q.canvas : undefined); const much = this.calm.look(c, now, this.calm.share(this.left)); q.put(c, w, h, much); if (!b) this.came(much, Infinity); g.drawImage(q.canvas, 0, 0); } }
    if (this.stream && !this.stream.ready) this.first = null;
    if (this.quiet) { const c = this.still_ = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(g.canvas, 0, 0); }
    if (this.old && !light) { g.globalAlpha = Math.max(0, this.old.left); g.drawImage(this.old.c, 0, 0, w, h); g.globalAlpha = 1; }
    if (this.quiet) { const c = this.still_ = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(g.canvas, 0, 0); }
    return { scene: t.scenes[k.goal].id, note: !ok ? NONE : (s.work.source !== 'none' && this.sounds.note) || (s.desk.held && this.on ? 'Held. Tap the picture to go on' : '') };
  }
  /** How much of an old picture is there still. While the light is held it goes out under the limit, and not over it. */ private get left() { return Math.max(0, this.old?.left ?? 0); } /** For the worker: what stood on the screen when the hold began, until its first picture is there. */ private there: ImageBitmap | undefined; /** The hold has begun inside a film that ran without one: a picture of that film can still be on its way, and it is seen. */ private open = false;
  /** While a bar repeats, and a moment after it, each picture comes only so far as the light may go. Else nothing stands between the worker and the page. */
  private hold(on: boolean, w: number, h: number): [held?: Held, live?: Live] { const p = this.stream!; if (on) { this.tail = true; this.whole = 0; /* one is being drawn, one can wait */ this.from = p.count + 2; } else if (!this.tail) { if (this.held) this.held = p.live = null; return []; } const q = this.keep(w, h); p.live = (b, much, seen, room) => { if (!seen) { /* the limit knows it (Calm.saw) */ if (this.open) q.put(b, w, h, 1); return; } this.open = false; this.there = undefined; this.heard(room); q.put(b, w, h, much); this.unshown = true; this.came(much, p.count); if (!this.on) this.hand?.draw(); }; return [q, { t: this.time, most: 1, seen: true, hold: this.holds, there: this.there, left: this.left, puts: this.puts }]; }
  private keep(w: number, h: number): Held { let q = this.held; if (!q) { q = this.held = new Held(); const on = !this.goesOn; if (on) { this.holds++; this.told = []; this.room = { black: true, spare: 2 }; } /* the hold goes on, and the worker has not heard of it yet: it begins with what stands there now */ const news = on || this.open || !!this.there; this.goesOn = false; this.there = undefined; this.open = on && !this.stood; if (this.stood && on) this.stream?.leave(); /* the film before has a picture on its way, and it is not shown over what stands */ const base = this.stood ?? (on ? this.stream?.last : null); if (base) q.put(base, w, h, 1); if (this.stood && news) this.there = small(q.canvas); } this.stood = null; return q; }
  /** For the tests and the contact picture: one moment of a piece, on any canvas. */
  still(g: CanvasRenderingContext2D, w: number, h: number, piece: Piece, u: number, more: Partial<Look> & { over?: Strengths; time?: number } = {}, x = 0, y = 0) { const s = this.s; g.setTransform(1, 0, 0, 1, x, y); return this.glassOf(s).copy(g, w, h, this.one(w, h, piece, u, more)); }
  private one(w: number, h: number, piece: Piece, u: number, { t, ...more }: Partial<Look> & { over?: Strengths; time?: number } = {}) { return this.alone(this.s, { row: [piece], at: u * piece.beats, step: 0, round: 0, t, time: more.time ?? 0 }, { density: .5, size: .5, trail: 0, ears: SILENT, ...more, w, h }, more.over); }
  /** Many moments, or pictures that `roll` has made, as pixels. */
  sheet(w: number, h: number, cols: number, list: ([Piece, number, Partial<Look>?] | Frame)[]) { return this.glassOf(this.s).sheet(w, h, cols, list.map(q => Array.isArray(q) ? this.one(w, h, q[0], q[1], q[2]) : q)); }
  /** For the tests: a film picture by picture, as an export draws it. `tell` says what is heard. Gives what draws the next one, so many seconds later. */
  roll(w: number, h: number, walk: Walk, more: Partial<Look> & { over?: Strengths }, tell: () => Ears) { const s = this.s, t = themeOf(s.work), ink = inkOf(t, paletteAt(s.work), s.work.drift / 100), long = beatOf(s.work), of = (m: Mark) => picture(t, m.piece, m.u, { density: .5, size: .5, trail: .6, ...more, w, h, ears: tell(), long, t: m.t, run: m.run }, ink), past = t.light ? new Past(t, walk.place, long, m => of(m).layers[0].numbers) : null; let time = 0;
    const next = (seconds: number): Frame => { time += seconds; if (past) past.go(walk, seconds, long); else walk.go(seconds / long); const f = of({ piece: walk.piece, u: walk.u, t: walk.t, run: walk.run }); if (past) f.trail = past.trail(); f.over = this.over(s, more.over ?? {}, time, 0, tell(), w, h); return f; };
    return Object.assign((g: CanvasRenderingContext2D, seconds: number, x = 0, y = 0) => { const f = next(seconds); g.setTransform(1, 0, 0, 1, x, y); return this.glassOf(s).copy(g, w, h, f); }, { /** It is not drawn yet: for `sheet`. */ next, /** The same picture, drawn from nothing: from what Keep would store. */ alone: (g: CanvasRenderingContext2D) => { const p: Place = JSON.parse(JSON.stringify({ ...walk.place, time, past: past?.behind })); return this.glassOf(s).copy(g, w, h, this.alone(s, p, { density: .5, size: .5, trail: .6, ...more, w, h, ears: tell() }, more.over)); } }); }
  /** Play draws through the same worker while this film stands. */ get pipe() { return this.stream ??= new Stream(address()); }
  /** For the tests. */ get stats() { const k = this.walk; return { pictures: this.stream?.count ?? 0, sharp: this.stream?.pace.scale ?? 1, pos: this.pos, step: k?.step ?? 0, kind: k?.piece.kind, scene: k ? themeOf(this.s.work).scenes[k.scene].id : '', door: k?.piece.door, u: k?.u ?? 0, t: k?.t ?? 0, ears: this.ear.heard, on: this.sounds.on, audio: this.sounds.ctx?.state ?? '' }; }
}
export const host = new Host();

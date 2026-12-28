// The film while a hand plays it. It takes over from the film of Watch in the place where that one stands, and gives it back the same way. The hand,
// the held effects and a scene that waits for the bar are laid into it; the picture itself is made by the same engine and in the same worker.
import { inkOf, picture, type Triple } from '../engine/film.ts';
import { Calm } from '../engine/calm.ts';
import { Past, type Mark } from '../engine/past.ts';
import type { Ears, Frame, Theme } from '../engine/types.ts';
import { Walk, type Inks, type Place } from '../engine/walk.ts';
import type { Host } from '../mirrors/vdo/host.ts';
import { Follower, type Bands } from '../mirrors/vdo/ear.ts';
import { beatOf, dress, paletteAt, pick, rules, themeOf, visit, type Source, type St } from '../mirrors/vdo/types.ts';
import { THEMES } from '../themes/index.ts';
import { EFFECTS, type Strengths } from '../effects/index.ts';
import { BAR, Ear, nextBar, Taps } from './beat.ts';
import { Fingers } from './hand.ts';
import { Loop } from './loop.ts';
import { HOLDS, laid, ready, type Hold } from './mix.ts';
import { blow, handed, kept } from './repeat.ts';

/** A scene that waits. `at`: the beat on which it stands. `told`: the walk knows it and is on its way; `door`: beats of each of its doors. `need`: beats that it still takes. */
export interface Cue { theme: string; scene: string; at: number; told: boolean; need: number; door?: number; /** The film before it: until the way has left the old scene, Watch gets that. */ was?: St['work'] }
/** Colours that wait. `at`: the beat on which they come. */ export interface Tint { palette: string; at: number }
/** Something that a hand or a key does. It is all that changes the film from outside, so a second film that gets the same ones at the same steps is the same film. */
export type Act = ['size', w: number, h: number] | ['down', id: number, x: number, y: number] | ['move', id: number, x: number, y: number] | ['up', id: number] | ['none'] | ['call', theme: string, scene: string] | ['hold', h: Hold, on: boolean] | ['tap'] | ['pace', by: number] | ['tint', palette: string] | ['loop'] | ['stay'] | ['release'] | ['source', of: Source] | ['warm', theme: string];
/** The low, the middle, the high part and all of what is heard, in dB, or nothing. */ export type Heard = Bands | null;
/** All that a film knows, as plain data. */ export type Saved = ReturnType<PlayFilm['save']>;
/** Beats of a door here, where no bar waits for it. */ const DOOR = 2;
/** The new scene stands on the bar: so many beats before it the way there begins, in thirds: the loop runs home, a door out, a door in. A pad that is hit with less than `LEAST` beats left means the bar after: a faster way would be a cut. */ const LEAD = 3, LEAST = 2;
/** Seconds in which colours go over, on the bar. */ const FAST = .15;
/** Seconds in which another theme comes over the last picture. */ const OVER = .35;
/** An effect is there at once, and gone in so many seconds. */ const GONE = .05;
/** Another size, with the picture that is on it: a new one can come over it in part. */
export function resize(c: HTMLCanvasElement, w: number, h: number) { if (c.width === w && c.height === h) return; const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d', { alpha: false })!.drawImage(c, 0, 0); c.width = w; c.height = h; c.getContext('2d', { alpha: false })!.drawImage(o, 0, 0, w, h); }
/** Half of a picture, in shorter sides. */ const halves = (w: number, h: number): [number, number] => { const m = Math.min(w, h); return [w / m / 2, h / m / 2]; };
export class PlayFilm {
  s: St; readonly fingers = new Fingers(); readonly held = new Set<Hold>(); readonly taps = new Taps(); readonly ear = new Ear(); /** The bar of the hand that repeats. */ readonly loop = new Loop(); cue: Cue | null = null; /** One that was tapped when the walk was on its way to `cue`: it comes a bar later. */ private after: Cue | null = null; tint: Tint | null = null; /** Beats since the start of Play; a bar begins at each fourth. */ beat = 0; /** Seconds of a beat. */ long: number;
  /** Seconds since it began. The clock of everything here. */ t = 0; walk: Walk; private past: Past | null = null; private time = 0; private owe = 0; /** A person has tapped: the ear says nothing until another sound is chosen. */ private tapped = false; /** When the pad that is on was hit again. */ private hit = -9; private follower = new Follower(); private host: Host; private much: Record<Hold, number> = { glitch: 0, zoom: 0, invert: 0, freeze: 0 }; private eye = { x: 0, y: 0 };
  private shown: { density: number; size: number; trail: number; triple: Triple | null; was: Triple | null; fade: number }; private over: Strengths; private since = -9; /** Looks at the light where the page draws. */ calm = new Calm(); private scratch: HTMLCanvasElement | null = null; private place: [number, number] = [2, 2]; /** Pictures shown, and those that the limit of the light held back in part. */ stats = { shown: 0, held: 0 };
  /** Shows a picture: so much of it over the last one. */ show: (p: CanvasImageSource, much: number) => void = () => {};
  constructor(host: Host, s: St, saved?: Saved) { this.host = host; this.s = s; const from = saved?.from ?? host.moment; this.long = beatOf(s.work); const w = s.work; this.shown = { density: w.density / 100, size: w.size / 100, trail: w.trail / 100, triple: null, was: null, fade: 1 }; this.over = Object.fromEntries(EFFECTS.map(e => [e.id, w.over[e.id] / 100])); this.walk = this.fresh(from); if (saved) this.load(saved); else if (w.bar) this.take(host); }
  /** The recorded bar of the film goes on, with its hand where it is. From here on the loop has it, and not the state. */
  private take(host: Host) { const b = host.repeat(this.s); if (!b) return; const { fingers, loop, t, beat } = b.now(...halves(...host.place), this.long); Object.assign(this.fingers, fingers.copy()); Object.assign(this.loop, loop); this.t = t; this.beat = beat; const { bar: _, ...work } = this.s.work; this.s = { ...this.s, work }; }
  /** The same film again, from its data. Both sides of a second screen begin like this, so they are the same to the last number. */
  save() { const { s, beat, long, t, time, owe, cue, after, tint, hit, tapped, much, eye, shown, over, since } = this, k = this.walk; return { s, plain: { beat, long, t, time, owe, cue, after, tint, hit, tapped, much, eye, shown, over, since }, held: [...this.held], fingers: { ...this.fingers }, taps: { ...this.taps }, ear: { ...this.ear }, follower: { ...this.follower }, loop: { ...this.loop }, walk: k.save(), from: { ...k.place, time, ...(this.past ? { past: this.past.behind } : {}) } as Place }; }
  private load(q: Saved) { Object.assign(this, q.plain); this.held.clear(); q.held.forEach(h => this.held.add(h)); Object.assign(this.fingers, q.fingers); Object.assign(this.taps, q.taps); Object.assign(this.ear, q.ear); Object.assign(this.follower, q.follower); Object.assign(this.loop, q.loop); this.walk.load(q.walk); }
  get theme(): Theme { return themeOf(this.s.work); }
  private fresh(from: Place | ReturnType<typeof visit>): Walk { if ('row' in from) this.time = from.time ?? 0; const t = this.theme, k = new Walk(t, () => ({ ...rules(this.s), long: this.long, quick: this.cue?.door ?? DOOR }), from); this.past = t.light ? new Past(t, 'row' in from ? from : k.place, this.long, m => this.of(m).layers[0].numbers) : null; return k; }

  // ---- what a hand does ----
  act(a: Act) {
    const f = this.fingers, { t, beat } = this; switch (a[0]) {
      case 'size': f.pad = [a[1], a[2]]; break; case 'down': f.down(a[1], a[2], a[3], t, beat); break; case 'move': f.move(a[1], a[2], a[3], t, this.long); break; case 'up': f.up(a[1], t, beat); break; case 'none': f.none(t, beat); break;
      case 'call': this.call(a[1], a[2]); break; case 'hold': this.hold(a[1], a[2]); break; case 'tap': this.tap(); break; case 'pace': this.pace(a[1]); break; case 'tint': this.colour(a[1]); break; case 'loop': this.loop.tap(beat); if (this.loop.state === 'off') f.play(null, t, beat, this.long); break; case 'stay': f.stay = true; break; case 'release': f.release(t, beat); break; case 'warm': this.warm(a[1]); break;
      case 'source': this.tapped = false; this.s = { ...this.s, work: { ...this.s.work, source: a[1] } }; break;
    }
  }
  /** A pad: its scene waits for the bar. The same pad again, or the scene that is on: nothing waits any more. */
  call(theme: string, scene: string) {
    const c = this.waiting, on = this.on, same = (q: { theme: string; scene: string } | null) => !!q && q.theme === theme && q.scene === scene; if (same(on) && !c) { this.hit = this.fingers.struck = this.t; return; } if (same(c) || same(on)) { if (this.cue?.told) this.after = same(on) && !same(c) ? { theme, scene, at: this.cue.at + BAR, told: false, need: LEAST } : null; else { this.cue = null; if (this.tint) this.tint.at = nextBar(this.beat); } return; }
    if (this.cue?.told) this.after = { theme, scene, at: this.cue.at + BAR, told: false, need: LEAST }; else this.cue = { theme, scene, at: theme === this.s.work.theme ? nextBar(this.beat, LEAST) : nextBar(this.beat), told: false, need: LEAST }; this.join(); if (theme !== this.s.work.theme) this.warm(theme);
  }
  /** The pad that waits, and the one that is on. */ get waiting(): Cue | null { return this.after ?? this.cue; }
  get on() { const w = this.walk; return { theme: this.s.work.theme, scene: this.theme.scenes[this.cue?.told ? w.scene : w.goal].id }; }
  hold(h: Hold, on: boolean) { if (on) this.held.add(h); else this.held.delete(h); }
  /** The colours of a palette of this theme wait for the bar. The same ones again, or those that are on: none wait any more. */
  colour(palette: string) { const now = this.s.work.palette; this.tint = palette === this.tint?.palette || palette === now || !this.theme.palettes.some(p => p.id === palette) ? null : { palette, at: nextBar(this.beat) }; this.join(); }
  /** A scene of this theme and colours that both wait come together. */ private join() { const c = this.cue; if (this.tint && c && c.theme === this.s.work.theme) this.tint.at = c.at; }
  /** The tempo by so many more or less, from a whole number to a whole number. As a tap it is stronger than the ear, and the bar stays where it is. */
  pace(by: number) { this.tapped = true; this.long = 60 / Math.max(40, Math.min(160, Math.round(60 / this.long) + by)); }
  tap() { const { long, beat } = this.taps.tap(this.t), was = this.beat; if (long) { this.tapped = true; this.long = long; this.at(Math.round((was - beat) / BAR) * BAR + beat); } else if (beat === 0) this.at(Math.round(was / BAR) * BAR); }
  /** The bar stands at another place. What waits waits for its bar, and the film itself goes on where it is. */
  private at(beat: number) { const d = beat - this.beat; if (Math.abs(d) < 1e-6) return; this.beat = beat; const c = this.cue, q = this.tint;
    // the bar has gone over something that was nearly there: it ends its way now, and does not wait a whole bar more
    if (q) { const at = nextBar(beat, 0); q.at = q.at - beat + d < .5 && at - beat > 1 ? beat : at; } if (c && c.theme !== this.s.work.theme) c.at = nextBar(beat, 0); else if (c) { const at = Math.max(c.at, nextBar(beat, c.need * (c.told ? .5 : .7))); c.at = c.told && c.need <= 1 && at - beat > 1 + c.need ? beat + c.need : at; /* only when the doors have no more room, while the way is still in the old scene, are they shorter */ if (c.told && this.walk.piece.kind === 'loop' && c.at - beat < 2 * c.door! + .05) c.door = Math.max(.05, c.at - beat - .05) / 2; this.join(); } if (this.after) this.after.at = nextBar(this.cue!.at, LEAST); this.loop.moved(d, beat); }
  /** The state for Watch: the film as it stands. A scene that is on its way comes, with the colours that wait for it; while the way is still in the old scene that one stays as it was. What only waits is over. */
  get state(): St {
    const k = this.walk, c = this.cue, gone = !!c?.told && !(k.piece.kind === 'loop' && k.waits), base = c?.told && !gone ? { ...c.was!, source: this.s.work.source } : this.s.work, w = gone && this.tint ? { ...base, palette: this.tint.palette, first: false } : base, place = k.place, bar = kept(this.loop);
    return { ...this.s, work: { ...w, scene: this.theme.scenes[gone ? place.row.at(-1)!.visit.scene : k.scene].id, speed: Math.max(0, Math.min(100, Math.round(100 * Math.log(60 / this.long / 40) / Math.log(4)))), from: JSON.parse(JSON.stringify({ ...place, time: this.time, ...(this.past ? { past: this.past.behind } : {}) })), ...(bar ? { bar } : {}) } };
  }

  // ---- time ----
  private go(dt: number, b: Heard) {
    const long = this.long; this.loop.now(this.fingers, this.t, this.beat, long); this.t += dt; this.beat += dt / long; this.loop.go(dt / long); const h = this.held.has('freeze'); if (h) this.owe += dt;
    // after a freeze the film runs until it is in its place in the bar again: whole bars are not missed
    if (!h && this.owe > 0) this.owe %= BAR * long; const more = h ? 0 : Math.min(this.owe, dt * 1.5), d = h ? 0 : dt + more; if (!h) this.owe -= more; this.time += d;
    const c = this.cue, own = !!c && c.theme === this.s.work.theme; this.walk.by = null; if (c && !h) { const left = c.at - this.beat; if (!own) { if (left < 1e-6) this.enter(c); } else {
      if (!c.told && left <= LEAD) this.tell(c, left); if (c.told) { /* from the start of this step, in beats of the walk */ this.walk.by = this.walk.total + (left + dt / long) * (dt > 0 ? d / dt : 1); c.need = Math.max(0, left); if (left < 1e-6) { this.cue = this.after; this.after = null; } } } }
    // the scene stands: when the bar comes too near for what is still to go, it is the bar after
    if (c && h && own) while (c.at - this.beat < c.need * .7) { c.at += BAR; this.join(); if (this.after) this.after.at += BAR; }
    const q0 = this.tint; if (q0 && q0.at - this.beat < 1e-6) { this.tint = null; this.shown.was = this.shown.triple; this.shown.fade = 0; this.s = { ...this.s, work: { ...this.s.work, palette: q0.palette, first: false } }; }
    // the scene stands in a freeze, and its echo goes on: so a finger draws in the light that stands
    if (this.past) this.past.go(h ? { piece: this.walk.piece, u: this.walk.u, t: this.walk.t, go() {} } as unknown as Walk : this.walk, h ? dt : d, long); else this.walk.go(d / long);
    this.follower.step(dt, b, this.s.work.hold / 100);
    if ((this.s.work.source === 'mic' || this.s.work.source === 'file') && !this.tapped) { const e = this.ear.hear(this.t, b ? b[0] : null); if (e) { this.long += (e.long - this.long) * (Math.abs(e.long / this.long - 1) < .04 ? .5 : 1); const now = (this.t - e.at) / this.long; let off = (now - this.beat) % 1; off -= Math.round(off); if (Math.abs(off) > .02) this.at(this.beat + off * (Math.abs(off) < .2 ? .5 : 1)); } }
    const q = this.shown, w = this.s.work, k = 1 - Math.exp(-dt / .1), to = (a: number, b: number) => Math.abs(b - a) < .0015 ? b : a + (b - a) * k; q.density = to(q.density, w.density / 100); q.size = to(q.size, w.size / 100); q.trail = to(q.trail, w.trail / 100); q.fade = Math.min(1, q.fade + dt / FAST);
    for (const id of HOLDS) this.much[id] = this.held.has(id) ? 1 : dt > GONE * 3 || this.much[id] < .04 ? 0 : id === 'zoom' ? this.much[id] * Math.exp(-dt / GONE) : 0;
  }
  /** The way to the next scene begins, so that it stands on the bar. Its colours come on the bar too, but not where a person has chosen others for it. */
  private tell(c: Cue, left: number) {
    const s = this.s, free = !!this.theme.free, n = pick(s, c.scene), { palette, first } = s.work; c.told = true; c.was = s.work; c.door = left / (free ? 2 : 3); this.s = { ...n, work: { ...n.work, palette, first } }; if (!this.tint && (palette !== n.work.palette || first)) this.tint = { palette: n.work.palette, at: c.at };
    this.walk.next(free ? { scene: visit(this.s).scene } : { visit: { ...visit(this.s), shift: undefined } }, () => c.door!);
  }
  /** The bar is here, and with it another theme: it comes over the last picture. */
  private enter(c: Cue) {
    this.cue = this.after; this.after = null; this.tint = null; this.s = pick(dress(this.s, THEMES.find(t => t.id === c.theme)!), c.scene); const q = this.shown, w = this.s.work; q.was = q.triple = null; q.fade = 1; q.density = w.density / 100; q.size = w.size / 100; q.trail = w.trail / 100; this.walk = this.fresh({ ...visit(this.s), shift: undefined }); this.since = this.t;
  }

  // ---- the picture ----
  private ink() { const q = this.shown, of = inkOf(this.theme, paletteAt(this.s.work), this.s.work.drift / 100); return (l: Inks, t: number): Triple => { const to = of(l, t), k = q.fade * q.fade * (3 - 2 * q.fade), was = q.was; return q.triple = was && k < 1 ? to.map((c, i) => c.map((v, n) => was[i][n] + (v - was[i][n]) * k)) as Triple : to; }; }
  /** What is heard, and a finger that comes down is a blow, as a drum is. */
  private ears(): Ears { return blow(this.host.ears(this.follower.heard, this.s), this.t - this.fingers.struck); }
  private of(m: Mark): Frame {
    const [w, h] = this.place, t = this.theme, q = this.shown, base = { density: q.density, size: q.size, trail: q.trail }, hand = this.fingers.alive(this.t, this.beat, this.long) ? this.fingers.touch(this.t, this.beat, this.long) : null;
    return handed(t, base, hand, a => picture(t, m.piece, m.u, { ...a, w, h, long: this.long, ears: this.ears(), t: m.t }, this.ink()));
  }
  frame(): Frame {
    const [w, h] = this.place, m = Math.min(w, h), f = this.of({ piece: this.walk.piece, u: this.walk.u, t: this.walk.t }); if (this.past) f.trail = this.past.trail(); const two = this.fingers.turned(this.beat), t = this.fingers.touch(this.t, this.beat, this.long);
    if (this.fingers.on) this.eye = { x: t.x, y: t.y }; else if (!this.much.zoom) this.eye = { x: 0, y: 0 }; const on = HOLDS.some(h => this.much[h] > 0), other = Math.abs(two.turn) > 1e-3 || Math.abs(two.zoom - 1) > 1e-3, hit = Math.exp(-(this.t - this.hit) * 7), own = EFFECTS.some(e => (this.over[e.id] ?? 0) > 0);
    if (on || other || own || hit > .01) f.over = laid(this.over, { seed: this.s.work.seed, t: this.time, loop: 0, kick: this.s.work.kick / 100 }, this.host.ears(this.follower.heard, this.s), w / m, h / m, this.much, two, this.eye, this.beat, hit); return f;
  }
  private made: Frame | null = null; /** Seconds since the last picture that was drawn. */ private gone = 0;
  /** Time goes on by `dt` seconds, with what is heard. The picture of this moment is made, also when nobody draws it: the colours of the next change begin with it. */
  tick(dt: number, b: Heard, w: number, h: number) { const m = Math.min(w, h); this.place = [w, h]; this.fingers.w = w / m / 2; this.fingers.h = h / m / 2; this.go(dt, b); this.gone += dt; this.made = this.frame(); }
  /** A person looks at it while it runs; a test that takes its own steps does not. */ seen = false;
  /** The pictures of the worker come to this film. */ takes() { this.host.pipe.live = (b, much, _, room) => { this.host.heard(room); this.stats.shown++; if (much < 1) this.stats.held++; this.show(b, much); }; }
  /** Draws the picture of now. `less`: with so much of the px. */
  draw(less = 1) {
    const f = this.made; if (!f) return; const [W, H] = this.place, w = Math.max(2, Math.round(W * less)), h = Math.max(2, Math.round(H * less)), most = this.t - this.since < OVER ? Math.min(1, this.gone / (OVER * .3)) : 1, p = this.host.pipe, /* the hold of Watch goes on: one that begins behind it would forget the turns of now */ live = { t: this.t, most, seen: this.seen, hold: this.host.holds, puts: this.host.puts }; this.gone = 0;
    if (p.ready) { this.takes(); p.ask(w, h, f, this.theme.id, live); return; }
    const c = this.scratch ??= document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } if (!this.host.glassOf(this.s).copy(c.getContext('2d')!, w, h, f)) return; this.stats.shown++; this.show(c, this.calm.look(c, this.seen ? performance.now() / 1000 : this.t, most));
  }
  /** Both, for a film with nothing beside it. */ step(dt: number, w: number, h: number) { const m = Math.min(w, h); this.fingers.pad = [w / m / 2, h / m / 2]; this.tick(dt, null, w, h); this.draw(); }
  /** Until the first picture is there the film stands. */ get waits() { const p = this.host.pipe; return p.ready && !this.stats.shown; }
  /** Makes the shaders of a theme ready. */
  warm(theme: string) { const t = THEMES.find(q => q.id === theme); if (!t) return; const s = pick(dress(this.s, t), t.entries[0].scene), w = themeOf(s.work), v = visit(s), f = picture(w, { kind: 'loop', visit: v, beats: w.scenes[v.scene].beats }, 0, { density: .5, size: .5, trail: 0, w: 8, h: 8, ears: { bass: 0, high: 0 } }, inkOf(w, paletteAt(s.work))); f.over = ready(this.over); this.host.pipe.warm(theme, f); }
  end() { this.host.pipe.live = null; this.loop.end(); this.fingers.release(this.t, this.beat); this.fingers.none(this.t, this.beat); this.held.clear(); }
}

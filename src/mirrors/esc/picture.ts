// The picture of esc: the scene of the engine in its colours, and on it the pan, the bands or the ring. The scene is the work, so it has all the
// colour; what stands on it is flat, dark glass with white lines. Everything is worked out from the state, the clock of the sound and the size.
import { colours, css, lift, mix, MOODS, NAMES, rgb, SCALES, SCENES, slots, under, type Frame, type Note, type RGB } from '#esc';
import type { Draw, Pen } from '../../contract.ts';
import { FONT } from '../../strip/strip.js';
import type { Now, S } from './sound.ts';
import type { Work } from './types.ts';

const TAU = Math.PI * 2;
// ---- where the fields are: the places of the pan of the real app ----
export interface Spot { n: number; x: number; y: number; r: number }
/** The pan in a picture of w by h: its middle, its size, and the nine fields. Low notes at the foot, left and right in turn. */
export function pan(w: number, h: number): { x: number; y: number; r: number; spots: Spot[] } {
  const d = Math.min(w, h) * 0.9, x = w / 2, y = h / 2, spots: Spot[] = [{ n: -1, x, y, r: d * 0.15 }];
  for (let i = 0; i < 8; i++) { const a = (Math.floor(i / 2) + 0.5) / 8 * (i % 2 ? 1 : -1) * TAU; spots.push({ n: i, x: x + d * 0.35 * Math.sin(a), y: y + d * 0.35 * Math.cos(a), r: d * 0.095 }); }
  return { x, y, r: d / 2, spots };
}
/** The field under a finger, x and y in the same px as w and h; null: beside them. A field takes a finger that is a little beside it, `reach` px at least from its middle. */
export function fieldAt(x: number, y: number, w: number, h: number, reach = 24): number | null {
  let best: number | null = null, near = 1; for (const s of pan(w, h).spots) { const d = Math.hypot(x - s.x, y - s.y) / Math.max(s.r * 1.12, reach); if (d < near) { near = d; best = s.n; } } return best;
}
/** Nine bands, the high notes at the top. y: 0 to 1 from the top. */
export const bandAt = (y: number) => 7 - Math.max(0, Math.min(8, Math.floor(y * 9)));
export const onRing = (x: number, y: number, w: number, h: number) => Math.hypot(x - w / 2, y - h / 2) < Math.min(w, h) * 0.47;
/** "B♭3", and "B flat 3" for a voice. */
export const noteName = (mood: string, n: number, spoken = false) => { const s = SCALES[MOODS[mood].scale], m = n < 0 ? s.ding : s.notes[n], t = NAMES[m % 12]; return `${spoken ? t.replace('♯', ' sharp').replace('♭', ' flat') + ' ' : t}${Math.floor(m / 12) - 1}`; };

// ---- colours ----
interface Look { c: RGB[]; b: RGB[] }
/** A palette that is nearly black, Night, keeps its hues and gets enough light to be seen as a colour: its brightest part goes to 132 of 255. */
const lookOf = (w: Work, night: boolean): Look => { const q = colours(night ? 'night' : w.colour, w.mood), c = slots(q.c).map(rgb), top = Math.max(...c.flat()), k = top < 90 ? 132 / top : 1, up = (l: RGB) => { const m = (l[0] + l[1] + l[2]) / 3; return l.map(v => Math.max(0, Math.min(255, (k > 1 ? m + (v - m) * 1.5 : v) * k))); }; return { c: c.map(up), b: q.b.map(rgb) }; };
const over = (a: Look, b: Look, k: number): Look => ({ c: b.c.map((c, i) => mix(a.c[i], c, k)), b: b.b.map((c, i) => mix(a.b[i], c, k)) });
const smooth = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };

/** Seconds: colours glide, one scene goes over into the next, a field stays lit, a ring leaves it, the pan goes away in Full. */
const COLOUR = 1.1, SCENE = 0.9, LIT = 1.4, PULSE = 0.8, AWAY = 0.35;
/** The clock of the scenes starts here: at 0 some of them are still empty. */
const T0 = 60;
const canvas = (w: number, h: number): HTMLCanvasElement | OffscreenCanvas => typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
const penOf = (c: HTMLCanvasElement | OffscreenCanvas) => c.getContext('2d') as Pen;

export class Picture {
  private ground: HTMLCanvasElement | OffscreenCanvas | null = null; private scene: HTMLCanvasElement | OffscreenCanvas | null = null; private old: HTMLCanvasElement | OffscreenCanvas | null = null;
  private look: Look | null = null; private from: Look | null = null; private to: Look | null = null; private key = ''; private t0 = -9; private name = ''; private s0 = -9; private drawn = -9; private shown = 1; private last = 0; private painted = ''; private grounded = -9;
  /** Something still glides: the picture wants more frames, also with no sound. */ moving = false;
  /** ms of the last frame, and of the scene in it. */ ms = 0; sceneMs = 0;

  /** `flows`: more frames come. Without them all is at its end at once. */
  draw({ g, w, h, s, t }: Draw<S>, now: Now, slow: boolean, flows: boolean) {
    const s0 = performance.now(), d = Math.max(1, Math.min(3, globalThis.devicePixelRatio || 1)), W = Math.max(1, Math.round(w / d)), H = Math.max(1, Math.round(h / d)), dt = Math.min(0.1, Math.max(0, t - this.last)); this.last = t; const glides = flows && !slow;
    // the colours: at once when all is still, else they glide
    const night = s.desk.view === 'breathe' && s.work.breath === 'sleep', key = `${night ? 'night' : s.work.colour} ${s.work.mood}`;
    if (key !== this.key) { this.key = key; this.from = this.look; this.to = lookOf(s.work, night); this.t0 = this.from && glides ? t : -9; }
    const k = smooth((t - this.t0) / COLOUR); this.look = k >= 1 || !this.from ? this.to! : over(this.from, this.to!, k);
    this.paintGround(W, H, t, now, slow); this.paintScene(W, H, s, t, now, slow, glides);
    g.imageSmoothingEnabled = true; g.drawImage(this.ground!, 0, 0, w, h); g.drawImage(this.scene!, 0, 0, w, h);
    // the lines of the engine are fine: their light a second time makes them carry over a bright ground
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(this.scene!, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const gone = 1 - (t - this.s0) / SCENE; if (this.old && gone > 0) { g.globalAlpha = smooth(gone); g.drawImage(this.old, 0, 0, w, h); g.globalAlpha = 1; } else this.old = null;
    g.save(); g.scale(w / W, h / H); const away = s.desk.see === 1 ? 0 : 1; this.shown += Math.sign(away - this.shown) * Math.min(Math.abs(away - this.shown), glides ? dt / AWAY : 1);
    if (s.desk.view === 'breathe') this.ring(g, W, H, s, now); else if (this.shown > 0) { g.globalAlpha = this.shown; if (s.desk.view === 'play' && s.desk.pad === 'slide') this.bands(g, W, H, s, now, slow); else this.pan(g, W, H, s, now, slow); }
    if (now.ends && s.desk.see !== 1) { g.globalAlpha = 0.9; word(g, `Stops in ${now.ends > 60 ? `${Math.ceil(now.ends / 60)} min` : `${Math.ceil(now.ends)} s`}`, W - 12, 18, 14, '#fff', 'right'); }
    g.restore(); this.moving = k < 1 || !!this.old || this.shown !== away || [...now.hits.values()].some(q => performance.now() - q < LIT * 1000); this.ms = performance.now() - s0;
  }

  /** The gradient under all: four lights of the palette over its own dark ground, as in the real app. Here they live: they wander, swell with the breath, and one flares at each note. Drawn small, shown large. */
  private paintGround(W: number, H: number, t: number, now: Now, slow: boolean) {
    const w = Math.max(2, W >> 2), h = Math.max(2, H >> 2), L = this.look!, key = `${w} ${h} ${L.c.join()} ${L.b.join()}`; if (key === this.painted && (!now.on && !now.hits.size || t - this.grounded < 1 / 31)) return; this.painted = key; this.grounded = t;
    if (!this.ground || this.ground.width !== w || this.ground.height !== h) this.ground = canvas(w, h); const g = penOf(this.ground), base = g.createLinearGradient(0, 0, w * 0.17, h);
    base.addColorStop(0, css(L.b[0], 1)); base.addColorStop(0.55, css(mix(L.b[0], L.b[1], 0.5), 1)); base.addColorStop(1, css(L.b[1], 1)); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (const [i, x, y, rx, ry, a] of [[3, 0.08, 1, 0.9, 0.4, 0.7], [2, 0.82, 0.8, 1.3, 0.56, 0.85], [1, 0.02, 0.42, 1.2, 0.52, 0.9], [0, 0.88, 0.06, 1.1, 0.48, 0.85]]) {
      const q0 = now.t * 0.16 + i * 1.7, go = slow ? 0 : 0.17; let flare = 0; for (let n = i - 1; n < 8; n += 4) flare = Math.max(flare, this.lit(now, n).level); const big = 0.92 + 0.2 * now.size + 0.22 * flare, bright = Math.min(1, a * (0.86 + 0.24 * now.size + 0.4 * flare));
      g.save(); g.translate((x + go * Math.sin(q0)) * w, (y + go * 0.8 * Math.cos(q0 * 0.77)) * h); g.scale(rx * w * big, ry * h * big); const q = g.createRadialGradient(0, 0, 0, 0, 0, 0.7); q.addColorStop(0, css(L.c[i], bright)); q.addColorStop(0.5, css(L.c[i], bright * 0.45)); q.addColorStop(1, css(L.c[i], 0)); g.fillStyle = q; g.fillRect(-0.7, -0.7, 1.4, 1.4); g.restore();
    }
  }
  /** The scene has half the px of the page and at most 30 frames a second, as in the real app. */
  private paintScene(W: number, H: number, s: S, t: number, now: Now, slow: boolean, glides: boolean) {
    const name = s.work.scene === 'mood' ? MOODS[s.work.mood].scene : s.work.scene, size = `${W >> 0}x${H >> 0}`, c = this.scene, same = !!c && c.width === Math.max(1, Math.round(W * this.res)) && c.height === Math.max(1, Math.round(H * this.res));
    if (name !== this.name) { if (this.name && glides && c) { this.old = c; this.scene = null; this.s0 = t; } this.name = name; } else if (same && t - this.drawn < 1 / 31 && this.size === size) return;
    if (!this.scene || !same) this.scene = canvas(Math.max(1, Math.round(W * this.res)), Math.max(1, Math.round(H * this.res))); this.size = size; this.drawn = t; const g = penOf(this.scene), k = this.scene.width / W, t1 = performance.now();
    const f: Frame = { w: W, h: H, t: now.t + T0, size: s.desk.view === 'breathe' && now.session === 'runs' ? now.size : 0.5 + (now.size - 0.5) * 0.4, c: this.look!.c, notes: now.notes.map((q): Note => ({ n: q.n, t: q.t + T0, v: q.v })), speed: slow ? 0.5 : 1, drift: !slow };
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.save(); under(g, f); g.restore(); g.save(); try { SCENES[name](g, f); } catch { /* the sound and the pan go on */ } g.restore(); this.sceneMs = performance.now() - t1;
  }
  private res = Math.min(1, Math.max(1, Math.min(3, globalThis.devicePixelRatio || 1)) * 0.5); private size = '';

  /** How bright each field is, 0 to 1, and how old its rings are. A note of the engine at the time of its sound, one of the hand at the time of the touch. */
  private lit(now: Now, n: number): { level: number; rings: number[] } {
    let level = 0; const rings: number[] = [], add = (age: number, v: number) => { if (age < 0 || age >= LIT) return; level = Math.max(level, (0.55 + 0.45 * v) * (1 - age / LIT) ** 2); if (age < PULSE) rings.push(age / PULSE); };
    for (const q of now.notes) if (q.n === n && !q.own) add(now.t - q.t, q.v); const at = now.hits.get(n); if (at !== undefined) { const age = (performance.now() - at) / 1000; if (age < LIT) add(age, 1); else now.hits.delete(n); } return { level, rings };
  }
  private pan(g: Pen, W: number, H: number, s: S, now: Now, slow: boolean) {
    const p = pan(W, H), a = this.shown, L = this.look!; g.lineWidth = 1.5;
    // the breath goes round the pan
    if (now.on) { const z = slow ? 0.5 : now.size; g.globalAlpha = a * (0.15 + 0.6 * now.size); g.strokeStyle = '#fff'; circle(g, p.x, p.y, p.r * (1.015 + 0.075 * z)); g.stroke(); g.globalAlpha = a; }
    g.fillStyle = 'rgba(9,13,18,.38)'; circle(g, p.x, p.y, p.r); g.fill(); g.strokeStyle = 'rgba(255,255,255,.72)'; g.stroke();
    // a person who comes to play sees where
    if (now.fresh && now.on && !slow) { const k = now.t / 2 % 1; g.globalAlpha = a * (1 - k); circle(g, p.x, p.y, p.r * (0.3 + 0.3 * k)); g.stroke(); g.globalAlpha = a; }
    for (const q of p.spots) {
      const { level, rings } = this.lit(now, q.n), own = L.c[(q.n + 1) % L.c.length], warm = lift(own, 0.6);
      circle(g, q.x, q.y, q.r); g.fillStyle = q.n < 0 ? 'rgba(255,255,255,.14)' : 'rgba(6,9,13,.5)'; g.fill(); if (level > 0.01) { g.fillStyle = glow(own, level); g.fill(); } g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke();
      for (const k of rings) { g.lineWidth = 1.5; g.strokeStyle = css(warm, 0.9 * (1 - k)); circle(g, q.x, q.y, q.r * (slow ? 1.08 : 1 + 1.3 * k)); g.stroke(); }
      if (q.r > 13) word(g, q.n < 0 && now.fresh ? 'Tap' : noteName(s.work.mood, q.n), q.x, q.y, Math.min(q.n < 0 ? 34 : 22, q.r * (q.n < 0 ? 0.48 : 0.5)), inkOn(own, level));
    }
  }
  private bands(g: Pen, W: number, H: number, s: S, now: Now, slow: boolean) {
    const h = H / 9, L = this.look!; for (let i = 0; i < 9; i++) {
      const n = 7 - i, y = i * h, { level, rings } = this.lit(now, n), own = L.c[(n + 1) % L.c.length], warm = lift(own, 0.6); g.fillStyle = n < 0 ? 'rgba(9,13,18,.34)' : 'rgba(9,13,18,.14)'; g.fillRect(0, y, W, h); g.fillStyle = 'rgba(255,255,255,.42)'; if (i) g.fillRect(0, y - 0.5, W, 1);
      if (level > 0.01) { g.fillStyle = glow(own, level); g.fillRect(0, y + 1, W, h - 2); } for (const k of rings) if (!slow) { g.fillStyle = css(warm, 0.5 * (1 - k)); g.fillRect(0, y - h * 0.5 * k, W, h * (1 + k)); }
      if (h > 13) { g.textAlign = 'left'; word(g, noteName(s.work.mood, n), 16, y + h / 2, Math.min(18, h * 0.5), inkOn(own, level), 'left'); }
    }
  }
  /** The ring grows with the breath in and shrinks with the breath out, between two fine circles that show where it goes. */
  private ring(g: Pen, W: number, H: number, s: S, now: Now) {
    const R = Math.min(W, H) * 0.45, x = W / 2, y = H / 2, L = this.look!, runs = now.session === 'runs', at = runs ? now.size : 0, r = R * (0.5 + 0.5 * at);
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.28)'; circle(g, x, y, R); g.stroke(); circle(g, x, y, R / 2); g.stroke();
    circle(g, x, y, r); g.fillStyle = 'rgba(9,13,18,.42)'; g.fill(); g.fillStyle = css(lift(L.c[1], 0.35), 0.1 + 0.32 * at); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    const big = Math.min(38, R * 0.24), small = Math.min(17, R * 0.13), sec = Math.ceil(now.left), t = runs ? now.word : now.session === 'done' ? 'Again' : 'Start';
    // the words stand still while the ring moves round them
    const z = Math.min(big, big * R * 0.86 / width(g, t, big)); word(g, t[0].toUpperCase() + t.slice(1), x, y - small * 0.7, z, '#fff'); g.globalAlpha *= 0.86; word(g, `${NAMED[s.work.breath]} ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, x, y + big * 0.62, small, '#fff');
  }
}
/** The names of the four breaths in the suite. */
export const NAMED: Record<string, string> = { panic: 'Small', calm: 'Double', unwind: 'Even', sleep: 'Night' };
/** The light of a hit: nearly white at first, then the pure colour, then gone. */
const pure = (c: RGB, level: number) => lift(mix(c, c.map(v => v * 255 / Math.max(1, ...c)), 0.55), level > 0.5 ? 0.15 + (level - 0.5) * 1.4 : 0.15), strong = (level: number) => Math.min(1, level * 1.9);
const glow = (c: RGB, level: number) => css(pure(c, level), strong(level));
/** Dark letters on a light field, white ones on all others. */
const inkOn = (c: RGB, level: number) => { const [r, g, b] = pure(c, level).map(v => (v / 255 * strong(level)) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.24 ? '#10141a' : '#fff'; };
const circle = (g: Pen, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); };
const width = (g: Pen, t: string, z: number) => { g.font = `500 ${z}px ${FONT}`; return Math.max(1, g.measureText(t).width); };
function word(g: Pen, t: string, x: number, y: number, z: number, colour: string, align: CanvasTextAlign = 'center') { g.font = `500 ${z}px ${FONT}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = colour; g.fillText(t, x, y + z * 0.355); }

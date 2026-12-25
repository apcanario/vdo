// The sound of rdr: it carries the settings of the suite into the engine, starts and stops it, and has the fingers. The rules of the hand
// come from the page of the real app: which change glides, what a finger on the pad aims at.
import { B, C, H, S, awake, buzz, change, derive, hp, open, padNow, padPitch, padRange, saw, scalePcs, start, stop, turnNow, type Settings, type Voice } from '#rdr';
import type { Beat, Hand } from '../../contract.ts';
import { SET, mod, type St } from './state.ts';

// ---- the settings ----
/** A change of these by hand is no jump: the held voices glide to where it puts them. */
const GLIDES = new Set<keyof Settings>(['hCentre', 'hSpan', 'hGap', 'stageLaps', 'root', 'bProg', 'bOrder', 'unison']);
const SIDE = { rings: 'radar', pad: 'pad', bloom: 'bloom' } as const, same = (a: unknown, b: unknown) => a === b || (Array.isArray(a) && Array.isArray(b) && a.every((x, i) => x === b[i]));
let was: St | null = null;
export function follow(s: St) {
  const old = was, w = s.work, view = SIDE[s.desk.view]; was = s; if (old && old.work === w && C.view === view) return;
  const keys = SET.filter(k => !same(C.P[k], w.P[k])), flip = C.view !== view && (C.view === 'bloom' || view === 'bloom'), own = w.own ? [w.own] : [], other = C.mine[0] !== w.own && !(!C.mine.length && !w.own);
  if (C.view !== view) letGo();
  const put = () => { for (const k of keys) (C.P as Record<string, unknown>)[k] = k === 'bars' ? [...w.P.bars] : w.P[k]; C.scaleKey = w.scale; C.progKey = w.prog; C.mine = own; C.P.bProg = own.length ? B.PROGRESSIONS.length : w.P.bProg; C.view = view; };
  // the first state of all is no change by a hand
  old && (flip || other || C.scaleKey !== w.scale || C.progKey !== w.prog || keys.some(k => GLIDES.has(k) && !(k === 'bProg' && own.length))) ? change(put) : put();
  if (keys.includes('dSync')) C.D = 0;
  derive(); if (C.playing) for (const k of ['pad', 'bass'] as const) if (keys.includes(k)) S.level(k, C.P);
  if (keys.length || !old) { S.apply(C.P, C.playing); saw(C.P.saw); }
}

// ---- on and off ----
let line: { ctx: AudioContext; out: GainNode } | null = null, rest: ReturnType<typeof setTimeout> | undefined;
const ears = new Set<(ctx: AudioContext, out: AudioNode) => void>();
/** For another app of the suite: `f` gets the context and the node through which all sound of rdr passes, at once when it is there, else when it
 *  comes. Connect to it, and take only your own connection away again. Gives back what ends the listening for one that has not come yet. */
export function listen(f: (ctx: AudioContext, out: AudioNode) => void): () => void { if (line) f(line.ctx, line.out); else ears.add(f); return () => ears.delete(f); }
/** The tempo: a lap is the bar, and its beats are the hits of the drum, or parts of the lap that a foot can follow. */
export function beat(): Beat | null {
  if (!C.playing) return null; const P = C.P, free = P.drum > 0 && !P.dSync, bar = free ? 240 / P.dBpm : P.loop, on = P.drum > 0 && P.dSync ? P.dHits : 4; let n = free ? 4 : on; while (bar / n > .85) n *= 2; while (n % 2 === 0 && bar / n < .36) n /= 2;
  return { long: bar / n, at: C.tS - (((free ? C.D : C.T) % 1) + 1) % 1 * bar, bar: n };
}
const loud = (v: number, t: number) => line!.out.gain.setTargetAtTime(v, line!.ctx.currentTime, t);
/** Call it in the event of a touch. */
function wake() {
  clearTimeout(rest);
  if (!line) { line = open(C.P, padNow(C.T)); const l = line; for (const f of [...ears]) { ears.delete(f); f(l.ctx, l.out); } }
  // a phone that is set to silent plays an instrument all the same, as it does with a player of music
  const phone = (navigator as { audioSession?: { type: string } }).audioSession; if (phone) phone.type = 'playback';
  S.wake(); line.out.gain.cancelScheduledValues(line.ctx.currentTime); loud(1, .008);
}
/** When the last tail is gone the phone may sleep: no sound is worked out for nobody. */
function drowse() { clearTimeout(rest); const l = line; if (l) rest = setTimeout(() => { if (!C.playing && !fingers.size) void l.ctx.suspend().catch(() => {}); }, 1000 * Math.min(30, C.P.len + 5 + C.P.loop / 2)); }
export const playing = () => C.playing;
export function play(s: St) { follow(s); if (C.playing) return; wake(); C.flashes = []; C.thumps = []; start(); void awake(true); }
export function halt() { if (C.playing) { stop(); void awake(false); } drowse(); }
/** Everything ends, soon and without a click. */
export function leave() { letGo(); if (line) { line.out.gain.cancelScheduledValues(line.ctx.currentTime); loud(0, .025); } halt(); }

// ---- the fingers: the pad, and a line of the bloom side that is held ----
export interface Finger { v: Voice; /** 0 to 3: its colour. */ slot: number; x: number; y: number; p: number; target: number; moved: number; trail: [number, number, number][]; /** It holds one note and does not aim. */ fixed: boolean }
export const fingers = new Map<number | string, Finger>();
/** Trails that fade after their finger has gone. */
export let ghosts: Finger[] = [];
const FADE = .7;
function aim(t: Finger, x: number, y: number) {
  const [lo, hi] = padRange(), now = S.now(), had = t.target; t.x = x; t.y = y; t.p = hi - y * (hi - lo); t.target = H.nearest(t.p, scalePcs()); t.moved = now;
  if (had && t.target !== had) { const h = hp(); buzz(H.chordPcs(h, H.progress(h, turnNow()).n).includes(mod(t.target, 12)) ? 18 : 10, 30); }
  t.trail.push([x, y, now]); if (t.trail.length > 60) t.trail.shift(); S.bright(t.v, x);
}
function begin(id: number | string, f: (t: Finger) => void, hand: Hand<St, null>) {
  up(id); const slot = [0, 1, 2, 3].find(i => ![...fingers.values()].some(t => t.slot === i)); if (slot === undefined) return;
  wake(); if (!C.playing) S.apply(C.P, false);
  const v = S.touch(), t: Finger = { v, slot, x: 0, y: 0, p: 0, target: 0, moved: v.born, trail: [], fixed: false }; f(t); buzz(15, 30); S.begin(v, t.target); fingers.set(id, t); run(hand);
}
/** x: 0 left to 1 right is brighter; y: 0 at the top is the highest note. */
export function down(id: number | string, x: number, y: number, hand: Hand<St, null>) { begin(id, t => aim(t, x, y), hand); }
/** One note, as long as the finger holds. */
export function hold(id: number | string, note: number, hand: Hand<St, null>) { begin(id, t => { t.fixed = true; t.p = t.target = note; S.bright(t.v, .5); }, hand); }
export function move(id: number | string, x: number, y: number) { const t = fingers.get(id); if (t && !t.fixed) aim(t, x, y); }
/** A finger that holds a line goes on to another one. */
export function slide(id: number | string, note: number) { const t = fingers.get(id); if (t?.fixed && t.target !== note) { t.p = t.target = note; t.moved = S.now(); } }
export function up(id: number | string) {
  const t = fingers.get(id); if (!t) return; fingers.delete(id); if (t.trail.length) ghosts.push(t);
  // a phone opens its sound when the first finger lifts, not when it comes down: then the note of that finger is heard now
  if (line!.ctx.state === 'running') S.lift(t.v); else { S.wake(); setTimeout(() => S.lift(t.v), 350); }
  if (!C.playing) drowse();
}
export function letGo() { for (const id of [...fingers.keys()]) up(id); ghosts = []; }
let frame = 0;
/** Frame after frame while a finger is down or a trail is seen: the note settles, the picture follows. */
function run(hand: Hand<St, null>) {
  if (frame) return; const go = () => {
    const now = S.now(); for (const t of fingers.values()) if (!t.fixed) S.bend(t.v, padPitch(t, now)); ghosts = ghosts.filter(t => now - t.trail.at(-1)![2] < FADE);
    hand.draw(); frame = fingers.size || ghosts.length ? requestAnimationFrame(go) : 0;
  }; frame = requestAnimationFrame(go);
}

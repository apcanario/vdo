// The engines of the three real apps, behind one door: letters (fnt), posters (rstr), rings and chords (rdr).
// The wrapper imports the engines from here and from nowhere else. The files of the apps are used as they are; see SPEC.md, 9.
import { place, build } from 'fnt/src/font/build.ts';
import { SLIDERS, MORE, START, STOPS, ends, shown, inside, values } from 'fnt/src/engine/sliders.ts';
import { TESTS } from 'fnt/src/engine/tests.ts';
import { render } from 'rstr/src/engine/index.ts';
import { defaultSpec, newSeeds, MOODS, ENERGIES } from 'rstr/src/engine/spec.ts';
import { shuffle, withMood, withEnergy, withStyle } from 'rstr/src/app/state.ts';
import { setOwnFaces, ownFamily, ownId } from 'rstr/src/data/own.ts';
import { FORMATS } from 'rstr/src/engine/formats.ts';
import * as R from 'rdr/engine.js';
import * as H from 'rdr/harmony.js';
import * as Q from 'rdr/clock.js';
import * as S from 'rdr/sound.js';
import * as BL from 'rdr/bloom.js';

// ---- fnt ----
const f1 = (n: number) => Math.round(n * 10) / 10;
function glyphD(cs: any[], dx: number) { let d = ''; for (const c of cs) { d += `M${f1(c.x + dx)} ${f1(-c.y)}`; for (const s of c.segs) d += s[0] === 'L' ? `L${f1(s[1] + dx)} ${f1(-s[2])}` : `C${f1(s[1] + dx)} ${f1(-s[2])} ${f1(s[3] + dx)} ${f1(-s[4])} ${f1(s[5] + dx)} ${f1(-s[6])}`; d += 'Z'; } return d; }
/** One line of text as one svg path. Baseline at y = 0, up is negative. Fill rule: nonzero. */
function path(text: string, s: any, o: any = {}) {
  const chars = [...new Set([...text])].join(''), t = [...text], only = [...new Set(t.slice(1).map((c, i) => t[i] + c))];
  const p = place({ ...START, ...s }, { chars, only, fast: o.fast }), kern: any = {}; for (const [a, b, k] of p.pairs) kern[a + b] = k;
  let x = 0, d = ''; t.forEach((c, i) => { if (/\s/.test(c)) { x += p.word; return; } const m = p.M[c]; if (!m) return; x += i ? (kern[t[i - 1] + c] ?? 0) : 0; d += glyphD(m.contours, x + m.lsb); x += m.adv; });
  return { d, width: x, asc: p.high, desc: p.low, cap: p.g.cap, xh: p.g.xh, em: 1000 * p.g.em };
}
let n = 0;
/** A live font for the page: gives the css family name when it has loaded. */
async function face(s: any, o: any = {}) { const name = o.name ?? `kit${++n}`, f = new FontFace(name, build({ ...START, ...s }, o.chars ? { chars: o.chars, fast: o.fast } : { fast: o.fast }) as any, { weight: o.weight ?? '100 900' }); await f.load(); (document.fonts as any).add(f); return name; }

// ---- rstr ----
/** Tell the poster engine about a font made in fnt. After this, spec({font: name}) draws with it. A name can be given again with a new setting. */
const mine = new Map<string, any>();
async function own(fonts: { name: string; setting: any }[], chars?: string) {
  const cover = [...Array(0x250).keys(), 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d]; const news = fonts.filter(f => mine.get(f.name)?.key !== JSON.stringify([f.setting, chars]));
  for (const f of news) mine.set(f.name, { ...f, key: JSON.stringify([f.setting, chars]) });
  setOwnFaces([...mine.values()].flatMap(({ name, key }) => [400, 700].map(w => ({ family: name, weight: w, italic: false, variable: false, cover, sum: key + w }))) as any);
  await Promise.all(news.flatMap(({ name, setting }) => [400, 700].map(w => face({ ...setting, weight: Math.min(100, (setting.weight ?? 35) * (w === 700 ? 1.35 : 0.72)) }, { name: ownFamily(name)!.css, weight: String(w), chars }))));
}
const withFont = (s: any, font?: string) => font ? { ...s, pick: { ...s.pick, pairing: ownId(font) } } : s;
function words(s: any, w: any) { if (!w) return s; const text = s.text.map((l: any) => { const v = ({ headline: w.title, subhead: w.sub, data: w.data, caption: w.caption } as any)[l.level]; return v === undefined ? l : v === null ? { ...l, on: false } : { ...l, v, on: true }; }); return { ...s, text }; }
/** A design is data. o: seeds {layout,colour,graphic,type}, mood, energy, style, mode, format, words, font. */
function spec(o: any = {}) { let s: any = defaultSpec(o.seeds ?? newSeeds()); s = words({ ...s, format: o.format ?? '3:4', mode: o.mode ?? 'light', finish: o.finish ?? 'clean' }, o.words); s = o.style ? withStyle(s, o.style) : withMood(s, o.mood ?? 'clean'); if (o.energy) s = withEnergy(s, o.energy); return withFont(s, o.font); }
const NONE = { layout: false, colour: false, graphic: false, type: false };
/** Shuffle as the app does it, with its locks. */
const next = (s: any, locks: any = {}, font?: string) => withFont(shuffle(s, { ...NONE, ...locks } as any), font);
/** Draw a design at width w (device pixels) on a canvas. */
let big: any = null;
function draw(canvas: HTMLCanvasElement, s: any, w: number) { big ??= new OffscreenCanvas(8, 8); render(big, s, null, { pairing: s.pick.pairing } as any); const [W, Hh] = (FORMATS as any)[s.format]; canvas.width = Math.round(w); canvas.height = Math.round(w * Hh / W); const c = canvas.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.drawImage(big, 0, 0, canvas.width, canvas.height); }

// ---- rdr ---- one instrument for the whole page: its own clock, engines and sound
const C: any = Q.C, NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = (n: number) => { n = Math.round(n); return NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1); };
Q.derive(); C.T = 5.37;
const still = [0.9, 0.35, 0, 0.6, 0.15, 0.75, 0.2, 0.5, 0, 0.8, 0.3, 0.1];
/** All that a picture of the instrument needs, for this moment. rings: from the inside out; at: 0 to 1 clockwise from the top; level: 1 when it just sounded, down to 0. */
function frame() {
  const P = C.P, now = S.now(), T = Q.turnNow(), life = Math.min(4, Math.max(0.6, P.len)), h: any = Q.hp(), pg: any = H.progress(h, T);
  C.flashes = C.flashes.filter((f: any) => now - f.at < life);
  const rings = R.layout(P).map((ds: number[], i: number) => ({ i, note: nameOf(R.home(P, i)), dots: ds.map((a, j) => { let level = C.playing ? 0 : still[(i * 3 + j) % 12]; for (const f of C.flashes) if (f.ring === i && f.dot === j && now >= f.at) level = Math.max(level, 1 - (now - f.at) / life); return { at: R.angle(P, i, T, a), level }; }) }));
  return { playing: C.playing, turn: T, time: now, rings, bars: P.bars, chord: { now: H.chordPcs(h, pg.n).map((p: number) => NAMES[p]), before: H.chordPcs(h, pg.n - 1).map((p: number) => NAMES[p]), n: ((pg.n % h.degrees.length) + h.degrees.length) % h.degrees.length, count: h.degrees.length, glide: pg.g }, voices: Q.padNow(T).map((p: number) => ({ p, name: nameOf(p) })) };
}
/** Change settings as a hand does; harmony ones glide. */
function set(o: any) { const glides = Object.keys(o).some(k => /^h[A-Z]/.test(k)); const go = () => Object.assign(C.P, o); glides ? Q.change(go) : go(); Q.derive(); if (C.playing) { for (const k in o) S.level(k, C.P); S.apply(C.P, true); } }
const scale = (key: string) => { Q.change(() => { C.scaleKey = key; }); Q.derive(); };
const progression = (key: string) => { Q.change(() => { C.progKey = key; }); Q.derive(); };
/** The touch pad. x: 0 left to 1 right is brightness; y: 0 foot to 1 top is the note (it settles on the scale, and glides as a theremin does). Call only from a pointer event. */
const lineList = () => { const [lo, hi] = Q.padRange(), sc = Q.scalePcs(), h: any = Q.hp(), ch = H.chordPcs(h, H.progress(h, Q.turnNow()).n), out = []; for (let n = Math.ceil(lo); n <= hi; n++) { const pc = ((n % 12) + 12) % 12; if (sc.includes(pc)) out.push({ y: (n - lo) / (hi - lo), name: nameOf(n), chord: ch.includes(pc) }); } return out; };
const held = new Map<any, any>(); let bender: any = 0;
function aim(t: any, x: number, y: number) { const [lo, hi] = Q.padRange(), sc = Q.scalePcs(), p = lo + y * (hi - lo); let best = Math.round(p), bd = 99; for (let n = Math.ceil(lo); n <= hi; n++) if (sc.includes(((n % 12) + 12) % 12) && Math.abs(n - p) < bd) { bd = Math.abs(n - p); best = n; } t.p = p; t.target = best; t.x = x; t.y = y; t.moved = S.now(); S.bright(t.v, x); }
const touch = {
  lines: lineList,
  down(id: any, x: number, y: number) { if (!S.ready()) { S.init(C.P, Q.padNow(C.T)); S.apply(C.P, C.playing); } S.wake(); touch.up(id); const t: any = { v: S.touch() }; aim(t, x, y); S.begin(t.v, t.target); held.set(id, t); if (!bender) bender = setInterval(() => { for (const t of held.values()) S.bend(t.v, Q.padPitch(t, S.now())); if (!held.size) { clearInterval(bender); bender = 0; } }, 16); return nameOf(t.target); },
  move(id: any, x: number, y: number) { const t = held.get(id); if (t) aim(t, x, y); return t ? nameOf(t.target) : null; },
  up(id: any) { const t = held.get(id); if (t) { held.delete(id); S.lift(t.v); } },
  held: () => [...held.values()].map(t => ({ x: t.x, y: t.y, name: nameOf(t.target) })),
};
const rdr = { get P() { return C.P; }, get playing() { return C.playing; }, SCALES: R.SCALES, PROG: Q.PROG, get scaleKey() { return C.scaleKey; }, get progKey() { return C.progKey; }, frame, set, scale, progression, touch, start: () => { if (!C.playing) Q.start(); }, stop: () => { if (C.playing) Q.stop(); }, toggle: () => { C.playing ? Q.stop() : Q.start(); return C.playing; }, dice: () => { set({ seed: 1 + Math.floor(Math.random() * 9999) }); }, view: (v: string) => { const w = ({ Rings: 'radar', Pad: 'pad', Bloom: 'bloom' } as any)[v]; if (C.view !== w) { Q.change(() => { C.view = w; }); Q.derive(); } }, bloom: (from: number, to: number, n: number) => { const b: any = Q.bp(); return Array.from({ length: n + 1 }, (_, i) => BL.voicesAt(b, from + (to - from) * i / n)); }, get turn() { return Q.turnNow(); }, reset: () => { Q.reset(); C.T = 5.37; Q.derive(); }, name: nameOf };

/** All sound of the engines passes `out` before the speaker, so another part can take it: out(ctx).connect(...). Call once, before the first sound. */
const outs = new WeakMap<any, GainNode>();
function tapSound() { const Real = AudioContext; const speaker = (c: any) => Reflect.get(BaseAudioContext.prototype, 'destination', c); const open: any[] = [];
  (globalThis as any).AudioContext = class extends Real { constructor(o?: AudioContextOptions) { super(o); const g = this.createGain(); g.connect(speaker(this)); outs.set(this, g); open.push(this); } get destination(): any { return outs.get(this) ?? speaker(this); } };
  return { contexts: open, out: (c: any) => outs.get(c)! }; }

export const engines = {
  fnt: { SLIDERS, MORE, START, STOPS, TESTS, ends, shown, inside, values, path, face },
  rstr: { MOODS, ENERGIES, FORMATS, spec, next, draw, own, words, withFont, withMood, withEnergy, withStyle },
  rdr,
  tapSound,
};

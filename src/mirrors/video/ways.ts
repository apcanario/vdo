// The ways to move. Each is a pure function of the time in the loop: the same seed, settings and sound give the same place for every part, and
// the end of the loop is its beginning. At time 0 with no sound every part stands where the poster has it: a film begins and ends with the poster.
import type { Part, Parts } from '../../contract.ts';
import type { Ear, Role, Way, Work } from './types.ts';

/** Where the film is. `beat`: 0 to `beats`. `long`: seconds of a beat. `ears`: the sound of now, each 0 to 1. */
export interface Moment { beat: number; beats: number; long: number; ears: Record<Ear, number>; slow: Record<Ear, number> }
/** How a part stands: moved, scaled along its own line, turned, about a fixed point. */
export interface Pose { x: number; y: number; sx: number; sy: number; r: number; ax: number; ay: number; /** Cut into bands along a line: from, to, moved by. */ bands?: { turn: number; l: [number, number, number][] }; /** Seen only inside its own frame, which stays: half its width and height, along `turn`. */ frame?: [number, number]; /** The whole graphic goes with its cut, as one picture. */ whole?: boolean }
export interface Actor { p: Part; /** What is seen of it at rest. */ b: Part['box']; /** One of several with one middle. */ ring: boolean; role: Role | null; /** 0 to 1: its turn among its kind. */ rank: number; /** Along its line or its group. */ u: number; line: number; /** The plate under it: where that goes, it goes. */ on?: Actor; card?: Actor; room?: Part['box']; /** How far it can go before it meets a text or, for a text, the margin: left, right, up, down. */ free: [number, number, number, number]; /** Its graphic as one thing, where that is cut out of the poster. */ unit?: Actor; /** The ground of a cut: it stays. */ base: boolean; /** The parts of its graphic lie over each other: they do not turn one by one. */ knot: boolean; of: number; round: boolean; thin: boolean; /** The side of the page that it touches. */ edge: [number, number] | null; r: (k: number) => number }
export interface Cast { of: Parts; l: Actor[]; key: string; /** The direction of the title. */ turn: number; heart: [number, number] }

const TAU = Math.PI * 2, clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), wave = (x: number) => Math.sin(TAU * x);
/** A number from 0 to 1 that belongs to these numbers. */
export function dice(...n: number[]): number { let h = 0x9e3779b9; for (const x of n) { h = Math.imul(h ^ (x | 0), 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); h ^= h >>> 16; } return (h >>> 0) / 4294967296; }

/** Who is on the stage: what each part is, and when its turn comes. */
export function cast(of: Parts, w: Work): Cast {
  const { w: W, h: H } = of, title = of.parts.find(p => p.kind === 'title'), turn = title?.turn ?? 0, big = of.parts.filter(p => p.kind === 'shape').sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h)[0];
  const heart: [number, number] = big ? [clamp(big.mid[0], 0, W), clamp(big.mid[1], 0, H)] : [W * .5, H * .62], role = (p: Part): Role | null => p.kind === 'ground' ? null : p.kind === 'plate' ? 'small' : p.kind;
  const l = of.parts.map((p): Actor => {
    const v = p.window, x = v ? Math.max(p.box.x, v.x) : p.box.x, y = v ? Math.max(p.box.y, v.y) : p.box.y, b = v ? { x, y, w: Math.max(1, Math.min(p.box.x + p.box.w, v.x + v.w) - x), h: Math.max(1, Math.min(p.box.y + p.box.h, v.y + v.h) - y) } : p.box, m: [number, number] = [clamp(p.mid[0] / W), clamp(p.mid[1] / H)], [c, s] = [Math.cos(turn), Math.sin(turn)], along = clamp(((p.mid[0] - W / 2) * c + (p.mid[1] - H / 2) * s) / Math.hypot(W, H) + .5), across = clamp((-(p.mid[0] - W / 2) * s + (p.mid[1] - H / 2) * c) / Math.hypot(W, H) + .5);
    const rank = w.order === 'across' ? along * .8 + across * .2 : w.order === 'down' ? across * .8 + along * .2 : w.order === 'out' ? Math.hypot(m[0] - heart[0] / W, m[1] - heart[1] / H) : dice(w.seed, p.id, 5), long = Math.max(b.w, b.h), d = p.shapes?.[0]?.d;
    const curves = d ? d.length > 14 && Math.abs(p.box.w - p.box.h) < 2 && p.shapes!.every(q => [...q.d].filter((_, i) => i % 7 === 3).length > 0 && q.d[3] === 2) : false;
    return { p, b, ring: false, free: [W, W, H, H], base: !!v && b.w * b.h > .9 * v.w * v.h, knot: false, role: role(p), rank, u: 0, line: p.item, of: 1, round: curves, thin: Math.min(b.w, b.h) < W * .016 && long > W * .3, edge: b.x <= 3 && b.w < W * .97 ? [0, p.mid[1]] : b.x + b.w >= W - 3 && b.w < W * .97 ? [W, p.mid[1]] : b.y <= 3 ? [p.mid[0], 0] : b.y + b.h >= H - 3 ? [p.mid[0], H] : null, r: k => dice(w.seed, p.id, k) };
  });
  // the turns are spread evenly among the parts of one kind
  for (const k of ['title', 'small', 'shape', 'plane'] as const) { const q = l.filter(a => a.role === k).sort((a, b) => a.rank - b.rank || a.p.id - b.p.id); q.forEach((a, i) => { a.rank = q.length > 1 ? i / (q.length - 1) : 0; }); }
  for (const a of l) { const q = l.filter(b => b.p.item === a.p.item); a.of = q.length; a.u = q.length > 1 ? q.indexOf(a) / (q.length - 1) : .5; a.ring = a.role === 'shape' && q.filter(b => b !== a && Math.hypot(b.p.mid[0] - a.p.mid[0], b.p.mid[1] - a.p.mid[1]) < Math.max(a.p.box.w, a.p.box.h) * .06).length > 0; }
  // what is cut out of the poster can go as one picture
  for (const a of l) if (a.p.hold && a.role && !a.unit) { const q = l.filter(b => b.p.item === a.p.item), v = a.p.window!, x = clamp(v.x, 0, W), y = clamp(v.y, 0, H), b = { x, y, w: Math.max(1, Math.min(W, v.x + v.w) - x), h: Math.max(1, Math.min(H, v.y + v.h) - y) }, p: Part = { ...a.p, box: b, mid: [b.x + b.w / 2, b.y + b.h / 2], n: 0 }, unit: Actor = { ...a, p, b, u: .5, of: 1, ring: false, thin: false, round: false, base: false, role: 'shape' }; for (const c of q) c.unit = unit; }
  for (const a of l) if (a.role === 'shape' && a.of > 2 && !a.ring) { const q = l.filter(b => b !== a && b.p.item === a.p.item && !b.base), t = q.filter(b => b.b.x < a.b.x + a.b.w * .9 && b.b.x + b.b.w * .9 > a.b.x && b.b.y < a.b.y + a.b.h * .9 && b.b.y + b.b.h * .9 > a.b.y).length; a.knot = t > 1 || (a.of > 12 && Math.max(a.b.w, a.b.h) < 3 * Math.min(a.b.w, a.b.h)); }
  // a plate and the small text that lies on it go together
  const plates = l.filter(a => a.p.kind === 'plate'), into = (a: Part['box'], b: Part['box']) => a.x >= b.x - 8 && a.y >= b.y - 8 && a.x + a.w <= b.x + b.w + 8 && a.y + a.h <= b.y + b.h + 8;
  plates.forEach((a, i) => { const under = plates.slice(0, i).find(q => !q.on && into(a.p.box, q.p.box)); if (under) { a.on = under; a.line = under.line; } });
  // a hairline belongs to the small text that it parts
  const fine = (a: Actor) => a.thin || Math.min(a.b.w, a.b.h) < W * .012 && Math.max(a.b.w, a.b.h) > W * .04, wide = (q: Actor[]) => Math.max(...q.map(a => a.b.x + a.b.w)) - Math.min(...q.map(a => a.b.x)) > W * .6 && Math.max(...q.map(a => a.b.y + a.b.h)) - Math.min(...q.map(a => a.b.y)) > H * .6;
  for (const a of l) if (fine(a) && a.role === 'shape' && !a.p.window) { const q = l.filter(b => b.p.item === a.p.item); if (q.length <= 3 || (q.every(b => b.role === 'small' || fine(b)) && wide(q))) a.role = 'small'; }
  // a shape on a card stays on it, and a line of the title keeps inside the card that it stands on
  for (const a of l) { const b = a.role === 'title' ? a.p.line! : a.b, card = a.role === 'shape' || a.role === 'title' ? plates.filter(q => !q.on && into(b, q.p.box)).at(-1) : undefined; if (card && a.role === 'shape') a.card = card; else if (card) a.room = card.p.box; }
  for (const a of plates) if (!a.on) { const b = a.p.box; for (const q of l) if (q !== a && q.role === 'small' && q.p.kind === 'small' && q.p.mid[0] > b.x && q.p.mid[0] < b.x + b.w && q.p.mid[1] > b.y && q.p.mid[1] < b.y + b.h) { q.line = a.line; q.on = a; } }
  const texts = [...new Map(l.filter(a => a.p.line).map(a => [a.p.item, { item: a.p.item, title: a.role === 'title', b: a.p.line! }])).values()], EDGE = W * .03, NEAR = 10;
  const free = (b: Part['box'], title: boolean, item: number): Actor['free'] => { const f: Actor['free'] = title ? [Math.max(0, b.x - EDGE), Math.max(0, W - EDGE - b.x - b.w), Math.max(0, b.y - EDGE), Math.max(0, H - EDGE - b.y - b.h)] : [W, W, H, H], by = W * .02;
    for (const t of texts) { const c = t.b; if (t.item === item || (title && t.title) || (c.x < b.x + b.w && c.x + c.w > b.x && c.y < b.y + b.h && c.y + c.h > b.y)) continue; if (c.y < b.y + b.h + by && c.y + c.h > b.y - by) { if (c.x >= b.x + b.w) f[1] = Math.min(f[1], Math.max(0, c.x - b.x - b.w - NEAR)); else if (c.x + c.w <= b.x) f[0] = Math.min(f[0], Math.max(0, b.x - c.x - c.w - NEAR)); } if (c.x < b.x + b.w + by && c.x + c.w > b.x - by) { if (c.y >= b.y + b.h) f[3] = Math.min(f[3], Math.max(0, c.y - b.y - b.h - NEAR)); else if (c.y + c.h <= b.y) f[2] = Math.min(f[2], Math.max(0, b.y - c.y - c.h - NEAR)); } } return f; };
  for (const a of l) { a.free = a.role === 'title' ? free(a.p.line!, true, a.p.item) : a.role === 'shape' || a.role === 'plane' ? free(a.b, false, a.p.item) : a.free; if (a.unit) a.unit.free = free(a.unit.b, false, a.p.item); }
  return { of, l, key: '', turn, heart };
}

/** How many moves a loop has. None is shorter than half a second: so nothing can flash, whatever the tempo. */
const PER = [16, 12, 8, 6, 4, 3, 2, 1];
const LEAST: Partial<Record<Way, number>> = { drift: 1, wave: 1, stretch: 1, slice: 1.6, step: .8, turn: .7 };
export const moves = (w: Work, t: Moment, way: Way = w.way) => Math.max(1, Math.min(Math.round(t.beats / PER[w.pace - 1]), Math.floor(t.beats * t.long / (LEAST[way] ?? .5))));
/** A move from 0 to 1: quick to begin, so it lands with the beat, and with a rest after it. */
const go = (f: number, snap: number) => { const long = 1 - .62 * snap, t = clamp(f / long), up = clamp(t / (.4 - .26 * snap)); return (1 - Math.pow(1 - t, 2 + 2.4 * snap)) * up * up * (3 - 2 * up); };

interface At { w: Work; a: Actor; c: Cast; /** 0 to 1. */ amt: number; /** The sound of this part, 0 to 1. */ e: number; /** The same without its beats. What moves far follows this one: fine stripes that went to and fro with each beat would flicker. */ s: number; /** Moves in the loop, and where in them. */ m: number; ph: number; snap: number; W: number; H: number }
/** The number of the move and how far it is, for this part: its turn comes a little later than that of the one before. */
const at = (q: At): [number, number] => { const room = .62 * q.snap, k = Math.floor(q.ph), f = q.ph - k; return [((k % q.m) + q.m) % q.m, go(f - room * q.a.rank * q.w.spread / 100, q.snap)]; };
/** From one place of a row to the next one. */
const track = (q: At, s: (k: number) => number) => { const [k, f] = at(q), a = s(k), b = s((k + 1) % q.m); return a + (b - a) * f; };
const slow = (m: number, by: number) => Math.max(1, Math.round(m / by)), still = (a: Actor): Pose => ({ x: 0, y: 0, sx: 1, sy: 1, r: 0, ax: a.p.mid[0], ay: a.p.mid[1] });

/** A ruler that is wider at one place and narrower elsewhere; its ends stay. */
function bent(t: number, focus: number, much: number): number { const s = .17, F = (x: number) => x + much * s * Math.tanh((x - focus) / s), a = F(0), b = F(1); return (F(t) - a) / (b - a); }

/** How far it can go to both sides along a direction. */
const roomOf = (a: Actor, turn: number) => { const x = Math.abs(Math.cos(turn)), y = Math.abs(Math.sin(turn)), [l, r, u, d] = a.free; return Math.min(x > .15 ? Math.min(l, r) / x : 1e9, y > .15 ? Math.min(u, d) / y : 1e9); };
/** Nothing comes over a text: what would is held at the edge of its room. */
function fit(a: Actor, o: Pose): Pose {
  if (a.role === 'small' || o.r || o.bands || o.frame) return o; const [l, r, u, d] = a.free;
  if (a.role === 'title') { o.x = clamp(o.x, -l, r); return o; } const b = a.b;
  const one = (from: number, size: number, about: number, s: number, by: number, lo: number, hi: number): [number, number] => { if (lo > 1e3 && hi > 1e3) return [s, by]; const k = Math.min(s, (size + lo + hi) / size), p = about + by + (from - about) * k, q = p + size * k; return [k, by + Math.max(0, from - lo - p) - Math.max(0, q - from - size - hi)]; };
  [o.sx, o.x] = one(b.x, b.w, o.ax, o.sx, o.x, l, r); [o.sy, o.y] = one(b.y, b.h, o.ay, o.sy, o.y, u, d); return o;
}
/** A picture that is cut at the side of the page stays at that side. */
const hung = (a: Actor, o: Pose, W: number, H: number): Pose => { if (a.b.x <= 3 || a.b.x + a.b.w >= W - 3) o.x = 0; if (a.b.y <= 3 || a.b.y + a.b.h >= H - 3) o.y = 0; return o; };

/** A long bar: cut or pushed across the picture it looks like a fault. */
const slim = (a: Actor) => a.thin || (a.of < 4 && Math.max(a.b.w, a.b.h) > 7 * Math.min(a.b.w, a.b.h) && Math.max(a.b.w, a.b.h) > 400);

type Move = (q: At) => Pose;
const MOVES: Record<Way, Move> = {
  /** Layers of paper that slide past each other along one line of the poster. */
  drift(q) {
    const o = still(q.a), { a, W } = q, turn = q.c.turn + [0, Math.PI / 2, Math.PI / 4][Math.floor(dice(q.w.seed, 1) * 3)], n = slow(q.m, 4), t = q.ph / q.m * n, deep = a.role === 'plane' ? -.55 : a.role === 'title' ? .55 : a.role === 'small' ? .16 : .45 + .75 * a.u * (a.p.item % 2 ? 1 : -1);
    const most = a.role === 'title' ? Math.min(W * .075, roomOf(a, turn) * .85) : W * .17 * Math.abs(deep), far = Math.sign(deep) * most * q.amt * (.65 + .6 * q.s), x = far * wave(t), y = far * .3 * (1 - Math.cos(TAU * t)) * .5 + W * .012 * q.e * q.amt * deep; o.x = x * Math.cos(turn) - y * Math.sin(turn); o.y = x * Math.sin(turn) + y * Math.cos(turn);
    if (a.role === 'title') { const one = W * .008 * q.amt * (wave(t - a.u * .5) + wave(a.u * .5)); o.x += one * Math.cos(turn); o.y += one * Math.sin(turn); } return pulse(o, q, .6);
  },
  /** The forms breathe out from the heart of the poster; what stands at an edge grows in from it. */
  swell(q) {
    const o = still(q.a), { a, W, H, c } = q; if (a.role === 'small') return o; if (slim(a)) { const late = a.rank * .4, g = (x: number) => .5 - .5 * Math.cos(TAU * x), t = q.ph / q.m * slow(q.m, 2), s = 1 + q.amt * (1.1 * (g(t - late) - g(-late)) + .5 * q.e), k = Math.max(.35, s); if (a.edge) { o.ax = a.edge[0]; o.ay = a.edge[1]; } a.b.w > a.b.h ? o.sy = k : o.sx = k; return o; } const dx = a.p.mid[0] - c.heart[0], dy = a.p.mid[1] - c.heart[1], d = Math.hypot(dx, dy) / Math.hypot(W, H), n = slow(q.m, 2), g = (x: number) => .5 - .5 * Math.cos(TAU * x), t = q.ph / q.m * n;
    const late = d * .7 + a.u * .35, up = clamp(g(t - late) - g(-late) + .35 * wave(t), -.6, 1), s = q.amt * (.52 * up + .42 * q.e); if (a.role === 'plane' || a.thin) { const b = a.b, e = a.edge; if (e) { o.ax = e[0]; o.ay = e[1]; } if (b.w > b.h === !(e && (e[0] === 0 || e[0] === W))) o.sx = 1 + s * .5; else o.sy = 1 + s * .5; if (a.thin && !e) { b.w > b.h ? o.sx = 1 - Math.abs(s) * .6 : o.sy = 1 - Math.abs(s) * .6; } return o; }
    const k = a.role === 'title' ? .3 : 1; o.sx = o.sy = Math.max(.25, 1 + s * k); o.x = dx * s * .16; o.y = dy * s * .16; return o;
  },
  /** One wave runs through the poster: letter after letter, shape after shape. */
  wave(q) {
    const o = still(q.a), { a, W } = q, n = slow(q.m, 2), t = q.ph / q.m * n, late = a.role === 'title' ? (a.p.mid[0] * Math.cos(a.p.turn) + a.p.mid[1] * Math.sin(a.p.turn)) / W * 1.25 : a.role === 'small' ? .3 : a.ring ? a.u * .2 : a.of > 2 ? a.u * 1.25 : a.rank * .8, y = wave(t - late) + wave(late), turn = a.role === 'title' || a.role === 'small' ? a.p.turn : 0;
    const b = a.p.box, flat = a.p.window ? b.w > b.h * 1.4 : a.thin ? b.w > b.h : true, tall = a.p.own?.[1] ?? b.h, high = a.role === 'title' ? Math.min(tall * .3, roomOf(a, a.p.turn + Math.PI / 2) * .7 + tall * .09) : a.role === 'small' ? W * .012 : a.role === 'plane' ? W * .03 : Math.min(W * .075, Math.max(W * .02, Math.min(b.w, b.h) * .6)), d = high * q.amt * y * (.62 + .85 * q.s) + (a.role === 'title' ? -high * .3 * q.e * q.amt : 0);
    const r = turn + (a.role === 'small' ? 0 : flat ? Math.PI / 2 : 0); o.x = d * Math.cos(r); o.y = d * Math.sin(r); if (a.role === 'title') o.r = q.amt * .1 * (Math.cos(TAU * (t - late)) - Math.cos(TAU * late)) * .5; return o;
  },
  /** The grid itself is soft: one column gets wide and the others make room. Nothing leaves its place in the order. */
  stretch(q) {
    const o = still(q.a), { a, W, H, c } = q, /** Beside a title that leans a form has little room. */ lean = a.role !== 'title' && (slim(a) || Math.abs(Math.sin(2 * c.turn)) > .3) ? .3 : 1, loud = track({ ...q, a: { ...a, rank: 0 } }, k => k === 0 && q.m > 1 ? 0 : 1) * (q.m > 1 ? 1 : .5 - .5 * Math.cos(TAU * q.ph)), much = Math.min(a.role === 'title' ? 2.7 : 9, lean * q.amt * loud * (1.6 + 2.6 * q.s + (a.role === 'title' ? 1.7 : .5) * q.e));
    const focus = (salt: number, n: number) => track({ ...q, a: { ...a, rank: 0 } }, k => (.5 + Math.floor(dice(q.w.seed, salt, k) * n)) / n), warp = (lo: number, hi: number, f: number, from: number, size: number, m = much): [number, number] => { const u = clamp((lo - from) / size, -1, 2), v = clamp((hi - from) / size, -1, 2), g = (t: number) => t < 0 || t > 1 ? t : bent(t, f, m), p = g(u), r = g(v); return [(r - p) / Math.max(1e-6, v - u), ((p + r) / 2 - (u + v) / 2) * size]; };
    const fx = focus(11, 4), fy = focus(12, 5);
    if (a.role === 'title' && a.p.line && a.p.own) {
      // along the line: the letters share the width that the line has
      const l = c.l.filter(b => b.p.item === a.p.item && b.role === 'title').map(b => ({ m: b.p.mid[0] * Math.cos(a.p.turn) + b.p.mid[1] * Math.sin(a.p.turn), w: b.p.own![0] })), lo = Math.min(...l.map(b => b.m - b.w / 2)), hi = Math.max(...l.map(b => b.m + b.w / 2)), me = a.p.mid[0] * Math.cos(a.p.turn) + a.p.mid[1] * Math.sin(a.p.turn), h = a.p.own[0] / 2;
      const [s, d] = warp(me - h, me + h, focus(20 + a.line, Math.max(2, l.length)), lo, Math.max(1, hi - lo), much * .85); o.sx = s; o.x = d * Math.cos(a.p.turn); o.y = d * Math.sin(a.p.turn); return o;
    }
    const b = a.b, X = b.x + b.w, Y = b.y + b.h; if (a.role === 'small' || a.thin) return o; const [sx, dx] = a.p.window ? warp(b.x, X, fx, a.p.window.x, a.p.window.w) : warp(b.x, X, fx, 0, W), [sy, dy] = a.p.window ? warp(b.y, Y, fy, a.p.window.y, a.p.window.h) : warp(b.y, Y, fy, 0, H); o.ax = (b.x + X) / 2; o.ay = (b.y + Y) / 2; o.sx = Math.max(.12, sx); o.sy = Math.max(.12, sy); o.x = dx; o.y = dy; return o;
  },
  /** Forms turn by equal steps, and a letter goes round once when its turn comes. */
  turn(q) {
    const o = still(q.a), { a, W } = q, [k, f] = at(q), side = a.p.item % 2 ? 1 : -1; if (a.role === 'small') return o; if (a.knot) return pulse(o, q); if (dice(q.w.seed, a.line, 6) > .4 + q.amt) return o;
    if (a.role === 'title') { if (Math.floor(dice(q.w.seed, a.line, k, 3) * a.of) === Math.round(a.u * (a.of - 1))) { o.r = TAU * f * (a.line % 2 ? -1 : 1); o.sx = o.sy = 1 - .42 * Math.max(0, Math.sin(Math.PI * f)) ** .6; } return pulse(o, q); }
    if (a.thin || a.role === 'plane') { const e = a.edge, b = a.b, s = q.amt * (.3 * track(q, i => i % 2) + .16 * q.e); if (e) { o.ax = e[0]; o.ay = e[1]; } b.w > b.h ? o.sx = 1 - s : o.sy = 1 - s; return o; }
    if (a.of < 3 && Math.max(a.b.w, a.b.h) > W * .6) { const flat = a.b.w > a.b.h, s = 1 - q.amt * (.45 * track(q, i => i % 2) + .12 * q.e); if (a.edge) { o.ax = a.edge[0]; o.ay = a.edge[1]; } else if (side > 0) { flat ? o.ax = a.b.x : o.ay = a.b.y; } flat ? o.sx = s : o.sy = s; return o; }
    const step = TAU * Math.max(1, Math.round(q.m / 4)) / q.m; o.r = side * (step * (k + f) + .16 * q.e * q.amt);
    // a circle that turns about itself does not move: it goes round a point beside it
    if (a.round) { const dx = q.c.heart[0] - a.p.mid[0], dy = q.c.heart[1] - a.p.mid[1], d = Math.hypot(dx, dy), far = Math.min(W * .13, Math.max(W * .05, d)) * q.amt, t = d > 4 ? Math.atan2(dy, dx) : a.p.item; o.ax += Math.cos(t) * far; o.ay += Math.sin(t) * far; } return o;
  },
  /** The poster is taken down and set again, piece by piece on the beat: letters rise from their line, bars draw themselves. */
  build(q) {
    const o = still(q.a), { a } = q, n = slow(q.m, 8), t = ((q.ph / q.m * n) % 1 + 1) % 1, steps = Math.max(12, q.m / n * 4), on = (x: number) => Math.round(x * steps) / steps, dur = .15 - .05 * q.snap, leave = on(.08 + (.2 + .3 * q.w.spread / 100) * a.rank), come = leave + on(.26);
    if (a.p.kind === 'plate' || a.p.kind === 'ground' || (a.role === 'plane' && q.amt < .7) || (a.role !== 'title' && dice(q.w.seed, a.line, 4) > .2 + q.amt)) return pulse(o, q); const gone = go((t - leave) / dur, 0) * (1 - go((t - come) / dur, .2)), here = 1 - gone; if (gone <= 0) return pulse(o, q);
    if (a.role === 'title' || a.role === 'small') { const h = (a.p.own?.[1] ?? a.p.box.h) * 1.06, up = t < (leave + come) / 2 ? -1 : 1, r = a.p.turn + Math.PI / 2, d = h * gone * up; o.x = d * Math.cos(r); o.y = d * Math.sin(r); o.frame = [(a.p.own?.[0] ?? a.p.box.w) / 2 + 2, h / 2]; return o; }
    const b = a.b; if (a.p.kind === 'plane' || a.thin || Math.max(b.w, b.h) > 2.5 * Math.min(b.w, b.h)) { const flat = b.w > b.h, end = t < (leave + come) / 2; o.ax = flat ? (a.edge?.[0] === (end ? 0 : q.W) || (!a.edge && end) ? b.x + b.w : b.x) : b.x; o.ay = flat ? b.y : end ? b.y + b.h : b.y; flat ? o.sx = here : o.sy = here; return o; }
    o.sx = o.sy = here; return o;
  },
  /** Parts change places on the grid, one field at a time and always along it. */
  step(q) {
    const o = still(q.a), { a, W, H, c } = q, type = a.role === 'title' || a.role === 'small', who = type ? a.line * 31 + 7 : a.p.item * 17 + (a.ring ? 0 : a.p.box.w > W * .2 && a.of < 30 ? a.p.n : Math.floor(a.u * 3.99)), field = W / 12, much = a.role === 'plane' ? 1 : 1 + Math.floor(dice(q.w.seed, who, 8) * 1.7);
    if (a.role === 'small' || slim(a)) return o;
    const s = track(q, k => { if (!k) return 0; const d = dice(q.w.seed, who, k); return d < .3 ? 0 : d < .65 ? 1 : -1; }), t = type ? a.p.turn : Math.PI / 2 * Math.floor(dice(q.w.seed, who, 9) * 2) + (a.p.turn || 0), b = a.p.line ?? a.b; let d = s * field * much * (.35 + 1.05 * q.amt) * (q.amt ? 1 : 0);
    // a line of the text stays on the page
    if (type) { const R = a.room ?? { x: 0, y: 0, w: W, h: H }, L = R.x, T = R.y, X = L + R.w, Y = T + R.h, x = Math.cos(t), y = Math.sin(t), lo = Math.max(Math.abs(x) > .3 ? (W * .03 - (x > 0 ? b.x - L : X - b.x - b.w)) / Math.abs(x) : -1e9, Math.abs(y) > .3 ? (H * .03 - (y > 0 ? b.y - T : Y - b.y - b.h)) / Math.abs(y) : -1e9), hi = Math.min(Math.abs(x) > .3 ? ((x > 0 ? X - b.x - b.w : b.x - L) - W * .03) / Math.abs(x) : 1e9, Math.abs(y) > .3 ? ((y > 0 ? Y - b.y - b.h : b.y - T) - H * .03) / Math.abs(y) : 1e9); if (hi - lo < field * .8 && a.role === 'title') { const up = track(q, k => k && dice(q.w.seed, a.p.id, k) < .4 ? (dice(q.w.seed, a.p.id, k, 1) < .5 ? -1 : 1) : 0) * (a.p.own?.[1] ?? 0) * .34 * q.amt; o.x = -up * y; o.y = up * x; return o; } d = Math.max(Math.min(0, lo), Math.min(Math.max(0, hi), d)); }
    o.x = d * Math.cos(t); o.y = d * Math.sin(t); void c; return pulse(o, q);
  },
  /** The poster is cut into bands along its title. They slide, and close again. */
  slice(q) {
    const o = still(q.a), { a, W, H, c } = q, size = Math.hypot(W, H); if (a.role === 'small' || slim(a)) return o; const l = strips(c, q.w.seed).map(([lo, hi, room, side], i, all): [number, number, number] => {
      const one = { ...q, snap: q.snap * .8, a: { ...a, rank: q.w.order === 'mixed' ? dice(q.w.seed, 44, i) : q.w.order === 'out' ? Math.abs(i / Math.max(1, all.length - 1) - .5) * 2 : i / Math.max(1, all.length - 1) } }, d = track(one, k => k % 4 ? (side ? side * (k % 2 ? 1 : -1) : dice(q.w.seed, 42, k, i) < .5 ? -1 : 1) * (.45 + .55 * dice(q.w.seed, 43, k, i)) : 0);
      return [lo, hi, d * (side ? Math.max(W * .025, Math.min(W * .13, room)) : W * .34) * q.amt * (.6 + .7 * q.s + .12 * q.e)]; });
    l[0][0] = -size; l.at(-1)![1] = size; if (l.some(b => Math.abs(b[2]) > .4)) o.bands = { turn: c.turn, l }; void H; return o;
  },
};
/** The bands of Slice, across the direction of the title: each line is cut one time, through its middle, and the two halves go opposite ways. [from, to, room beside the line, side of the half; 0 for a band with no title] */
const cuts = new WeakMap<Cast, { seed: number; l: [number, number, number, number][] }>();
function strips(c: Cast, seed: number): [number, number, number, number][] {
  const had = cuts.get(c); if (had?.seed === seed) return had.l; const { w: W, h: H } = c.of, x = Math.cos(c.turn), y = Math.sin(c.turn), lines: { lo: number; hi: number; /** The middle of most of its letters: a tail or a stem does not move the cut. */ at: number; room: number }[] = [];
  for (const a of c.l) if (a.role === 'title' && a.u === 0) { const all = c.l.filter(b => b.p.item === a.p.item), q = all.map(b => ({ m: -(b.p.mid[0] - W / 2) * y + (b.p.mid[1] - H / 2) * x, h: (b.p.own?.[1] ?? b.p.box.h) / 2 })), at = q.map(b => b.m).sort((a, b) => a - b)[q.length >> 1]; lines.push({ lo: Math.min(...q.map(b => b.m - b.h)), hi: Math.max(...q.map(b => b.m + b.h)), at, room: roomOf(a, c.turn) }); }
  lines.sort((a, b) => a.lo - b.lo); const rows: typeof lines = []; for (const q of lines) { const p = rows.at(-1); if (p && q.lo < p.hi - (p.hi - p.lo) * .4) { p.hi = Math.max(p.hi, q.hi); p.room = Math.min(p.room, q.room); } else rows.push({ ...q }); }
  const far = (Math.abs(x) * H + Math.abs(y) * W) / 2, l: [number, number, number, number][] = [], fill = (from: number, to: number) => { const n = Math.max(1, Math.round((to - from) / (H / 8))); if (to - from < 2) return; let all = 0; const w = Array.from({ length: n }, (_, i) => { const v = .5 + dice(seed, 41, l.length, i); all += v; return v; }); for (const v of w) { l.push([from, from + (to - from) * v / all, 0, 0]); from = l.at(-1)![1]; to = Math.max(to, from); all -= v; } };
  let at = -far; rows.forEach((q, i) => { const lo = i ? (rows[i - 1].hi + q.lo) / 2 : q.lo - 4, hi = i < rows.length - 1 ? (q.hi + rows[i + 1].lo) / 2 : q.hi + 4, mid = q.at; if (lo > at) fill(at, lo); l.push([Math.max(at, lo), mid, q.room, 1], [mid, hi, q.room, -1]); at = hi; }); if (far > at) fill(at, far);
  cuts.set(c, { seed, l }); return l;
}
/** The sound is seen in a form that has no other way to show it now. */
function pulse(o: Pose, q: At, much = 1): Pose { if (q.a.role === 'shape' && !q.a.thin) o.sx = o.sy = 1 + .22 * much * q.e * q.amt; else if (q.a.role === 'title') { const h = (q.a.p.own?.[1] ?? 0) * .1 * much * q.e * q.amt, r = q.a.p.turn - Math.PI / 2; if (!o.frame) { o.x += h * Math.cos(r); o.y += h * Math.sin(r); } } return o; }

/** In these ways a graphic that is cut out goes with its cut. */
const UNITS: Way[] = ['drift', 'step'], /** Only a cut that is nearly square, or round, can turn. */ W_SQ = .15;
/** In these ways a shape goes with the card that it stands on. */
const CARRIED: Way[] = ['drift', 'wave', 'stretch', 'step'], ON_CARD = {} as Pose;
/** Every part, in its place at this moment. */
export function poses(c: Cast, w: Work, t: Moment): (Pose | null)[] {
  const l = c.l.map((a): Pose | null => {
    if (!a.role || a.on) return null; const own = w.parts[a.role], way = own.way ?? w.way; if (way === 'still') return null; if (a.card && CARRIED.includes(way)) return ON_CARD; const amt = w.amount / 100 * own.amount / 100; if (!amt) return null;
    const m = moves(w, t, way), ph = t.beat / t.beats * m, one = a.unit && (UNITS.includes(way) || a.p.hold!.some(h => h.d.length !== 13 || h.odd)) && way !== 'build' ? a.unit : a, pull = w.who === 'every' || w.who === a.role ? w.pull / 100 : 0; if (one === a && a.base) return null;
    const o = fit(one, MOVES[way]({ w, a: one, c, amt, e: own.ear === 'none' ? 0 : t.ears[own.ear] * pull, s: own.ear === 'none' ? 0 : t.slow[own.ear] * pull, m, ph, snap: w.snap / 100, W: c.of.w, H: c.of.h }));
    if (one !== a) { hung(one, o, c.of.w, c.of.h); if (way === 'turn' && Math.abs(one.b.w - one.b.h) > W_SQ * one.b.w) o.r = 0; o.whole = !o.bands; } return o;
  });
  c.l.forEach((a, i) => { if (a.on) l[i] = l[c.l.indexOf(a.on)]; }); c.l.forEach((a, i) => { if (l[i] === ON_CARD) l[i] = l[c.l.indexOf(a.card!)]; }); return l;
}

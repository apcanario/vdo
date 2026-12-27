// The scenes. Each is a loop from its home to its home, and doors from there to the states that others share. The states stand here once, so a
// scene that leaves and one that comes in draw the same picture.
import type { Ctx, Frame, Rgb, Scene } from '../../engine/types.ts';
import { among, energy, lot, roam, station, tide, wave } from '../../engine/life.ts';
import { layer, type Cell, type Layer, type Order } from './layer.ts';

const { sin, cos } = Math, TAU = Math.PI * 2, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (t: number) => t * t * (3 - 2 * t);
/** A part of the loop, 0 to 1. */
const part = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
/** From one size to another as a camera does it: the same share in the same time. */
const zoom = (a: number, b: number, t: number) => a * (b / a) ** t;
const frame = (c: Ctx, ground: Rgb, ...layers: Layer[]): Frame => ({ ground, layers: layers.map(l => layer(l, c)) });

/** How many cells stand along the shorter side. Between two whole numbers it goes over quickly, so the grid nearly always fits. */
export const count = (c: Ctx, n: number) => { const x = Math.max(1, n * 2 ** ((c.density - .5) * 2.4)), i = Math.floor(x); return n > 14 ? x : i + soft(clamp((x - i - .3) / .4)); };
/** A grid that is even about the middle: whole cells at the shorter sides, the least waste at the longer ones. */
function grid(c: Ctx, n: number, tall = 1) {
  const pitch = 1 / n, even = Math.abs(1 - n % 2) * .5, fit = (long: number, p: number) => { if (long < 1.0001) return even * p; const cut = (half: number) => { const r = long / p / 2 - half; return r - Math.floor(r); }, a = cut(.5), b = cut(0); return a < .04 ? 0 : b < .04 ? p / 2 : a > b ? 0 : p / 2; };
  return { pitch, x: fit(c.w, pitch), y: fit(c.h, pitch * tall) };
}
/** For forms that fill their cells, Size is the size of the cells. */
const tiles = (c: Ctx, n: number) => count(c, n * 2 ** ((.5 - c.size) * 1.3));
export const big = (c: Ctx, r: number, most: number) => Math.min(most, r * 2 ** ((c.size - .5) * 1.8));

// ---- the states ----
const DOTS = 5, LINES = 7, WIDE = 2.4;
export const dot = (c: Ctx): Cell => ({ r: big(c, .3, .5), bass: .35, high: .25 });
export const dots = (c: Ctx) => grid(c, count(c, DOTS));
/** Of a body that stands free: a little larger than the circle, and never cut. */
const body = (c: Ctx) => Math.min(.475, radius(c) * 1.24);
export const radius = (c: Ctx) => big(c, .34, .46), only = (c: Ctx, pitch = WIDE): Cell => ({ r: radius(c) / pitch, bass: .22 });
export const line = (c: Ctx): Cell => ({ r: big(c, .25, .42), bass: .16 });
export const lines = (c: Ctx) => grid(c, count(c, LINES));
/** So far it is from the middle to a corner, and a little more: what covers all need not get larger, or the screen stands full for too long. */
const corner = (c: Ctx) => Math.hypot(c.w, c.h) * .52;
const NONE: Cell = { r: 0 }, ALL: Cell = { r: .76 };

/** An order out of a number: from a corner, from the middle, along the diagonal, or by chance. */
const order = (k: number): Order => k < .25 ? { point: [-.5, -.6] } : k < .5 ? { point: [0, 0] } : k < .75 ? { line: [1, 1] } : { line: [.3, -1] };
/** Every door that goes by the cells alone: they grow over all, or to nothing. */
const cover = (home: (c: Ctx) => Layer, to: Cell = ALL, spread = 1) => (u: number, c: Ctx) => frame(c, c.ink[0], { ...home(c), b: to, e: u, spread, order: order(c.v[2]) });
const clear = (home: (c: Ctx) => Layer, spread = 1) => (u: number, c: Ctx) => { const l = home(c); return frame(c, c.ink[0], { ...l, b: { ...l.a, r: 0, field: 0 }, e: u, spread, order: order(c.v[2]) }); };
/** A grid that becomes the grid of the dots while the camera goes. */
const toDots = (home: (c: Ctx) => Layer, spread = .5) => (u: number, c: Ctx) => { const l = home(c), g = dots(c), t = soft(u); return frame(c, c.ink[0], { ...l, pitch: zoom(l.pitch, g.pitch, t), tall: mix(l.tall ?? 1, 1, t), brick: mix(l.brick ?? 0, 0, t), angle: mix(l.angle ?? 0, 0, t), x: mix(l.x ?? 0, g.x, t), y: mix(l.y ?? 0, g.y, t), b: dot(c), e: u, spread, order: order(c.v[2]) }); };

/** A grid that the camera goes into until one form is left, which is the large circle. */
const toOne = (home: (c: Ctx) => Layer) => (u: number, c: Ctx) => { const l = home(c), t = soft(u), b = only(c), r = zoom(l.a.r!, b.r!, t); return frame(c, c.ink[0], { ...l, pitch: zoom(l.pitch, WIDE, t), tall: mix(l.tall ?? 1, 1, t), brick: mix(l.brick ?? 0, 0, t), angle: mix(l.angle ?? 0, 0, t), x: (l.x ?? 0) * (1 - t), y: (l.y ?? 0) * (1 - t), a: { ...l.a, r }, b: { ...b, r }, e: u, /* what is far from the middle goes first: else forms rush over the picture */ inside: { r: zoom(Math.hypot(c.w, c.h) * .52, radius(c) * 1.35, soft(part(u, 0, .6))) } }); };
/** What fills the picture becomes solid while a circle closes round it. */
const closing = (home: (c: Ctx) => Layer, to: Cell) => (u: number, c: Ctx) => { const l = home(c); return frame(c, c.ink[0], { ...l, b: to, e: part(u, 0, .85), spread: .5, order: { point: [0, 0] }, inside: { r: zoom(Math.hypot(c.w, c.h) / 2, radius(c), soft(u)), bass: .22 * soft(u) } }); };

// ---- what lives slowly (src/engine/life.ts) ----
/** The accent goes from some forms to others: how many have it, station by station. */
const accents = (c: Ctx, shares: number[], every: number, move = 7) => { const { i, k } = station(c.life, every, move), at = (n: number) => ({ share: shares[n % shares.length], seed: 1 + Math.floor(lot(c, 5) * 900) + n * 13 }); return { ...at(i), next: { ...at(i + 1), k } }; };
/** So many across, station by station, as a camera goes nearer and farther. */
const zooms = (c: Ctx, list: number[], every: number, move: number) => among(c.life, list, every, move, 0, true);
/** The grid while the camera goes from so many across to so many: at rest it is `grid`; on the way it goes over from the fit of the one to the fit of the other, and never slips by half a cell in one picture. */
const going = (c: Ctx, list: number[], every: number, move: number, of: (n: number) => number, tall = 1) => {
  const { i, k } = station(c.life, every, move), a = list[i % list.length], b = list[(i + 1) % list.length], g = grid(c, of(zoom(a, b, k)), tall); if (k <= 0 || k >= 1) return g;
  const p = grid(c, of(a), tall), q = grid(c, of(b), tall), at = (long: number, now: number, from: number, to: number) => long < 1.0001 ? now : mix(from / p.pitch, to / q.pitch, k) * g.pitch; return { ...g, x: at(c.w, g.x, p.x, q.x), y: at(c.h, g.y, p.y, q.y) };
};
/** Angles in eighths of a turn, station by station. */
const turns = (c: Ctx, list: number[], every: number, move: number) => among(c.life, list, every, move) * Math.PI / 4;
/** Something new in each round of the loop: 0 to 1. */
export const fresh = (c: Ctx, n: number) => lot(c, c.round, n);

// ---- Dots ----
const dotsHome = (c: Ctx): Layer => {
  const L = c.life, e = energy(L), w = TAU * L / 73 + c.v[0] * TAU, g = going(c, [5, 3, 7, 4, 10, 6], 43, 11, n => count(c, n)), long = among(L, [0, 0, .28, 0, .5, 0, .14], 37, 10);
  return { ...g, x: g.x + .5 * wave(L, 91) * g.pitch, angle: turns(c, [0, 0, 1, 1, 0, -1, 0], 53, 12), a: { ...dot(c), bass: .16, long, field: clamp(e * 1.5 + .15), tone: 1 }, field: { kind: 'wave', x: cos(w), y: sin(w), at: L / 10.7, long: mix(1.9, .75, tide(L, 67)), lo: big(c, mix(.16, .07, e), .3), hi: big(c, mix(.34, .43, e), .49), and: { kind: 'rings', x: .3 * wave(L, 41), y: .4 * wave(L, 59), at: L / 6.1, long: .8 }, much: soft(clamp(tide(L, 109, .4) * 2 - .5)) }, ink: c.ink[1], accent: c.ink[2], ...accents(c, [0, .05, .12, .04, .2], 31) };
};
/** One dot beside the middle is a large one in the accent, while the colours change round it. e: 0 to 1 it comes, 1 to 2 it goes. */
const spot = (c: Ctx, l: Layer, e: number): Layer => { const i = fresh(c, 1) < .5 ? -1 : 1, j = Math.floor(fresh(c, 2) * 3) - 1, C = cos(l.angle ?? 0), S = sin(l.angle ?? 0), X = i * l.pitch, Y = j * l.pitch; return { pitch: l.pitch, alone: true, x: l.x! + X * C - Y * S, y: l.y! + X * S + Y * C, a: { r: .9 * soft(e < 1 ? e : 2 - e) }, ink: c.ink[2] }; };
const Dots: Scene = {
  id: 'dots', name: 'Dots', beats: 8,
  loop(u, c) {
    const [g, f] = c.ink, home = dotsHome(c), full = energy(c.then) > .62 && c.round % 3 === 1, q = order(fresh(c, 3)), red = spot(c, home, part(u, .08, .26) + part(u, .76, .94)); if (!full) return frame(c, g, home, ...(fresh(c, 4) < .55 && u > .08 && u < .94 ? [red] : []));
    if (u < .345) return frame(c, g, { ...home, b: ALL, e: part(u, 0, .36), spread: 1.4, order: q }, red);
    // the screen is one colour: the grid in it can be another one
    if (u < .69) return frame(c, f, { ...grid(c, count(c, fresh(c, 5) < .5 ? 3 : 8)), a: NONE, b: ALL, e: part(u, .33, .71), spread: 1.4, order: order(fresh(c, 6)), ink: g }, red);
    return frame(c, g, { ...home, a: { ...home.a, r: 0, field: 0, long: 0 }, b: home.a, e: part(u, .67, 1), spread: 1.4, order: q }, red);
  },
  doors: {
    dots: toDots(dotsHome), cover: cover(dotsHome), clear: clear(dotsHome), one: toOne(dotsHome),
    lines: (u, c) => { const h = dotsHome(c), l = lines(c), t = soft(part(u, .25, 1)); return frame(c, c.ink[0], { ...h, pitch: zoom(h.pitch, l.pitch, t), angle: h.angle! * (1 - t), x: mix(h.x!, l.x, t), y: h.y! * (1 - t), b: { ...line(c), long: .5 }, e: part(u, 0, .9), spread: .8, order: { line: [1, .6] } }); },
  },
};

// ---- Triangles ----
const triHome = (c: Ctx): Layer => { const L = c.life, e = energy(L), w = TAU * L / 61, g = going(c, [3, 2, 4.5, 1.4, 3.5, 6], 47, 12, n => tiles(c, n), .866); return { ...g, x: g.x + .5 * wave(L, 83) * g.pitch, y: g.y + 2.2 * wave(L, 229) * g.pitch, tall: .866, brick: .5, angle: among(L, [0, 0, 1, 1, 2, 2, 3], 41, 12) * Math.PI / 3 + .12 * wave(L, 97), a: { r: .35, field: clamp(e * 1.4 - .35), form: 'triangle', bass: .14, tone: 1 }, field: { kind: 'wave', x: cos(w), y: sin(w), at: L / 8.3, long: mix(1.4, .8, tide(L, 71)), lo: mix(.3, .1, e), hi: .4 }, ink: c.ink[1], accent: c.ink[2], ...accents(c, [.16, .06, .3, .1, .45], 29) }; };
const Triangles: Scene = {
  id: 'triangles', name: 'Triangles', beats: 8,
  // each round they turn in another order, by a half or by a third; when it is quiet only once
  loop(u, c) { const l = triHome(c), busy = energy(c.then) > .45, t = c.round % 3 === 1 ? TAU / 3 : Math.PI, o = (n: number): Order => order(fresh(c, n)); if (!busy) return frame(c, c.ink[0], { ...l, b: { ...l.a, turn: TAU / 3 * (c.round % 2 ? 1 : -1) }, e: part(u, .1, .9), spread: 2, order: o(1) }); const second = u >= .5, e = second ? part(u, .53, .97) : part(u, .03, .47), end = t === Math.PI ? TAU : 2 * t; return frame(c, c.ink[0], { ...l, a: { ...l.a, turn: second ? t : 0 }, b: { ...l.a, turn: second ? end : t }, e, spread: 1.2, order: o(second ? 2 : 1) }); },
  doors: { cover: cover(triHome), clear: clear(triHome), dots: toDots(triHome), one: toOne(triHome) },
};

// ---- Quarters ----
const quarterHome = (c: Ctx): Layer => { const L = c.life, g = going(c, [4, 2, 6, 3, 1.5, 5], 44, 11, n => tiles(c, n)); return { ...g, x: g.x + 2.5 * wave(L, 199) * g.pitch * (c.v[2] < .5 ? 1 : -1), y: g.y + .8 * wave(L, 77) * g.pitch, angle: turns(c, [0, 0, 1, 1, 2, 1, 0], 59, 13), a: { r: mix(.36, .5, soft(clamp(tide(L, 87, .3) * 3 - .4))), form: c.v[0] < .75 ? 'quarter' : 'corner', stand: 'circles', bass: -.16 * clamp(1.25 - g.pitch * 1.6, .25), tone: 1 }, ink: c.ink[1], accent: c.ink[2], ...accents(c, [.14, .04, .28, .1, .5, .2], 33) }; };
const STANDS = [['same', 'turns'], ['rows', 'same'], ['turns', 'rows'], ['same', 'rows'], ['rows', 'turns']] as const;
const Quarters: Scene = {
  id: 'quarters', name: 'Tiles', beats: 8,
  // the tiles turn into two other patterns and back, others in each round; when it is quiet into one
  loop(u, c) { const l = quarterHome(c), two = STANDS[Math.floor(fresh(c, 1) * STANDS.length)], row = energy(c.then) > .42 && l.pitch < .5 ? /* a few large tiles turn slowly */ ['circles', ...two, 'circles'] as const : ['circles', two[0], two[0], 'circles'] as const, i = Math.min(2, Math.floor(u * 3)); return frame(c, c.ink[0], { ...l, a: { ...l.a, stand: row[i] }, b: { ...l.a, stand: row[i + 1] }, e: part(u * 3 - i, .05, .95), spread: 3, order: order(fresh(c, 2 + i)) }); },
  doors: { cover: (u, c) => { const l = quarterHome(c); return frame(c, c.ink[0], { ...l, b: { r: .51, form: 'square', stand: 'circles' }, e: u, spread: 1, order: order(c.v[2]) }); }, clear: clear(quarterHome), dots: toDots(quarterHome), one: toOne(quarterHome) },
};

// ---- Halftone ----
const halfHome = (c: Ctx, at = 0): Layer => {
  const L = c.life, e = energy(L), w = TAU * (L / 89 + c.v[0]), across = Math.abs(cos(w)) * c.w + Math.abs(sin(w)) * c.h;
  return { pitch: 1 / count(c, zooms(c, [20, 13, 30, 9, 24, 40], 51, 12)), angle: Math.PI / 4 + .8 * wave(L, 127) , a: { r: .3, field: 1, bass: .42, high: .4 }, ink: c.ink[1],
    field: { kind: 'wave', x: cos(w), y: sin(w), at: at + L / 31, long: across * mix(1.15, .42, e), lo: big(c, mix(.14, .02, e), .2), hi: big(c, mix(.56, .72, e), .8), and: { kind: 'rings', x: .4 * wave(L, 47) * c.w, y: .4 * wave(L, 37, .2) * c.h, at: at + L / 23, long: mix(1.1, .45, tide(L, 61)) }, much: among(L, [0, 1, .5, 1, 0], 57, 16) } };
};
const Halftone: Scene = {
  id: 'halftone', name: 'Dot waves', beats: 8, loop: (u, c) => frame(c, c.ink[0], halfHome(c, u)),
  doors: { cover: cover(halfHome), clear: (u, c) => { const l = halfHome(c); return frame(c, c.ink[0], { ...l, b: NONE, e: u, spread: 1, order: order(c.v[2]) }); }, dots: toDots(halfHome, 0), one: closing(halfHome, ALL) },
};

// ---- Ball ----
const ballHome = (c: Ctx, u = 0): Layer => { const L = c.life, e = energy(L), w = u * TAU + TAU * L / 43 + 2.3, R = body(c) * mix(.68, 1.7, e ** 1.7) * (1 + .1 * wave(L, 57)); return { pitch: 1 / count(c, zooms(c, [26, 17, 36, 12, 30, 22], 49, 12)), angle: Math.PI / 4 + .6 * wave(L, 103), a: { r: .3, field: 1, bass: .4, high: .4 }, field: { kind: 'ball', x: cos(w) * .8, y: sin(w) * .8, at: .62 + .55 * wave(L, 71, .1), long: R * 1.02, lo: .05, hi: .8 }, inside: { r: R * (1 + .07 * c.ears.bass), x: .14 * wave(L, 79), y: .16 * wave(L, 53, .3) - .3 * (R - body(c)) }, ink: c.ink[1] }; };
/** Another ball goes round it and is lit from the same side. k: how much of it is there. */
const ballFrame = (c: Ctx, l: Layer, k = 1): Frame => {
  const L = c.life, m = l.inside!, there = soft(clamp(tide(L, 67, .55) * 2.4 - .8)) * k, w = TAU * L / 26, r = m.r * mix(.24, .42, tide(L, 31)) * there, x = m.x! + m.r * 1.25 * cos(w), y = m.y! + m.r * .7 * sin(w + .5), behind = sin(w) > 0, small: Layer = { ...l, b: undefined, e: 0, field: { ...l.field!, long: Math.max(r, 1e-3) * 1.02 }, inside: { r, x, y } }, hole = (r: number, x: number, y: number): Layer => ({ pitch: 1, alone: true, x, y, a: { r }, ink: c.ink[0] });
  return there < .01 ? frame(c, c.ink[0], l) : behind ? frame(c, c.ink[0], small, hole(m.r * 1.02, m.x!, m.y!), l) : frame(c, c.ink[0], l, hole(r * 1.09, x, y), small);
};
const Ball: Scene = {
  id: 'ball', name: 'Ball', beats: 8, loop: (u, c) => ballFrame(c, ballHome(c, u)),
  doors: {
    one: (u, c) => { const l = ballHome(c), t = soft(u); return ballFrame(c, { ...l, b: ALL, e: part(u, 0, .9), spread: .8, order: { point: [-.3, .3] }, inside: { r: zoom(l.inside!.r, radius(c), t), x: l.inside!.x! * (1 - t), y: l.inside!.y! * (1 - t), bass: .22 * t } }, 1 - soft(part(u, 0, .5))); },
    cover: (u, c) => { const l = ballHome(c); return ballFrame(c, { ...l, b: ALL, e: part(u, 0, .7), spread: .5, order: { point: [0, 0] }, inside: { ...l.inside!, r: zoom(l.inside!.r, corner(c) + Math.hypot(l.inside!.x!, l.inside!.y!), soft(part(u, .3, 1))) } }, 1 - soft(part(u, 0, .4))); },
    clear: (u, c) => ballFrame(c, { ...ballHome(c), b: NONE, e: u, spread: .8, order: { point: [-.3, .3] } }, 1 - soft(part(u, 0, .6))),
  },
};

// ---- Stripes ----
const stripeHome = (c: Ctx, at = 0): Layer => { const L = c.life, e = energy(L), angle = (c.v[0] < .4 ? 0 : c.v[0] < .75 ? Math.PI / 2 : Math.PI / 4) + turns(c, [0, 1, 1, 2, 3, 2], 39, 14) + .22 * wave(L, 31), pitch = 1 / count(c, zooms(c, [7, 4, 11, 3, 16, 6], 47, 13)), who = roam(L, 23, 1.6); return { pitch, kind: 'bands', angle, x: .4 * wave(L, 53) * pitch, a: { r: .25, field: 1, bass: .32, tone: who.much }, field: { kind: 'wave', x: cos(angle), y: sin(angle), at: at + L / 29, long: Math.hypot(c.w, c.h) * mix(1, .36, e), lo: big(c, mix(.12, .015, e), .14), hi: big(c, mix(.34, .47, e), .49) }, ink: c.ink[1], accent: c.ink[2], chosen: { i: Math.floor(lot(c, who.i, 3) * 3) - 1 } }; };
const Stripes: Scene = {
  id: 'stripes', name: 'Stripes', beats: 8,
  loop: (u, c) => frame(c, c.ink[0], stripeHome(c, u)),
  doors: { cover: (u, c) => frame(c, c.ink[0], { ...stripeHome(c), b: { r: .5 }, e: u, spread: 1, order: { line: [1, 1] } }), clear: (u, c) => frame(c, c.ink[0], { ...stripeHome(c), b: { r: 0, tone: 1 }, e: u, spread: 1, order: { line: [1, 1] } }), one: closing(stripeHome, { r: .5 }), lines: (u, c) => { const l = stripeHome(c), g = lines(c), t = soft(u), w = l.angle! * (1 - t), off = mix(l.x!, g.x, t); return frame(c, c.ink[0], { ...l, angle: w, pitch: zoom(l.pitch, g.pitch, t), x: off, y: 0, b: line(c), e: u }); } },
};

// ---- Disc ----
const discHome = (c: Ctx, turn = 0, k = 1): Layer[] => {
  // two discs go round each other, now one in the other, now apart: where they lie over each other the lines are as they were
  const L = c.life, e = energy(L), g = going(c, [7, 4, 11, 5, 16, 8], 45, 12, n => count(c, n)), w = TAU * L / 37, apart = .34 * soft(clamp(tide(L, 59, .7) * 1.7 - .3)) * k, half = Math.round(2 * c.then / 113), two = soft(clamp(tide(L, 83, .66) * 2.2 - .5)) * k, R = radius(c) * mix(1, mix(.72, 1.35, e), k), at = (s: number) => ({ x: s * apart * cos(w) * c.w, y: s * apart * sin(w) * c.h });
  return [{ pitch: g.pitch, x: g.x * k, kind: 'bands', angle: (TAU * L / 113 + .5 * wave(L, 41) - half * Math.PI) * k + turn, a: { ...line(c), bass: mix(.16, .06, k), r: line(c).r! * mix(1, mix(1.25, .7, tide(L, 53)), k) }, ink: c.ink[1] }, { pitch: WIDE, alone: true, how: 'turn', ...at(1), a: { ...only(c), bass: mix(.22, .1, k), r: R / WIDE }, ink: c.ink[1] }, { pitch: WIDE, alone: true, how: 'turn', ...at(-1), a: { ...only(c), r: R * two * mix(.45, .95, tide(L, 47, .2)) / WIDE }, ink: c.ink[1] }];
};
/** The lines go to `lines`, or to all or nothing; the disc to the large circle, or away. */
const disc = (to: Cell | null, one: boolean) => (u: number, c: Ctx) => { const t = soft(u), h = discHome(c, 0), z = discHome(c, 0, 0), g = lines(c), a = h[0], q = to ? 1 : 1 - t; return frame(c, c.ink[0], { ...a, pitch: to ? a.pitch : zoom(a.pitch, g.pitch, t), x: to ? a.x : mix(a.x!, g.x, t), angle: a.angle! * q, b: to ?? line(c), e: u, spread: to ? .8 : 0, order: { point: [0, 0] } }, ...[1, 2].map(i => ({ ...h[i], x: h[i].x! * (1 - t), y: h[i].y! * (1 - t), a: { ...h[i].a, bass: mix(h[i].a.bass!, .22, t), r: mix(h[i].a.r!, i === 1 && one ? z[1].a.r! : 0, t) } }))); };
const Disc: Scene = {
  id: 'disc', name: 'Hidden disc', beats: 8, loop: (u, c) => frame(c, c.ink[0], ...discHome(c, energy(c.then) > .5 ? soft(u) * Math.PI * (c.round % 2 ? 1 : -1) : 0)),
  doors: { one: disc(NONE, true), lines: disc(null, false), cover: disc({ r: .5 }, false), clear: disc(NONE, false) },
};

// ---- Rings ----
const ringHome = (c: Ctx): Layer => {
  const L = c.life, e = energy(L), base = TAU * L / 37 + 1.2 * wave(L, 29), arc = mix(.35, 2.5, among(L, [.35, .8, .1, .55, 1, .2], 41, 12)), cell: Cell = { r: .3, field: 1, bass: .25, arc, tone: 1 }, w = TAU * L / 103 + 3.8;
  return { kind: 'rings', pitch: .62 / count(c, zooms(c, [7, 5, 10, 4, 13, 6], 53, 13)), x: .26 * cos(w) * c.w * tide(L, 71, .2), y: .26 * sin(w) * c.h * tide(L, 71, .2), a: { ...cell, turn: base }, field: { kind: 'ramp', x: 1, y: 0, at: .5 + .5 * wave(L, 37), long: 1, lo: big(c, mix(.22, .1, e), .3), hi: big(c, mix(.32, .45, e), .47) }, ink: c.ink[1], accent: c.ink[2], lot: 1 + Math.floor(c.v[0] * 900), ...accents(c, [.2, .1, .35, .2, .5], 35) };
};
const ringTo = (u: number, c: Ctx, b: Cell, more: Partial<Layer> = {}) => frame(c, c.ink[0], { ...ringHome(c), b: { ...b, turn: ringHome(c).a.turn }, e: u, spread: .6, ...more });
const Rings: Scene = {
  id: 'rings', name: 'Rings', beats: 8, loop: (_, c) => frame(c, c.ink[0], ringHome(c)),
  doors: {
    cover: (u, c) => ringTo(u, c, { r: .5, arc: 3.2 }), clear: (u, c) => ringTo(u, c, { r: 0, arc: 0 }),
    one: (u, c) => { const l = ringHome(c), t = soft(u); return ringTo(u, c, { r: .5, arc: 3.2 }, { x: l.x! * (1 - t), y: l.y! * (1 - t), inside: { r: zoom(1.6, radius(c), t), bass: .22 } }); },
  },
};

// ---- Moire ----
const crossed = (c: Ctx, k = 1, slide = 0): Layer[] => {
  const L = c.life, e = energy(L), g = going(c, [24, 17, 29, 13, 26, 20], 49, 13, n => count(c, n)), lean = .012 + .17 * tide(L, 61, .75) * mix(.35, 1, e), whole = turns(c, [0, 1, 1, 2, 3], 57, 16) + .2 * wave(L, 43), R = radius(c) * soft(clamp(tide(L, 73, .7) * 2 - .5)) * k;
  return [...[-1, 1].map(s => { const pitch = g.pitch * (s > 0 ? 1 + .05 * wave(L, 39) * k : 1), angle = (lean * s + whole) * k, on = slide * (c.round % 2 ? 1 : -1) * pitch * s; return { kind: 'bands' as const, pitch, x: g.x + on * cos(angle), y: on * sin(angle), angle, a: { r: big(c, .22 + .06 * wave(L, 53), .34), bass: .32 }, how: s > 0 ? 'join' as const : 'over' as const, ink: c.ink[1] }; }), { pitch: WIDE, alone: true, how: 'turn', x: .3 * c.w * wave(L, 33), y: .32 * c.h * wave(L, 47, .3), a: { r: R / WIDE, bass: .22 }, ink: c.ink[1] }];
};
const both = (to: Cell) => (u: number, c: Ctx) => { const l = crossed(c), d = l[2]; return frame(c, c.ink[0], ...l.slice(0, 2).map(l => ({ ...l, b: to, e: u, spread: 1, order: { line: [1, 0] } as Order })), { ...d, a: { ...d.a, r: d.a.r! * (1 - soft(part(u, 0, .8))) } }); };
const Moire: Scene = {
  id: 'moire', name: 'Fine lines', beats: 8, loop: (u, c) => frame(c, c.ink[0], ...crossed(c, 1, Math.round(u) === u ? 0 : u)),
  doors: { cover: both({ r: .5 }), clear: both(NONE), lines: (u, c) => { const g = lines(c), t = soft(u); return frame(c, c.ink[0], ...crossed(c).map((l, i) => i > 1 ? { ...l, a: { ...l.a, r: l.a.r! * (1 - t) } } : { ...l, angle: l.angle! * (1 - t), pitch: zoom(l.pitch, g.pitch, t), x: mix(l.x!, g.x, t), b: line(c), e: u })); } },
};

// ---- One ----
/** Density in One. At .5 it is one circle in two halves. Below, the second half gets smaller, and at 0 one half is left. Above, the eye goes back and the same circle stands two across, and at 1 three: all of them live as one. */
const crowd = (c: Ctx, k: number) => {
  const s = Math.max(0, Math.min(2, (c.density - .5) * 4)); if (s <= 0) return null; const i = s < 1 ? 0 : 1, t = soft(s - i), a = i ? grid(c, 2) : { pitch: WIDE, x: 0, y: 0 }, b = grid(c, i + 2);
  // in a door the eye goes to the one in the middle
  return { much: Math.min(1, s * 2.5) * k, pitch: zoom(WIDE, zoom(a.pitch, b.pitch, t), k), x: mix(a.x, b.x, t) * k, y: mix(a.y, b.y, t) * k, small: zoom(1, zoom(i ? .5 : 1, 1 / (i + 2), t), k) };
};
/** The circle cut in two. k: how much of its life is in it; 0 is the whole circle. */
const halves = (c: Ctx, k: number, turn = 0, open = 0, point = 1, to?: number): Layer[] => {
  const L = c.life, e = energy(L), base = radius(c), many = crowd(c, k), pitch = many?.pitch ?? WIDE, near = many?.small ?? 1, few = c.density < .5 ? soft(Math.max(0, c.density * 2)) : 1, full = mix(base, base * mix(.66, 1.6, e ** 1.5) * (1 + .26 * wave(L, 41, .05)), k), wide = many ? Math.min(full * near, .46 * pitch) : full, R = to ? zoom(wide, to, 1 - k) : wide, a = (c.v[0] < .5 ? 0 : Math.PI / 4) + (TAU * L / 97 + .7 * wave(L, 41)) + turn, /* many close while they turn, and swell less with the bass: else the halves go over their neighbours and off them again, and the picture flashes */ tight = many ? 1 - many.much * clamp(open * 2) : 1, slide = 1.05 * soft(clamp(tide(L, 63, .6) * 2 - .75)) * (L % 126 < 63 ? 1 : -1) * k * R * tight, d = (open + .5 * tide(L, 47, .1) ** 1.5) * k * R * tight, X = .15 * wave(L, 43, .2) * k * c.w * near * near, Y = .18 * wave(L, 59, .1) * k * c.h * near * near, less = 1 - .62 * soft(clamp(tide(L, 89, .5) * 2.2 - .9)) * k, small = many ? mix(less, 1, many.much) : few < 1 ? less * mix(1, few, k) : less, /* the accent stays one, and goes through all of the picture */ way = many ? full : R, heart = many ? Math.min(full, .4) * Math.sqrt(near) : Math.min(R, .4), w = TAU * L / 19 + turn, far = mix(1.02, 1.35, tide(L, 29)), P = mix(.14, .42, tide(L, 53, .5)) * point;
  return [...[1, -1].map(s => ({ pitch, alone: !many, how: s > 0 ? 'over' as const : 'join' as const, x: X + (many?.x ?? 0) + (cos(a) * d - sin(a) * slide * .5) * s, y: Y + (many?.y ?? 0) + (sin(a) * d + cos(a) * slide * .5) * s, a: { ...only(c), ...(many ? { bass: .22 - .11 * many.much } : {}), r: R * (s > 0 ? 1 : small) / pitch, form: 'half' as const, turn: a + (s > 0 ? 0 : Math.PI) }, ink: c.ink[1] })),
    { pitch: WIDE, alone: true, x: X * .5 + cos(w) * Math.min(way, .36) * far, y: Y * .5 + sin(w) * Math.min(way * 1.3, .5) * far, a: { r: heart * P / WIDE, bass: .5 }, ink: c.ink[2] }];
};
const One: Scene = {
  id: 'one', name: 'Half circles', beats: 8,
  // on a full round it opens, turns by a half, and closes; on others it only lives
  loop: (u, c) => { const busy = energy(c.then) > .36 && c.round % 2 < 1; return frame(c, c.ink[0], ...halves(c, 1, busy ? soft(part(u, .08, .92)) * Math.PI * 2 * (fresh(c, 1) < .5 ? 1 : -1) : 0, busy ? .5 * (soft(part(u, .02, .3)) - soft(part(u, .67, 1))) : 0)); },
  doors: {
    one: (u, c) => frame(c, c.ink[0], ...halves(c, 1 - soft(u), 0, 0, 1 - soft(u))),
    cover: (u, c) => frame(c, c.ink[0], ...halves(c, 1 - soft(u), 0, 0, 1 - soft(part(u, 0, .4)), corner(c))),
    clear: (u, c) => frame(c, c.ink[0], ...halves(c, 1 - soft(u), 0, 0, 1 - soft(part(u, 0, .7))).map((l, i) => i > 1 ? l : { ...l, a: { ...l.a, r: l.a.r! * (1 - soft(u)) } })),
  },
};

// ---- bodies and spaces out of flat forms ----

// ---- Lift: a ball under the grid of dots ----
const liftHome = (c: Ctx, k: number, u = 0): Layer => {
  const L = c.life, e = energy(L), g = going(c, [11, 7, 15, 9, 19, 12], 48, 12, n => Math.max(5, count(c, n))), w = u * TAU + TAU * L / 67, who = roam(L, 13, 2.2), much = k * mix(.5, 1.06, tide(L, 37, .1));
  return { ...g, x: g.x + .5 * wave(L, 87) * g.pitch, y: g.y + 1.6 * wave(L, 191) * g.pitch * (c.v[2] < .5 ? 1 : -1), angle: turns(c, [0, 0, 1, 1, 0], 61, 14), a: { r: big(c, mix(.24, .4, tide(L, 71, .4)), .46), long: among(L, [0, 0, .3, 0, .18], 55, 11), bass: .22, high: .2, tone: who.much }, ink: c.ink[1], accent: c.ink[2], chosen: { i: Math.floor(lot(c, who.i, 1) * 5) - 2, j: Math.floor(lot(c, who.i, 2) * 5) - 2 }, ...(much > 1e-4 ? { space: { kind: 'lift' as const, x: (cos(w) * .06 + .2 * wave(L, 43)) * c.w, y: (sin(w) * .06 + .24 * wave(L, 59, .2)) * c.h, r: mix(.3, .46, c.size) * mix(.72, 1.75, e), much } } : {}) };
};
const Lift: Scene = {
  id: 'lift', name: 'Bulge', beats: 8, loop: (u, c) => frame(c, c.ink[0], liftHome(c, 1, u)),
  doors: {
    dots: (u, c) => { const l = liftHome(c, 1 - soft(part(u, 0, .7))), g = dots(c), t = soft(part(u, .3, 1)); return frame(c, c.ink[0], { ...l, angle: l.angle! * (1 - t), pitch: zoom(l.pitch, g.pitch, t), x: mix(l.x!, g.x, t), y: mix(l.y!, g.y, t), b: dot(c), e: part(u, .3, 1) }); },
    cover: cover(c => liftHome(c, 1)), clear: clear(c => liftHome(c, 1)),
  },
};

// ---- Globe: a planet of dots. Land drifts over it, dots grow into stripes, it comes near and goes far, and a moon goes round it ----
/** Seconds of a turn. Its lines become more or fewer only while the same side is in front, so nobody sees where they come from. */
const DAY = 34;
const globe = (c: Ctx) => {
  const L = c.life, e = energy(L), near = e ** 1.6, r = body(c) * mix(.72, 1.9, near) * (1 + .1 * wave(L, 59, c.v[2])), spin = L / DAY, back = c.v[3] < .5 ? 1 : -1, first = c.v[0] < .5 ? 0 : 2;
  const n = among(L, [16, 12, 24, 16, 28, 20], DAY * 2, 13, 13 / 2 / (DAY * 2) + first, true) * 2 ** ((c.density - .5) * 1.6), pitch = TAU * r / n, stripe = among(L, [0, 0, .5, 0, .5, 0, .16], 41, 12, first), land = clamp(.25 + 1.1 * tide(L, 97, .8));
  return { r, x: .15 * wave(L, 61, .1) * (1 + near), y: -.62 * (r - body(c)) * clamp(near * 1.6) + (.03 + .2 * (1 - near)) * (c.h - .8) * wave(L, 113, .6), n, e, L, layer: { pitch, x: (spin - Math.round(spin)) * back * TAU * r, y: pitch / 2, a: { r: big(c, .33, .44), long: stripe, field: land, bass: .3, high: .2, tone: 1 }, field: { kind: 'land', x: L / 17, y: L / 23 + c.v[2] * 9, at: L / 13, long: n, lo: big(c, mix(.2, .1, e), .3), hi: big(c, .4, .47) }, ink: c.ink[1], accent: c.ink[2], chosen: { i: 0, j: 0, every: 1 }, space: { kind: 'ball', r, tilt: -.2 + .75 * wave(L, 137, c.v[2]), roll: 1.1 * wave(L, 211, c.v[0]) } } as Layer };
};
/** The moon: before the planet or behind it. `k`: how much of all this is there. */
const globeFrame = (c: Ctx, g: ReturnType<typeof globe>, more: Partial<Layer>, k: number, inside = { r: g.r, x: g.x, y: g.y }, last?: Layer) => {
  const there = soft(clamp((g.e - .38) / .25)) * k, w = TAU * g.L / 21, a = 1.1 * wave(g.L, 211, c.v[0]) * .6 + .3, X = 1.36 * cos(w), Y = .42 * sin(w), moon: Layer = { pitch: 1, alone: true, x: g.x + g.r * (X * cos(a) - Y * sin(a)), y: g.y + g.r * (X * sin(a) + Y * cos(a)), a: { r: g.r * .13 * there, bass: .3 }, ink: c.ink[2] }, planet: Layer = { ...g.layer, inside, ...more }, disc: Layer = { pitch: 1, alone: true, x: inside.x, y: inside.y, a: { r: inside.r }, ink: c.ink[0] };
  return frame(c, c.ink[0], ...(there < .004 ? last ? [planet, last] : [planet] : sin(w) > 0 ? [moon, disc, planet] : [planet, { ...moon, a: { r: g.r * .17 * there, bass: .3 }, ink: c.ink[0] }, moon]));
};
const Globe: Scene = {
  id: 'globe', name: 'Globe', beats: 8, loop: (_, c) => globeFrame(c, globe(c), {}, 1),
  doors: {
    one: (u, c) => { const g = globe(c), t = soft(part(u, .3, 1)); return globeFrame(c, g, { b: { r: .76 }, e: part(u, 0, .7), spread: .6, order: { line: [0, 1] } }, 1 - soft(part(u, 0, .5)), { r: zoom(g.r, radius(c) * (1 + .22 * c.ears.bass), t), x: g.x * (1 - t), y: g.y * (1 - t) }); },
    cover: (u, c) => { const g = globe(c), t = soft(part(u, .4, 1)); return globeFrame(c, g, { b: { r: .76 }, e: part(u, 0, .5), spread: .4, order: { line: [0, 1] } }, 1 - soft(part(u, 0, .4)), undefined, u <= .45 ? undefined : { pitch: 1, alone: true, x: g.x, y: g.y, a: { r: zoom(g.r * .9, 2.4, t) }, how: 'join', ink: c.ink[1] }); },
    clear: (u, c) => globeFrame(c, globe(c), { b: { r: 0, tone: 1 }, e: u, spread: .7, order: { line: [0, 1] } }, 1 - soft(part(u, 0, .7))),
  },
};

// ---- Cone: circles in circles, from above ----
/** The disc that carries it is one of its own circles, so its edge is whole; the middles of the others go round in it. k: how much of its life is in it. */
const cone = (c: Ctx, k = 1, u = 0): Layer => {
  const L = c.life, e = energy(L), R = body(c) * mix(.72, 1.9, e ** 1.7) * (1 + .2 * wave(L, 47, .3)), lean = k * mix(.28, .8, tide(L, 53, .15)), w = u * TAU * (c.round % 2 ? 1 : -1) + TAU * (L / 71 + c.v[1]), last = count(c, zooms(c, [7, 4, 10, 6, 13, 5], 51, 13)) + .25, x = cos(w) * lean, y = sin(w) * lean, who = roam(L, 19, 1.8), X = .16 * wave(L, 53) * k, Y = .2 * wave(L, 67, .4) * k;
  return { kind: 'rings', pitch: R / last, x: X - x * R, y: Y - y * R, a: { r: .25 + .1 * wave(L, 37), bass: .34, tone: who.much }, ink: c.ink[1], accent: c.ink[2], chosen: { i: Math.floor(lot(c, who.i) * 4) }, space: { kind: 'cone', x, y }, inside: { r: R, x: X, y: Y } };
};
const Cone: Scene = {
  id: 'cone', name: 'Funnel', beats: 8, loop: (u, c) => frame(c, c.ink[0], cone(c, 1, u)),
  doors: {
    one: (u, c) => { const t = soft(u), l = cone(c, 1 - t), at = l.space!.kind === 'cone' ? [l.space!.x, l.space!.y] : [0, 0], q = zoom(1, radius(c) / l.inside!.r, t); return frame(c, c.ink[0], { ...l, pitch: l.pitch * q, x: l.inside!.x! - at[0] * l.inside!.r * q, y: l.inside!.y! - at[1] * l.inside!.r * q, b: { r: .5 }, e: part(u, .1, 1), inside: { ...l.inside!, r: l.inside!.r * q, bass: .22 * t } } as Layer); },
    cover: (u, c) => { const t = soft(u), l = cone(c, 1 - t), at = l.space!.kind === 'cone' ? [l.space!.x, l.space!.y] : [0, 0], q = zoom(1, 1.8 / l.inside!.r, soft(part(u, .25, 1))); return frame(c, c.ink[0], { ...l, pitch: l.pitch * q, x: l.inside!.x! - at[0] * l.inside!.r * q, y: l.inside!.y! - at[1] * l.inside!.r * q, b: { r: .5 }, e: part(u, 0, .6), inside: { ...l.inside!, r: l.inside!.r * q } } as Layer); },
    clear: (u, c) => frame(c, c.ink[0], { ...cone(c), b: { r: 0, tone: 1 }, e: u, spread: .4 }),
  },
};

// ---- Corridor ----
const corridorHome = (c: Ctx, u = 0): Layer => { const L = c.life, e = energy(L), w = u * TAU + TAU * (L / 53 + c.v[0]), wide = among(L, [1, 1, .62, 1.25, .8, 1], 43, 12, 0, true); return { kind: 'rings', pitch: 1, x: (cos(w) * .05 + mix(.1, .3, e) * wave(L, 41)) * c.w * Math.min(1, wide), y: (sin(w) * .04 + mix(.08, .27, e) * wave(L, 59, .3)) * c.h * Math.min(1, 1 / wide), a: { r: .25 + .12 * wave(L, 33, .1), bass: .2, tone: clamp(tide(L, 67, .2) * 1.8 - .3) }, ink: c.ink[1], accent: c.ink[2], space: { kind: 'corridor', w: c.w / 2 * wide, h: c.h / 2 / wide ** .7, steps: count(c, 2) * zooms(c, [.6, .38, .95, .5, 1.4, .7], 47, 13) * 2 ** ((.5 - c.size) * 1.4), at: -(u * 3) - L / 5.7 } }; };
const Corridor: Scene = {
  id: 'corridor', name: 'Corridor', beats: 8, loop: (u, c) => frame(c, c.ink[0], corridorHome(c, u)),
  doors: { cover: (u, c) => frame(c, c.ink[0], { ...corridorHome(c), b: { r: .5 }, e: u }), clear: (u, c) => frame(c, c.ink[0], { ...corridorHome(c), b: NONE, e: u }), one: closing(corridorHome, { r: .5 }) },
};

// ---- Cubes: three faces, one of them the ground ----
const FACE = Math.sqrt(3) / 6;
const face = (c: Ctx, right: boolean): Layer => { const L = c.life, e = energy(L), lean = among(L, [0, 0, 1, 1, 2, 3], 49, 13) * Math.PI / 3 + .1 * wave(L, 67), g = going(c, [3, 1.9, 4.4, 1.35, 3.4, 2.4], 45, 12, n => tiles(c, n), .866), w = (right ? -30 : 210) * Math.PI / 180 + lean, two = c.ink[2].join() === c.ink[1].join(), W = TAU * L / 47; return { ...g, tall: .866, brick: .5, angle: lean, x: g.x + (.4 * wave(L, 79) + cos(w) * FACE) * g.pitch, y: g.y + (2.2 * wave(L, 223) + sin(w) * FACE) * g.pitch, a: { r: big(c, .5, .5) * (right ? mix(.55, 1, soft(clamp(tide(L, 57, .3) * 2))) : 1), field: .85 * soft(clamp(e * 2 - .7)), form: 'rhomb', turn: (right ? 4 : 2) * Math.PI / 3, bass: -.2 }, field: { kind: 'wave', x: cos(W), y: sin(W), at: L / 7.7 + (right ? .2 : 0), long: 1.1, lo: .2, hi: .5 }, ink: right ? c.ink[2] : c.ink[1], ...(right && two ? { hatch: .022 } : {}), order: { line: [.4, 1] }, spread: 1.4 }; };
/** The walls on the right go first; the others become what is asked for. */
const without = (f: (u: number, c: Ctx) => Frame) => (u: number, c: Ctx): Frame => { const l = f(part(u, .3, 1), c), r = face(c, true); return u >= .3 ? l : { ground: l.ground, layers: [...l.layers, ...frame(c, c.ink[0], { ...r, b: { ...r.a, r: 0 }, e: part(u, 0, .3), spread: .5 }).layers] }; };
const Cubes: Scene = {
  id: 'cubes', name: 'Cubes', beats: 8,
  loop(u, c) {
    const [l, r] = [face(c, false), face(c, true)], to = (q: Layer, k: number, e: number, back: boolean, o: Order): Layer => { const s = { ...q.a, r: q.a.r! * k, field: (q.a.field ?? 0) * .3 }; return { ...q, a: back ? s : q.a, b: back ? q.a : s, e, order: o }; }, up: Order = order(fresh(c, 1)), side: Order = order(fresh(c, 2)), deep = mix(.9, .5, energy(c.then)), shut = mix(.75, .12, energy(c.then));
    // all blocks sink and rise in one wave; then the walls on one side open and close
    if (u < .5) return frame(c, c.ink[0], ...[l, r].map(q => u < .25 ? to(q, deep, part(u, .01, .25), false, up) : to(q, deep, part(u, .25, .49), true, up))); return frame(c, c.ink[0], l, u < .75 ? to(r, shut, part(u, .51, .75), false, side) : to(r, shut, part(u, .75, .99), true, side));
  },
  doors: {
    cover: (u, c) => { const l = face(c, false), r = face(c, true); return frame(c, c.ink[0], { ...l, b: ALL, e: part(u, .15, 1), order: order(c.v[2]) }, { ...r, b: { ...r.a, r: 0 }, e: part(u, 0, .6) }); },
    clear: (u, c) => frame(c, c.ink[0], ...[false, true].map(k => { const l = face(c, k); return { ...l, b: { ...l.a, r: 0 }, e: k ? part(u, 0, .75) : part(u, .25, 1) }; })),
    dots: without(toDots(q => face(q, false))), // a circle closes round them, and they become solid only when it is nearly there: so the light goes one way. The eye that went into them let large faces rush by
    one: without((u, c) => { const l = face(c, false); return frame(c, c.ink[0], { ...l, b: ALL, e: part(u, .3, 1), spread: .3, order: { point: [0, 0] }, inside: { r: zoom(Math.hypot(c.w, c.h) / 2, radius(c), soft(part(u, 0, .85))), bass: .22 * soft(u) } }); }),
  },
};

// ---- Sheet: lines on a plane with waves ----
const sheetHome = (c: Ctx, k: number, u = 0): Layer => { const L = c.life, e = energy(L), g = going(c, [11, 6, 16, 9, 18, 13], 46, 12, n => count(c, n)), who = roam(L, 17, 1.6); return { ...g, y: 0, x: g.x + .5 * wave(L, 73) * g.pitch, angle: turns(c, [0, 0, 1, .5, 0, -1], 53, 14) * .8 + .12 * wave(L, 41), kind: 'bands', a: { r: big(c, .25, .4), field: clamp(e * 1.4 - .2), bass: .36, tone: who.much }, field: { kind: 'wave', x: .3, y: 1, at: L / 9.1, long: mix(1.4, .7, e), lo: big(c, .12, .2), hi: big(c, .38, .44) }, ink: c.ink[1], accent: c.ink[2], chosen: { i: Math.floor(lot(c, who.i) * 3) - 1 }, space: { kind: 'sheet', high: k * mix(.05, .2, e) * (1 + .3 * wave(L, 29)), up: mix(.6, 1.7, tide(L, 83, .7)), along: (c.v[0] < .5 ? .9 : -.9) * wave(L, 97, .2), at: u + L / 27 } }; };
const Sheet: Scene = {
  id: 'sheet', name: 'Waves', beats: 8, loop: (u, c) => frame(c, c.ink[0], sheetHome(c, 1, u)),
  doors: {
    lines: (u, c) => { const l = sheetHome(c, 1 - soft(u)), g = lines(c), t = soft(u); return frame(c, c.ink[0], { ...l, angle: l.angle! * (1 - t), pitch: zoom(l.pitch, g.pitch, t), x: mix(l.x!, g.x, t), b: line(c), e: u }); },
    cover: (u, c) => frame(c, c.ink[0], { ...sheetHome(c, 1), b: { r: .5 }, e: u, spread: 1 }), clear: (u, c) => frame(c, c.ink[0], { ...sheetHome(c, 1), b: { r: 0, tone: 1 }, e: u, spread: 1 }), one: closing(q => sheetHome(q, 1), { r: .5 }),
  },
};

/** In a door the light goes up or down by itself; a hard beat on top of it would be one flash more. So a sound moves the forms less there, and in every state by the same share. */
export const calm = (s: Scene): Scene => ({ ...s, doors: Object.fromEntries(Object.entries(s.doors).map(([d, f]) => [d, (u: number, c: Ctx) => { const k = 1 - .65 * soft(part(u, 0, .4)); return f(u, k === 1 ? c : { ...c, ears: { ...c.ears, bass: c.ears.bass * k, high: c.ears.high * k } }); }])) });
export const SCENES: Scene[] = [Dots, Triangles, Quarters, Halftone, Ball, Stripes, Disc, Rings, Moire, One, Lift, Globe, Cone, Corridor, Cubes, Sheet].map(calm);

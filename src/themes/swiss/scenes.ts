// The scenes. Each is a loop from its home to its home, and doors from there to the states that others share. The states stand here once, so a
// scene that leaves and one that comes in draw the same picture.
import type { Ctx, Frame, Rgb, Scene } from '../../engine/types.ts';
import { among, energy, tide, wave } from '../../engine/life.ts';
import { layer, type Cell, type Layer, type Order } from './layer.ts';

const { sin, cos } = Math, TAU = Math.PI * 2, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (t: number) => t * t * (3 - 2 * t);
/** A part of the loop, 0 to 1. */
const part = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
/** From one size to another as a camera does it: the same share in the same time. */
const zoom = (a: number, b: number, t: number) => a * (b / a) ** t;
const frame = (c: Ctx, ground: Rgb, ...layers: Layer[]): Frame => ({ ground, layers: layers.map(l => layer(l, c)) });

/** How many cells stand along the shorter side. Between two whole numbers it goes over quickly, so the grid nearly always fits. */
const count = (c: Ctx, n: number) => { const x = Math.max(1, n * 2 ** ((c.density - .5) * 2.4)), i = Math.floor(x); return n > 14 ? x : i + soft(clamp((x - i - .3) / .4)); };
/** A grid that is even about the middle: whole cells at the shorter sides, the least waste at the longer ones. */
function grid(c: Ctx, n: number, tall = 1) {
  const pitch = 1 / n, even = Math.abs(1 - n % 2) * .5, fit = (long: number, p: number) => { if (long < 1.0001) return even * p; const cut = (half: number) => { const r = long / p / 2 - half; return r - Math.floor(r); }, a = cut(.5), b = cut(0); return a < .04 ? 0 : b < .04 ? p / 2 : a > b ? 0 : p / 2; };
  return { pitch, x: fit(c.w, pitch), y: fit(c.h, pitch * tall) };
}
/** For forms that fill their cells, Size is the size of the cells. */
const tiles = (c: Ctx, n: number) => count(c, n * 2 ** ((.5 - c.size) * 1.3));
const big = (c: Ctx, r: number, most: number) => Math.min(most, r * 2 ** ((c.size - .5) * 1.8));

// ---- the states ----
const DOTS = 5, LINES = 7, WIDE = 2.4;
const dot = (c: Ctx): Cell => ({ r: big(c, .3, .5), bass: .35, high: .25 }), dots = (c: Ctx) => grid(c, count(c, DOTS));
/** Of a body that stands free: a little larger than the circle, and never cut. */
const body = (c: Ctx) => Math.min(.475, radius(c) * 1.24);
const radius = (c: Ctx) => big(c, .34, .46), only = (c: Ctx, pitch = WIDE): Cell => ({ r: radius(c) / pitch, bass: .22 });
const line = (c: Ctx): Cell => ({ r: big(c, .25, .42), bass: .16 }), lines = (c: Ctx) => grid(c, count(c, LINES));
const NONE: Cell = { r: 0 }, ALL: Cell = { r: .76 };

/** An order out of a number: from a corner, from the middle, along the diagonal, or by chance. */
const order = (k: number): Order => k < .25 ? { point: [-.5, -.6] } : k < .5 ? { point: [0, 0] } : k < .75 ? { line: [1, 1] } : { line: [.3, -1] };
/** Every door that goes by the cells alone: they grow over all, or to nothing. */
const cover = (home: (c: Ctx) => Layer, to: Cell = ALL, spread = 1) => (u: number, c: Ctx) => frame(c, c.ink[0], { ...home(c), b: to, e: u, spread, order: order(c.v[2]) });
const clear = (home: (c: Ctx) => Layer, spread = 1) => (u: number, c: Ctx) => { const l = home(c); return frame(c, c.ink[0], { ...l, b: { ...l.a, r: 0 }, e: u, spread, order: order(c.v[2]) }); };
/** A grid that becomes the grid of the dots while the camera goes. */
const toDots = (home: (c: Ctx) => Layer, spread = .5) => (u: number, c: Ctx) => { const l = home(c), g = dots(c), t = soft(u); return frame(c, c.ink[0], { ...l, pitch: zoom(l.pitch, g.pitch, t), tall: mix(l.tall ?? 1, 1, t), brick: mix(l.brick ?? 0, 0, t), angle: mix(l.angle ?? 0, 0, t), x: mix(l.x ?? 0, g.x, t), y: mix(l.y ?? 0, g.y, t), b: dot(c), e: u, spread, order: order(c.v[2]) }); };

/** A grid that the camera goes into until one form is left, which is the large circle. */
const toOne = (home: (c: Ctx) => Layer) => (u: number, c: Ctx) => { const l = home(c), t = soft(u), b = only(c), r = zoom(l.a.r!, b.r!, t); return frame(c, c.ink[0], { ...l, pitch: zoom(l.pitch, WIDE, t), tall: mix(l.tall ?? 1, 1, t), brick: mix(l.brick ?? 0, 0, t), angle: mix(l.angle ?? 0, 0, t), x: (l.x ?? 0) * (1 - t), y: (l.y ?? 0) * (1 - t), a: { ...l.a, r }, b: { ...b, r }, e: u }); };
/** What fills the picture becomes solid while a circle closes round it. */
const closing = (home: (c: Ctx) => Layer, to: Cell) => (u: number, c: Ctx) => { const l = home(c); return frame(c, c.ink[0], { ...l, b: to, e: part(u, 0, .85), spread: .5, order: { point: [0, 0] }, inside: { r: zoom(Math.hypot(c.w, c.h) / 2, radius(c), soft(u)), bass: .22 * soft(u) } }); };

// ---- Dots ----
const dotsHome = (c: Ctx): Layer => ({ ...dots(c), a: dot(c), ink: c.ink[1] });
/** One dot beside the middle is a large one in the accent, while the colours change round it. e: 0 to 1 it comes, 1 to 2 it goes. */
const spot = (c: Ctx, l: Layer, e: number): Layer => { const i = c.v[1] < .5 ? -1 : 1, j = c.v[3] < .5 ? 1 : -1; return { pitch: l.pitch, alone: true, x: l.x! + i * l.pitch, y: l.y! + j * l.pitch, a: { r: .9 * soft(e < 1 ? e : 2 - e) }, ink: c.ink[2] }; };
const Dots: Scene = {
  id: 'dots', name: 'Dots', beats: 8,
  loop(u, c) {
    const [g, f] = c.ink, q = order(c.v[0]), home = dotsHome(c), red = spot(c, home, part(u, .08, .26) + part(u, .76, .94)); if (u < .345) return frame(c, g, { ...home, b: ALL, e: part(u, 0, .36), spread: 1.4, order: q }, red);
    // the screen is one colour: the grid in it can be another one
    if (u < .69) return frame(c, f, { ...grid(c, count(c, c.v[1] < .5 ? 3 : 8)), a: NONE, b: ALL, e: part(u, .33, .71), spread: 1.4, order: order(c.v[1]), ink: g }, red);
    return frame(c, g, { ...home, a: NONE, b: dot(c), e: part(u, .67, 1), spread: 1.4, order: q }, red);
  },
  doors: {
    dots: (_, c) => frame(c, c.ink[0], dotsHome(c)), cover: cover(dotsHome), clear: clear(dotsHome),
    one: (u, c) => { const g = dots(c), t = soft(u), pitch = zoom(g.pitch, WIDE, t); return frame(c, c.ink[0], { pitch, x: mix(g.x, 0, t), y: mix(g.y, 0, t), a: { ...dot(c), r: zoom(dot(c).r!, radius(c) / WIDE, t), bass: mix(.35, .22, t), high: mix(.25, 0, t) }, ink: c.ink[1] }); },
    lines: (u, c) => { const g = dots(c), l = lines(c), t = soft(part(u, .35, 1)); return frame(c, c.ink[0], { pitch: zoom(g.pitch, l.pitch, t), x: mix(g.x, l.x, t), y: g.y, a: dot(c), b: { ...line(c), long: .5 }, e: part(u, 0, .9), spread: .8, order: { line: [1, .6] }, ink: c.ink[1] }); },
  },
};

// ---- Triangles ----
const triHome = (c: Ctx): Layer => ({ ...grid(c, tiles(c, 3), .866), tall: .866, brick: .5, a: { r: .35, form: 'triangle', bass: .12, tone: 1 }, ink: c.ink[1], accent: c.ink[2], share: .16, seed: 1 + Math.floor(c.v[1] * 900) });
const Triangles: Scene = {
  id: 'triangles', name: 'Triangles', beats: 8,
  loop(u, c) { const l = triHome(c), second = u >= .5, e = second ? part(u, .53, .97) : part(u, .03, .47), t = Math.PI; return frame(c, c.ink[0], { ...l, a: { ...l.a, turn: second ? t : 0 }, b: { ...l.a, turn: second ? 2 * t : t }, e, spread: 1.2, order: second ? { line: [-1, .4] } : order(c.v[0]) }); },
  doors: { cover: cover(triHome), clear: clear(triHome), dots: toDots(triHome), one: toOne(triHome) },
};

// ---- Quarters ----
const quarterHome = (c: Ctx): Layer => ({ ...grid(c, tiles(c, 4)), a: { r: .5, form: c.v[0] < .6 ? 'quarter' : 'corner', stand: 'circles', bass: -.16, tone: 1 }, ink: c.ink[1], accent: c.ink[2], share: .14, seed: 1 + Math.floor(c.v[1] * 900) });
const Quarters: Scene = {
  id: 'quarters', name: 'Quarters', beats: 8,
  loop(u, c) { const l = quarterHome(c), row = ['circles', 'same', 'turns', 'circles'] as const, i = Math.min(2, Math.floor(u * 3)); return frame(c, c.ink[0], { ...l, a: { ...l.a, stand: row[i] }, b: { ...l.a, stand: row[i + 1] }, e: part(u * 3 - i, .05, .95), spread: 3, order: i === 1 ? { line: [1, 0] } : { line: [0, i ? -1 : 1] } }); },
  doors: { cover: (u, c) => { const l = quarterHome(c); return frame(c, c.ink[0], { ...l, b: { r: .51, form: 'square', stand: 'circles' }, e: u, spread: 1, order: order(c.v[2]) }); }, clear: clear(quarterHome), dots: toDots(quarterHome), one: toOne(quarterHome) },
};

// ---- Halftone ----
const LEAN = [Math.PI / 4, Math.PI / 4, 0, Math.PI / 6], ways: [number, number][] = [[0, 1], [1, 1], [1, 0], [.4, 1]];
const halfHome = (c: Ctx, at = 0): Layer => { const i = Math.floor(c.v[0] * 4), [x, y] = ways[i], n = Math.hypot(x, y); return { pitch: 1 / count(c, 20), angle: LEAN[i], a: { r: .3, field: 1, bass: .25, high: .4 }, field: { kind: 'wave', x: x / n, y: y / n, at, long: (Math.abs(x) * c.w + Math.abs(y) * c.h) / n * 1.05, lo: big(c, .06, .2), hi: big(c, .66, .8) }, ink: c.ink[1] }; };
const Halftone: Scene = {
  id: 'halftone', name: 'Halftone', beats: 8, loop: (u, c) => frame(c, c.ink[0], halfHome(c, u)),
  doors: { cover: cover(halfHome), clear: (u, c) => { const l = halfHome(c); return frame(c, c.ink[0], { ...l, b: NONE, e: u, spread: 1, order: order(c.v[2]) }); }, dots: toDots(halfHome, 0), one: closing(halfHome, ALL) },
};

// ---- Ball ----
const ballHome = (c: Ctx, u = 0): Layer => { const w = u * TAU + 2.3; return { pitch: 1 / count(c, 26), angle: Math.PI / 4, a: { r: .3, field: 1, bass: .2, high: .4 }, field: { kind: 'ball', x: Math.cos(w) * .8, y: Math.sin(w) * .8, at: .62, long: body(c) * 1.02, lo: .05, hi: .8 }, inside: { r: body(c) }, ink: c.ink[1] }; };
const Ball: Scene = {
  id: 'ball', name: 'Ball', beats: 8, loop: (u, c) => frame(c, c.ink[0], ballHome(c, u)),
  doors: {
    one: (u, c) => { const l = ballHome(c); return frame(c, c.ink[0], { ...l, b: ALL, e: part(u, 0, .9), spread: .8, order: { point: [-.3, .3] }, inside: { r: mix(body(c), radius(c), soft(u)), bass: .22 * soft(u) } }); },
    cover: (u, c) => { const l = ballHome(c); return frame(c, c.ink[0], { ...l, b: ALL, e: part(u, 0, .7), spread: .5, order: { point: [0, 0] }, inside: { r: zoom(body(c), 1.4, soft(part(u, .3, 1))) } }); },
    clear: (u, c) => frame(c, c.ink[0], { ...ballHome(c), b: NONE, e: u, spread: .8, order: { point: [-.3, .3] } }),
  },
};

// ---- Stripes ----
const stripeHome = (c: Ctx, at = 0, turn = 0): Layer => { const angle = (c.v[0] < .4 ? 0 : c.v[0] < .75 ? Math.PI / 2 : Math.PI / 4) + turn, x = Math.cos(angle), y = Math.sin(angle), pitch = 1 / count(c, 7); return { pitch, kind: 'bands', angle, a: { r: .25, field: 1, bass: .16, tone: 1 }, field: { kind: 'wave', x, y, at, long: Math.hypot(c.w, c.h) * .8, lo: big(c, .05, .12), hi: big(c, .45, .49) }, ink: c.ink[1], accent: c.ink[2], chosen: { i: 0 } }; };
const Stripes: Scene = {
  id: 'stripes', name: 'Stripes', beats: 8,
  // half a turn about the line in the middle, while the widths go through
  loop: (u, c) => frame(c, c.ink[0], stripeHome(c, u, soft(u) * Math.PI)),
  doors: { cover: (u, c) => frame(c, c.ink[0], { ...stripeHome(c), b: { r: .5 }, e: u, spread: 1, order: { line: [1, 1] } }), clear: (u, c) => frame(c, c.ink[0], { ...stripeHome(c), b: { r: 0, tone: 1 }, e: u, spread: 1, order: { line: [1, 1] } }), one: closing(stripeHome, { r: .5 }), lines: (u, c) => { const l = stripeHome(c), g = lines(c), t = soft(u), w = l.angle! * (1 - t), off = g.x * t; return frame(c, c.ink[0], { ...l, angle: w, pitch: zoom(l.pitch, g.pitch, t), x: off * Math.cos(w), y: off * Math.sin(w), b: line(c), e: u }); } },
};

// ---- Disc ----
const discHome = (c: Ctx, turn = 0): Layer[] => [{ ...lines(c), y: 0, kind: 'bands', angle: turn, a: line(c), ink: c.ink[1] }, { pitch: WIDE, alone: true, how: 'turn', a: only(c), ink: c.ink[1] }];
const disc = (to: [Cell | null, Cell | null]) => (u: number, c: Ctx) => frame(c, c.ink[0], ...discHome(c).map((l, i) => ({ ...l, b: to[i] ?? l.a, e: u, spread: i ? 0 : .8, order: { point: [0, 0] } as Order })));
const Disc: Scene = {
  id: 'disc', name: 'Disc', beats: 8, loop: (u, c) => frame(c, c.ink[0], ...discHome(c, (soft(part(u, 0, .5)) + soft(part(u, .5, 1))) * Math.PI / 2)),
  doors: { one: disc([NONE, null]), lines: disc([null, NONE]), cover: disc([{ r: .5 }, NONE]), clear: disc([NONE, NONE]) },
};

// ---- Rings ----
const ringHome = (c: Ctx, u = 0): Layer => ({ kind: 'rings', pitch: .62 / count(c, 7), x: -.16 * c.w, y: -.2 * c.h, a: { r: .3, field: 1, bass: .25, arc: 1.15 + c.v[1] * .9, tone: 1, turn: 0 }, b: { r: .3, field: 1, bass: .25, arc: 1.15 + c.v[1] * .9, tone: 1, turn: TAU }, e: u, spread: .7, order: { line: [1, 0] }, field: { kind: 'ramp', x: 1, y: 0, at: .5, long: 1, lo: big(c, .2, .3), hi: big(c, .4, .47) }, ink: c.ink[1], accent: c.ink[2], share: .2, seed: 1 + Math.floor(c.v[0] * 900) });
const ringTo = (u: number, c: Ctx, b: Cell, more: Partial<Layer> = {}) => frame(c, c.ink[0], { ...ringHome(c), b, e: u, spread: .6, ...more });
const Rings: Scene = {
  id: 'rings', name: 'Rings', beats: 8, loop: (u, c) => frame(c, c.ink[0], ringHome(c, u)),
  doors: {
    cover: (u, c) => ringTo(u, c, { r: .5, arc: 3.2 }), clear: (u, c) => ringTo(u, c, { r: 0, arc: 0 }),
    one: (u, c) => { const l = ringHome(c), t = soft(u); return ringTo(u, c, { r: .5, arc: 3.2 }, { x: l.x! * (1 - t), y: l.y! * (1 - t), inside: { r: zoom(1.6, radius(c), t), bass: .22 } }); },
  },
};

// ---- Moire ----
const crossed = (c: Ctx, angle: number, slide = 0): Layer[] => { const g = grid(c, count(c, 26)); return [-1, 1].map(k => ({ kind: 'bands' as const, pitch: g.pitch, x: g.x + slide * g.pitch * k, angle: angle * k, a: { r: big(c, .22, .32), bass: .16 }, how: k > 0 ? 'join' as const : 'over' as const, ink: c.ink[1] })); };
const WIDTH = .022, lean = (u: number) => WIDTH + .06 * (.5 - .5 * Math.cos(TAU * u));
const both = (to: Cell) => (u: number, c: Ctx) => frame(c, c.ink[0], ...crossed(c, WIDTH).map(l => ({ ...l, b: to, e: u, spread: 1, order: { line: [1, 0] } as Order })));
const Moire: Scene = {
  id: 'moire', name: 'Moire', beats: 8, loop: (u, c) => frame(c, c.ink[0], ...crossed(c, lean(u), Math.round(u) === u ? 0 : u)),
  doors: { cover: both({ r: .5 }), clear: both(NONE), lines: (u, c) => { const g = lines(c), t = soft(u); return frame(c, c.ink[0], ...crossed(c, WIDTH * (1 - t)).map(l => ({ ...l, pitch: zoom(l.pitch, g.pitch, t), x: mix(l.x!, g.x, t), b: line(c), e: u }))); } },
};

// ---- One ----
const halves = (c: Ctx, turn: number, apart: number, cell: Cell = {}, point = 1, at = 0): Layer[] => {
  const R = radius(c), a = turn, d = apart * R, w = a + .9 + at; return [
    ...[1, -1].map(k => ({ pitch: WIDE, alone: true, how: k > 0 ? 'over' as const : 'join' as const, x: Math.cos(a) * d * k, y: Math.sin(a) * d * k, a: { ...only(c), form: 'half' as const, turn: a + (k > 0 ? 0 : Math.PI), ...cell }, ink: c.ink[1] })),
    { pitch: WIDE, alone: true, x: Math.cos(w) * R * 1.02, y: Math.sin(w) * R * 1.02, a: { r: R * .2 / WIDE * point, bass: .5 }, ink: c.ink[2] }];
};
const oneTurn = (c: Ctx) => c.v[0] < .5 ? 0 : Math.PI / 4;
const One: Scene = {
  id: 'one', name: 'One', beats: 8,
  loop: (u, c) => frame(c, c.ink[0], ...halves(c, oneTurn(c) + soft(part(u, .22, .78)) * Math.PI, .5 * (soft(part(u, .02, .3)) - soft(part(u, .67, 1))), {}, 1, Math.PI * soft(part(u, .1, .9)))),
  doors: {
    one: (u, c) => frame(c, c.ink[0], ...halves(c, oneTurn(c), 0, {}, 1 - soft(u))),
    cover: (u, c) => frame(c, c.ink[0], ...halves(c, oneTurn(c), 0, { r: zoom(radius(c), 1.5, soft(u)) / WIDE }, 1 - soft(part(u, 0, .4)))),
    clear: (u, c) => frame(c, c.ink[0], ...halves(c, oneTurn(c), 0, { r: radius(c) * (1 - soft(u)) / WIDE }, 1 - soft(part(u, 0, .7)))),
  },
};

// ---- bodies and spaces out of flat forms ----

// ---- Lift: a ball under the grid of dots ----
const liftHome = (c: Ctx, much: number, u = 0): Layer => { const g = grid(c, Math.max(6, count(c, 11))), w = u * TAU + 1; return { ...g, a: { r: big(c, .36, .46), bass: .2, high: .2, tone: 1 }, ink: c.ink[1], accent: c.ink[2], chosen: { i: 0, j: 0 }, ...(much > 1e-4 ? { space: { kind: 'lift' as const, x: Math.cos(w) * .1 * c.w, y: Math.sin(w) * .1 * c.h, r: mix(.3, .46, c.size), much } } : {}) }; };
const Lift: Scene = {
  id: 'lift', name: 'Lift', beats: 8, loop: (u, c) => frame(c, c.ink[0], liftHome(c, .9, u)),
  doors: {
    dots: (u, c) => { const l = liftHome(c, .9 * (1 - soft(part(u, 0, .7)))), g = dots(c), t = soft(part(u, .3, 1)); return frame(c, c.ink[0], { ...l, pitch: zoom(l.pitch, g.pitch, t), x: mix(l.x!, g.x, t), y: mix(l.y!, g.y, t), b: dot(c), e: part(u, .3, 1) }); },
    cover: cover(c => liftHome(c, .9)), clear: clear(c => liftHome(c, .9)),
  },
};

// ---- Globe: a planet of dots. Land drifts over it, dots grow into stripes, it comes near and goes far, and a moon goes round it ----
/** Seconds of a turn. Its lines become more or fewer only while the same side is in front, so nobody sees where they come from. */
const DAY = 34;
const globe = (c: Ctx) => {
  const L = c.life, e = energy(L), near = e ** 1.6, r = body(c) * mix(.72, 1.9, near) * (1 + .1 * wave(L, 59, c.v[2])), spin = L / DAY, back = c.v[3] < .5 ? 1 : -1, first = c.v[0] < .5 ? 0 : 2;
  const n = among(L, [16, 12, 24, 16, 28, 20], DAY * 2, 13, 13 / 2 / (DAY * 2) + first, true) * 2 ** ((c.density - .5) * 1.6), pitch = TAU * r / n, stripe = among(L, [0, 0, .5, 0, .5, 0, .16], 41, 12, first), land = clamp(.25 + 1.1 * tide(L, 97, .8));
  return { r, x: .1 * wave(L, 83) * (1 + near), y: -.62 * (r - body(c)) * clamp(near * 1.6) + .05 * wave(L, 71, .3), n, e, L, layer: { pitch, x: (spin - Math.round(spin)) * back * TAU * r, y: pitch / 2, a: { r: big(c, .33, .44), long: stripe, field: land, bass: .3, high: .2, tone: 1 }, field: { kind: 'land', x: L / 17, y: L / 23 + c.v[2] * 9, at: L / 13, long: n, lo: big(c, mix(.2, .1, e), .3), hi: big(c, .4, .47) }, ink: c.ink[1], accent: c.ink[2], chosen: { i: 0, j: 0, every: 1 }, space: { kind: 'ball', r, tilt: -.2 + .75 * wave(L, 137, c.v[2]), roll: 1.1 * wave(L, 211, c.v[0]) } } as Layer };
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
const LEAN_MOST = .62;
/** The disc that carries it is one of its own circles, so its edge is whole; the middles of the others go round in it. */
const cone = (c: Ctx, R: number, lean = LEAN_MOST, u = 0): Layer => { const w = u * TAU + c.v[1] * TAU, last = count(c, 7) + .25, x = Math.cos(w) * lean, y = Math.sin(w) * lean; return { kind: 'rings', pitch: R / last, x: -x * R, y: -y * R, a: { r: .25, tone: 1 }, ink: c.ink[1], accent: c.ink[2], chosen: { i: 0 }, space: { kind: 'cone', x, y }, inside: { r: R } }; };
const Cone: Scene = {
  id: 'cone', name: 'Cone', beats: 8, loop: (u, c) => frame(c, c.ink[0], cone(c, body(c), LEAN_MOST, u)),
  doors: {
    one: (u, c) => { const t = soft(u); return frame(c, c.ink[0], { ...cone(c, mix(body(c), radius(c), t), LEAN_MOST * (1 - t)), b: { r: .5 }, e: part(u, .1, 1), inside: { r: mix(body(c), radius(c), t), bass: .22 * t } }); },
    cover: (u, c) => frame(c, c.ink[0], { ...cone(c, zoom(body(c), 1.6, soft(u)), LEAN_MOST * (1 - soft(u))), b: { r: .5 }, e: u }),
    clear: (u, c) => frame(c, c.ink[0], { ...cone(c, body(c)), b: { r: 0, tone: 1 }, e: u, spread: .4 }),
  },
};

// ---- Corridor ----
const corridorHome = (c: Ctx, u = 0): Layer => { const w = u * TAU + c.v[0] * TAU; return { kind: 'rings', pitch: 1, x: Math.cos(w) * .13 * c.w, y: Math.sin(w) * .1 * c.h, a: { r: .25, bass: .14, tone: 1 }, ink: c.ink[1], accent: c.ink[2], space: { kind: 'corridor', w: c.w / 2, h: c.h / 2, steps: count(c, 2) * .6 * 2 ** ((.5 - c.size) * 1.4), at: -u * 3 } }; };
const Corridor: Scene = {
  id: 'corridor', name: 'Corridor', beats: 8, loop: (u, c) => frame(c, c.ink[0], corridorHome(c, u)),
  doors: { cover: (u, c) => frame(c, c.ink[0], { ...corridorHome(c), b: { r: .5 }, e: u }), clear: (u, c) => frame(c, c.ink[0], { ...corridorHome(c), b: NONE, e: u }), one: closing(corridorHome, { r: .5 }) },
};

// ---- Cubes: three faces, one of them the ground ----
const FACE = Math.sqrt(3) / 6;
const face = (c: Ctx, right: boolean): Layer => { const g = grid(c, tiles(c, 3), .866), w = (right ? -30 : 210) * Math.PI / 180, two = c.ink[2].join() === c.ink[1].join(); return { ...g, tall: .866, brick: .5, x: g.x + Math.cos(w) * FACE * g.pitch, y: g.y + Math.sin(w) * FACE * g.pitch, a: { r: big(c, .5, .5), form: 'rhomb', turn: (right ? 4 : 2) * Math.PI / 3, bass: -.14 }, ink: right ? c.ink[2] : c.ink[1], ...(right && two ? { hatch: .022 } : {}), order: { line: [.4, 1] }, spread: 1.4 }; };
/** The walls on the right go first; the others become what is asked for. */
const without = (f: (u: number, c: Ctx) => Frame) => (u: number, c: Ctx): Frame => { const l = f(part(u, .3, 1), c), r = face(c, true); return u >= .3 ? l : { ground: l.ground, layers: [...l.layers, ...frame(c, c.ink[0], { ...r, b: { ...r.a, r: 0 }, e: part(u, 0, .3), spread: .5 }).layers] }; };
const Cubes: Scene = {
  id: 'cubes', name: 'Cubes', beats: 8,
  loop(u, c) {
    const [l, r] = [face(c, false), face(c, true)], to = (q: Layer, k: number, e: number, back: boolean, o: Order): Layer => { const s = { ...q.a, r: q.a.r! * k }; return { ...q, a: back ? s : q.a, b: back ? q.a : s, e, order: o }; }, up: Order = { line: [.4, 1] }, side: Order = { line: [1, .2] };
    // all blocks sink and rise in one wave; then the walls on one side open and close
    if (u < .5) return frame(c, c.ink[0], ...[l, r].map(q => u < .25 ? to(q, .62, part(u, .01, .25), false, up) : to(q, .62, part(u, .25, .49), true, up))); return frame(c, c.ink[0], l, u < .75 ? to(r, .12, part(u, .51, .75), false, side) : to(r, .12, part(u, .75, .99), true, side));
  },
  doors: {
    cover: (u, c) => { const l = face(c, false), r = face(c, true); return frame(c, c.ink[0], { ...l, b: ALL, e: part(u, .15, 1), order: order(c.v[2]) }, { ...r, b: { ...r.a, r: 0 }, e: part(u, 0, .6) }); },
    clear: (u, c) => frame(c, c.ink[0], ...[false, true].map(k => { const l = face(c, k); return { ...l, b: { ...l.a, r: 0 }, e: k ? part(u, 0, .75) : part(u, .25, 1) }; })),
    dots: without(toDots(q => face(q, false))), one: without(toOne(q => face(q, false))),
  },
};

// ---- Sheet: lines on a plane with waves ----
const sheetHome = (c: Ctx, much: number, u = 0): Layer => { const g = grid(c, count(c, 11)); return { ...g, y: 0, kind: 'bands', a: { r: big(c, .25, .4), bass: .16, tone: 1 }, ink: c.ink[1], accent: c.ink[2], chosen: { i: 0 }, space: { kind: 'sheet', high: much, up: .7, along: c.v[0] < .5 ? .8 : -.8, at: u } }; };
const Sheet: Scene = {
  id: 'sheet', name: 'Sheet', beats: 8, loop: (u, c) => frame(c, c.ink[0], sheetHome(c, .12 + .05 * Math.sin(TAU * u), u)),
  doors: {
    lines: (u, c) => { const l = sheetHome(c, .12 * (1 - soft(u))), g = lines(c), t = soft(u); return frame(c, c.ink[0], { ...l, pitch: zoom(l.pitch, g.pitch, t), x: mix(l.x!, g.x, t), b: line(c), e: u }); },
    cover: (u, c) => frame(c, c.ink[0], { ...sheetHome(c, .12), b: { r: .5 }, e: u, spread: 1 }), clear: (u, c) => frame(c, c.ink[0], { ...sheetHome(c, .12), b: { r: 0, tone: 1 }, e: u, spread: 1 }), one: closing(q => sheetHome(q, .12), { r: .5 }),
  },
};

export const SCENES: Scene[] = [Dots, Triangles, Quarters, Halftone, Ball, Stripes, Disc, Rings, Moire, One, Lift, Globe, Cone, Corridor, Cubes, Sheet];

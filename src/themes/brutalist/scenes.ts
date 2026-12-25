// The scenes: each says where the slabs are at a moment of its loop. Things here have weight: they are thrown, they hit, they push, and they stand.
import type { Ctx, Door, Scene } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { accent, clamp, count, frame, from, hatched, mix, part, shove, slab, slam, soft, toState, weight, type Camera, type Look, type Picture, type Slab, type Vec } from './slab.ts';

const TAU = Math.PI * 2, { cos, sin, min, max, floor, abs, exp, round } = Math;
const luck = (c: Ctx, ...at: number[]) => chance(1 + floor(c.v[1] * 900), ...at), one = <T>(l: readonly T[], k: number): T => l[min(l.length - 1, floor(k * l.length))];
/** The picture shakes a little after each blow. `at`: the beats of the blows. */
const jolt = (b: number, at: number[], x: number, y: number): Camera => { let k = 0; for (const h of at) if (b > h) k += exp(-(b - h) * 5) * sin((b - h) * 15); return { x: k * x, y: k * y }; };
/** What a loud sound does to every scene: a blow throws the picture nearer, high notes knock single slabs aside, the middle runs through the hatching and opens it. */
function loud(c: Ctx, p: Picture, k: number): Picture {
  const { high, middle = 0, beat = 0, age = 9 } = c.ears; if (k <= 0 || high + middle + beat < 1e-4) return p; const hit = beat * exp(-age * 6) * k, q = p.camera ?? {};
  return { camera: { ...q, zoom: (q.zoom ?? 1) * (1 + .05 * hit), turn: (q.turn ?? 0) + (c.v[2] < .5 ? -1 : 1) * .016 * hit }, slabs: p.slabs.map((s, i) => {
    const w = chance(3, i), a = high * k * (w > .45 && !(s.wall! > .8 && s.wall! < 1) ? .07 * (w - .2) : 0) * (chance(4, i) < .5 ? -1 : 1), z = s.at[2], along = s.u[0] ** 2 + s.u[1] ** 2 > s.v[0] ** 2 + s.v[1] ** 2 === chance(5, i) < .7, h = s.hatch ?? 0;
    return { ...s, at: [s.at[0] + (along ? a * z : 0), s.at[1] + (along ? 0 : a * z), z], ...(h > 0 && h < 1 ? { hatch: clamp(h + .34 * middle * k), slid: (s.slid ?? 0) + middle * k * .5 } : s.wall !== undefined && s.wall < .8 ? { wall: min(.97, s.wall * (1 + .3 * middle * k)) } : {}) };
  }) };
}
interface Made { id: string; name: string; beats: number; states: Door[]; at(u: number, c: Ctx): Picture; /** Which slab leaves first, 0, and which last, 1. */ order?: (s: Slab, i: number, c: Ctx) => number }
const far = (s: Slab, c: Ctx) => { const z = max(.3, s.at[2]); return part(Math.hypot(s.at[0] / z, s.at[1] / z), 0, Math.hypot(c.w, c.h) / 2); };
const SILENT = { bass: 0, high: 0 };
const make = (m: Made): Scene => ({
  id: m.id, name: m.name, beats: m.beats, loop: (u, c) => frame(c, loud(c, m.at(u >= 1 ? 0 : u, c), Math.sqrt(sin(Math.PI * clamp(u))))),
  doors: Object.fromEntries((['cover', 'clear', ...m.states] as Door[]).map(d => [d, (e: number, c: Ctx) => {
    const p = m.at(0, c), q = m.at(0, { ...c, ears: SILENT }), a = p.camera ?? {}, k = 1 - soft(e);
    return frame(c, loud(c, { camera: { x: (a.x ?? 0) * k, y: (a.y ?? 0) * k, turn: (a.turn ?? 0) * k, zoom: mix(1, a.zoom ?? 1, k) }, slabs: toState(c, p.slabs, q.slabs, d, e, (s, i) => m.order?.(s, i, c) ?? (d === 'cover' ? far(s, c) : 1 - far(s, c))) }, sin(Math.PI * clamp(e)) ** 2));
  }])),
});

// ---- Press: upright slabs are thrown against a wall, one by one, and come back as one mass ----
const Press = make({
  id: 'press', name: 'Press', beats: 8, states: ['lines', 'one'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, n = count(c, 5 * max(1, c.w * .8), 3, 14), raw = Array.from({ length: n }, (_, i) => .35 + 1.5 * luck(c, i, 1) ** 1.6), all = raw.reduce((a, v) => a + v, 0), gap = .014, whole = min(.88, .72 * weight(c, .7) * (1 + .2 * c.ears.bass)) * c.w, free = c.w - whole - gap * (n - 1), red = floor(luck(c, 7) * (n - 2)) + 1, line = (red + 1 + floor(luck(c, 8) * (n - 2))) % n, half = max(1, round(n * .45));
    let x = -c.w / 2; return { camera: jolt(b, [1.1, 1.6, 2.1, 2.7, 4.6, 6, 7.5], .012, .006), slabs: raw.map((r, i) => {
      const w = r / all * whole, lag = (n - 1 - i) / (n - 1), out = slam(part(b, .1 + lag * 1.9, 1.3 + lag * 1.9)) * (1 - slam(part(b, 3.7, 5))), tear = i >= half ? slam(part(b, 5.2, 6.3)) * (1 - slam(part(b, 6.7, 7.8))) : 0, h = c.h * mix(.62, .9, luck(c, i, 2)), up = i % 2 ? 1 : -1, at = x + w / 2 + free * max(out, tear); x += w + gap;
      return slab(at, up * (c.h / 2 - h / 2 + .04), w, h + .08, i === red ? accent(c) : i === line ? hatched(.5, .05, one([0, Math.PI / 2, Math.PI / 4], luck(c, 9))) : {});
    }) };
  },
});

// ---- Crush: blocks fill the picture; always another one becomes huge and presses the rest thin ----
/** Edges of n parts of a length; `big`: which one is large, from one to the next by t. */
const shares = (long: number, n: number, gap: number, heavy: number, was: number, now: number, t: number, own: (i: number) => number) => { const w = Array.from({ length: n }, (_, i) => own(i) + heavy * ((i === was ? 1 - t : 0) + (i === now ? t : 0))), all = w.reduce((a, v) => a + v, 0), room = long - gap * (n - 1); let x = -long / 2; return w.map(v => { const a = x, b = x + v / all * room; x = b + gap; return [a, b] as [number, number]; }); };
/** Four moves of two beats, home at the end: which one is large before and after, and how far it is between. */
const turns = (b: number, n: number, k: number, late = 0) => { const q = ((b - late) / 2 + 4) % 4, i = floor(q), a = (j: number) => floor(((j % 4) * .37 + k) * 97) % n, step = (j: number) => n < 2 ? 0 : (a(0) + [0, 1, 0, 1][j % 4] * (1 + floor(k * 7) % (n - 1)) + (j % 4 === 2 && n > 2 ? 1 : 0)) % n; return { was: step(i), now: step(i + 1), t: slam(clamp((q - i) * 2 - .5)) }; };
const fills = (c: Ctx, k: number, g: number): Look => k < .4 ? {} : k < .56 ? accent(c) : k < .7 ? hatched(.5, .034, one([0, Math.PI / 2, Math.PI / 4], g)) : k < .82 ? hatched(.55, .11, one([0, Math.PI / 2, -Math.PI / 4], g)) : { tone: 0, with: 1, disc: [0, 0, 1] };
const Crush = make({
  id: 'crush', name: 'Crush', beats: 8, states: ['dots', 'one', 'lines'],
  at(u, c) {
    const b = u * 8, rows = count({ ...c, density: c.density }, 4 * min(1.3, c.h), 2, 8), gap = .02 * weight(c, .8), heavy = 5 * weight(c, 2) * (1 + .5 * c.ears.bass), r = turns(b, rows, luck(c, 1)), ys = shares(c.h, rows, gap, heavy, r.was, r.now, r.t, i => .7 + luck(c, i, 2) * .6), slabs: Slab[] = [];
    ys.forEach(([y0, y1], j) => { const cols = min(6, max(2, round((2 + (luck(c, j, 3) < .5 ? 0 : 1)) * c.w))), k = turns(b, cols, luck(c, j, 4), j % 2 ? 1 : 0), xs = shares(c.w, cols, gap, heavy * .8, k.was, k.now, k.t, i => .8 + luck(c, i, j, 5) * .6); xs.forEach(([x0, x1], i) => { const f = fills(c, luck(c, i, j, 6), luck(c, i, j, 7)), s = from(x0, -y1, x1, -y0, f); if (f.disc) s.disc = [0, 0, min(x1 - x0, y1 - y0) * .5]; slabs.push(s); }); });
    return { slabs, camera: jolt(b, [1.1, 3.1, 5.1, 7.1], .003, .016) };
  },
});

// ---- Type: letters made of slabs, pressed into blocks that change their size ----
type Stroke = Look & { x: number; y: number; w: number; h: number; turn?: number };
/** A letter in a box, its strokes t thick. The letters are our own: heavy bars, and bars that are bent. */
function letter(id: string, w: number, h: number, t: number): Stroke[] {
  t = min(t, w * .4, h * .29); const W = w / 2, H = h / 2, bar = (x0: number, y0: number, x1: number, y1: number): Stroke => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }), ring = (y0: number, y1: number, r: Look['round'], open = 0, turn = 0): Stroke => { const s = bar(-W, y0, W, y1); return { ...s, ...(abs(turn) > .1 && abs(turn) < 3 ? { w: s.h, h: s.w } : {}), round: r, wall: min(.99, 2 * t / min(s.w, s.h)), open, turn }; };
  const slant = (x0: number, x1: number, y0: number, y1: number): Stroke => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: l, h: t, turn: a }; }, m = t / 2, Q = Math.PI / 2;
  switch (id) {
    case 'O': return [ring(-H, H, [1, 1, 1, 1])]; case 'D': return [ring(-H, H, [0, 1, 1, 0])]; case 'C': return [ring(-H, H, [1, 0, 0, 1], 1)];
    case 'A': return [ring(-H, H, [1, 0, 0, 1], 1, -Q), bar(-W + m, -H * .45, W - m, -H * .45 + t * .8)]; case 'U': return [ring(-H, H, [1, 0, 0, 1], 1, Q)];
    case 'B': return [ring(-H, m, [0, 1, 1, 0]), ring(-m, H, [0, 1, 1, 0])]; case 'P': return [bar(-W, -H, -W + t, H), ring(-H * .15, H, [0, 1, 1, 0])];
    case 'R': return [bar(-W, -H, -W + t, H), ring(-H * .1, H, [0, 1, 1, 0]), slant(0, W - m, -H * .1, -H + m * .2)]; case 'S': return [ring(-m, H, [1, 0, 0, 1], 1), ring(-H, m, [1, 0, 0, 1], 1, Math.PI)];
    case 'E': return [bar(-W, -H, -W + t, H), bar(-W, H - t, W, H), bar(-W, -m, W * .7, m), bar(-W, -H, W, -H + t)]; case 'H': return [bar(-W, -H, -W + t, H), bar(W - t, -H, W, H), bar(-W, -m, W, m)];
    case 'T': return [bar(-W, H - t, W, H), bar(-m, -H, m, H)]; case 'X': return [slant(-W + m, W - m, -H + m * .3, H - m * .3), slant(-W + m, W - m, H - m * .3, -H + m * .3)];
    case 'N': return [bar(-W, -H, -W + t, H), bar(W - t, -H, W, H), slant(-W + m, W - m, H - m * .4, -H + m * .4)]; case 'K': return [bar(-W, -H, -W + t, H), slant(-W + t, W - m, 0, H - m * .3), slant(-W + t, W - m, 0, -H + m * .3)];
    default: return [bar(-W, -H, W, H)];
  }
}
const WORDS = ['BSRO', 'HARD', 'SOBA', 'ROCK', 'DECK', 'BASS', 'OXEN', 'PUSH', 'BRUT', 'SCAR'];
const Type = make({
  id: 'type', name: 'Type', beats: 8, states: ['one', 'dots', 'lines'],
  at(u, c) {
    const b = u * 8, k = round((c.density - .5) * 4), rows = max(1, min(3, round(2 * min(1.2, c.h)) + (k > 0 ? 1 : 0))), cols = max(1, min(k > 1 ? 4 : 3, round(2 * min(1.5, c.w)) + (k < 0 ? -1 : 0))), word = one(WORDS, c.v[0]), gap = .03, r = turns(b, rows, luck(c, 1)), slabs: Slab[] = [], heavy = 2.6 * weight(c, 1) * (1 + .5 * c.ears.bass), red = floor(luck(c, 9) * rows * cols);
    const ys = shares(c.h - .04, rows, gap, rows > 1 ? heavy : 0, r.was, r.now, r.t, () => 1); ys.forEach(([y0, y1], j) => { const q = turns(b, cols, luck(c, j, 4), 1), xs = shares(c.w - .04, cols, gap, cols > 1 ? heavy : 0, q.was, q.now, q.t, () => 1); xs.forEach(([x0, x1], i) => {
      const nr = j * cols + i, L = letter(word[nr % 4], x1 - x0, y1 - y0, .2 * weight(c, 1.2) * (rows * cols > 4 ? .75 : 1)); for (const s of L) slabs.push({ ...slab((x0 + x1) / 2 + s.x, -(y0 + y1) / 2 + s.y, s.w, s.h, nr === red ? accent(c) : {}, s.turn ?? 0), ...(s.round ? { round: s.round, wall: s.wall, open: s.open } : {}) });
    }); });
    return { slabs, camera: jolt(b, [1.1, 2.1, 3.1, 4.1, 5.1, 6.1, 7.1], .007, .007) };
  },
});

// ---- Break: a hard grid, and a hammer that goes through it ----
const Break = make({
  id: 'break', name: 'Break', beats: 8, states: ['dots', 'one'], order: (s, i, c) => i === 0 ? 0 : 1 - far(s, c),
  at(u, c) {
    const b = u * 8; let n = count(c, 5, 3, 6); while (round(c.w * n) * round(c.h * n) > 46) n--; const A = round(c.w * n), B = round(c.h * n), p = c.w / A, q = c.h / B, side = min(p, q) * min(.96, .87 * weight(c, .25)), way = c.v[0] < .5 ? 1 : -1, S = min(.62, .4 * weight(c)) * (1 + .13 * c.ears.bass), out = c.w / 2 + S * 1.8;
    const stops: [number, number][] = [[-out * way, c.h * .16], [-c.w * .1 * way, c.h * .16], [c.w * .16 * way, -c.h * .2], [-c.w * .2 * way, -c.h * .24], [out * way, c.h * .05]]; let i = 0, t = 0; const at = [.2, 2, 4, 5.8, 9]; while (i < 3 && b >= at[i + 1]) i++; t = slam(part(b, at[i], at[i] + [1.8, 1.5, 1.5, 1.8][i]));
    const x = mix(stops[i][0], stops[i + 1][0], t), y = mix(stops[i][1], stops[i + 1][1], t), R = S / 2 + side / 2, spin = [0, .12, -.1, .3, 0], turn = mix(spin[i], spin[i + 1], t) * way, slabs: Slab[] = [];
    for (let j = 0; j < B; j++) for (let k = 0; k < A; k++) { const X = (k - (A - 1) / 2) * p, Y = (j - (B - 1) / 2) * q, dx = X - x, dy = Y - y, d = (abs(dx) ** 4 + abs(dy) ** 4) ** .25 + 1e-6, push = R * (1 - exp(-d * 5 / R)) * exp(-((d / R) ** 1.5) * .55), m = push / R, h = luck(c, j, k); slabs.push(slab(X + dx / d * push, Y + dy / d * push, side, side, h > .9 ? hatched(.5, .05) : {}, m * (h - .5) * 2.6)); }
    slabs.push(slab(x, y, S, S, accent(c, c.ink[2].join() === c.ink[1].join() ? { pitch: .09 } : {}), turn)); return { slabs, camera: jolt(b, [1.3, 2.93, 4.93, 6.92], .02 * way, -.01) };
  },
});

// ---- Hall: slabs with a hole in them, one behind the other. The eye goes through, step by step ----
const DEEP = 8, STEP = 1.5;
const Hall = make({
  id: 'hall', name: 'Hall', beats: 12, states: ['one', 'dots'], order: (s, i) => 1 - floor(i / 5) / (DEEP - 1),
  at(u, c) {
    const b = u * 12, i = floor(b / 4), go = i + slam(part(b - i * 4, .9, 3.4)), slabs: Slab[] = [], T = 3, tight = weight(c, -.7), x = .1 * sin(u * TAU), y = .05 * sin(u * TAU * 2);
    for (let k = DEEP - 1; k >= 0; k--) {
      const z = .42 * mix(1.75, STEP, c.density) ** (k + 1 - (go - floor(go))), id = (k + floor(go)) % 3, l = (n: number) => luck(c, id, n), narrow = (id + round(c.v[0])) % 2 > 0, ow = (narrow ? .3 : .42) * c.w * tight, oh = (narrow ? .4 : .28) * c.h * tight, ox = (l(2) - .5) * .22 * c.w - x, oy = (l(3) - .5) * .2 * c.h - y, d = z * (.2 + .2 * c.ears.bass), dark = id === 0, face: Look = dark ? {} : id === 1 ? { tone: 0 } : accent(c, { pitch: .2 }), rest: Look = dark ? { tone: 0 } : {};
      const wall = (at: Vec, u: Vec, look: Look): Slab => ({ at, u, v: [0, 0, d / 2], ...look }), m = z + d / 2, lines = hatched(.5, .09 * z, 0);
      slabs.push(wall([ox, oy + oh, m], [ow, 0, 0], rest), wall([ox, oy - oh, m], [ow, 0, 0], dark ? accent(c, { pitch: .1 }) : {}), wall([ox - ow, oy, m], [0, oh, 0], lines), wall([ox + ow, oy, m], [0, oh, 0], rest), { at: [ox, oy, z], u: [ow + T, 0, 0], v: [0, oh + T, 0], wall: T / (min(ow, oh) + T), ...face });
    }
    return { slabs, camera: { ...jolt(b, [2.45, 6.45, 10.45], 0, .012), turn: .03 * sin(u * TAU) } };
  },
});

// ---- Towers: blocks from above. They rise and drop, all of them too close ----
const Towers = make({
  id: 'towers', name: 'Towers', beats: 8, states: ['lines', 'dots', 'one'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, n = count(c, 3.4, 2, 4), p = 1.1 * max(1, c.w * .8) / n * weight(c, .7), a: Vec = [cos(.5) * p / 2, sin(.5) * p / 2, 0], d: Vec = [-a[0], a[1], 0], slabs: Slab[] = [], i = min(3, floor(b / 2)), high = c.h * .62 * (1 + .35 * c.ears.bass), g = 1.012;
    const tall = (k: number, x: number, y: number) => { const v = luck(c, k % 4, x, y); return v > .66 ? 1 : v > .36 ? .5 : 0; };
    for (let y = n - 1; y >= 0; y--) for (let x = n - 1; x >= 0; x--) {
      const lag = luck(c, x, y, 9) * .5, h = high * mix(tall(i, x, y), tall(i + 1, x, y), slam(part(b - i * 2, .4 + lag, 1.4 + lag))), X = (x - y) * a[0] * 2, Y = (x + y - n + 1) * a[1] * 2 - c.h * .32, top = Y + h, down = h + c.h * .9, half = down / 2;
      slabs.push({ at: [X - a[0] / 2, top - a[1] / 2 - half, 1], u: [d[0] * -g / 2, d[1] * -g / 2, 0], v: [0, half, 0], tone: 1 }, { at: [X + a[0] / 2, top - a[1] / 2 - half, 1], u: [a[0] * g / 2, a[1] * g / 2, 0], v: [0, half, 0], ...hatched(.42, .04, Math.PI / 2) }, { at: [X, top, 1], u: [a[0] * g, a[1] * g, 0], v: [d[0] * g, d[1] * g, 0], ...((x + y) % 2 ? hatched(.3, .055, 0) : accent(c, { pitch: .09, lean: 0 })) });
    }
    return { slabs, camera: jolt(b, [1.2, 3.2, 5.2, 7.2], 0, .02) };
  },
});

// ---- Topple: one slab falls against the next ----
/** How far the next slab leans at least, when this one of height h leans by a against it: their faces are s apart, and they are w thick. */
const pushed = (a: number, s: number, w: number, h: number) => { let lo = 0, hi = a; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sin(a - m) * h > s * cos(m) - w) lo = m; else hi = m; } return hi; };
const Topple = make({
  id: 'topple', name: 'Topple', beats: 8, states: ['lines', 'one', 'dots'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, n = count(c, 6 * c.w, 4, 18), s = c.w * 1.1 / n, w = s * min(.84, .66 * weight(c, .6)) * (1 + .12 * c.ears.bass), most = Math.acos(min(.97, (w + .01) / s)), low = -c.h * .34, red = floor(luck(c, 1) * (n - 2)) + 1, slabs: Slab[] = [], fall = slam(part(b, .2, 2.6)) * (1 - shove(part(b, 2.9, 4))) - slam(part(b, 4.2, 6.6)) * (1 - shove(part(b, 6.9, 8))), side = fall < 0 ? -1 : 1; let a = abs(fall) * most;
    // one gets a push; each of the others moves when it is hit
    for (let k = 0; k < n; k++) { const i = side > 0 ? k : n - 1 - k, x = (i - (n - 1) / 2) * s, h = c.h * mix(.6, .78, luck(c, i, 2)), px = x + side * w / 2, t = -a * side; slabs[i] = slab(px - side * w / 2 * cos(t) - h / 2 * sin(t), low - side * w / 2 * sin(t) + h / 2 * cos(t), w, h, i === red ? accent(c) : {}, t); a = pushed(a, s, w + .008, h); }
    slabs.push(from(-c.w * .6, -c.h * .6, c.w * .6, low - .014, hatched(.5, .07, Math.PI / 4))); return { slabs, camera: jolt(b, [1.7, 3.5, 5.7, 7.5], .006, .014) };
  },
});

// ---- Slice: one large circle, cut into slabs that slide ----
const Slice = make({
  id: 'slice', name: 'Slice', beats: 8, states: ['one', 'lines'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, n = count(c, 5 * c.w, 3, 24), gap = .014, h = c.w / n, R = min(c.h * .7, .52 * weight(c, 1.2)) * (1 + .16 * c.ears.bass), i = min(3, floor(b / 2)), slabs: Slab[] = [], cut = max(1, round(n * mix(.35, .65, luck(c, 1)))), red = cut;
    // home: slid apart; then whole; then apart in another way; then in halves
    const place = (k: number, j: number) => { const e = k % 4; return e === 0 ? (luck(c, j, 3) - .5) * 1.1 * c.h : e === 1 ? 0 : e === 2 ? (j % 2 ? 1 : -1) * .2 * c.h : (j < cut ? 1 : -1) * R * .62; };
    for (let j = 0; j < n; j++) { const lag = j / n * .5, x = mix(place(i, j), place(i + 1, j), slam(part(b - i * 2, .4 + lag, 1.4 + lag))), y = (j - (n - 1) / 2) * h, dark = j < cut; slabs.push(slab(y, x, (h - gap) * (1 - .34 * (c.ears.middle ?? 0)), c.h * 2.4, { ...(dark ? { tone: 1, with: 0 } : { tone: 0, with: 1 }), ...(j === red ? c.ink[2].join() === c.ink[1].join() ? hatched(.5, .05, 0) : { with: 2 } : {}), disc: [-y - c.w * .03, 0, R] })); }
    return { slabs, camera: jolt(b, [1.1, 3.1, 5.1, 7.1], 0, .016) };
  },
});

export const SCENES: Scene[] = [Press, Crush, Type, Break, Hall, Towers, Topple, Slice];

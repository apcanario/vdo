// The scenes: each says where the slabs are at a moment of its loop. Things here have weight: they are thrown, they hit, they push, and they stand.
import type { Ctx, Door, Scene } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { among, energy, station, tide, wave } from '../../engine/life.ts';
import { accent, bare, clamp, count, frame, from, hatched, mix, part, shove, slab, slam, soft, toState, weight, type Camera, type Look, type Picture, type Slab, type Vec } from './slab.ts';

const TAU = Math.PI * 2, { cos, sin, min, max, floor, abs, exp, round } = Math;
export const luck = (c: Ctx, ...at: number[]) => chance(1 + floor(c.v[1] * 900), ...at);
const one = <T>(l: readonly T[], k: number): T => l[min(l.length - 1, floor(k * l.length))];
/** The picture shakes a little after each blow. `at`: the beats of the blows. */
export const jolt = (b: number, at: number[], x: number, y: number, end = 8): Camera => { let k = 0; for (const h of at) if (b > h) k += exp(-(b - h) * 5) * sin((b - h) * 15); k *= clamp((end - b) / .5); return { x: k * x, y: k * y }; };
/** What a loud sound does to every scene: a blow throws the picture nearer, high notes knock single slabs aside, the middle opens the hatching and the letters. */
function loud(c: Ctx, p: Picture, k: number): Picture {
  const { high, middle = 0, beat = 0, age = 9 } = c.ears; if (k <= 0 || high + middle + beat < 1e-4) return p; const hit = beat * min(1, age * 11) * exp(-age * 6) * 1.4 * k, q = p.camera ?? {};
  return { camera: { ...q, y: (q.y ?? 0) - .03 * hit, zoom: (q.zoom ?? 1) * (1 + .055 * hit), turn: (q.turn ?? 0) + (c.v[2] < .5 ? -1 : 1) * .016 * hit }, slabs: p.slabs.map((s, i) => {
    const w = chance(3, i), a = high * k * (w > .45 && !(s.wall! > .8 && s.wall! < 1) ? .07 * (w - .2) : 0) * (chance(4, i) < .5 ? -1 : 1), z = s.at[2], along = s.u[0] ** 2 + s.u[1] ** 2 > s.v[0] ** 2 + s.v[1] ** 2 === chance(5, i) < .7, h = s.hatch ?? 0;
    return { ...s, at: [s.at[0] + (along ? a * z : 0), s.at[1] + (along ? 0 : a * z), z], ...(h > 0 && h < 1 ? { hatch: clamp(h + .22 * middle * k) } : s.wall !== undefined && s.wall < .8 ? { wall: min(.97, s.wall * (1 + .3 * middle * k)) } : {}) };
  }) };
}
export interface Made { id: string; name: string; beats: number; states: Door[]; at(u: number, c: Ctx): Picture; /** Which slab leaves first, 0, and which last, 1. */ order?: (s: Slab, i: number, c: Ctx) => number }
const far = (s: Slab, c: Ctx) => { const z = max(.3, s.at[2]); return part(Math.hypot(s.at[0] / z, s.at[1] / z), 0, Math.hypot(c.w, c.h) / 2); };
const SILENT = { bass: 0, high: 0 };
export const make = (m: Made): Scene => ({
  id: m.id, name: m.name, beats: m.beats, loop: (u, c) => frame(c, loud(c, m.at(u >= 1 ? 0 : u, c), 1)),
  doors: Object.fromEntries((['clear', ...m.states] as Door[]).map(d => [d, (e: number, c: Ctx) => {
    const p = m.at(0, c), q = m.at(0, { ...c, life: c.then, ears: SILENT }), a = p.camera ?? {}, k = 1 - soft(e);
    return frame(c, loud(c, { camera: { x: (a.x ?? 0) * k, y: (a.y ?? 0) * k, turn: (a.turn ?? 0) * k, zoom: mix(1, a.zoom ?? 1, k) }, slabs: toState(c, p.slabs, q.slabs, d, e, (s, i) => m.order?.(s, i, c) ?? 1 - far(s, c)) }, k));
  }])),
});

// ---- what lives slowly (src/engine/life.ts) ----
/** The eye: it tips over by quarters, as one shove, leans a little, and goes near and far. `wide`, `high`: what it sees then, in its own directions; who fills that has no empty edge. */
export const eye = (c: Ctx, quarters: number[], every: number, near: [number, number], o: { lean?: number; drift?: number } = {}) => {
  const L = c.life, e = energy(L), turn = (among(L, quarters, every, 2.6) * Math.PI / 2 + (o.lean ?? .05) * wave(L, 47, c.v[3])) * (c.v[2] < .5 ? 1 : -1), S = abs(sin(turn)), C = abs(cos(turn)), zoom = near[0] * (near[1] / near[0]) ** (.62 * e + .38 * tide(L, 61, c.v[0])), room = max(0, zoom - 1);
  return { wide: c.w * C + c.h * S, high: c.w * S + c.h * C, on: (j: Camera): Camera => ({ x: (j.x ?? 0) + (o.drift ?? .3) * room * c.w * wave(L, 37, c.v[1]), y: (j.y ?? 0) + (o.drift ?? .3) * room * c.h * wave(L, 53, c.v[3]), turn: turn + (j.turn ?? 0), zoom: zoom * (j.zoom ?? 1) }) };
};
/** What a slab is painted with goes on by itself: lines of paint open in it, close, and it is ink again. */
export const skin = (c: Ctx, i: number, much = .5): Look => { if (luck(c, i, 61) > much) return {}; const L = c.life, hole = bare(c) || luck(c, i, 62) < .4; return { tone: 1, with: hole ? 0 : 2, hatch: clamp(1.5 * wave(L, 31 + 7 * (i % 6), luck(c, i, 63)) - .35, 0, hole ? .55 : 1), pitch: .05 + .09 * luck(c, i, 64), lean: floor(luck(c, i, 65) * 4) * Math.PI / 4, slid: L * (luck(c, i, 66) - .5) * .5 }; };
/** Something new in each round of the loop. */
export const fresh = (c: Ctx, ...n: number[]) => luck(c, 700 + c.round, ...n);

// ---- Press: a few huge slabs are thrown against a wall; the largest one lands last and squeezes the others ----
const Press = make({
  id: 'press', name: 'Slabs', beats: 8, states: ['lines'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, n = count(c, 4 * max(1, c.w * .7), 3, 9), huge = floor(luck(c, 7) * (n - 1)), red = (huge + 1 + floor(luck(c, 8) * (n - 1))) % n, gap = .016 + .05 * (c.ears.middle ?? 0), E = eye(c, [0, 0, 1, 1, 0, -1], 41, [1, 1.22]), over = E.wide + .08, hold = (i: number) => slam(part(b, .1 + i, 1.5 + i));
    // three moves: thrown to the right, crushed there, and all of it back; when it is quiet they are only pushed. Over the minutes the weight goes from one slab to another, and the row stands up and lies down
    const L = c.life, hard = mix(.3, 1, energy(c.then)), heavy = station(L, 29, 6), big = (i: number) => (i === (huge + heavy.i) % n ? 1 - heavy.k : 0) + (i === (huge + heavy.i + 1) % n ? heavy.k : 0), go = hold(0) * hard, crush = hold(2.2) * (1 - slam(part(b, 6, 7.4))) * hard, back = slam(part(b, 4.3, 5.8)) * hard, w = Array.from({ length: n }, (_, i) => mix(.45 + .8 * luck(c, i, 1) * (1 + .5 * wave(L, 23 + 4 * i, luck(c, i, 3))), (1.5 + crush * 3.2) * weight(c, .8) * (1 + .5 * c.ears.bass) * n / 3, big(i))), all = w.reduce((a, v) => a + v, 0), whole = over * mix(.74, .94, crush), free = over - whole; let x = -over / 2 + free * (go - back);
    return { camera: E.on(jolt(b, [1, 3.2, 5.2, 6.9], .016 * hard, .004)), slabs: w.map((v, i) => {
      const W = v / all * (whole - gap * (n - 1)), at = x + W / 2; x += W + gap; const up = (i + huge) % 2 ? 1 : -1, H = E.high * 1.12, h = mix(H * clamp(mix(.42, .85, luck(c, i, 2)) + .28 * wave(L, 34 + 5 * i, luck(c, i, 4)) + .12 * crush, .2, 1), H, big(i)); return slab(at, up * (H - h) / 2, W, h, i === red ? accent(c) : skin(c, i, .55));
    }) };
  },
});

// ---- Crush: blocks fill the picture; always another one becomes huge and presses the rest thin ----
/** Edges of n parts of a length; `big`: which one is large, from one to the next by t. */
const shares = (long: number, n: number, gap: number, heavy: number, was: number, now: number, t: number, own: (i: number) => number) => { const w = Array.from({ length: n }, (_, i) => own(i) + heavy * ((i === was ? 1 - t : 0) + (i === now ? t : 0))), all = w.reduce((a, v) => a + v, 0), room = long - gap * (n - 1); let x = -long / 2; return w.map(v => { const a = x, b = x + v / all * room; x = b + gap; return [a, b] as [number, number]; }); };
/** Four moves of two beats, home at the end: which one is large before and after, and how far it is between. */
const turns = (b: number, n: number, k: number, late = 0) => { const q = ((b - late) / 2 + 4) % 4, i = floor(q), a = (j: number) => floor(((j % 4) * .37 + k) * 97) % n, step = (j: number) => n < 2 ? 0 : (a(0) + [0, 1, 0, 1][j % 4] * (1 + floor(k * 7) % (n - 1)) + (j % 4 === 2 && n > 2 ? 1 : 0)) % n; return { was: step(i), now: step(i + 1), t: .1 * soft(clamp((q - i) * 1.4)) + .9 * slam(clamp((q - i) * 1.5 - .3)) }; };
const fills = (c: Ctx, k: number, g: number): Look => k < .58 ? {} : k < .78 ? accent(c) : hatched(.5, .085, g < .5 ? 0 : Math.PI / 2);
const Crush = make({
  id: 'crush', name: 'Blocks', beats: 8, states: ['dots', 'lines'],
  at(u, c) {
    const b = u * 8, rows = count(c, 2.7 * min(1.3, c.h), 2, 7), L = c.life, E = eye(c, [0, 1, 1, 0, 2, 1], 47, [1, 1.28], { drift: .42 }), gap = mix(.014, .062, tide(L, 59, .55)) * weight(c, -.5), heavy = mix(1.6, 5.2, energy(L)) * weight(c, 2) * (1 + .15 * c.ears.bass), r = turns(b, rows, luck(c, 1)), ys = shares(E.high + .04, rows, gap, heavy, r.was, r.now, r.t, i => .7 + luck(c, i, 2) * .6 + .55 * wave(L, 37 + 6 * i, luck(c, i, 8))), slabs: Slab[] = [];
    ys.forEach(([y0, y1], j) => { const cols = min(6, max(2, round((2 + (luck(c, j, 3) < .5 ? 0 : 1)) * c.w))), k = turns(b, cols, luck(c, j, 4), j % 2 ? 1 : 0), xs = shares(E.wide + .04, cols, gap, heavy * .8, k.was, k.now, k.t, i => .8 + luck(c, i, j, 5) * .6 + .6 * wave(L, 29 + 5 * i + 3 * j, luck(c, i, j, 9))); xs.forEach(([x0, x1], i) => { const k = luck(c, i, j, 6); slabs.push(from(x0, -y1, x1, -y0, k < .58 ? skin(c, i + j * 7, .5) : k < .78 ? fills(c, k, 0) : hatched(mix(.12, .88, tide(L, 43 + 5 * i, luck(c, i, j, 10))), mix(.05, .14, luck(c, j, i, 11)), luck(c, i, j, 7) < .5 ? 0 : Math.PI / 2))); }); });
    // the blocks press, the whole wall tips over, and at the peak the eye is close to it
    return { slabs, camera: E.on(jolt(b, [1.1, 3.1, 5.1, 7.1], .003, .016)) };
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
    case 'R': return [bar(-W, -H, -W + t, H), ring(-H * .1, H, [0, 1, 1, 0]), slant(-W * .1, W - m, H * .06, -H + m * .2)]; case 'S': return [ring(-m, H, [1, 0, 0, 1], 1), ring(-H, m, [1, 0, 0, 1], 1, Math.PI)];
    case 'E': return [bar(-W, -H, -W + t, H), bar(-W, H - t, W, H), bar(-W, -m, W * .7, m), bar(-W, -H, W, -H + t)]; case 'H': return [bar(-W, -H, -W + t, H), bar(W - t, -H, W, H), bar(-W, -m, W, m)];
    case 'T': return [bar(-W, H - t, W, H), bar(-m, -H, m, H)]; case 'X': return [slant(-W + m, W - m, -H + m * .3, H - m * .3), slant(-W + m, W - m, H - m * .3, -H + m * .3)];
    case 'N': return [bar(-W, -H, -W + t, H), bar(W - t, -H, W, H), slant(-W + m, W - m, H - m * .4, -H + m * .4)]; case 'K': return [bar(-W, -H, -W + t, H), slant(-W + t, W - m, 0, H - m * .3), slant(-W + t, W - m, 0, -H + m * .3)];
    default: return [bar(-W, -H, W, H)];
  }
}
const WORDS = ['BSRO', 'HARD', 'SOBA', 'ROCK', 'DECK', 'BASS', 'OXEN', 'PUSH', 'BRUT', 'SCAR'];
const Type = make({
  id: 'type', name: 'Letters', beats: 8, states: ['one'],
  at(u, c) {
    const b = u * 8, d = c.density, across = c.w > c.h * 1.05, much = d < .3 ? 1 : d < .62 ? 2 : d < .85 ? 4 : 6, few = much < 3, [long, wide] = much === 1 ? [1, 1] : much === 2 ? [2, 1] : much === 4 ? [2, 2] : [3, 2], rows = across ? wide : long, cols = across ? long : wide, word = one(WORDS, c.v[0]), first = few && c.v[3] < .5 ? 2 : 0, gap = few ? .045 : .035, r = turns(b, rows, luck(c, 1)), slabs: Slab[] = [], L = c.life, e = energy(L), heavy = mix(.5, 1.7, e) * weight(c, .7) * (1 + .12 * c.ears.bass), fat = mix(.62, 1.3, tide(L, 67, .4)), bent = .62 * mix(.1, 1.45, tide(L, 83, .3)), red = floor(luck(c, 9) * rows * cols);
    // a few letters are larger than the picture, and the eye is thrown from one part of them to the next
    const over = few ? 1.22 : 1.02, i = min(3, floor(b / 2)), t = slam(part(b - i * 2, .3, 1.7)), look = (k: number, n: number) => k % 4 ? luck(c, k % 4, n) - .5 : luck(c, 0, n) - .5, pose = (n: number) => mix(look(i, n), look(i + 1, n), t), room = (over - 1) * .8;
    const ys = shares(c.h * over, rows, gap, rows > 1 ? heavy : 0, r.was, r.now, r.t, () => 1); ys.forEach(([y0, y1], j) => { const q = turns(b, cols, luck(c, j, 4), 1), xs = shares(c.w * over, cols, gap, cols > 1 ? heavy : 0, q.was, q.now, q.t, () => 1); xs.forEach(([x0, x1], i) => {
      const nr = j * cols + i, B = letter(word[(nr + first) % 4], x1 - x0, y1 - y0, (few ? .31 : much === 4 ? .22 : .17) * weight(c, .7) * fat); for (const s of B) slabs.push({ ...slab((x0 + x1) / 2 + s.x, -(y0 + y1) / 2 + s.y, s.w, s.h, nr === red && !bare(c) ? { tone: 2 } : skin(c, nr, .6), s.turn ?? 0), ...(s.round ? { round: s.round.map(v => v * bent) as Look['round'], wall: s.wall, open: s.open } : {}) });
    }); });
    // thin or fat, square or round, near or far; the word lies on its side and stands on its head
    return { slabs, camera: eye(c, [0, 0, 1, 2, 2, 3, 1], 37, [.5, .92], { lean: .24, drift: .6 }).on({ ...jolt(b, [1.2, 3.2, 5.2, 7.2], .01, .01), ...(few ? { x: pose(21) * room * c.w * (much === 1 ? 1.6 : 1), y: pose(22) * room * c.h * (much === 1 ? 1.6 : 1), zoom: 1 + .34 * (pose(23) + .5) * (much === 1 ? 1 : .5) } : {}) }) };
  },
});

// ---- Break: a hard grid, and a hammer that goes through it ----
const Break = make({
  id: 'break', name: 'Rubble', beats: 8, states: ['dots'], order: (s, i, c) => 1 - far(s, c),
  at(u, c) {
    const b = u * 8; let n = count(c, 4, 3, 6); while (round(c.w * n) * round(c.h * n) > 46) n--; const A = round(c.w * n), B = round(c.h * n), p = c.w / A, q = c.h / B, L = c.life, e = energy(L), side = min(p, q) * min(.97, .9 * weight(c, .2)) * mix(.62, 1.05, tide(L, 53, .3)) * (1 - .2 * (c.ears.middle ?? 0)), S = min(.72, .52 * weight(c, .7) * mix(.62, 1.05, energy(c.then))) * (1 + .05 * c.ears.bass), flip = fresh(c, 1) < .5 ? 1 : -1, tilt = fresh(c, 2) < .5, l = (k: number) => fresh(c, 40 + k) - .5, thin = mix(1, .22, soft(clamp(tide(L, 71, .62) * 2 - .9))), lean = 1.4 * soft(clamp(tide(L, 89, .4) * 2 - .7)), roll = .5 * e * wave(L, 41), sx = .3 * p * wave(L, 73, .2), sy = .3 * q * wave(L, 57);
    // it comes from one side, goes to two other places, and leaves. Its way is another one in each round. Between, the grid lives: blocks get thin, lean, and roll as a sea
    const stops: [number, number][] = [[-1, l(1) * .5], [-.12 + l(2) * .2, l(1) * .5], [.12 + l(3) * .3, -l(1) * .7 + l(4) * .2], [l(5) * .5, l(6) * .5], [1, l(6) * .5]].map(([x, y]) => { const e = abs(x) === 1 ? (tilt ? c.h : c.w) / 2 + S * 1.27 + side + .4 * max(p, q) : 0, k = e ? x * e * flip : x * (tilt ? c.h : c.w) * flip, m = y * (tilt ? c.w : c.h); return tilt ? [m, -k] : [k, m]; });
    let i = 0; const at = [0, 2.5, 4.3, 5.9, 9]; while (i < 3 && b >= at[i + 1]) i++; const t = slam(part(b, at[i], at[i] + [2.45, 1.75, 1.6, 2.1][i]), 1.4), x = mix(stops[i][0], stops[i + 1][0], t), y = mix(stops[i][1], stops[i + 1][1], t), R = S / 2 + side * .56, spin = [0, .1 + l(7) * .2, -.1 + l(8) * .2, .28 * flip, 0], turn = mix(spin[i], spin[i + 1], t), slabs: Slab[] = [], press = .6;
    // a block stands until it is touched, by the hammer or by a block that is pushed
    for (let j = 0; j < B; j++) for (let k = 0; k < A; k++) { const X = (k - (A - 1) / 2) * p + sx * (j % 2 ? 1 : -1), Y = (j - (B - 1) / 2) * q + sy * (k % 2 ? 1 : -1), dx = X - x, dy = Y - y, d = (abs(dx) ** 5 + abs(dy) ** 5) ** .2 + 1e-6, to = max(d, (R + press * d) * (1 - exp(-d * 9 / R))), m = (to - d) / R, h = luck(c, j, k); slabs.push(slab(X + dx / d * (to - d), Y + dy / d * (to - d), side * (luck(c, 9, j) < .5 ? thin : 1), side * (luck(c, 9, j) < .5 ? 1 : thin), skin(c, k + j * 7, .3), min(1, m) * (h - .5) * 1.5 + roll * sin(TAU * (L / 13 + (k + j) * .13)) + lean * (h < .5 ? 1 : -1))); }
    slabs.push(slab(x, y, S + .05, S + .05, { tone: 0 }, turn), slab(x, y, S, S, bare(c) ? {} : { tone: 2 }, turn)); return { slabs, camera: eye(c, [0], 45, [1.16, 1.36], { lean: .11 }).on(jolt(b, [1.52, 3.58, 5.3, 7.2], .02 * flip, -.012)) };
  },
});

// ---- Hall: slabs with a hole in them, one behind the other. The eye goes through, step by step; the hall gets narrow and wide, winds, tips over, and beams come down in it ----
const DEEP = 8, STEP = 1.5;
const Hall = make({
  id: 'hall', name: 'Hall', beats: 12, states: ['dots', 'one'], order: (s, i) => .55 - .55 * floor(i / 6) / (DEEP - 1),
  at(u, c) {
    const L = c.life, e = energy(L), steps = energy(c.then) > .62 ? 6 : 3, b = u * steps, i = min(steps - 1, floor(b)), go = i + slam(part(b - i, .32, .95)), slabs: Slab[] = [], T = 3, tight = weight(c, -.5), x = .1 * wave(L, 19), y = .05 * wave(L, 13);
    const form = among(L, [1, .62, 1.1, .8, 1.14, .68], 43, 11, floor(c.v[3] * 3), true), wind = (.1 + .42 * e * e) * wave(L, 73, c.v[2]), bend = .05 + .05 * e, tip = among(L, [0, 0, 1, 1, 2, 2, 3], 37, 3.2) * Math.PI / 2 * (c.v[2] < .5 ? 1 : -1), dense = mix(1.62, STEP, c.density) * mix(1.08, .93, tide(L, 89, .2)), hatch = mix(.18, .82, tide(L, 61, .6)), pitch = among(L, [.16, .07, .26, .1], 51, 9, 0, true), beams = clamp(tide(L, 79, .72) * 1.5 - .35) * (.4 + .6 * e);
    for (let k = DEEP - 1; k >= 0; k--) {
      const deep = k + 1 - (go - floor(go)), z = .42 * dense ** deep, id = (k + floor(go)) % 3, l = (n: number) => luck(c, id, n), narrow = (id + round(c.v[0])) % 2 > 0, ow = min(.62, (narrow ? .3 : .42) * form) * c.w * tight, oh = min(.6, (narrow ? .4 : .28) / form ** .5) * c.h * tight, ox = (l(2) - .5) * .13 * c.w - x + bend * deep * deep * .16 * wave(L, 31, .1), oy = (l(3) - .5) * .1 * c.h - y + bend * deep * deep * .16 * wave(L, 47, .6), d = z * (.2 + .2 * c.ears.bass), dark = id === 0, face: Look = dark ? {} : id === 1 ? { tone: 0 } : bare(c) ? {} : { tone: 2 }, rest: Look = dark ? { tone: 0 } : {};
      // the whole frame is turned a little more than the one before it
      const a = wind * (deep - 1), C = cos(a), S = sin(a), at = (v: Vec): Vec => [v[0] * C - v[1] * S, v[0] * S + v[1] * C, v[2]], wall = (p: Vec, u: Vec, look: Look): Slab => ({ at: at(p), u: at(u), v: [0, 0, d / 2], ...look }), m = z + d / 2, lines = hatched(hatch, pitch * z, 0);
      slabs.push(wall([ox, oy + oh, m], [ow + .004 * z, 0, 0], rest), wall([ox, oy - oh, m], [ow + .004 * z, 0, 0], dark ? bare(c) ? { tone: 0 } : { tone: 2 } : {}), wall([ox - ow, oy, m], [0, oh, 0], lines), wall([ox + ow, oy, m], [0, oh, 0], rest), { at: at([ox, oy, z]), u: at([ow + T, 0, 0]), v: at([0, oh + T, 0]), wall: (T + .006 * z) / (min(ow, oh) + T), ...face });
      // a beam across the opening, in the colour of its frame
      const up = l(5) < .5, thick = beams * (.1 + .16 * l(6)) * clamp((deep - .7) / 1.1) /* one that is too near would hide all */, off = (l(7) - .5) * 1.1; slabs.push({ at: at(up ? [ox + off * ow, oy, z] : [ox, oy + off * oh, z]), u: at(up ? [thick * ow, 0, 0] : [ow * 1.01, 0, 0]), v: at(up ? [0, oh * 1.01, 0] : [0, thick * oh, 0]), ...face });
    }
    return { slabs, camera: { ...jolt(b * 4 * 3 / steps, steps > 3 ? [1.42, 3.42, 5.42, 7.42, 9.42, 11.42] : [2.85, 6.85, 10.85], 0, .012, 12), turn: tip + .05 * wave(L, 23) } };
  },
});

// ---- Towers: blocks from above. They rise and drop, all of them too close ----
const Towers = make({
  id: 'towers', name: 'Towers', beats: 8, states: ['lines', 'dots'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, n = count(c, 3, 2, 3), p = max(1, c.w * .7) * (n < 3 ? .84 : .62) * weight(c, .45) * (c.density > .8 ? .8 : 1), L = c.life, e = energy(L), P = p * mix(.8, 1.5, tide(L, 67, .7)), steep = mix(.3, .78, tide(L, 89, .3)), roof = mix(.5, .93, tide(L, 43)), lines = mix(.2, .8, tide(L, 53, .2)), a: Vec = [cos(steep) * P / 2, sin(steep) * P / 2, 0], d: Vec = [-a[0], a[1], 0], slabs: Slab[] = [], i = min(3, floor(b / 2)), high = c.h * mix(.3, .85, e) * (n < 3 ? .7 : 1) * (1 + .16 * c.ears.bass), g = 1.012;
    // each move is one of every other tower
    const tall = (k: number, x: number, y: number) => { const v = (luck(c, x, y) + .5 * (floor((k + (x + y) % 2) / 2) % 2)) % 1; const own = (v + (k % 4 ? .37 * floor(fresh(c, x, y) * 3) : 0)) % 1; return (own > .66 ? 1 : own > .36 ? .5 : 0) + .3 * wave(L, 27 + 4 * x + 6 * y, luck(c, x, y, 5)); };
    for (let y = n - 1; y >= 0; y--) for (let x = n - 1; x >= 0; x--) {
      const lag = luck(c, x, y, 9) * .4, h = high * mix(tall(i, x, y), tall(i + 1, x, y), slam(part(b - i * 2, .1 + lag, 1.6 + lag))), X = (x - y) * a[0] * 2 + .16 * c.w * wave(L, 73, .2), Y = (x + y - n + 1) * a[1] * 2 - c.h * .3 + .12 * c.h * wave(L, 59), top = Y + h, down = h + c.h * .9, half = down / 2, up = luck(c, x, y, 7) < .4;
      // two walls, the roof with its edge, and what lies on it
      slabs.push({ at: [X - a[0] / 2, top - a[1] / 2 - half, 1], u: [d[0] * -g / 2, d[1] * -g / 2, 0], v: [0, half, 0] }, { at: [X + a[0] / 2, top - a[1] / 2 - half, 1], u: [a[0] * g / 2, a[1] * g / 2, 0], v: [0, half, 0], ...hatched(lines, mix(.05, .16, tide(L, 79)), Math.PI / 2) }, { at: [X, top, 1], u: [a[0] * g, a[1] * g, 0], v: [d[0] * g, d[1] * g, 0] }, { at: [X, top, 1], u: [a[0] * roof, a[1] * roof, 0], v: [d[0] * roof, d[1] * roof, 0], ...(up || bare(c) ? { tone: 0 } : { tone: 2 }) });
    }
    return { slabs, camera: { ...jolt(b, [1.2, 3.2, 5.2, 7.2], 0, .02), turn: .16 * wave(L, 97, c.v[2]) * mix(.4, 1, e), zoom: 1.12 } };
  },
});

// ---- Topple: one slab falls against the next ----
/** How far the next slab leans at least, when this one of height h leans by a against it: their faces are s apart, and they are w thick. */
const pushed = (a: number, s: number, w: number, h: number) => { let lo = 0, hi = a; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sin(a - m) * h > s * cos(m) - w) lo = m; else hi = m; } return hi; };
const Topple = make({
  id: 'topple', name: 'Dominoes', beats: 8, states: ['one'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, n = count(c, 4 * max(1, c.w * .8), 3, 9), L = c.life, e = energy(L), hard = mix(.45, 1, energy(c.then)), raw = Array.from({ length: n }, (_, i) => (.4 + 1.5 * luck(c, i, 1) ** 1.4) * (1 + .6 * wave(L, 31 + 5 * i, luck(c, i, 6)))), all = raw.reduce((a, v) => a + v, 0), long = c.w * 1.04, solid = min(.86, mix(.4, .8, tide(L, 61, .4)) * weight(c, .5)) * (1 + .1 * c.ears.bass) * (1 - .22 * (c.ears.middle ?? 0)), gap = long * (1 - solid) / n, low = -c.h * .37, red = floor(luck(c, 4) * n), slabs: Slab[] = [], fall = (fresh(c, 1) < .5 ? 1 : -1) * hard * (slam(part(b, .1, 2.7)) * (1 - shove(part(b, 2.9, 4.1))) - slam(part(b, 4.2, 6.8)) * (1 - shove(part(b, 7, 8)))), side = fall < 0 ? -1 : 1; let a = abs(fall) * .74, x = -long / 2 + gap / 2;
    const w = raw.map(v => v / all * long * solid), left = w.map(v => { const q = x; x += v + gap; return q; });
    // one gets a push; each of the others moves when it is hit
    for (let k = 0; k < n; k++) { const i = side > 0 ? k : n - 1 - k, next = side > 0 ? i + 1 : i - 1, W = w[i], h = c.h * (mix(.62, 1.35, luck(c, i, 2)) + .3 * wave(L, 41 + 4 * i, luck(c, i, 7))), px = side > 0 ? left[i] + W : left[i], t = -a * side; slabs[i] = slab(px - side * W / 2 * cos(t) - h / 2 * sin(t), low - side * W / 2 * sin(t) + h / 2 * cos(t), W, h, i === red ? accent(c) : skin(c, i, .5), t); if (next >= 0 && next < n) a = pushed(a, gap + w[next], w[next] + .01, h); }
    // the floor gives way under the weight
    const down = .035 * abs(fall); slabs.push(from(-c.w * 1.6, -c.h * 1.6, c.w * 1.6, low - .016 - down, {})); return { slabs, camera: { ...jolt(b, [1.72, 3.5, 5.82, 7.5], .008, .02), turn: (.24 * wave(L, 53, c.v[2]) + among(L, [0, 0, 0, 2, 2, 2], 49, 4) * Math.PI / 2), zoom: mix(1.06, 1.3, e * e), x: .06 * c.w * wave(L, 37) } };
  },
});

// ---- Slice: one large circle, cut into slabs that slide ----
const Slice = make({
  id: 'slice', name: 'Cut disc', beats: 8, states: ['one', 'lines'], order: (s, _, c) => part(s.at[0], -c.w / 2, c.w / 2),
  at(u, c) {
    const b = u * 8, n = count(c, 5 * c.w, 3, 24), E = eye(c, [0, 0, .5, 1, 1, -.5], 41, [1, 1.1]), h = (E.wide + .03) / n, L = c.life, e = energy(L), R = min(c.h * .7, .52 * weight(c, 1.2)) * mix(.6, 1.12, tide(L, 59, .1) * .5 + e * .5) * (1 + .16 * c.ears.bass), open = mix(.12, 1.15, tide(L, 47, .15)) * mix(.5, 1, e), alter = floor(fresh(c, 1) * 3), i = min(3, floor(b / 2)), slabs: Slab[] = [], cut = max(1, round(n * mix(.35, .65, luck(c, 1)))), red = cut;
    // home: slid apart; then whole; then apart in another way; then in halves
    const place = (k: number, j: number) => { const e = k % 4; return e === 0 ? ((luck(c, j, 3) - .5) * 1.1 + .3 * wave(L, 19 + 3 * j, luck(c, j, 4))) * open * c.h : e === 1 ? 0 : e === 2 ? alter === 0 ? (j % 2 ? 1 : -1) * .2 * c.h : alter === 1 ? .3 * c.h * sin(j * 1.1 + c.round) : (fresh(c, j) - .5) * .8 * c.h : (j < cut ? 1 : -1) * R * .62; };
    for (let j = 0; j < n; j++) { const lag = j / n * .5, x = mix(place(i, j), place(i + 1, j), slam(part(b - i * 2, .1 + lag, 1.5 + lag))), y = (j - (n - 1) / 2) * h, dark = j < cut; slabs.push(slab(y, x, (h - mix(.006, .07, tide(L, 71, .5)) * min(1, 5 / n)) * (1 - .34 * (c.ears.middle ?? 0)), c.h * 4, { ...(dark ? { tone: 1, with: 0 } : { tone: 0, with: 1 }), ...(j === red ? bare(c) ? { tone: 1, with: 0 } : { with: 2 } : {}), disc: [-y - c.w * .03 + .2 * c.w * wave(L, 83), 0, R] })); }
    // the cuts lie down, stand, and go across; the slabs slide further apart the fuller it is
    return { slabs, camera: E.on(jolt(b, [1.1, 3.1, 5.1, 7.1], 0, .016)) };
  },
});

export const SCENES: Scene[] = [Press, Crush, Type, Break, Hall, Towers, Topple, Slice];

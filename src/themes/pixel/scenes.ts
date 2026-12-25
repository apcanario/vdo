// The scenes: each says which cells are on at a step of its loop, and at its age. Time goes in steps, four in a beat, and nothing is between two cells.
import type { Ctx, Door, Scene } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { among, energy, station, tide, wave } from '../../engine/life.ts';
import { clamp, frame, gridOf, mix, once, paint, scale, shade, STEPS, walk, type Cells, type Grid } from './grid.ts';

const TAU = Math.PI * 2, { sin, cos, max, min, floor, round, abs, hypot } = Math;
/** What a scene knows at a step. n: the steps of a loop, the last one is the home again. L: its age in seconds, in quarters; since: its age when this round began. */
interface Now { k: number; n: number; c: Ctx; g: Grid; bass: number; L: number; since: number }
interface Made { id: string; name: string; beats: number; states: Door[]; /** How far a beat may push its cells. */ give?: number; at(o: Now): Cells }
const seedOf = (c: Ctx) => 1 + floor(c.v[1] * 900), luck = (c: Ctx, ...at: number[]) => chance(seedOf(c), ...at);
const STEP = 4, slow = (s: number) => floor(max(0, s) * STEP + 1e-6) / STEP;
const make = (m: Made): Scene => {
  const n = m.beats * 4 - 1, key = (c: Ctx) => [m.id, c.v, c.density, c.size, c.w, c.h, c.ink[2].join() === c.ink[1].join()].join();
  const at = (k: number, c: Ctx, bass: number) => { const L = slow(c.life), since = slow(c.then); return once(`${key(c)},${k},${bass},${L},${since}`, () => m.at({ k, n, c, g: gridOf(c), bass, L, since })); };
  return {
    id: m.id, name: m.name, beats: m.beats,
    loop(u, c) { const s = min(n, floor(u * (n + 1) + 1e-6)), k = s % n; return frame(c, gridOf(c), at(k, c, k ? round(c.ears.bass * 8) / 8 : 0), k, m.give ?? 1); },
    doors: Object.fromEntries((['cover', 'clear', ...m.states] as Door[]).map(d => [d, (e: number, c: Ctx) => { const g = gridOf(c), home = at(0, c, 0), t = floor(e * STEPS + 1e-6); return frame(c, g, e >= 1 || e <= 0 ? walk(c, g, home, d, e) : once(`${key(c)},${d},${t},${slow(c.life)},${slow(c.then)}`, () => walk(c, g, home, d, e)), t, (1 - e) * (m.give ?? 1)); }])),
  };
};
/** What a low sound does to forms that a rule has made: they grow into some of the cells beside them. */
const swell = (o: Cells, g: Grid, bass: number): Cells => { if (bass <= 0) return o; const a = o.slice(); for (let y = 0; y < g.y; y++) for (let x = 1; x < g.x; x++) if (!o[y * g.x + x] && o[y * g.x + x - 1] && chance(6, x >> 1, y >> 1) < bass * .18) a[y * g.x + x] = 1; return a; };

// ---- Weave: each row comes out of the one below it by a rule, and the rule changes as the cloth goes by ----
const RULES1 = [90, 150, 126, 22, 182, 122, 30, 60];
const Weave = make({
  id: 'weave', name: 'Weave', beats: 8, give: .5, states: ['one', 'dots', 'lines'],
  at({ k, n, c, g, bass, L }) {
    const big = c.size > .7 || g.n > 60 ? 2 : 1, X = 2 * Math.ceil(g.x / big / 2), h = X / 2, off = floor((X * big - g.x) / 2), PIECE = 40;
    /** A piece of the cloth, by its number: begun anew with a rule of its own, the liveliest of a few. */
    const piece = (nr: number) => once(['cloth', X, c.v, nr].join(), () => { let best = new Uint8Array(0), worth = -1; for (let q = 0; q < 4; q++) {
      const a = new Uint8Array(X * PIECE), rule = RULES1[floor(luck(c, nr, q, 1) * RULES1.length)], every = 3 + floor(luck(c, nr, q, 2) * 9); for (let x = 0; x < h; x++) if (x % every === 0) a[h + x] = a[h - 1 - x] = 1; let least = X; for (let y = 1; y < PIECE; y++) { let on = 0; for (let x = 0; x < X; x++) { const l = (i: number) => a[(y - 1) * X + (x + i + X) % X]; on += a[y * X + x] = rule >> (l(-1) * 4 + l(0) * 2 + l(1)) & 1; } if (y > 3) least = min(least, on, X - on); } if (least > worth) { worth = least; best = a; }
    } return best; });
    const up = floor(L * 2), o = new Uint8Array(g.x * g.y); for (let y = 0; y < g.y; y++) { const r = floor(y / big) + up, nr = floor(r / PIECE), a = piece(nr), row = r - nr * PIECE, band = floor(luck(c, nr, 5) * 24), wide = 2 + floor(luck(c, nr, 6) * 9), hot = row >= band && row < band + wide; for (let x = 0; x < g.x; x++) o[y * g.x + x] = a[row * X + floor((x + off) / big)] ? hot ? 2 : 1 : 0; } return swell(o, g, bass);
  },
});

// ---- Maze: walls in tiles that turn, so the ways join in other places; from a tangle to an order and back ----
const Maze = make({
  id: 'maze', name: 'Maze', beats: 8, states: ['one', 'dots', 'lines'],
  at({ k, n, c, g, bass, L }) {
    const T = 2 * max(3, round(g.n / 11 * scale(c))), thin = T * (.17 + .08 * tide(L, 83)) + .4, o = new Uint8Array(g.x * g.y), X = Math.ceil(g.x / T / 2) + 1, Y = Math.ceil(g.y / T / 2) + 1, { i: nr, k: going } = station(L, 34, 17), t = k / n, mx = floor(L * .7), my = floor(L * .45), bx = floor(mx / T), by = floor(my / T), rx = mx - bx * T, ry = my - by * T; // the whole maze goes by, slowly
    /** Which way the wall of a tile runs in the plan of that number. */ const plan = (q: number, i: number, j: number) => { const kind = q === 0 ? 0 : floor(luck(c, q, 90) * 5); const own = luck(c, i, j, q); return kind && kind < 4 ? (kind === 1 ? j : kind === 2 ? i + j : floor(i / 2) + floor(j / 2)) + +(own < .13) & 1 : +(own < (kind ? .85 : .5)); };
    for (let t1 = -Y; t1 <= Y; t1++) for (let t0 = -X; t0 <= X; t0++) {
      const i = t0 + bx, j = t1 + by, a = plan(nr, i, j), b = plan(nr + 1, i, j), I = t0 - rx / T, J = t1 - ry / T, way = nr & 1 ? clamp((I + X) / (2 * X)) : min(1, hypot(I + .5, J + .5) / hypot(X, Y)), over = clamp(going * 5 - way * 4), late = clamp(((nr & 1 ? I + J : I - J) + X + Y) / (2 * X + 2 * Y)), own = luck(c, i, j, 4) < .3 + .5 * energy(L) ? clamp((t * 1.12 - late) * 9) : 0;
      // to the next plan by a quarter turn; and in each loop half a turn, in a narrow wave
      const w = (1 + 2 * a + (a === b ? 0 : 2 * round(over * 4) / 4) + 4 * round(own * 6) / 6) * Math.PI / 4, red = luck(c, i, j, 7) < .14, thick = thin + (luck(c, i, j, 12) < .22 ? .2 * bass * T : 0), /* bass: some of the walls swell, never all */ C = cos(w), S = sin(w);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const px = g.x / 2 + t0 * T + x - rx, py = g.y / 2 + t1 * T + y - ry; if (px < 0 || py < 0 || px >= g.x || py >= g.y) continue; const u = x + .5 - T / 2, v = y + .5 - T / 2; if (abs(u * S - v * C) < thick) o[py * g.x + px] = red ? 2 : 1; }
    } return o;
  },
});

// ---- Map: land and water that go by, and the water rises and falls ----
const Map_ = make({
  id: 'map', name: 'Map', beats: 8, states: ['one', 'dots', 'lines'],
  at({ k, n, c, g, bass, L }) {
    const w = 1.3 * among(L, [1, .62, 1.35, .8], 53, 1, 0, true) / scale(c, .8), l = Array.from({ length: 8 }, (_, i) => luck(c, i, 2) * TAU), way = c.v[0] * TAU, go = floor(L * 1.7), ox = round(cos(way) * go), oy = round(sin(way) * go), sea = .5 * sin(k / n * TAU) * .5 + .75 * wave(L, 71) - .4 * bass, s = 7.4 / g.n * w;
    return paint(c, g, (x, y) => {
      const a = (x - g.x / 2) * s + ox * 7.4 / g.n, b = (y - g.y / 2) * s + oy * 7.4 / g.n, h = sin(a * 1.1 + l[0] + 1.3 * sin(b * .7 + l[1])) + sin(b * 1.2 + l[2] + 1.2 * sin(a * .83 + l[3])) + .6 * sin(a * 1.9 - b * 1.3 + l[4]) + .45 * sin(a * 1.4 + b * 2.7 + l[5]) + .25 * sin(a * 4.3 + b * 2.1 + l[6]) - sea * .8;
      return h < -.9 ? 0 : h < -.35 ? .2 : h < -.1 ? 1 : h < .7 ? .5 : h < 1.5 ? 1 : h < 1.7 ? 0 : 2;
    }, ox, oy);
  },
});

// ---- Life: cells that live and die by a rule, and the same way back; each round by another rule ----
const RULES: [number[], number[]][] = [[[1, 3, 5, 7], [1, 3, 5, 7]], [[3], [1, 2, 3, 4, 5]], [[3, 4], [3, 4]], [[2], []], [[3, 6, 7, 8], [3, 4, 6, 7, 8]], [[3, 5, 7], [1, 3, 5, 8]]];
const Life = make({
  id: 'life', name: 'Life', beats: 16, states: ['one', 'dots', 'lines'], give: .5,
  at({ k, n, c, g, bass, L, since }) {
    const big = max(Math.ceil(g.n / 26), c.size > .75 ? 3 : 2), X = 2 * max(7, Math.ceil(g.x / big / 2)), Y = 2 * max(7, Math.ceil(g.y / big / 2)), far = floor((n + 1) / 8), t = k <= n / 2 ? k : n - k, age = k ? since : L;
    // what it begins with: a figure about one line, and over minutes one cell after the other comes or goes
    const first = new Uint8Array(X * Y), r = round(X * .4), high = round(Y * .36); for (let y = -high; y < high; y++) for (let x = 0; x < r; x++) { const p = luck(c, x, y), on = (p + age * (.4 + luck(c, x, y, 8)) / 110) % 1 < .22 + .24 * tide(age, 113) + (hypot(x / r, y / high) < .45 ? .22 : 0); if (on) for (const q of [x, -1 - x]) first[(Y / 2 + y) * X + X / 2 + q] = 1; }
    const rows = once(['life', X, Y, c.v, age, k ? c.round : -1].join(), () => { if (!k) return [first, first]; const hot = .3 + .4 * chance(seedOf(c), c.round, 78);  const grow = (nr: number) => { const [born, stay] = RULES[nr % RULES.length], all = [first]; for (let i = 0; i < far; i++) { const a = all[i], o = new Uint8Array(X * Y); for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = max(0, y - 1); j <= min(Y - 1, y + 1); j++) for (let h = max(0, x - 1); h <= min(X - 1, x + 1); h++) if ((j !== y || h !== x) && a[j * X + h]) s++; o[y * X + x] = a[y * X + x] ? +stay.includes(s) : born.includes(s) ? (abs(y - Y * hot) < 3 && abs(x + .5 - X / 2) < X * .3 ? 2 : 1) : 0; } all.push(o); } return all; };
      // a rule that leaves almost nothing gives its place to the next one
      let all = [first]; for (let q = 0; q < RULES.length; q++) { all = grow(floor(chance(seedOf(c), c.round, 77) * RULES.length) + q); if (all.every(a => { const on = a.reduce((s, v) => s + +(v > 0), 0) / X / Y; return on > .1 && on < .5; })) break; } return all; });
    const a = rows[min(far, t >> 2)], next = rows[min(far, (t + 1) >> 2)], inner = X / 5, o = new Uint8Array(g.x * g.y), ox = floor((X * big - g.x) / 2), oy = floor((Y * big - g.y) / 2);
    // one round of births and deaths stands for a beat, and comes in two steps: about the axis first
    for (let y = 0; y < g.y; y++) for (let x = 0; x < g.x; x++) { const i = floor((x + ox) / big), j = floor((y + oy) / big); o[y * g.x + x] = (abs(i + .5 - X / 2) < inner ? next : a)[j * X + i]; } return swell(o, g, bass);
  },
});

// ---- Sort: bars from below and from above that lose their order and find another one ----
const Sort = make({
  id: 'sort', name: 'Sort', beats: 8, states: ['one', 'dots', 'lines'],
  at({ k, n, c, g, bass, L, since }) {
    const wide = max(2, c.size > .7 ? 4 : c.size < .3 ? 2 : 3), m = Math.ceil(g.x / wide), half = floor((n + 1) / 2);
    /** The order that it looks for changes over minutes: a slope, a valley, a ridge, a slope down, waves. */ const order = (q: number, x: number) => [x, 1 - x, abs(x * 2 - 1), 1 - abs(x * 2 - 1), .5 + .5 * sin(x * TAU * 1.5), .5 - .5 * cos(x * TAU * 2)][floor(chance(seedOf(c), q, 61) * 6)] * .5 + .5 * (.5 + .5 * sin(TAU * (x * (.7 + 1.6 * chance(seedOf(c), q, 62)) + chance(seedOf(c), q, 63) + L / 97))), { i: nr, k: going } = station(L, 31, 17);
    const rows = once(['sort', m, half, c.v, since].join(), () => { const a = Array.from({ length: m }, (_, i) => i); for (let i = m - 1; i > 0; i--) { const j = floor(luck(c, i, floor(since)) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const all: { a: number[]; moved: Set<number> }[] = [{ a: a.slice(), moved: new Set() }]; let gap = m, still = false; while (!still && all.length < 200) { gap = max(1, floor(gap / 1.3)); const moved = new Set<number>(); for (let i = 0; i + gap < m; i++) if (a[i] > a[i + gap]) { [a[i], a[i + gap]] = [a[i + gap], a[i]]; moved.add(a[i]); } if (gap === 1 && !moved.size) still = true; else all.push({ a: a.slice(), moved }); } return all; });
    const i = round((rows.length - 1) * (1 - min(k, n - k) / half)), { a, moved } = rows[i], split = .5 + .16 * wave(L, 61), high = (v: number) => { const x = (v + .5) / m; return mix(order(nr, x), order(nr + 1, x), going); };
    return paint(c, g, (x, y) => {
      // from below, and from above in the other order; between them the ground
      const v = a[min(m - 1, floor(x / wide))], h = high(v), hot = moved.has(v) && i < rows.length - 1 && v % 3 === 0, low = g.y * split * (.16 + .82 * h) * (1 + .1 * bass), top = g.y - g.y * (1 - split) * (.16 + .82 * (1 - high(m - 1 - v))) * (1 + .1 * bass); if (y < low) return hot && y > low - 4 ? 2 : y > low - 2 ? 1 : .15 + .85 * h * (y / low); if (y >= top) return hot ? 1 : y < top + 2 ? 1 : .1 + .55 * (1 - (y - top) / (g.y - top)); return 0;
    });
  },
});

// ---- Terrain: hills in terraces, dark near the eye and pale far away. The eye flies over them, and they grow and sink ----
const Terrain = make({
  id: 'terrain', name: 'Terrain', beats: 8, give: .5, states: ['one', 'dots', 'lines'],
  at({ k, n, c, g, bass, L }) {
    const go = L * .55, first = floor(go), l = [0, 1, 2, 3].map(i => luck(c, i, 1) * TAU), high = (.55 + .8 * energy(L) + .25 * bass) * scale(c, .8), sky = g.y * (.63 + .13 * wave(L, 89)), rows = 12, side = 2.2 * wave(L, 67) + .35 * sin(k / n * TAU), T = max(2, round(g.n / 21));
    const o = paint(c, g, (x, y) => max(0, .5 - abs(y - sky - g.y * .1) / g.y * 1.4) * (.7 + .3 * tide(L, 103)));
    for (let i = rows; i >= 0; i--) {
      const z = i + 1 - (go - first), nr = i + first, d = .72 * 1.3 ** z, pale = clamp((z - 1) / (rows - 2)), v = 1.05 - .85 * pale, w = nr * 1.7;
      for (let x = 0; x < g.x; x++) {
        const X = (x + .5 - g.x / 2) / g.n * d * 1.7 + side, h = high * (sin(X * 1.1 + l[0] + w) + .7 * sin(X * 2.3 - w * 2.1 + l[1]) + .4 * sin(X * 4.7 + w * 3.3 + l[2])), top = T * round((sky + (h * .5 - 1.02) / d * g.n * .62 + g.n * .05) / T), hot = ((nr % 7) + 7) % 7 === 3 && z < 6;
        for (let y = 0; y <= min(g.y - 1, top); y++) o[y * g.x + x] = y === top ? 0 : y > top - 1 - T / 2 ? (hot ? 2 : 1) : shade(v - (top - y) / g.n * .6, x + 4096, y + 4096);
      }
    } return o;
  },
});

export const SCENES: Scene[] = [Weave, Maze, Map_, Life, Sort, Terrain];

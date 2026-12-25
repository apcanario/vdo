// The scenes: each says which cells are on at a step of its loop. Time goes in steps, four in a beat, and nothing is between two cells.
import type { Ctx, Door, Scene } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { clamp, frame, gridOf, once, paint, scale, shade, walk, type Cells, type Grid } from './grid.ts';

const TAU = Math.PI * 2, { sin, cos, max, min, floor, round, abs, hypot, sqrt } = Math;
/** n: the steps of a loop. The last one is the home again. */
interface Made { id: string; name: string; beats: number; states: Door[]; at(k: number, n: number, c: Ctx, g: Grid, bass: number): Cells }
const seedOf = (c: Ctx) => 1 + floor(c.v[1] * 900), luck = (c: Ctx, ...at: number[]) => chance(seedOf(c), ...at);
const make = (m: Made): Scene => {
  const n = m.beats * 4 - 1, key = (c: Ctx) => [m.id, c.v, c.density, c.size, c.w, c.h, c.ink[2].join() === c.ink[1].join()].join();
  const at = (k: number, c: Ctx, bass: number) => once(`${key(c)},${k},${bass}`, () => m.at(k, n, c, gridOf(c), bass));
  return {
    id: m.id, name: m.name, beats: m.beats,
    loop(u, c) { const s = min(n, floor(u * (n + 1) + 1e-6)), k = s % n; return frame(c, gridOf(c), at(k, c, k ? round(c.ears.bass * 8) / 8 : 0), k, 1); },
    doors: Object.fromEntries((['cover', 'clear', ...m.states] as Door[]).map(d => [d, (e: number, c: Ctx) => { const g = gridOf(c); return frame(c, g, e >= 1 || e <= 0 ? walk(c, g, at(0, c, 0), d, e) : once(`${key(c)},${d},${floor(e * 28 + 1e-6)}`, () => walk(c, g, at(0, c, 0), d, e)), 0, 1 - e); }])),
  };
};
/** What a low sound does to forms that a rule has made: they grow into some of the cells beside them. */
const swell = (o: Cells, g: Grid, bass: number): Cells => { if (bass <= 0) return o; const a = o.slice(); for (let y = 0; y < g.y; y++) for (let x = 1; x < g.x; x++) if (!o[y * g.x + x] && o[y * g.x + x - 1] && chance(6, x >> 1, y >> 1) < bass * .45) a[y * g.x + x] = 1; return a; };
/** There and back: 0 at home, 1 in the middle of the loop. */
const swing = (k: number, n: number) => 1 - abs(k / n * 2 - 1);

// ---- Moon: a ball in a light that goes round it ----
const Moon = make({
  id: 'moon', name: 'Moon', beats: 8, states: ['one', 'dots'],
  at(k, n, c, g, bass) {
    const R = g.n * min(.62, .43 * scale(c)) * (1 + .13 * bass), w = k / n * TAU, X = (c.v[0] - .5) * .24 * g.n, lx = cos(w + 2.4), ly = .45, lz = sin(w + 2.4) * .8 + .25, L = hypot(lx, ly, lz), holes = Array.from({ length: 9 }, (_, i) => { const a = luck(c, i, 1) * TAU, y = luck(c, i, 2) * 1.7 - .85, r = sqrt(1 - y * y); return [cos(a) * r, y, sin(a) * r, .12 + .22 * luck(c, i, 3)]; });
    return paint(c, g, (x, y) => {
      const a = (x + .5 - g.x / 2 - X) / R, b = (y + .5 - g.y / 2) / R, q = a * a + b * b; if (q > 1) return 0; const z = sqrt(1 - q), turn = w, s = a * cos(turn) - z * sin(turn), t = a * sin(turn) + z * cos(turn); let nx = a, ny = b, hole = 0; for (const h of holes) { const d = hypot(s - h[0], b - h[1], t - h[2]) / h[3]; if (d < 1) { hole = 1 - d; nx += (s - h[0]) * .9; ny += (b - h[1]) * .9; } }
      const light = (nx * lx + ny * ly + z * lz) / L; return clamp(.16 + light * 1.75 - hole * .25, .1, 1.95);
    });
  },
});

// ---- Life: cells that live and die by a rule, and the same way back ----
const RULES: [number[], number[]][] = [[[1, 3, 5, 7], [1, 3, 5, 7]], [[3], [1, 2, 3, 4, 5]], [[3, 4], [3, 4]], [[2], []], [[3, 6, 7, 8], [3, 4, 6, 7, 8]], [[3, 5, 7], [1, 3, 5, 8]]];
const Life = make({
  id: 'life', name: 'Life', beats: 16, states: ['one', 'dots'],
  at(k, n, c, g, bass) {
    const big = c.size > .75 ? 4 : c.size < .25 ? 1 : 2, X = 2 * Math.ceil(g.x / big / 2), Y = 2 * Math.ceil(g.y / big / 2), [born, stay] = RULES[floor(c.v[0] * RULES.length)], far = floor((n + 1) / 4), row = once(['life', X, Y, c.v].join(), () => {
      const live = (nr: number) => {
        const one = new Uint8Array(X * Y), r = max(4, round(min(X, Y) * .24)), all = [one], many: number[] = []; for (let y = 0; y < r; y++) for (let x = 0; x < r; x++) if (luck(c, max(x, y), min(x, y), nr) < .54) for (const [a, b] of [[x, y], [-1 - x, y], [x, -1 - y], [-1 - x, -1 - y]]) one[(Y / 2 + b) * X + X / 2 + a] = 1;
        for (let i = 0; i < far; i++) { const a = all[i], o = new Uint8Array(X * Y); let on = 0; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = max(0, y - 1); j <= min(Y - 1, y + 1); j++) for (let h = max(0, x - 1); h <= min(X - 1, x + 1); h++) if ((j !== y || h !== x) && a[j * X + h]) s++; const v = a[y * X + x] ? +stay.includes(s) : born.includes(s) ? 2 : 0; if (v) { o[y * X + x] = v; on++; } } all.push(o); many.push(on); }
        return { all, worth: min(...many.slice(-6)) * (1 - max(...many) / X / Y) };
      }; let best = live(0); for (let i = 1; i < 5; i++) { const q = live(i); if (q.worth > best.worth) best = q; } return best.all;
    }), // one round of births and deaths takes two steps: every other cell first
    t = k <= n / 2 ? k : n - k, a = row[t >> 1], next = row[min(far, (t + 1) >> 1)], o = new Uint8Array(g.x * g.y), ox = floor((X * big - g.x) / 2), oy = floor((Y * big - g.y) / 2); for (let y = 0; y < g.y; y++) for (let x = 0; x < g.x; x++) { const i = floor((x + ox) / big), j = floor((y + oy) / big); o[y * g.x + x] = ((i ^ j) & 1 ? next : a)[j * X + i]; } return swell(o, g, bass);
  },
});

// ---- Sort: bars that find their order, and lose it ----
const Sort = make({
  id: 'sort', name: 'Sort', beats: 8, states: ['lines', 'one', 'dots'],
  at(k, n, c, g, bass) {
    const wide = c.size > .7 ? 4 : c.size < .3 ? 1 : 2, m = floor(g.x / wide), half = floor((n + 1) / 2), rows = once(['sort', m, half, c.v].join(), () => {
      const a = Array.from({ length: m }, (_, i) => i); for (let i = m - 1; i > 0; i--) { const j = floor(luck(c, i) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const all: { a: number[]; moved: Set<number> }[] = [{ a: a.slice(), moved: new Set() }]; let gap = m, still = 0;
      while (still < 1 && all.length < 200) { gap = max(1, floor(gap / 1.3)); const moved = new Set<number>(); for (let i = 0; i + gap < m; i++) if (a[i] > a[i + gap]) { [a[i], a[i + gap]] = [a[i + gap], a[i]]; moved.add(a[i]); } if (gap === 1 && !moved.size) still++; else all.push({ a: a.slice(), moved }); } return all;
    }), i = round((rows.length - 1) * (1 - min(k, n - k) / half)), { a, moved } = rows[i];
    return paint(c, g, (x, y) => { const v = a[min(m - 1, floor(x / wide))], h = (v + 1) / m, top = g.y * (.08 + .84 * h) * (1 + .1 * bass); return y >= top ? 0 : moved.has(v) && i < rows.length - 1 ? 2 : .22 + .9 * h * (y / top) + (y > top - 2 ? .6 : 0); });
  },
});

// ---- Terrain: rows of hills in large steps, dark near the eye and pale far away. The eye flies over them ----
const Terrain = make({
  id: 'terrain', name: 'Terrain', beats: 8, states: ['lines', 'dots', 'one'],
  at(k, n, c, g, bass) {
    // the hills come again after so many rows as the loop goes over
    const over = 6, go = k / n * over, l = [0, 1, 2, 3].map(i => luck(c, i, 1) * TAU), high = (.8 + .55 * bass) * scale(c, .8), sky = g.y * .6, R = g.n * .19 * scale(c, .6), sx = g.x * (.3 + .4 * c.v[0]), sy = sky + R * .95;
    const o = paint(c, g, (x, y) => hypot(x + .5 - sx, y + .5 - sy) < R ? 2 : max(0, .36 - (y - sky) / g.y * 1.05)), rows = 13;
    for (let i = rows; i >= 0; i--) {
      const z = i + 1 - (go - floor(go)), id = (i + floor(go)) % over, d = .72 * 1.27 ** z, pale = clamp((z - 1) / (rows - 2)), v = 1.02 - .84 * pale, w = id / over * TAU;
      for (let x = 0; x < g.x; x++) {
        const X = (x + .5 - g.x / 2) / g.n * d * 1.7, h = high * (sin(X * 1.1 + l[0] + w) + .7 * sin(X * 2.3 - w * 2 + l[1]) + .35 * sin(X * 5.1 + w * 3 + l[2])), top = round(sky + (h * .5 - 1.02) / d * g.n * .62 + g.n * .05);
        for (let y = 0; y <= min(g.y - 1, top); y++) o[y * g.x + x] = y === top ? 0 : y > top - 3 ? 1 : shade(v - (top - y) / g.n * .55, x + 4096, y + 4096);
      }
    } return o;
  },
});

// ---- Maze: walls in tiles that turn, so the ways join in other places ----
const Maze = make({
  id: 'maze', name: 'Maze', beats: 8, states: ['dots', 'lines'],
  at(k, n, c, g, bass) {
    const T = 2 * max(2, round(g.n / 13 * scale(c))), thick = T * (.2 + .06 * bass) + .35, o = new Uint8Array(g.x * g.y), X = Math.ceil(g.x / T / 2) + 1, Y = Math.ceil(g.y / T / 2) + 1, way = floor(c.v[2] * 3), t = k / n;
    for (let j = -Y; j < Y; j++) for (let i = -X; i < X; i++) {
      const a = luck(c, i, j) < .5 ? 1 : 3, late = way === 0 ? (i + X) / (2 * X) : way === 1 ? hypot(i + .5, j + .5) / hypot(X, Y) : luck(c, i, j, 4), turn = [0, .5].reduce((s, b) => s + clamp((t - b) * 5.2 - late * 1.5), 0), w = (a + 2 * round(turn * 6) / 6) * Math.PI / 4, red = luck(c, i, j, 7) < .13, C = cos(w), S = sin(w);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const px = g.x / 2 + i * T + x, py = g.y / 2 + j * T + y; if (px < 0 || py < 0 || px >= g.x || py >= g.y) continue; const u = x + .5 - T / 2, v = y + .5 - T / 2; if (abs(u * S - v * C) < thick) o[py * g.x + px] = red ? 2 : 1; }
    } return o;
  },
});

// ---- Map: land and water that go by ----
const Map_ = make({
  id: 'map', name: 'Map', beats: 16, states: ['dots', 'one'],
  at(k, n, c, g, bass) {
    // the land is a carpet that repeats after as many cells as the loop goes
    const X = n, Y = n, l = Array.from({ length: 8 }, (_, i) => luck(c, i, 2) * TAU), ox = k * (c.v[0] < .5 ? 1 : -1), oy = c.v[3] < .5 ? k : 0, f = c.size < .3 ? 2 : 1;
    return paint(c, g, (x, y) => {
      const a = (x + ox) / X * TAU * f, b = (y + oy) / Y * TAU * f, h = sin(a * 2 + l[0] + sin(b + l[1])) + sin(b * 2 + l[2] + 1.2 * sin(a + l[3])) + .6 * sin(a * 3 - b * 2 + l[4]) + .55 * sin(a * 2 + b * 4 + l[5]) + .3 * sin(a * 7 + b * 3 + l[6]) + .3 * sin(b * 8 - a * 5 + l[7]) + .5 * bass;
      return h < -.55 ? 0 : h < -.1 ? .2 : h < .12 ? 1 : h < .85 ? .5 : h < 1.35 ? 1 : 2;
    }, ox, oy);
  },
});

// ---- Weave: each row comes out of the one below it, by one rule ----
const Weave = make({
  id: 'weave', name: 'Weave', beats: 8, states: ['lines', 'dots'],
  at(k, n, c, g, bass) {
    const rule = [90, 150, 126, 22, 182, 122][floor(c.v[0] * 6)], big = c.size > .7 ? 2 : 1, X = g.x / big, long = Math.ceil(g.y / big) + n + 4, cloth = once(['weave', X, long, c.v].join(), () => {
      const a = new Uint8Array(X * long), h = X / 2, every = 4 + floor(luck(c, 1) * 6); for (let x = 0; x < h; x++) if (x % every === 0) a[h + x] = a[h - 1 - x] = 1; for (let y = 1; y < long; y++) for (let x = 0; x < X; x++) { const q = (i: number) => a[(y - 1) * X + (x + i + X) % X] ? 1 : 0; a[y * X + x] = rule >> (q(-1) * 4 + q(0) * 2 + q(1)) & 1; } return a;
    }), up = round(swing(k, n) * n), o = new Uint8Array(g.x * g.y); for (let y = 0; y < g.y; y++) for (let x = 0; x < g.x; x++) { const r = floor(y / big) + up, on = cloth[r * X + floor(x / big)]; o[y * g.x + x] = on ? r % 24 < 4 ? 2 : 1 : 0; } return swell(o, g, bass);
  },
});

export const SCENES: Scene[] = [Moon, Life, Sort, Terrain, Maze, Map_, Weave];

// The scene of Swiss that has a relative in Phosphor: Swarm. There it is light in space; here flat dots and dashes, and only their size says how near
// they are. No grid holds them, so they have a kind of layer of their own: a list of marks. It waits behind the switch in ../similars.ts.
import type { Baked, Ctx, Door, Entry, Frame, Scene } from '../../engine/types.ts';
import { among, energy, tide, wave } from '../../engine/life.ts';
import { hash } from './layer.ts';
import { calm, dot, dots, line, lines, radius } from './scenes.ts';
import { SIZE } from './shader.ts';

const TAU = Math.PI * 2, { sin, cos, floor, ceil, max, min, abs, hypot, round } = Math, clamp = (v: number, a = 0, b = 1) => max(a, min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (t: number) => t * t * (3 - 2 * t), part = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
/** A dot, or a line with round ends when it has a second end. Lengths in shorter sides of the picture. */
interface Mark { x: number; y: number; X?: number; Y?: number; r: number; tone?: number; /** So much ground round it, which cuts what lies behind. */ edge?: number; /** How near it is: what is nearer lies over the rest. */ near?: number }

// ---- the layer: the picture is cut into fields, and each field knows the marks that reach it ----
const FIELD = 1 / 14, DEEP = 40;
function marks(l: Mark[], c: Ctx): Baked {
  const p = FIELD, bx = ceil(c.w / p) + 1, by = ceil(c.h / p) + 1, x0 = -bx * p / 2, y0 = -by * p / 2, bins: number[][] = Array.from({ length: bx * by }, () => []), pad = .012;
  l.forEach((m, n) => {
    if (m.r < 1e-4) return; const X = m.X ?? m.x, Y = m.Y ?? m.y, r = m.r + (m.edge ?? 0) + pad, dx = X - m.x, dy = Y - m.y, q = dx * dx + dy * dy, far = r + p * .7072, at = (v: number, o: number, k: number) => clamp(floor((v - o) / p), 0, k - 1);
    if (max(m.x, X) + r < x0 || min(m.x, X) - r > -x0 || max(m.y, Y) + r < y0 || min(m.y, Y) - r > -y0) return;
    for (let j = at(min(m.y, Y) - r, y0, by); j <= at(max(m.y, Y) + r, y0, by); j++) for (let i = at(min(m.x, X) - r, x0, bx); i <= at(max(m.x, X) + r, x0, bx); i++) { const a = x0 + (i + .5) * p - m.x, b = y0 + (j + .5) * p - m.y, t = q > 0 ? clamp((a * dx + b * dy) / q) : 0, v = hypot(a - dx * t, b - dy * t), list = bins[j * bx + i]; if (v < far) { /* what lies under one that covers the whole field is not seen */ if (v < m.r - p * .7072 - pad) list.length = 0; list.push(n); if (list.length > DEEP) list.shift(); } }
  });
  const deep = max(1, ...bins.map(b => b.length)), cols = bx * deep, table = new Float32Array(cols * by * 8); bins.forEach((b, i) => b.forEach((n, k) => { const m = l[n], o = (floor(i / bx) * cols + i % bx * deep + k) * 8; table[o] = m.x; table[o + 1] = m.y; table[o + 2] = m.X ?? m.x; table[o + 3] = m.Y ?? m.y; table[o + 4] = m.r; table[o + 5] = m.tone ?? 0; table[o + 6] = m.edge ?? 0; }));
  const d = new Float32Array(SIZE * 4); d.set([3, p, deep, 0, 1, 0, x0, y0, 0, 0, cols, by, 0, 0, 0, 0, 0, 0, 0, 0, ...c.ink[1], 0, ...c.ink[2]]); return { numbers: d, row: 12, cols, rows: by, table };
}
/** The part of the shader for one layer. */
export const MARKS = (i: number, b: number) => /* glsl */`vec2 marks${i}(vec2 p,float px){vec4 h=L[${b}],n=L[${b + 2}];vec2 q=floor((p-L[${b + 1}].zw)/h.y);int k=int(h.z),x=int(q.x)*k,y=int(q.y+L[${b + 3}].x);if(q.x<0.||q.y<0.||x>=int(n.z)||q.y>=n.w)return vec2(0);float m=0.,tone=0.;
  for(int j=0;j<k;j++){vec4 w=texelFetch(T,ivec2((x+j)*2+1,y),0);if(w.x<=0.)break;vec4 v=texelFetch(T,ivec2((x+j)*2,y),0);vec2 e=v.zw-v.xy,a=p-v.xy;float d=length(a-e*clamp(dot(a,e)/max(dot(e,e),1e-9),0.,1.))-w.x;if(w.z>0.)m*=1.-clamp(.5-(d-w.z)*px,0.,1.)*clamp(w.z*px,0.,1.);float c=clamp(.5-d*px,0.,1.)*clamp(w.x*px*2.,0.,1.);if(c>0.){tone=m>0.?mix(tone,w.y,c):w.y;m=max(m,c);}}
  return vec2(m,tone);}
`;

// ---- the doors ----
const swell = (a: number, b: number, c: Ctx, i = 0, j = 0) => 1 + a * c.ears.bass + b * c.ears.high * hash(i, j, 5);
/** Where the marks stand in a state: the same picture as the cells and bands of the other scenes. */
function places(c: Ctx, d: Door): Mark[] {
  if (d === 'one') return [{ x: 0, y: 0, r: radius(c) * swell(.22, 0, c) }]; const out: Mark[] = [];
  if (d === 'dots') { const g = dots(c), p = dot(c), n = ceil(c.w / 2 / g.pitch) + 1, m = ceil(c.h / 2 / g.pitch) + 1; for (let j = -m; j <= m; j++) for (let i = -n; i <= n; i++) { const x = i * g.pitch + g.x, y = j * g.pitch + g.y; if (abs(x) < c.w / 2 + g.pitch * .75 && abs(y) < c.h / 2 + g.pitch * .75) out.push({ x, y, r: p.r! * g.pitch * swell(p.bass!, p.high!, c, i, j) }); } }
  if (d === 'lines') { const g = lines(c), p = line(c), n = ceil(c.w / 2 / g.pitch) + 1; for (let i = -n; i <= n; i++) { const x = i * g.pitch + g.x; if (abs(x) < c.w / 2 + g.pitch * .75) out.push({ x, y: -c.h * .8, X: x, Y: c.h * .8, r: p.r! * g.pitch * swell(p.bass!, 0, c) }); } } return out;
}
/** Which dot goes to which place: the nearest that is free. It is found once for a door, so nothing changes its mind on the way. */
function pairs(from: Mark[], to: Mark[], flat: boolean): number[] {
  const l: [number, number, number][] = []; from.forEach((a, i) => to.forEach((b, j) => l.push([flat ? abs(a.x - b.x) : hypot(a.x - b.x, a.y - b.y), i, j]))); l.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); const has = new Array<number>(from.length).fill(-1), free = new Set(to.keys()); for (const [, i, j] of l) if (has[i] < 0 && free.has(j)) { has[i] = j; free.delete(j); } return has;
}
const show = (c: Ctx, l: Mark[]): Frame => ({ ground: c.ink[0], layers: [marks([...l].sort((a, b) => (a.near ?? 0) - (b.near ?? 0)), c)] });
const go = (home: (c: Ctx) => Mark[], d: Door) => (u: number, c: Ctx): Frame => {
  const h = home(c), still = home({ ...c, life: c.then, ears: { bass: 0, high: 0 } }), slack = soft(1 - part(u, 0, .4));
  /** The states have one colour. A dot in the accent goes to nothing and comes again. */ const paint = (m: Mark, r: number): Mark => m.tone ? { ...m, r: r * abs(1 - 2 * part(u, 0, .7)), tone: u < .35 ? m.tone : 0, edge: (m.edge ?? 0) * slack } : { ...m, r, edge: (m.edge ?? 0) * slack };
  if (d === 'clear') return show(c, h.map((m, i) => ({ ...m, edge: (m.edge ?? 0) * slack, r: m.r * (1 - soft(part(u, .3 * hash(i, 1, 3), .7 + .3 * hash(i, 1, 3)))) })));
  if (d === 'cover') { const every = max(1, floor(h.length / 14)), grow = still.filter((_, i) => !(i % every)); /* they grow just as far as it needs, so the full screen is a moment */ let need = 0; for (let j = 0; j <= 10; j++) for (let i = 0; i <= 10; i++) need = max(need, grow.reduce((d, m) => min(d, hypot(m.x - (i / 10 - .5) * c.w, m.y - (j / 10 - .5) * c.h)), 9)); return show(c, h.map((m, i) => paint(m, i % every ? m.r : mix(m.r, need + .1, part(u, .05, 1) ** 1.5)))); }
  const to = places(c, d), has = pairs(still, places({ ...c, ears: { bass: 0, high: 0 } }, d), d === 'lines'), n = h.length, out: Mark[] = [], fly = (m: Mark, p: Mark, k: number, late: number, i: number) => { const t = soft(part(u, .2 * late, .8 + .2 * late)), x = mix(m.x, p.x, t), y = mix(m.y, d === 'lines' ? 0 : p.y, t), /* a line gets long when it is nearly at its place: many long ones on their way would be a flash */ long = d === 'lines' && k === 1 ? (p.Y! - p.y) / 2 * soft(part(u, .4 + .1 * late, 1)) : 0; out.push({ ...paint(m, mix(m.r, p.r * k, k < 1 ? soft(part(u, .05, .5)) : t)), near: (m.near ?? i * .001) + (k === 1 ? 9 * t : 0), x: mix(m.x, p.x, t), y: y - long, X: x + ((m.X ?? m.x) - m.x) * (1 - t), Y: y + long + ((m.Y ?? m.y) - m.y) * (1 - t) }); };
  // those that have no place go into one that another has; a place that nobody has gets a dot that was hidden under another one
  h.forEach((m, i) => fly(m, to[has[i] < 0 ? i % to.length : has[i]], has[i] < 0 ? d === 'one' ? .05 : 0 : 1, d === 'one' && has[i] >= 0 ? 0 : hash(i, 7, 3), i)); const taken = new Set(has); to.forEach((p, j) => { if (taken.has(j)) return; const m = h[j * 7 % n]; fly({ ...m, r: m.r * .9, edge: 0 }, p, 1, hash(j, 9, 3), j * 7 % n); });
  return show(c, out);
};
const make = (id: string, name: string, beats: number, states: Door[], home: (c: Ctx, b?: number) => Mark[]): Scene => ({ id, name, beats, loop: (u, c) => show(c, home(c, u >= 1 ? 0 : u * beats)), doors: Object.fromEntries((['cover', 'clear', ...states] as Door[]).map(d => [d, go(home, d)])) });
/** Something that swells and is nothing again after a beat. */
const bump = (b: number) => b > 0 && b < 1 ? sin(Math.PI * b) ** 2 : 0;
/** An eye that looks at points in space: turned, leaned, and how near. */
const eye = (turn: number, lean: number) => { const C = cos(turn), S = sin(turn), D = cos(lean), T = sin(lean); return (x: number, y: number, z: number) => { const a = x * C + z * S, b = z * C - x * S, q = y * D - b * T, w = y * T + b * D; return [a, q, w] as const; }; };

// ---- Swarm: a flock of flat dots. It flies in formation, as a band that turns and folds in space, and it scatters and finds its places again ----
const swarmHome = (c: Ctx, b = 0): Mark[] => {
  const L = c.life, e = energy(L), thick = 2 ** ((c.density - .5) * 1.1), rows = round(clamp(7 * thick, 4, 11)), cols = round(clamp(30 * thick, 16, 46)), /* it never shows its edge alone */ see = eye(.95 * wave(L, 83, c.v[0]) + .4 * wave(L, 31), .15 + .75 * wave(L, 59, c.v[1])), near = among(L, [1, 1.3, .85, 1.55, 1.1], 53, 17, 0, true), up = clamp(c.h, 1, 1.3), broad = clamp(c.w, 1, 1.35), fold = among(L, [0, 1, .5, 1.2, 0, .8], 43, 14), twist = among(L, [1, 0, 2, 1, -1], 61, 21), wide = mix(.2, .5, tide(L, 67, .1)) , loose = .055 * soft(clamp(tide(L, 37, .55) * 2.1 - .9)) * mix(.5, 1, e) + .05 * (c.ears.middle ?? 0), dash = among(L, [0, 0, .8, 0, 1, .3], 41, 9), R = .4, step = min(TAU * R / cols, wide / rows * 1.15), fat = clamp(.36 * 2 ** ((c.size - .5) * 1.3), .2, .62) * (1 + .3 * c.ears.bass), red = [.08, .16, .3, .2][floor(c.v[3] * 4)], out: Mark[] = [], side = c.v[2] < .5 ? 1 : -1;
  /** Where dot j, i of the formation is so many seconds later. */
  const at = (j: number, i: number, later: number) => {
    const g = (i + (j % 2) * .5) / cols, w = TAU * (g + side * (L + later) / 47), s = ((j + .5) / rows - .5) * wide * (1 + .35 * sin(2 * w - TAU * L / 19)) * (1 + .5 * c.ears.bass), q = twist * w / 2 + TAU * L / 71 + (.5 + .9 * (c.ears.middle ?? 0)) * sin(w + TAU * L / 29), own = loose * (.4 + hash(i, j, 2)), r = R + s * cos(q);
    const p = see((r * cos(w) + own * sin(TAU * (L / 11 + hash(i, j, 3)))) * broad, (r * sin(w) * mix(1, .6, fold) + .24 * fold * sin(2 * w) + own * sin(TAU * (L / 13 + hash(i, j, 4)))) * up, s * sin(q) + .3 * fold * cos(2 * w + 1) + own * cos(TAU * hash(i, j, 6)));
    const k = near / max(.6, 1.3 + p[2]) * 1.3; return [p[0] * k, p[1] * k, k];
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [x, y, k] = at(j, i, 0), run = bump((b / 4 - floor(b / 4)) * 1.8 - (i / cols) * .8), g = i / cols, z = dash > .001 ? at(j, i, -1.3 * dash) : null; out.push({ x, y, ...(z ? { X: z[0], Y: z[1] } : {}), r: step * fat * k * (1 - .25 * dash) * (1 + mix(.25, .5, e) * run) * (1 + .7 * c.ears.high * hash(i, j, 9)), tone: g < red ? 1 : 0, edge: .006 * k, near: k }); }
  return out;
};
const Swarm = make('flock', 'Swarm', 8, ['dots', 'one', 'lines'], swarmHome);

export const MORE: Scene[] = [Swarm].map(calm);
export const MORE_ENTRIES: Entry[] = [
  { scene: 'flock', seed: 96, palette: 'ultra', inks: 2, speed: 45, density: 55, size: 50, pool: ['flock', 'globe', 'dots', 'halftone'] },
];

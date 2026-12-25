// After the overlaps are gone: round corners, and the look of old print.
import type { Contour, Plan, Point } from './types.ts';
import { inkTraps } from './traps.ts';
import { soften } from './bends.ts';
import { area, hyp, union, type Info } from './union.ts';

type Bend = [Point, Point, Point, Point]; // start, two handles, end
type Edge = { p: Bend; line: boolean };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const split = (P: Bend, t: number): [Bend, Bend] => { const [p, q, r, z] = P, u = 1 - t, ax = p[0] * u + q[0] * t, ay = p[1] * u + q[1] * t, bx = q[0] * u + r[0] * t, by = q[1] * u + r[1] * t, cx = r[0] * u + z[0] * t, cy = r[1] * u + z[1] * t, dx = ax * u + bx * t, dy = ay * u + by * t, ex = bx * u + cx * t, ey = by * u + cy * t, f: Point = [dx * u + ex * t, dy * u + ey * t]; return [[p, [ax, ay], [dx, dy], f], [f, [ex, ey], [cx, cy], z]]; };
const cubics = (c: Contour): Edge[] => { let q: Point = [c.x, c.y]; return c.segs.map((s): Edge => { const e: Point = s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]], p: Bend = s[0] === 'C' ? [q, [s[1], s[2]], [s[3], s[4]], e] : [q, [q[0] + (e[0] - q[0]) / 3, q[1] + (e[1] - q[1]) / 3], [q[0] + (e[0] - q[0]) * 2 / 3, q[1] + (e[1] - q[1]) * 2 / 3], e]; q = e; return { p, line: s[0] === 'L' }; }).filter(({ p: P }) => hyp(P[3][0] - P[0][0], P[3][1] - P[0][1]) > 0.3); };
const len = ({ p: P, line }: Edge) => { if (line) return hyp(P[3][0] - P[0][0], P[3][1] - P[0][1]); let L = 0, q = P[0]; for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t, z: Point = [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]]; L += hyp(z[0] - q[0], z[1] - q[1]); q = z; } return L; };
const back = (Q: Edge[]): Contour => ({ x: Q[0].p[0][0], y: Q[0].p[0][1], segs: Q.map(({ p: P, line }) => line ? ['L', ...P[3]] : ['C', ...P[1], ...P[2], ...P[3]]) });
const dir = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);
// Corners past half of the thinnest stroke: each corner takes its radius from its own place. The end of a stroke gets fully round (half of its width);
// an inner corner stays smaller, so that the whites do not fill; the outer corner between two long edges is at most the inner one and the stroke together, so a hairline never breaks
type Line4 = [number, number, number, number];
export type Limits = { k: number; ri: number; ro: number; long: number; edges?: Line4[] }; // k: 0 to 1, how far past; ri, ro: the radius of an inner and of an outer corner; long: an edge over this is no stroke end; edges: of the whole letter
const cornerLimits = (r: number, V: number, U: number): Limits | null => { const thin = Math.min(V, U), k = Math.min(1, Math.max(0, r / (0.48 * thin) - 1) * 2); if (!k) return null; const ri = Math.min(r, Math.max(0.48 * thin, Math.min(45, 14 + 0.6 * thin) + 0.12 * Math.max(0, r - 45))); return { k, ri: r + (ri - r) * k, ro: r + (Math.min(r, ri + thin * 0.9) - r) * k, long: 1.25 * Math.max(V, U) }; };
// all edges of a letter as short straight pieces, and how far it is from a corner through the ink to the other side
const edgesOf = (cs: Contour[]) => { const E: Line4[] = []; for (const c of cs) for (const { p: P, line } of cubics(c)) { let q = P[0]; const n = line ? 1 : 6; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t, z: Point = line ? P[3] : [a * P[0][0] + b * P[1][0] + d * P[2][0] + e * P[3][0], a * P[0][1] + b * P[1][1] + d * P[2][1] + e * P[3][1]]; E.push([q[0], q[1], z[0], z[1]]); q = z; } } return E; };
const through = (E: Line4[], x: number, y: number, dx: number, dy: number) => { let m = 1e9; for (const [a, b, c, d] of E) { const ex = c - a, ey = d - b, D = dx * ey - dy * ex; if (Math.abs(D) < 1e-9) continue; const t = ((a - x) * ey - (b - y) * ex) / D, s = ((a - x) * dy - (b - y) * dx) / D; if (t > 1.5 && t < m && s >= 0 && s <= 1) m = t; } return m; };
/** The corners of an outline, where each one may use all smooth pieces up to the next corner: the end of a stroke is drawn in two halves, and its curve in several pieces. */
function roundRuns(c: Contour, r: number, swell: number, lim: Limits): Contour {
  const Q: Edge[] = []; for (const e of cubics(c)) { const q = Q.at(-1); if (q && e.line && len(e) < 6) { const [a, b, d] = q.p, z = e.p[3], m = [z[0] - q.p[3][0], z[1] - q.p[3][1]]; Q[Q.length - 1] = { p: [a, q.line ? [a[0] + (z[0] - a[0]) / 3, a[1] + (z[1] - a[1]) / 3] : b, q.line ? [a[0] + (z[0] - a[0]) * 2 / 3, a[1] + (z[1] - a[1]) * 2 / 3] : [d[0] + m[0], d[1] + m[1]], z], line: q.line }; } else Q.push(e); } // a step of a few units is no corner
  const n = Q.length, turn = (i: number) => { const A = Q[i].p, B = Q[(i + 1) % n].p; let d = dir(B[0], B[1]) - dir(A[2], A[3]); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }, at = Q.map((_, i) => turn(i)), K: number[] = []; for (let i = 0; i < n; i++) if (Math.abs(at[i]) > 0.3) K.push(i);
  if (!K.length) return c; const m = K.length, runs = K.map((k, j) => { const e = K[(j + 1) % m], R: Edge[] = []; let i = k; do { i = (i + 1) % n; R.push(Q[i]); } while (i !== e); return R; }), W = runs.map(R => R.reduce((s, P) => s + len(P), 0)); // runs[j] goes from corner j to corner j + 1
  const tn = K.map(k => Math.min(3, Math.max(0.3, Math.tan(Math.min(2.6, Math.abs(at[k])) / 2)))), share = (j: number, o: number, w: number) => w * 0.976 * tn[j] / (tn[j] + tn[o]); // the two corners of one end lie on one circle: the sharper one takes more of the edge
  const cut = K.map((k, j) => {
    const b = (j - 1 + m) % m, d = Math.abs(at[k]), inner = at[k] < 0, end = Math.min(W[b], W[j]) <= lim.long, R = inner ? lim.ri * swell || lim.ri : end ? r : lim.ro, own = 0.47 * Math.min(len(runs[b].at(-1)!), len(runs[j][0])), all = Math.min(share(j, b, W[b]), share(j, (j + 1) % m, W[j])), f = Math.min(1.6, Math.max(0.5, Math.tan(d / 2)));
    const deep = (E: Line4[]) => { const A = Q[k].p, B = Q[(k + 1) % n].p, u = dir(A[2], A[3]), v = dir(B[0], B[1]), x = Math.cos(v) - Math.cos(u), y = Math.sin(v) - Math.sin(u), h = hyp(x, y) || 1, D = Math.min(2.6, d) / 2; return 0.3 * through(E, A[3][0], A[3][1], x / h, y / h) / (1 / Math.cos(D) - 1) * tn[j]; }; // a round corner takes at most a third of the ink behind it
    const most = inner || !lim.edges ? 1e9 : deep(lim.edges); return Math.min(most + (1e9 - most) * (lim.k < 1 ? (1 - lim.k) ** 8 : 0), R * (inner && !swell ? 0 : 1) * (inner || !end ? f : f + (tn[j] - f) * lim.k), own + (all * (inner ? 0.72 : 1) - own) * lim.k);
  });
  const trim = (run: Edge[], a: number, atEnd: boolean) => { const R = run.slice(), tip = () => atEnd ? R.at(-1)! : R[0]; while (R.length > 1 && a >= len(tip()) - 0.4) { a -= len(tip()); if (atEnd) R.pop(); else R.shift(); } if (a > 0.05) { const e = tip(), t = a / len(e); R[atEnd ? R.length - 1 : 0] = { p: atEnd ? split(e.p, 1 - t)[0] : split(e.p, t)[1], line: e.line }; } return R; };
  const T = runs.map((R, j) => trim(trim(R, cut[j], false), cut[(j + 1) % m], true)), res: Edge[] = [];
  T.forEach((R, j) => { res.push(...R); const e = (j + 1) % m; if (cut[e] < 0.05) return; const p = R.at(-1)!.p, z = T[e][0].p, C = Q[K[e]].p[3], u = dir(p[2], p[3]), v = dir(z[0], z[1]), d = Math.min(2.6, Math.abs(at[K[e]])), h = 0.56 + (4 / 3 * Math.tan(d / 4) / Math.tan(d / 2) - 0.56) * lim.k, a = h * hyp(C[0] - p[3][0], C[1] - p[3][1]), b = h * hyp(C[0] - z[0][0], C[1] - z[0][1]); res.push({ p: [p[3], [p[3][0] + Math.cos(u) * a, p[3][1] + Math.sin(u) * a], [z[0][0] - Math.cos(v) * b, z[0][1] - Math.sin(v) * b], z[0]], line: false }); });
  return back(res);
}
function roundCorners(c: Contour, r: number, swell = 1, lim: Limits | null = null): Contour { // swell: ink fills an inner corner more than it wears an outer one
  if (r < 0.3) return c; if (lim) return roundRuns(c, r, swell, lim); const Q = cubics(c), n = Q.length, L = Q.map(len), cut: number[] = Array(n).fill(0), res: Edge[] = [];
  for (let i = 0; i < n; i++) { const A = Q[i].p, B = Q[(i + 1) % n].p, inner = (A[3][0] - A[2][0]) * (B[1][1] - B[0][1]) - (A[3][1] - A[2][1]) * (B[1][0] - B[0][0]) < 0; let d = Math.abs(dir(A[2], A[3]) - dir(B[0], B[1])); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.3) cut[i] = Math.min(r * (inner ? swell : 1) * Math.min(1.6, Math.max(0.5, Math.tan(d / 2))), L[i] * 0.47, L[(i + 1) % n] * 0.47); }
  for (let i = 0; i < n; i++) {
    let P = Q[i].p; const a = cut[(i - 1 + n) % n], b = cut[i], l = L[i];
    if (a) P = split(P, a / l)[1]; if (b) P = split(P, 1 - b / (l - a))[0]; res.push({ p: P, line: Q[i].line });
    if (b) { const z = split(Q[(i + 1) % n].p, b / L[(i + 1) % n])[0][3], C = Q[i].p[3], m = (u: Point, v: Point): Point => [u[0] + (v[0] - u[0]) * 0.56, u[1] + (v[1] - u[1]) * 0.56]; res.push({ p: [P[3], m(P[3], C), m(z, C), z], line: false }); }
  }
  return back(res);
}
// a smooth field: the edge moves a little, in a slow and in a quick wave, another way for each letter
function field(seed: number) {
  const h = (i: number, j: number, s: number) => { let v = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s + seed, 1274126177); v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967295 * 2 - 1; };
  return (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(h(i, j, s), h(i + 1, j, s), a), lerp(h(i, j + 1, s), h(i + 1, j + 1, s), a), b); };
}
function worn(c: Contour, w: number, seed: number, step: number, amp: number): Contour { // amp: under 1 when the thin strokes are thin, so that the wear never eats a hairline
  w = Math.max(0, (w - 0.14) / 0.86); if (w < 0.01) return c; const f = field(seed), Q: { p: Bend; w: number }[] = [], slow = 6 * w * amp, quick = 9 * w * amp;
  for (const e of cubics(c)) { let P = e.p; const n = Math.max(1, Math.round(len(e) / step)), put = (p: Bend) => { Q.push({ p, w: e.line ? 0.6 + 0.4 * w : 0.04 + 0.6 * w * w + 0.1 * w }); }; for (let i = n; i > 1; i--) { const [a, b] = split(P, 1 / i); put(a); P = b; } put(P); } // curves stay clean longer than straight edges
  // the quick wave comes and goes: most of an edge is clean, some places are not
  const mv = (l: number) => ([x, y]: Point): Point => { const q = quick * Math.max(0, f(x / 95, y / 95, 5) * 1.5 + 0.12); const X = x + slow * f(x / 190, y / 190, 1), Y = y + slow * f(x / 190, y / 190, 2); return q ? [X + l * q * f(x / 46, y / 46, 3), Y + l * q * f(x / 46, y / 46, 4)] : [X, Y]; };
  const m = Q.length, R = Q.map(({ p: P, w: l }): Bend => { const g = mv(l); return [P[0], g(P[1]), g(P[2]), g(P[3])]; }); // where the line was smooth it stays smooth: the two handles share one direction
  for (let i = 0; i < m; i++) { const A = Q[i].p, j = (i + 1) % m, E = Q[j].p; R[j][0] = R[i][3]; let d = Math.abs(dir(A[2], A[3]) - dir(E[0], E[1])); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.3) continue;
    const p = R[i][3], u = R[i][2], v = R[j][1], l = hyp(p[0] - u[0], p[1] - u[1]), k = hyp(v[0] - p[0], v[1] - p[1]), t = Math.atan2(v[1] - u[1], v[0] - u[0]), c = Math.cos(t), n = Math.sin(t); R[i][2] = [p[0] - c * l, p[1] - n * l]; R[j][1] = [p[0] + c * k, p[1] + n * k]; }
  return back(R.map(p => ({ p, line: false })));
}
export type Unions = Record<number, Contour[] | null>; // by seed
export function finish(contours: Contour[], g: Plan, seed: number, info?: Info, keep?: Unions, step = 32): Contour[] { // keep: the unions of the same geometry, so that Corners and Old print need no new one
  const amp = Math.max(0.4, Math.min(1, g.U / 62)), small = Math.max(g.round, 20 * g.wear);
  if (info?.fast && small <= 6 && g.trapT <= 0.01 && !g.bends) return contours.map(c => worn(roundCorners(c, small), g.wear, seed, step, amp)); // while a finger moves, with small corners: the parts stay as they are and lie over each other. The last picture joins them
  const u = keep?.[seed] ?? union(contours, info)?.filter(c => !g.bends || Math.abs(area(c)) > 60) ?? null; if (keep) keep[seed] = u; if (!u) return contours; const r = small;
  // * # + < > ^ get no ink traps: they are nearly all joins, and with round corners the cuts took up to a third of their ink
  // with ink traps the outer corners get round first, then the notches are cut: a notch stays open
  const bent = contours.flatMap(c => c.bends ?? []), t = Math.max(g.V, g.U), lim = cornerLimits(g.round, g.V, g.U), round = (c: Contour, swell?: number) => g.bends ? soften(c, r, Math.min(1, r / 45), bent, t, g.bends, lim) : roundCorners(c, r, swell, lim); if (lim && !g.bends) lim.edges = edgesOf(u);
  if (g.trapT > 0.01 && !'*#+<>^'.includes(String.fromCharCode(seed))) return inkTraps(u.map(c => round(c, 0)), { ...g, lines: [0, g.xh, g.cap, g.asc, g.desc], round: r }).map(c => worn(c, g.wear, seed, step, amp));
  return u.map(c => worn(round(c, 1 + 1.2 * Math.min(1, 3 * g.wear)), g.wear, seed, step, amp));
}

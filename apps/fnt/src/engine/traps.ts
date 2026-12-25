// Ink traps: a notch at each real inner corner of a letter, after its overlapping parts are joined. No code from another tool.
// The contours do not overlap, and the ink is on the left of the outline.
import type { Contour, Point } from './types.ts';

/** What the size of a trap depends on, in units; trapT and wear from 0 to 1. lines: where serifs sit. */
export interface TrapPlan { V: number; U: number; trapT: number; sL: number; sT: number; sBy: number; lines: number[]; wear: number; round: number } // round: the radius of the corners
type Piece = Point[]; // a line has 2 points, a curve 4
interface Steps { X: number[]; Y: number[]; I: number[]; T: number[]; S: number[]; n: number; len: number }
interface Corner { x: number; y: number; ka: number; kb: number; sa: number; sb: number; dIn: Point; dOut: Point; turn: number; turn2: number; spread: number }
interface Trap extends Corner { ci: number; white: number; gain: number; b: Point; deep: number; sq: number; cross: number }
interface Mouth { x: number; y: number; k: number; f: number } // a place on the outline: on step k, at the part f of it

// ---- small tools ----
const hyp = Math.hypot, RAD = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const fade = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };   // 0 to 1, soft at both ends
const unit = (x: number, y: number): Point => { const l = hyp(x, y) || 1; return [x / l, y / l]; };
const turnOf = (a: Point, b: Point) => Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);   // from direction a to b, left is positive
const rot = (d: Point, a: number): Point => { const c = Math.cos(a), s = Math.sin(a); return [d[0] * c - d[1] * s, d[0] * s + d[1] * c]; };

// a contour as a list of pieces: [p0, p1] is a line, [p0, p1, p2, p3] a cubic curve
const pieces = (c: Contour): Piece[] => { const S: Piece[] = []; let q: Point = [c.x, c.y]; for (const s of c.segs) { const e: Point = s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]]; S.push(s[0] === 'C' ? [q, [s[1], s[2]], [s[3], s[4]], e] : [q, e]); q = e; } return S; };
const toContour = (S: Piece[]): Contour => ({ x: S[0][0][0], y: S[0][0][1], segs: S.map(P => P.length === 4 ? ['C', P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]] : ['L', P[1][0], P[1][1]]) });
const at = (P: Piece, t: number): Point => {
  if (P.length === 2) return [P[0][0] + (P[1][0] - P[0][0]) * t, P[0][1] + (P[1][1] - P[0][1]) * t];
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
};
const cut = (P: Piece, t: number): [Piece, Piece] => { // the two parts of a piece, before and after t
  const m = (a: Point, b: Point): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  if (P.length === 2) { const q = m(P[0], P[1]); return [[P[0], q], [q, P[1]]]; }
  const a = m(P[0], P[1]), b = m(P[1], P[2]), c = m(P[2], P[3]), d = m(a, b), e = m(b, c), f = m(d, e);
  return [[P[0], a, d, f], [f, e, c, P[3]]];
};
// a contour as a closed line of short steps. Each point knows its piece (I) and its place on it (T); S is the length up to it.
function steps(P: Piece[], tol: number): Steps {
  const X: number[] = [], Y: number[] = [], I: number[] = [], T: number[] = [];
  P.forEach((Q, i) => {
    let n = 1;
    if (Q.length === 4) { const dd = Math.max(hyp(Q[0][0] - 2 * Q[1][0] + Q[2][0], Q[0][1] - 2 * Q[1][1] + Q[2][1]), hyp(Q[1][0] - 2 * Q[2][0] + Q[3][0], Q[1][1] - 2 * Q[2][1] + Q[3][1]));
      n = dd < 1e-9 ? 1 : clamp(Math.ceil(Math.sqrt(0.75 * dd / tol)), 1, 240); }
    for (let j = 0; j < n; j++) { const q = at(Q, j / n); X.push(q[0]); Y.push(q[1]); I.push(i); T.push(j / n); }
  });
  const n = X.length, S = [0]; for (let k = 0; k < n; k++) S.push(S[k] + hyp(X[(k + 1) % n] - X[k], Y[(k + 1) % n] - Y[k]));
  return { X, Y, I, T, S, n, len: S[n] };
}
// the point at distance d along the line from point k (d < 0: backwards); k and f say on which step it lies
function walk(F: Steps, k: number, d: number): Mouth {
  const n = F.n; let rest = Math.abs(d);
  for (let guard = 0; ; guard++) {
    const a = d >= 0 ? k : (k - 1 + n) % n, b = (a + 1) % n, l = F.S[a + 1] - F.S[a];
    if (rest <= l || guard > n) { const f = l > 0 ? Math.min(1, rest / l) : 0, g = d >= 0 ? f : 1 - f; return { x: F.X[a] + (F.X[b] - F.X[a]) * g, y: F.Y[a] + (F.Y[b] - F.Y[a]) * g, k: a, f: g }; }
    rest -= l; k = d >= 0 ? b : a;
  }
}
const placeT = (F: Steps, k: number, f: number) => { const k1 = (k + 1) % F.n, t0 = F.T[k], t1 = F.I[k1] === F.I[k] && F.T[k1] > t0 ? F.T[k1] : 1; return t0 + (t1 - t0) * f; };   // step and fraction -> place on the piece

// Every vertex of the outline with its turn (radians, to the left is positive), seen from `eps` units away on both sides.
// Vertices closer than 1.5 units are one corner: the join of overlapping parts leaves very short pieces.
function corners(F: Steps, eps: number, eps2 = 0): Corner[] {
  const V: number[] = []; for (let k = 0; k < F.n; k++) if (F.T[k] === 0) V.push(k);
  if (F.len < 6 * eps || V.length < 2) return [];
  const G: number[][] = []; for (const k of V) { const g = G[G.length - 1]; if (g && F.S[k] - F.S[g[g.length - 1]] < 1.5) g.push(k); else G.push([k]); }
  if (G.length > 1 && F.len - F.S[G[G.length - 1].at(-1)!] + F.S[G[0][0]] < 1.5) G[0] = [...G.pop()!, ...G[0]];
  return G.map(g => {
    const ka = g[0], kb = g[g.length - 1], A: Point = [F.X[ka], F.Y[ka]], B: Point = [F.X[kb], F.Y[kb]], p0 = walk(F, ka, -eps), p1 = walk(F, kb, eps);
    const dIn = unit(A[0] - p0.x, A[1] - p0.y), dOut = unit(p1.x - B[0], p1.y - B[1]), turn = turnOf(dIn, dOut); let x = A[0], y = A[1];
    if (ka !== kb) { // the corner of a group: where the two sides would meet, if that is near
      const cr = dIn[0] * dOut[1] - dIn[1] * dOut[0], u = Math.abs(cr) > 0.2 ? ((B[0] - A[0]) * dOut[1] - (B[1] - A[1]) * dOut[0]) / cr : 1e9;
      if (Math.abs(u) < 3) { x = A[0] + dIn[0] * u; y = A[1] + dIn[1] * u; } else { x = (A[0] + B[0]) / 2; y = (A[1] + B[1]) / 2; }
    }
    let turn2 = turn; if (eps2) { const q0 = walk(F, ka, -eps2), q1 = walk(F, kb, eps2); turn2 = turnOf(unit(A[0] - q0.x, A[1] - q0.y), unit(q1.x - B[0], q1.y - B[1])); }   // the same turn seen from farther away: a small step in the outline is no corner
    return { x, y, ka, kb, sa: F.S[ka], sb: F.S[kb], dIn, dOut, turn, turn2, spread: Math.max(hyp(A[0] - x, A[1] - y), hyp(B[0] - x, B[1] - y)) };
  });
}
// the way from point (x, y) in direction d to the nearest step of any contour (Infinity: none)
function ray(Fs: Steps[], x: number, y: number, d: Point) {
  let best = Infinity;
  for (const F of Fs) for (let k = 0; k < F.n; k++) {
    const j = k + 1 === F.n ? 0 : k + 1, ax = F.X[k] - x, ay = F.Y[k] - y, ex = F.X[j] - F.X[k], ey = F.Y[j] - F.Y[k], den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = (ax * ey - ay * ex) / den, u = (ax * d[1] - ay * d[0]) / den;
    if (t > 1e-9 && t < best && u >= -1e-9 && u <= 1 + 1e-9) best = t;
  }
  return best;
}
// the distance from a point to a straight step
const distSeg = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => { const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey, t = l2 > 0 ? clamp(((px - ax) * ex + (py - ay) * ey) / l2, 0, 1) : 0; return hyp(px - ax - ex * t, py - ay - ey * t); };
const crosses = (a: Point, b: Point, c: Point, d: Point) => { // do the straight steps a-b and c-d cross?
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-12) return false;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t > 1e-6 && t < 1 - 1e-6 && u > -1e-9 && u < 1 + 1e-9;
};

// ---- ink traps ----
// A corner is real when its white angle is under `white` degrees; it fades out up to `whiteEnd`, so that a slider never makes a trap
// jump in. The corner moves by the depth of trapSize, never more than a part of the ink behind it. When a side is short, the mouth is
// at least 0.6 * `mouth` times the depth, else the notch is less deep. Two notches keep `between` times their depth of ink between
// them, and a tip keeps `beside` times its depth from every other edge. `least`: the smallest notch, in units.
const TRAP = { look: 2.5, look2: 8, white: 110, whiteEnd: 125, between: 1.25, beside: 0.8, mouth: 0.5, wide: 4.2, sqWide: 3.2, bulge: 0.35, run: 0.25, fan: [0, 13, -13, 27, -27, 41, -41].map(a => a * RAD), least: 1.5 };
// The two sizes of a trap. t: the slider from 0 to 1; thin, V: the thinner stroke and the stem. In the first half the depth grows to
// 0.42 of the thin stroke, with a narrow mouth: the cut that helps small print. In the second half it grows on, from the stem, and
// the mouth opens: the cut becomes a decoration.
const trapSize = (t: number, thin: number, V: number) => { t = clamp(t, 0, 1); const a = Math.min(70, 0.42 * thin), b = Math.max(a, Math.min(120, 0.62 * V) * fade((thin / V - 0.2) / 0.4)), k = fade((t - 0.45) / 0.55); return { deep: t < 0.5 ? a * t * 2 : a + (b - a) * (t - 0.5) * 2, open: 0.72 + 0.38 * k + TRAP.wide * fade((t - 0.5) / 0.5), part: 0.45 + 0.13 * k, wide: fade((t - 0.5) / 0.5) }; };
export function inkTraps(contours: Contour[], p: TrapPlan): Contour[] {
  const thin = Math.min(p.V, p.U), size = trapSize(p.trapT, thin, p.V), deep = size.deep, least = TRAP.least + 34 * p.wear; size.open = Math.max(size.open, 0.5 + 0.9 * p.wear); // Old print: no notch so small that the uneven edge closes it
  if (!(deep > 0) || !contours.length) return contours;
  const P = contours.map(pieces), Fs = P.map(Q => steps(Q, 0.05)), T = TRAP;
  // 1. the real inner corners: the outline turns to the right there (the ink is on the left)
  const real: Trap[] = []; Fs.forEach((F, ci) => { for (const c of corners(F, T.look, T.look2)) { const white = 180 + Math.max(c.turn, c.turn2) / RAD; if (c.turn < 0 && white < T.whiteEnd) real.push({ ...c, ci, white, gain: 0, deep: 0, sq: 0, cross: 0, b: unit(c.dIn[0] - c.dOut[0], c.dIn[1] - c.dOut[1]) }); } });
  // a ball at the end of a hairline: one side of its corner is a small round of ink. No cut there
  const ball = 0.75 * Math.max(0.55 * p.V, 0.66 * p.U), roundAt = (c: typeof real[number]) => { const F = Fs[c.ci], Q = P[c.ci]; for (const s of [1, -1]) { const w = (d: number) => walk(F, s > 0 ? c.kb : c.ka, s * d), a = w(ball * 0.1), b = w(ball * 0.3), e = w(ball * 1.5), f = w(ball * 1.7); if (Q[F.I[b.k]].length < 4 || Q[F.I[e.k]].length < 4) continue; if (turnOf(unit(b.x - a.x, b.y - a.y), unit(f.x - e.x, f.y - e.y)) * s > 1.05) return true; } return false; };
  for (let i = real.length - 1; i >= 0; i--) if (roundAt(real[i])) real.splice(i, 1);
  // 2. how much of a notch each corner gets
  for (const c of real) c.gain = fade((T.whiteEnd - c.white) / (T.whiteEnd - T.white));
  if (p.sL > 0) for (const c of real) if (c.white > 72 && p.lines.some(y => Math.abs(c.y - y) < p.sT + p.sBy + 16)) c.gain = 0; // the corners of serifs stay whole
  // 3. how deep each notch may go: a part of the ink behind its corner, and two notches keep ink between them
  const todo = real.filter(c => c.gain >= 0.03);
  for (const c of todo) { // the ink behind the corner: the shortest of a fan of rays (one ray could run along a stroke and miss a thin place)
    const s0 = 0.3 + c.spread; let thick = Infinity;
    for (const a of T.fan) thick = Math.min(thick, s0 + ray(Fs, c.x + c.b[0] * s0, c.y + c.b[1] * s0, rot(c.b, a)));
    c.sq = fade((c.white - 52) / 30); c.deep = Math.min(deep * c.gain * (1 - 0.1 * c.sq), size.part * thick * (1 - 0.12 * c.sq)); // sq: a square corner, as in E t x 4: there the cut is a narrow wedge, or the stroke gets a waist
  }
  // a crossing (t, x, 4): three or more notches round one place. They stay small, so that the strokes keep their weight in the middle
  const bow = p.round > 0.3 && (size.wide > 0 || p.round > 0.48 * thin) ? clamp(1.1 * p.round, 0.6 * p.V, 1.3 * p.V) : 0; for (const c of todo) { let near = 0; for (const q of todo) if (q !== c && q.white > 46) near += fade((2 * p.V - hyp(q.x - c.x, q.y - c.y)) / (0.5 * p.V)); c.cross = clamp(near - 1, 0, 1) * fade((c.white - 40) / 12); }
  for (const c of todo) { c.deep *= 1 - (0.42 + 0.16 * size.wide) * c.cross; let d = 1e9; for (const q of todo) if (q !== c) d = Math.min(d, hyp(q.x - c.x, q.y - c.y)); if (d < 0.7 * thin) c.deep = Math.min(c.deep, 0.25 * d); } // two corners of a short bar, as in the k of slabs: the bar stays whole
  const tipOf = (c: Trap): Point => [c.x + c.b[0] * c.deep, c.y + c.b[1] * c.deep];
  for (let again = true, it = 0; again && it < 16; it++) { again = false;
    for (let i = 0; i < todo.length; i++) for (let j = i + 1; j < todo.length; j++) {
      const a = todo[i], b = todo[j]; if (a.deep < T.least || b.deep < T.least) continue;
      const ta = tipOf(a), tb = tipOf(b), gap = Math.min(distSeg(ta[0], ta[1], b.x, b.y, tb[0], tb[1]), distSeg(tb[0], tb[1], a.x, a.y, ta[0], ta[1]));
      if (gap < T.between * Math.max(a.deep, b.deep)) { a.deep *= 0.9; b.deep *= 0.9; again = true; }
    } }
  // 4. cut the notches, one after the other, each into the outline as it is by then
  for (const c of todo) {
    const now = corners(Fs[c.ci], T.look).reduce((m, q) => (hyp(q.x - c.x, q.y - c.y) < hyp(m.x - c.x, m.y - c.y) ? q : m));
    const made = c.deep >= least && hyp(now.x - c.x, now.y - c.y) < 0.5 ? notch(P[c.ci], Fs, c.ci, now, c.b, c.deep, size.open + ((p.wear ? 0.56 : 0.5) + T.sqWide * size.wide - size.open) * c.sq, size.wide, p.V, bow) : null;
    if (made) { P[c.ci] = made; Fs[c.ci] = steps(made, 0.05); }
  }
  return P.map(toContour);
}
// One notch at corner c of contour ci, along b, `depth` deep, its mouth `open` times as wide. Returns the new pieces of that contour, or null when there is no room.
function notch(Q: Piece[], Fs: Steps[], ci: number, c: Corner, b: Point, depth: number, open: number, flare: number, V: number, bow: number): Piece[] | null { // flare 0 to 1: the mouth goes farther along the strokes, and its sides leave them in a curve
  const F = Fs[ci], T = TRAP;
  // how far the mouth may go along each side: under half of the way to the next corner
  const all = corners(F, T.look).filter(q => Math.abs(q.turn) > 25 * RAD || q.ka === c.ka), i = all.findIndex(q => q.ka === c.ka), m = all.length;
  const prev = all[(i - 1 + m) % m], next = all[(i + 1) % m];
  const straight = (k: number, dir: 1 | -1, run: number) => { // a fully round stroke end has no corner: the side ends where the outline turns by more than 60 degrees within the length `bow`, or the mouth goes round the end and takes the stroke away
    if (!bow) return run; const n = F.n, L: Point[] = [], way = (j: number) => { const e = (j + 1) % n; return Math.atan2(F.Y[e] - F.Y[j], F.X[e] - F.X[j]); }; let gone = 0, sum = 0, last: number | null = null, j = dir > 0 ? k : (k - 1 + n) % n;
    for (let g = 0; g < n && gone < run; g++) { const l = F.S[j + 1] - F.S[j]; if (l > 0.02) { const a = way(j); if (last !== null) { let t = a - last; t -= 2 * Math.PI * Math.round(t / (2 * Math.PI)); sum += t; } last = a; L.push([gone, sum]); while (L.length > 1 && gone - L[0][0] > bow) L.shift(); const q = L.find(q => Math.abs(sum - q[1]) > 60 * RAD); if (q) { let f = q[0]; for (const p of L) if (p[0] >= f && Math.abs(sum - p[1]) > 60 * RAD) f = p[0]; return Math.min(run, f); } } gone += l; j = dir > 0 ? (j + 1) % n : (j - 1 + n) % n; }
    return run; };
  const runIn = straight(c.ka, -1, m > 1 ? ((c.sa - prev.sb) % F.len + F.len) % F.len : F.len), runOut = straight(c.kb, 1, m > 1 ? ((next.sa - c.sb) % F.len + F.len) % F.len : F.len);
  const more = (run: number) => 0.2 + T.run * flare * fade((run / Math.min(V, 130) - 1) / 2.2); // a short bar stays straight in its middle
  const off = (x: number, y: number) => (x - c.x) * b[1] - (y - c.y) * b[0];   // signed distance from the axis of the notch
  const side = (k: number, dir: 1 | -1, run: number, half: number): Mouth | null => { // walk from the corner until the outline is `half` away from the axis
    const n = F.n, w = walk(F, k, dir * Math.min(run, 2)), sg = Math.sign(off(w.x, w.y)) || 1; let gone = 0, o0 = sg * off(F.X[k], F.Y[k]);
    for (let guard = 0; guard < n; guard++) {
      const a = dir > 0 ? k : (k - 1 + n) % n, bq = (a + 1) % n, far = dir > 0 ? bq : a, l = F.S[a + 1] - F.S[a], o1 = sg * off(F.X[far], F.Y[far]);
      let f = 1; if (o1 >= half && o1 > o0) f = clamp((half - o0) / (o1 - o0), 0, 1);
      if (gone + l * f >= run) f = l > 0 ? (run - gone) / l : 0;
      if (f < 1 || gone + l >= run) { const g = dir > 0 ? f : 1 - f; return { k: a, f: g, x: F.X[a] + (F.X[bq] - F.X[a]) * g, y: F.Y[a] + (F.Y[bq] - F.Y[a]) * g }; }
      gone += l; o0 = o1; k = far;
    }
    return null;
  };
  for (let attempt = 0; attempt < 8 && depth >= T.least; attempt++, depth *= 0.7) {
    let d = depth, A: Mouth | null = null, B: Mouth | null = null;
    for (let pass = 0; pass < 2; pass++) { // a narrow mouth (a short side): a notch that is less deep
      A = side(c.ka, -1, runIn * more(runIn), open / 2 * d); B = side(c.kb, 1, runOut * more(runOut), open / 2 * d); if (!A || !B) return null;
      const wide = Math.abs(off(A.x, A.y)) + Math.abs(off(B.x, B.y)); if (wide < 0.6 * T.mouth * d) d = wide / (0.6 * T.mouth); else break;
    }
    if (d < T.least || !A || !B) return null;
    const tip: Point = [c.x + b[0] * d, c.y + b[1] * d], wideOf = (x: number, y: number) => Math.atan2(Math.abs((x - tip[0]) * b[1] - (y - tip[1]) * b[0]), -((x - tip[0]) * b[0] + (y - tip[1]) * b[1]));
    // a side may not cut across white where the edge is a curve: seen from the tip, the mouth is the widest point of the edge
    for (let k = (c.ka - 1 + F.n) % F.n, w = wideOf(A.x, A.y), g = 0, e = A.k; k !== e && g < F.n; k = (k - 1 + F.n) % F.n, g++) { const v = wideOf(F.X[k], F.Y[k]); if (v > w + 1e-9) { w = v; A = { k, f: 0, x: F.X[k], y: F.Y[k] }; } }
    for (let k = (c.kb + 1) % F.n, w = wideOf(B.x, B.y), g = 0, e = (B.k + 1) % F.n; k !== e && g < F.n; k = (k + 1) % F.n, g++) { const v = wideOf(F.X[k], F.Y[k]); if (v > w + 1e-9) { w = v; B = { k, f: 0, x: F.X[k], y: F.Y[k] }; } }
    // a short step of the outline just outside the mouth (two strokes that meet a little beside each other, as in x) goes into the mouth
    const nearStep = (M: Mouth, dir: 1 | -1): Mouth => { for (const q of corners(F, 3, 0)) if (q.ka !== c.ka && Math.abs(q.turn) > 12 * RAD) { const far = dir > 0 ? q.kb : q.ka, l = dir > 0 ? ((F.S[far] - (F.S[M.k] + (F.S[M.k + 1] - F.S[M.k]) * M.f)) % F.len + F.len) % F.len : ((F.S[M.k] + (F.S[M.k + 1] - F.S[M.k]) * M.f - F.S[far]) % F.len + F.len) % F.len; if (l > 0.01 && l < Math.min(20, 0.5 * d)) return { k: far, f: 0, x: F.X[far], y: F.Y[far] }; } return M; };
    if (d > 12) for (let i = 0; i < 2; i++) { A = nearStep(A, -1); B = nearStep(B, 1); }
    const ia = F.I[A.k], ta = placeT(F, A.k, A.f), ib = F.I[B.k], tb = placeT(F, B.k, B.f), n = Q.length;
    // the new sides must stay inside the ink: they may not cross the outline, and the tip keeps its distance from all other edges
    const sA = F.S[A.k] + (F.S[A.k + 1] - F.S[A.k]) * A.f, sB = F.S[B.k] + (F.S[B.k + 1] - F.S[B.k]) * B.f;
    const inCut = (j: number, k: number) => { const s = (F.S[k] + F.S[k + 1]) / 2; return j === ci && (sA <= sB ? s >= sA - 0.01 && s <= sB + 0.01 : s >= sA - 0.01 || s <= sB + 0.01); };
    let ok = true;
    for (let j = 0; j < Fs.length && ok; j++) { const H = Fs[j]; for (let k = 0; k < H.n; k++) {
      if (inCut(j, k)) continue; const k1 = (k + 1) % H.n, p0: Point = [H.X[k], H.Y[k]], p1: Point = [H.X[k1], H.Y[k1]];
      if (crosses([A.x, A.y], tip, p0, p1) || crosses(tip, [B.x, B.y], p0, p1) || distSeg(tip[0], tip[1], p0[0], p0[1], p1[0], p1[1]) < T.beside * d) { ok = false; break; }
      if (j === ci && (k === A.k || k === B.k)) continue;   // the two edges of the corner itself
      if (distSeg((A.x + tip[0]) / 2, (A.y + tip[1]) / 2, p0[0], p0[1], p1[0], p1[1]) < 0.4 * d || distSeg((B.x + tip[0]) / 2, (B.y + tip[1]) / 2, p0[0], p0[1], p1[0], p1[1]) < 0.4 * d) { ok = false; break; }   // the sides too keep their distance
    } }
    if (!ok) continue;
    // the outline again: from B round to A, then the two straight sides of the notch
    const out: Piece[] = [];
    if (ia === ib && ta > tb) out.push(cut(cut(Q[ia], ta)[0], tb / ta)[1]);
    else { out.push(cut(Q[ib], tb)[1]); for (let j = (ib + 1) % n; j !== ia; j = (j + 1) % n) out.push(Q[j]); out.push(cut(Q[ia], ta)[0]); }
    const a = out[out.length - 1].at(-1)!, z = out[0][0];
    if (flare > 0.01) { const q = out[out.length - 1], w = out[0], ta = unit(a[0] - q.at(-2)![0], a[1] - q.at(-2)![1]), tz = unit(z[0] - w[1][0], z[1] - w[1][1]), bow = (e: Point, t: Point): Point[] => { const l = hyp(tip[0] - e[0], tip[1] - e[1]), n = unit(tip[0] - e[0], tip[1] - e[1]), m = (u: Point, f: number): Point => [n[0] + (u[0] - n[0]) * f, n[1] + (u[1] - n[1]) * f], h1 = m(t, flare), f = 0.55 * flare, q = l * 0.33, q2 = Math.min(q, 0.7 * d), h2: Point = [n[0] * q * (1 - f) + b[0] * q2 * f, n[1] * q * (1 - f) + b[1] * q2 * f]; /* in a sharp corner the sides are long: they stay on their side of the axis */ return [[e[0] + h1[0] * l * (0.33 + 0.12 * flare), e[1] + h1[1] * l * (0.33 + 0.12 * flare)], [tip[0] - h2[0], tip[1] - h2[1]]]; };
      const [a1, a2] = bow(a, ta), [z1, z2] = bow(z, tz), safe = (e: Point, p: Point, q: Point) => { // the side stays between its stroke and the straight line to the tip
        const l = unit(tip[0] - e[0], tip[1] - e[1]), h = ([x, y]: Point) => (x - e[0]) * l[1] - (y - e[1]) * l[0], k = h([c.x, c.y]), g = Math.sign(k); return [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].every(t => { const w = at([e, p, q, tip], t), v = h(w) * g; return v > -0.5 && v < Math.abs(k) + 0.5 + T.bulge * hyp(tip[0] - e[0], tip[1] - e[1]) && off(...w) * off(...e) >= 0; }); };
      out.push(safe(a, a1, a2) ? [a, a1, a2, tip] : [a, tip], safe(z, z1, z2) ? [tip, z2, z1, z] : [tip, z]); } else out.push([a, tip], [tip, z]);
    return out.filter(S => S.length === 4 || hyp(S[1][0] - S[0][0], S[1][1] - S[0][1]) > 1e-9);
  }
  return null;
}

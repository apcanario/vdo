// One outline without overlaps (own code). Curves are cut at their crossings; a piece stays when it has ink on one side only.
/** The length of (a, b). `Math.hypot` is several times slower. */
export const hyp = (a: number, b: number) => Math.sqrt(a * a + b * b);
import type { Contour, Point, Seg } from './types.ts';

export interface Info { fast?: boolean; tries?: number; bad?: number } // fast: do not count the ink; bad: no outline came out
type Piece = number[]; // a line as 4 numbers, a curve as 8
const at = (s: Piece, t: number): Point => { if (s.length === 4) return [s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t]; const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * s[0] + b * s[2] + c * s[4] + d * s[6], a * s[1] + b * s[3] + c * s[5] + d * s[7]]; };
const der = (s: Piece, t: number): Point => { if (s.length === 4) return [s[2] - s[0], s[3] - s[1]]; const u = 1 - t, a = 3 * u * u, b = 6 * u * t, c = 3 * t * t; return [a * (s[2] - s[0]) + b * (s[4] - s[2]) + c * (s[6] - s[4]), a * (s[3] - s[1]) + b * (s[5] - s[3]) + c * (s[7] - s[5])]; };
function part(s: Piece, t0: number, t1: number): Piece { // the piece of s from t0 to t1
  if (t0 <= 0 && t1 >= 1) return s; if (s.length === 4) return [...at(s, t0), ...at(s, t1)];
  const A = at(s, t0), B = at(s, t1), a = der(s, t0), b = der(s, t1), h = (t1 - t0) / 3; return [A[0], A[1], A[0] + a[0] * h, A[1] + a[1] * h, B[0] - b[0] * h, B[1] - b[1] * h, B[0], B[1]];
}
const NP = 8;
// two edges that lie on each other can confuse the test for ink; then each part moves by a hair and it goes again
export function union(cs: Contour[], info: Info = {}): Contour[] | null {
  if (info.fast) { const r = once(cs, info, 0.3, 5); info.tries = (info.tries ?? 0) + 1; if (r) return r; } // while a finger moves: fewer steps for each curve, and no count of the ink. When no outline comes out, the full way
  const want = ink(cs); let best: Contour[] | null = null, err = 1e9;
  for (const [eps, jit] of [[0.3, 0], [0.1, 0], [0.3, 0.45], [0.12, 0.8], [0.3, 1.1], [0.2, -0.6], [0.3, -1], [0.1, 1.5], [0.3, -1.6]]) {
    const r = once(jit ? cs.map((c, i) => shift(c, jit * Math.cos(i * 2.4 + 0.5), jit * Math.sin(i * 2.4 + 0.5))) : cs, info, eps); info.tries = (info.tries ?? 0) + 1; if (!r) continue;
    const e = Math.abs(ink(r) - want) / (want || 1); if (e < err) { err = e; best = r; } if (e < 0.004) break; // the result must hold as much ink as before
  }
  if (!best) for (const jit of [0, 0.7, -0.9, 1.3]) { // the last way: one part after the other. Only when the ink stays the same
    let acc: Contour[] | null = []; for (const [i, c] of cs.entries()) { const m = jit ? shift(c, jit * Math.cos(i * 2.4 + 0.5), jit * Math.sin(i * 2.4 + 0.5)) : c, two: Contour[] = [...acc, m]; acc = acc.length ? once(two, info, 0.3) ?? once(two, info, 0.1) ?? once([...acc, shift(m, 0.6, -0.5)], info, 0.2) : two; if (!acc) break; }
    if (acc && Math.abs(ink(acc) - want) / (want || 1) < 0.004) { best = acc; break; }
  }
  if (!best) { const less = cs.map(smooth); if (less.some((c, i) => c.segs.length < cs[i].segs.length)) return union(less, info); } // a tiny edge or spike can break the ring: without it the rest goes together
  info.bad = best ? 0 : 1; return best && best.map(c => level(c, cs));
}
// an outline without its shortest straight edges: the thinnest stroke has 10 units
const smooth = (c: Contour): Contour => { let q: Point = [c.x, c.y]; const segs = c.segs.filter((s, i) => { const e = tail(s), keep = s[0] === 'C' || i === c.segs.length - 1 || hyp(e[0] - q[0], e[1] - q[1]) >= 3; if (keep) q = e; return keep; }); return segs.length > 2 ? { ...c, segs } : c; };
// after a move by a hair: level and upright edges go back to the place where they were drawn, and points on one straight line go
function level(c: Contour, cs: Contour[]): Contour {
  const Y = new Set<number>(), X = new Set<number>(); for (const q of cs) { let x = q.x, y = q.y; for (const s of q.segs) { const e = tail(s); if (s[0] === 'L') { if (Math.abs(e[1] - y) < 0.01 && Math.abs(e[0] - x) > 3) Y.add(y); if (Math.abs(e[0] - x) < 0.01 && Math.abs(e[1] - y) > 3) X.add(x); } [x, y] = e; } }
  const near = (v: number, S: Set<number>) => { let b = v, d = 1.9; for (const s of S) if (Math.abs(s - v) < d) { d = Math.abs(s - v); b = s; } return b; };
  const n = c.segs.length, end = c.segs.map(tail), was = c.segs.map(tail);
  for (let i = 0; i < n; i++) { const s = c.segs[i], j = (i + n - 1) % n, a = was[j], b = was[i]; if (s[0] !== 'L') continue; const w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
    if (w > 3 && h < 0.02 + 0.01 * w) { const y = near((a[1] + b[1]) / 2, Y); if (Math.abs(end[j][1] - y) < 2) end[j][1] = y; if (Math.abs(end[i][1] - y) < 2) end[i][1] = y; } else if (h > 3 && w < 0.02 + 0.01 * h) { const x = near((a[0] + b[0]) / 2, X); if (Math.abs(end[j][0] - x) < 2) end[j][0] = x; if (Math.abs(end[i][0] - x) < 2) end[i][0] = x; } }
  const segs = c.segs.map((s, i): Seg => { const j = (i + n - 1) % n, da = [end[j][0] - was[j][0], end[j][1] - was[j][1]], db = [end[i][0] - was[i][0], end[i][1] - was[i][1]]; return s[0] === 'L' ? ['L', ...end[i]] : ['C', s[1] + da[0], s[2] + da[1], s[3] + db[0], s[4] + db[1], ...end[i]]; });
  // the first point must be the end of the last segment
  const last = segs[n - 1]; if (Math.abs(was[n - 1][0] - c.x) + Math.abs(was[n - 1][1] - c.y) > 0.05) return c; let P = tail(last); const out: Seg[] = [];
  for (let i = 0; i < n; i++) { const s = segs[i], e = tail(s), q = segs[(i + 1) % n], f = tail(q); if (s[0] === 'L' && hyp(e[0] - P[0], e[1] - P[1]) < 0.3 && out.length) { continue; }
    if (s[0] === 'L' && q[0] === 'L' && i < n - 1) { const ux = e[0] - P[0], uy = e[1] - P[1], vx = f[0] - e[0], vy = f[1] - e[1], cr = Math.abs(ux * vy - uy * vx) / (hyp(ux, uy) * hyp(vx, vy) || 1); if (cr < 1e-3 && (ux * vx + uy * vy > 0 || hyp(vx, vy) < 3)) continue; }
    out.push(s); P = e; }
  const [x, y] = tail(last); return { x, y, segs: out };
}
function ink(cs: Contour[]) { // length of the ink on 14 level lines
  const E: number[] = []; let y0 = 1e9, y1 = -1e9; const put = (a: number, b: number, c: number, d: number) => { E.push(a, b, c, d); y0 = Math.min(y0, b, d); y1 = Math.max(y1, b, d); };
  for (const c of cs) { let x = c.x, y = c.y; for (const s of c.segs) { if (s[0] === 'L') put(x, y, s[1], s[2]); else { let p = x, q = y; for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t, X = a * x + b * s[1] + d * s[3] + e * s[5], Y = a * y + b * s[2] + d * s[4] + e * s[6]; put(p, q, X, Y); p = X; q = Y; } } [x, y] = tail(s); } }
  let sum = 0; for (let k = 0; k < 14; k++) { const y = y0 + (y1 - y0) * (k + 0.5) / 14 + 0.0137, X: Point[] = []; for (let i = 0; i < E.length; i += 4) if (E[i + 1] > y !== E[i + 3] > y) X.push([E[i] + (y - E[i + 1]) * (E[i + 2] - E[i]) / (E[i + 3] - E[i + 1]), E[i + 3] > E[i + 1] ? 1 : -1]); X.sort((a, b) => a[0] - b[0]); let w = 0, s = 0; for (const [x, d] of X) { if (!w) s = x; w += d; if (!w) sum += x - s; } } return sum;
}
const tail = (s: Seg): Point => s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]];
const shift = (c: Contour, dx: number, dy: number): Contour => ({ x: c.x + dx, y: c.y + dy, segs: c.segs.map(s => s[0] === 'L' ? ['L', s[1] + dx, s[2] + dy] : ['C', s[1] + dx, s[2] + dy, s[3] + dx, s[4] + dy, s[5] + dx, s[6] + dy]) });
type Kept = { i: number; t0: number; t1: number; a: Point; b: Point; m: Point; rev: boolean };
function once(cs: Contour[], info: Info, EPS: number, np = NP): Contour[] | null {
  const S: Piece[] = [], F: Float64Array[] = [], box: number[][] = [];
  for (const c of cs) { let x = c.x, y = c.y; for (const g of c.segs) { const [X, Y] = tail(g); if (Math.abs(X - x) + Math.abs(Y - y) > 0.02) S.push(g[0] === 'L' ? [x, y, X, Y] : [x, y, g[1], g[2], g[3], g[4], X, Y]); x = X; y = Y; } }
  for (const s of S) { const n = s.length === 4 ? 1 : np, f = new Float64Array(2 * n + 2); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i <= n; i++) { let X, Y; if (i === n) { X = s[s.length - 2]; Y = s[s.length - 1]; } else if (!i) { X = s[0]; Y = s[1]; } else { const t = i / n, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t; X = A * s[0] + B * s[2] + C * s[4] + D * s[6]; Y = A * s[1] + B * s[3] + C * s[5] + D * s[7]; } f[2 * i] = X; f[2 * i + 1] = Y; if (X < a) a = X; if (Y < b) b = Y; if (X > c) c = X; if (Y > d) d = Y; } F.push(f); box.push([a, b, c, d]); }
  const cuts = S.map(() => [0, 1]), T = 1e-4;
  const cut = (i: number, t: number) => { if (t > T && t < 1 - T) cuts[i].push(t); };
  for (let i = 0; i < S.length; i++) { const A = box[i]; for (let j = i + 1; j < S.length; j++) {
    const B = box[j]; if (A[0] > B[2] + 0.05 || B[0] > A[2] + 0.05 || A[1] > B[3] + 0.05 || B[1] > A[3] + 0.05) continue;
    const f = F[i], g = F[j], n = f.length / 2 - 1, m = g.length / 2 - 1;
    for (let p = 0; p < n; p++) { const x0 = f[2 * p], y0 = f[2 * p + 1], dx = f[2 * p + 2] - x0, dy = f[2 * p + 3] - y0, lx = Math.min(x0, x0 + dx) - 3, hx = Math.max(x0, x0 + dx) + 3, ly = Math.min(y0, y0 + dy) - 3, hy = Math.max(y0, y0 + dy) + 3;
      for (let q = 0; q < m; q++) { const X0 = g[2 * q], Y0 = g[2 * q + 1], X1 = g[2 * q + 2], Y1 = g[2 * q + 3]; if ((X0 < lx && X1 < lx) || (X0 > hx && X1 > hx) || (Y0 < ly && Y1 < ly) || (Y0 > hy && Y1 > hy)) continue; const ex = X1 - X0, ey = Y1 - Y0, det = dx * ey - dy * ex, L = hyp(dx, dy) * hyp(ex, ey);
        if (Math.abs(det) < 1e-5 * L) { // on one line: cut each at the ends of the other
          if (n === 1 && m === 1 && Math.abs((X0 - x0) * dy - (Y0 - y0) * dx) < 0.03 * hyp(dx, dy)) { const D = dx * dx + dy * dy, E = ex * ex + ey * ey; for (const [x, y] of [[X0, Y0], [X0 + ex, Y0 + ey]]) cut(i, ((x - x0) * dx + (y - y0) * dy) / D); for (const [x, y] of [[x0, y0], [x0 + dx, y0 + dy]]) cut(j, ((x - X0) * ex + (y - Y0) * ey) / E); } continue; }
        let u = ((X0 - x0) * ey - (Y0 - y0) * ex) / det, v = ((X0 - x0) * dy - (Y0 - y0) * dx) / det; const tu = 0.05 / hyp(dx, dy) + (n > 1 ? 0.03 : 0), tv = 0.05 / hyp(ex, ey) + (m > 1 ? 0.03 : 0);
        if (u < -tu || u > 1 + tu || v < -tv || v > 1 + tv) continue;
        let a = (p + u) / n, b = (q + v) / m; if (n > 1 || m > 1) { let ok = false; for (let k = 0; k < 5; k++) { const P = at(S[i], a), Q = at(S[j], b), d = der(S[i], a), e = der(S[j], b), z = d[0] * e[1] - d[1] * e[0], rx = Q[0] - P[0], ry = Q[1] - P[1]; if (Math.abs(rx) + Math.abs(ry) < 1e-6) { ok = true; break; } if (Math.abs(z) < 1e-9) break; a += (rx * e[1] - ry * e[0]) / z; b += (rx * d[1] - ry * d[0]) / z; } if (!ok || a < -1e-3 || a > 1.001 || b < -1e-3 || b > 1.001) continue; }
        cut(i, a); cut(j, b); } }
  } }
  // how often is a point inside
  const wind = (x: number, y: number) => { let w = 0; for (let i = 0; i < F.length; i++) { const b = box[i]; if (y < b[1] || y > b[3] || x > b[2]) continue; const f = F[i]; for (let k = 0; k + 3 < f.length; k += 2) { const y0 = f[k + 1], y1 = f[k + 3]; if (y0 > y === y1 > y) continue; if (f[k] + (y - y0) * (f[k + 2] - f[k]) / (y1 - y0) > x) w += y1 > y0 ? 1 : -1; } } return w; };
  const K: Kept[] = [];
  for (let i = 0; i < S.length; i++) { const c = cuts[i].sort((a, b) => a - b), f = F[i], n = f.length / 2 - 1;
    for (let k = 1; k < c.length; k++) { if (c[k] - c[k - 1] < 1e-7) continue; const P0 = at(S[i], c[k - 1]), P1 = at(S[i], c[k]); if (hyp(P1[0] - P0[0], P1[1] - P0[1]) < 0.02 && c[k] - c[k - 1] < 0.2) continue;
      const t = (c[k - 1] + c[k]) / 2 * n, p = Math.min(n - 1, Math.floor(t)), r = t - p, dx = f[2 * p + 2] - f[2 * p], dy = f[2 * p + 3] - f[2 * p + 1], l = hyp(dx, dy) || 1, x = f[2 * p] + dx * r, y = f[2 * p + 1] + dy * r, ox = -dy / l * EPS, oy = dx / l * EPS, L = wind(x + ox, y + oy) !== 0, R = wind(x - ox, y - oy) !== 0;
      if (L !== R) K.push({ i, t0: c[k - 1], t1: c[k], a: L ? P0 : P1, b: L ? P1 : P0, m: [x, y], rev: !L }); } }
  const E: Kept[] = []; for (const s of K) { let twin = false; for (const q of E) if (Math.abs(q.a[0] - s.a[0]) < 0.1 && Math.abs(q.a[1] - s.a[1]) < 0.1 && Math.abs(q.b[0] - s.b[0]) < 0.1 && Math.abs(q.b[1] - s.b[1]) < 0.1 && hyp(q.m[0] - s.m[0], q.m[1] - s.m[1]) < 0.4) { twin = true; break; } if (!twin) E.push(s); }
  const used = new Uint8Array(E.length), out: Kept[][] = []; let bad = 0;
  for (let i = 0; i < E.length; i++) { if (used[i]) continue; const ring = [E[i]]; used[i] = 1; let closed = false;
    for (let guard = 0; guard < 999; guard++) { const e = ring[ring.length - 1].b, s0 = ring[0].a; let best = -1, bd = 0.8; for (let j = 0; j < E.length; j++) if (!used[j]) { const dx = E[j].a[0] - e[0]; if (dx > bd || dx < -bd) continue; const d = hyp(dx, E[j].a[1] - e[1]); if (d < bd) { bd = d; best = j; } } const dc = hyp(s0[0] - e[0], s0[1] - e[1]); if (dc <= bd && ring.length > 1) { closed = true; break; } if (best < 0) break; used[best] = 1; ring.push(E[best]); }
    if (!closed) { if (ring.length > 1 || hyp(ring[0].a[0] - ring[0].b[0], ring[0].a[1] - ring[0].b[1]) > 0.8) bad++; continue; } out.push(ring); }
  info.bad = bad; if (bad) return null;
  return out.map(ring => { // join what was cut without need, then write the segments
    const R: Kept[] = []; for (const e of ring) { const l = R.at(-1); if (l && l.i === e.i && !l.rev && !e.rev && Math.abs(l.t1 - e.t0) < 1e-6) R[R.length - 1] = { ...l, t1: e.t1, b: e.b }; else R.push({ ...e }); } if (R.length > 1) { const a = R[0], l = R[R.length - 1]; if (a.i === l.i && !a.rev && !l.rev && Math.abs(l.t1 - a.t0) < 1e-6) { a.t0 = l.t0; a.a = l.a; R.pop(); } }
    const segs: Seg[] = [], [x, y] = R[0].a, c: Contour = { x, y, segs }; R.forEach((e, k) => { let p = part(S[e.i], e.t0, e.t1); if (e.rev) p = p.length === 4 ? [p[2], p[3], p[0], p[1]] : [p[6], p[7], p[4], p[5], p[2], p[3], p[0], p[1]]; const end = R[(k + 1) % R.length].a; if (p.length === 4) { const l = segs.at(-1); if (l && l[0] === 'L') { const [px, py] = segs.length > 1 ? tail(segs[segs.length - 2]) : [c.x, c.y]; if (Math.abs((l[1] - px) * (end[1] - py) - (l[2] - py) * (end[0] - px)) < 0.02 * hyp(end[0] - px, end[1] - py)) { l[1] = end[0]; l[2] = end[1]; return; } } segs.push(['L', ...end]); } else segs.push(['C', p[2], p[3], p[4], p[5], ...end]); }); return c; }).filter(c => c.segs.length > 1 && Math.abs(area(c)) > 4);
}
export function area(c: Contour) { let s = 0, x = c.x, y = c.y; for (const g of c.segs) { if (g[0] === 'L') { s += x * g[2] - g[1] * y; x = g[1]; y = g[2]; } else { const q = [x, y, g[1], g[2], g[3], g[4], g[5], g[6]]; let px = x, py = y; for (let i = 1; i <= 12; i++) { const p = at(q, i / 12); s += px * p[1] - p[0] * py; px = p[0]; py = p[1]; } x = px; y = py; } } return s / 2; }

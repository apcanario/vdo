// Tide (SPEC §7 and §11.6, Calm): about 30 wave lines over the whole height and about 70 short glints. Pure: a function of the frame.
// Every mark is born, lives and fades: a line lives 18 to 34 s, a glint 2 to 5 s; at each birth its place and shape come
// from hash(index, generation), so the scene never fills up and never stops. Each line is two slow sine waves of its own;
// its brightness rises and falls over its life (sin of the life's share). The whole set rises by 9 % of the height as
// "size" goes from 0 to 1, the glints with it. Times are f.t × f.speed, so the low setting is half speed.
import { css, lift, hash, life } from './common.js';
export const LINES = 30, POINTS = 40, GLINTS = 70, RISE = 0.09;
const TOP = 0.135, SPAN = 0.83;   // the lines' rest places: from 13.5 % to 96.5 % of the height (room for the rise and the waves)
// one line: its shape for this generation, its brightness now
export function line(f, i) {
  const t = f.t * f.speed, { g, u } = life(t, i, 18, 16, 3), h = k => hash(i, g, k);
  return {
    y0: f.h * (TOP + SPAN * (i + 0.2 + 0.6 * h(4)) / LINES), a: f.h * (0.005 + 0.013 * h(5)),
    k1: 0.6 + 1.4 * h(6), k2: 1.2 + 1.8 * h(7), s1: (h(8) < 0.5 ? -1 : 1) * (0.08 + 0.16 * h(9)), s2: (h(10) < 0.5 ? -1 : 1) * (0.05 + 0.12 * h(11)),
    p: 6.283 * h(12), w: 0.6 + 1.6 * h(13), lift: 0.3 + 0.4 * h(14), c: i, e: Math.sin(Math.PI * u) * (0.35 + 0.65 * h(15)), t,
  };
}
// the y of a line at x (both in pixels)
export function y(f, L, x) {
  const v = 2 * Math.PI * x / f.w;
  return L.y0 - f.size * f.h * RISE + L.a * Math.sin(L.k1 * v + L.s1 * L.t + L.p) + 0.5 * L.a * Math.sin(L.k2 * v + L.s2 * L.t + 2 * L.p);
}
export function lines(f) {
  const out = [];
  for (let i = 0; i < LINES; i++) { const L = line(f, i), p = []; for (let j = 0; j <= POINTS; j++) { const x = f.w * j / POINTS; p.push([x, y(f, L, x)]); } out.push({ ...L, p }); }
  return out;
}
// the glints: short bright dashes on the water, each fading in and out over its life
export function glints(f) {
  const t = f.t * f.speed, out = [];
  for (let k = 0; k < GLINTS; k++) {
    const { g, u } = life(t, k, 2, 3, 21), h = s => hash(k, g, s), a = Math.sin(Math.PI * u);
    out.push({ x: f.w * (-0.05 + 1.05 * h(22)), y: f.h * (TOP + SPAN * h(23)) - f.size * f.h * RISE, l: f.w * (0.025 + 0.07 * h(24)),
      a: a * a * (0.35 + 0.45 * h(25)), c: k });
  }
  return out;
}
export function draw(g, f) {
  const n = f.c.length;
  for (const L of lines(f)) {
    if (L.e <= 0.01) continue;
    g.beginPath(); g.moveTo(L.p[0][0], L.p[0][1]); for (let j = 1; j < L.p.length; j++) g.lineTo(L.p[j][0], L.p[j][1]);
    g.lineWidth = L.w; g.strokeStyle = css(lift(f.c[L.c % n], L.lift), 0.34 * L.e); g.stroke();
  }
  g.lineWidth = 1.6; g.lineCap = 'round';
  for (const q of glints(f)) {
    if (q.a <= 0.01) continue;
    g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + q.l, q.y);
    g.strokeStyle = css(lift(f.c[(q.c + 1) % n], 0.7), q.a); g.stroke();
  }
}

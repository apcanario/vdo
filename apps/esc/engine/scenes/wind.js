// Wind, was Dunes (SPEC §7 and §11.6, Energy): streaks along a wind field. Pure: a function of the frame, no memory.
// The field gives a direction at every place: a slow drift to the right and up, bent by three sine waves of x, y and
// the time, so streaks at one place bend the same way and the whole field sways slowly. Every mark is born, lives and
// fades: streak i lives 5 to 11 s (life() of common.js); at each birth its start comes from hash(index, generation).
// Its path is the field's streamline from that start, STEPS + TRAVEL steps long; over its life the streak, STEPS
// segments, slides TRAVEL steps along that path. Each segment's alpha rises and falls along the streak's length
// (sin), times the life's own rise and fall, so a streak has no hard end and nothing pops. "size" brightens the
// streaks and lengthens their steps a little. Times are f.t × f.speed, so the low setting is half speed.
// Budget (SPEC §11.6): STREAKS × STEPS = 3,840 segments; the seven bokeh discs fit under 4,000 with them.
import { css, lift, hash, life } from './common.js';
export const STREAKS = 240, STEPS = 16, TRAVEL = 14, STEP = 0.0075;
// the field's direction (radians, 0 = right, negative = up) at x, y in pixels and scene time t
export function angle(f, x, y, t) {
  const u = x / f.w, v = y / f.h;
  return -0.45 + 1.05 * Math.sin(2 * Math.PI * (0.55 * u + 0.35 * v) + 0.045 * t)
    + 0.7 * Math.sin(2 * Math.PI * (1.1 * v - 0.45 * u) - 0.031 * t + 1.3) + 0.3 * Math.sin(2 * Math.PI * (1.9 * u + 1.6 * v) + 0.06 * t + 4.1);
}
// streak i now: its points (STEPS + 1), each segment's alpha, its colour slot
export function streak(f, i) {
  const t = f.t * f.speed, { g, u } = life(t, i, 5, 6, 51), h = k => hash(i, g, k);
  const m = Math.max(f.w, f.h), ds = m * STEP * (0.8 + 0.4 * h(52)) * (1 + 0.15 * f.size);
  let x = f.w * (-0.1 + 1.2 * h(53)), y = f.h * (-0.05 + 1.1 * h(54));
  const skip = Math.floor(u * TRAVEL), part = u * TRAVEL - skip, pts = [];
  for (let s = 0; s <= skip + STEPS + 1; s++) {
    if (s >= skip) pts.push([x, y]);
    const a = angle(f, x, y, t); x += ds * Math.cos(a); y += ds * Math.sin(a);
  }
  // slide by the fraction of a step, so the streak moves smoothly between whole steps
  const p = []; for (let j = 0; j <= STEPS; j++) p.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * part, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * part]);
  const e = Math.sin(Math.PI * u), k = e * e * (0.28 + 0.3 * h(55)) * (0.8 + 0.4 * f.size);
  return { p, a: Array.from({ length: STEPS }, (_, j) => k * Math.sin(Math.PI * (j + 0.5) / STEPS)), c: i, w: 0.8 + 0.9 * h(56) };
}
export const streaks = f => Array.from({ length: STREAKS }, (_, i) => streak(f, i));
export function draw(g, f) {
  const n = f.c.length; g.lineCap = 'butt'; // butt: the segments meet end to end, no overlapping caps (no beads)
  for (const s of streaks(f)) {
    if (s.a[STEPS >> 1] <= 0.004) continue;
    g.strokeStyle = css(lift(f.c[s.c % n], 0.55), 1); g.lineWidth = s.w;
    for (let j = 0; j < STEPS; j++) {
      g.globalAlpha = s.a[j]; g.beginPath(); g.moveTo(s.p[j][0], s.p[j][1]); g.lineTo(s.p[j + 1][0], s.p[j + 1][1]); g.stroke();
    }
  }
  g.globalAlpha = 1;
}

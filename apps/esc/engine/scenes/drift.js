// Drift (SPEC §7 and §11.6, Sleep): about 150 stars and five aurora curtains that sway very slowly. Pure: a function
// of the frame, no memory. Every mark is born, lives and fades (life() of common.js): a star lives 20 to 60 s at a place
// from hash(index, generation) and fades in and out over its life; a curtain lives 70 to 130 s, born at a seeded place,
// width and height, and fades in and out over its life. A curtain is a band of light above a wavy lower edge, drawn
// as STRANDS thin columns that share one vertical gradient (bright near the lower edge, gone at the top), each column a
// little brighter or fainter, so the band shows fine vertical strands. Its lower edge and its height sway on slow sine waves (periods of a minute and more).
// The scene dims in two ways, both closed forms of the frame: with the breath ("size" low = dimmer) and over the audio
// clock, from full to DIM over the first SETTLE seconds, so a long Sleep session grows darker. Colours are lifted only a
// little toward white: on Night the curtains stay faint. Motion is f.t × f.speed; the dimming reads the clock itself.
import { css, lift, hash, life } from './common.js';
export const SETTLE = 600, DIM = 0.45, STARS = 150, CURTAINS = 5, STRANDS = 64, EDGE = 24;
// 1 at the start of the clock, down to DIM after SETTLE seconds, eased
export function dim(t) { const k = Math.min(1, Math.max(0, t) / SETTLE); return 1 - (1 - DIM) * k * k * (3 - 2 * k); }
const light = f => dim(f.t) * (0.75 + 0.25 * f.size);
export function stars(f) {
  const t = f.t * f.speed, L = light(f), out = [];
  for (let k = 0; k < STARS; k++) {
    const { g, u } = life(t, k, 20, 40, 71), h = s => hash(k, g, s), e = Math.sin(Math.PI * u);
    out.push({ x: f.w * (0.01 + 0.98 * h(72)), y: f.h * (0.01 + 0.98 * h(73)), r: 0.5 + 0.9 * h(74) ** 3, a: e * (0.25 + 0.5 * h(75)) * L });
  }
  return out;
}
// curtain k now: its lower edge and top as EDGE + 1 points each, its alpha, its colour slot
export function curtain(f, k) {
  const t = f.t * f.speed, { g, u } = life(t, k, 70, 60, 81), h = s => hash(k, g, s), e = Math.sin(Math.PI * u);
  const cx = 0.1 + 0.8 * h(82), wd = 0.45 + 0.45 * h(83), base = 0.4 + 0.3 * h(84), tall = 0.18 + 0.2 * h(85);
  const p1 = 70 + 60 * h(86), p2 = 95 + 70 * h(87), ph = 6.28 * h(88), low = [], top = [];
  for (let j = 0; j <= EDGE; j++) {
    const v = j / EDGE, x = f.w * (cx + wd * (v - 0.5)), taper = Math.sin(Math.PI * v);
    const yb = f.h * (base + 0.05 * Math.sin(2 * Math.PI * (1.3 * v + t / p1) + ph) + 0.02 * Math.sin(2 * Math.PI * (3.1 * v - t / p2) + 2 * ph));
    const H = f.h * tall * taper * (0.65 + 0.35 * Math.sin(2 * Math.PI * (2.2 * v + t / p2) + ph));
    low.push([x, yb]); top.push([x, yb - H]);
  }
  return { low, top, a: e * e * (0.22 + 0.12 * h(89)) * light(f), c: k, ph };
}
export const curtains = f => Array.from({ length: CURTAINS }, (_, k) => curtain(f, k));
export function draw(g, f) {
  const n = f.c.length;
  for (const s of stars(f)) { if (s.a <= 0.01) continue; g.fillStyle = css([235, 240, 255], s.a); g.fillRect(s.x - s.r, s.y - s.r, 2 * s.r, 2 * s.r); }
  // a curtain: STRANDS thin columns side by side, each from its lower edge up to its top. One gradient a curtain, made in
  // a unit column (y from -1 at the top to 0 at the lower edge); each column is drawn under a transform that puts that
  // unit column on its own edge and height, so the light follows the wavy edge. Below the edge it fades within 8 %.
  for (const q of curtains(f)) {
    if (q.a <= 0.004) continue;
    const c = lift(f.c[q.c % n], 0.3), hi = lift(f.c[(q.c + 1) % n], 0.4), gr = g.createLinearGradient(0, -1, 0, 0.08);
    gr.addColorStop(0, css(c, 0)); gr.addColorStop(0.5, css(c, 0.45 * q.a)); gr.addColorStop(0.86, css(hi, q.a)); gr.addColorStop(1, css(hi, 0));
    g.fillStyle = gr;
    const x0 = q.low[0][0], dx = (q.low[EDGE][0] - x0) / STRANDS;
    for (let s = 0; s < STRANDS; s++) {
      const v = (s + 0.5) / STRANDS * EDGE, j = Math.min(EDGE - 1, Math.floor(v)), k = v - j;
      const yb = q.low[j][1] + (q.low[j + 1][1] - q.low[j][1]) * k, H = yb - (q.top[j][1] + (q.top[j + 1][1] - q.top[j][1]) * k);
      if (H < 1) continue;
      g.save(); g.translate(x0 + s * dx, yb); g.scale(1, H);
      g.globalAlpha = 0.6 + 0.4 * Math.sin(17 * s + q.ph) ** 2; g.fillRect(0, -1, dx + 0.3, 1.08); g.restore();
    }
  }
  g.globalAlpha = 1;
}

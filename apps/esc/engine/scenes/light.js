// Light (SPEC §7 and §11.6, Happy): a sun with about 56 slow rays and 8 thin halo rings; below a horizon, about 230
// glints on water. Pure: a function of the frame. The sun sits above the horizon; its radius goes from 9 % to 14 % of the
// shorter side as "size" goes from 0 to 1, and the rays reach further with it. Every mark is born, lives and fades: a ray
// lives 10 to 24 s at an angle drawn from hash(index, generation) and turns very slowly; a halo ring is born at the sun
// and widens to 5 sun radii over 26 s as it fades; a glint lives 1.5 to 4 s at a place on the sun's path across the water.
// The rays share one gradient. Times are f.t × f.speed. The notes are not read here: the bokeh under every scene answers them.
import { css, lift, mix, hash, life } from './common.js';
export const RAYS = 56, HALOS = 8, GLINTS = 230, HORIZON = 0.56, HALO_T = 26;
export function sun(f) {
  const m = Math.min(f.w, f.h);
  return { x: f.w * 0.5, y: f.h * 0.4, r: m * (0.09 + 0.05 * f.size), a: 0.5 + 0.2 * f.size };
}
// rays: angle (rad, 0 = right, upward is negative), half width (rad), length (px) and alpha
export function rays(f) {
  const t = f.t * f.speed, s = sun(f), m = Math.max(f.w, f.h), out = [];
  for (let i = 0; i < RAYS; i++) {
    const { g, u } = life(t, i, 10, 14, 31), h = k => hash(i, g, k), e = Math.sin(Math.PI * u);
    out.push({ th: -Math.PI * (0.02 + 0.96 * h(32)) + (h(33) - 0.5) * 0.06 * u, hw: 0.003 + 0.014 * h(34),
      len: m * (0.35 + 0.45 * h(35)) * (0.85 + 0.25 * f.size), a: e * (0.06 + 0.12 * h(36)) * (0.8 + 0.3 * f.size) });
  }
  return out;
}
// halo rings: radius and alpha; each is born at the sun and widens as it fades
export function halos(f) {
  const t = f.t * f.speed, s = sun(f);
  return Array.from({ length: HALOS }, (_, k) => { const u = (t / HALO_T + k / HALOS) % 1; return { r: s.r * (1.1 + 4 * u), a: 0.2 * Math.sin(Math.PI * u) }; });
}
// glints: x, y, length, alpha of the dashes on the water; denser and shorter near the horizon, wider apart below
export function glints(f) {
  const t = f.t * f.speed, top = f.h * HORIZON, out = [];
  for (let k = 0; k < GLINTS; k++) {
    const { g, u } = life(t, k, 1.5, 2.5, 41), h = s => hash(k, g, s), a = Math.sin(Math.PI * u);
    const d = Math.pow(h(42), 1.4), y = top + 4 + (f.h - top - 8) * d, spread = f.w * (0.04 + 0.22 * d);
    out.push({ x: f.w * 0.5 + spread * (h(43) + h(44) - 1), y, l: f.w * (0.008 + 0.05 * d) * (0.5 + h(45)), a: a * (0.3 + 0.5 * h(46)) });
  }
  return out;
}
export function draw(g, f) {
  const s = sun(f), top = f.h * HORIZON, last = f.c[f.c.length - 1], core = lift(last, 0.8), halo = lift(f.c[1 % f.c.length], 0.55);
  // the sky: clip at the horizon; a wide glow, the rays, the halo rings, the sun
  g.save(); g.beginPath(); g.rect(0, 0, f.w, top); g.clip();
  const R = s.r * 6;
  let gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, R);
  gr.addColorStop(0, css(halo, 0.45 * s.a)); gr.addColorStop(0.4, css(halo, 0.12 * s.a)); gr.addColorStop(1, css(halo, 0));
  g.fillStyle = gr; g.fillRect(s.x - R, s.y - R, 2 * R, 2 * R);
  const L = Math.max(f.w, f.h); gr = g.createRadialGradient(s.x, s.y, s.r * 0.5, s.x, s.y, L * 0.8);
  gr.addColorStop(0, css(lift(last, 0.6), 1)); gr.addColorStop(1, css(lift(last, 0.6), 0));
  g.fillStyle = gr;
  for (const r of rays(f)) {
    if (r.a <= 0.003) continue;
    g.globalAlpha = r.a; g.beginPath(); g.moveTo(s.x, s.y);
    g.lineTo(s.x + r.len * Math.cos(r.th - r.hw), s.y + r.len * Math.sin(r.th - r.hw)); g.lineTo(s.x + r.len * Math.cos(r.th + r.hw), s.y + r.len * Math.sin(r.th + r.hw));
    g.closePath(); g.fill();
  }
  g.globalAlpha = 1; g.lineWidth = 0.8;
  for (const q of halos(f)) { g.beginPath(); g.arc(s.x, s.y, q.r, 0, 2 * Math.PI); g.strokeStyle = css(core, q.a); g.stroke(); }
  gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
  gr.addColorStop(0, css([255, 255, 255], Math.min(1, s.a * 1.6))); gr.addColorStop(0.35, css(core, s.a)); gr.addColorStop(1, css(core, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 2 * Math.PI); g.fill();
  g.restore();
  // the water: a dark wash under the horizon, its line, the glints
  g.fillStyle = css(mix(f.c[0], [0, 0, 0], 0.55), 0.35); g.fillRect(0, top, f.w, f.h - top);
  g.fillStyle = css(core, 0.25); g.fillRect(0, top - 0.5, f.w, 1);
  for (const q of glints(f)) {
    if (q.a <= 0.01) continue;
    g.fillStyle = css(core, q.a); g.fillRect(q.x - q.l / 2, q.y, q.l, 1.6);
  }
}

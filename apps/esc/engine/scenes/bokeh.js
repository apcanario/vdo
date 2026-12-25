// Bokeh (SPEC §8): seven soft discs of light behind the glass, the base layer of every scene. Each drifts slowly to
// and fro (the CSS layer of version 0.10: same places, sizes and periods); one brightens for a moment at each note.
// Pure: a function of the frame. Low motion and prefers-reduced-motion: no drift (f.drift false), the brightening stays.
import { css } from './common.js';
// x, y: place (share of the screen); s: diameter (share of the shorter side); d: seconds one way; dx, dy: drift (share)
export const DISCS = [
  { x: .18, y: .14, s: .46, d: 47, dx: .09, dy: .06 }, { x: .82, y: .24, s: .30, d: 61, dx: -.08, dy: .09 },
  { x: .60, y: .48, s: .58, d: 73, dx: -.10, dy: -.07 }, { x: .10, y: .60, s: .26, d: 53, dx: .12, dy: -.05 },
  { x: .88, y: .72, s: .40, d: 67, dx: -.07, dy: -.08 }, { x: .34, y: .88, s: .34, d: 59, dx: .08, dy: -.06 },
  { x: .48, y: .06, s: .22, d: 43, dx: -.06, dy: .07 },
];
const FLASH = 0.32; // seconds a disc stays brighter after a note
// 0 to 1 to 0 over FLASH seconds: up in the first quarter, down in the rest
export const pulse = age => (age < 0 || age >= FLASH ? 0 : age < FLASH / 4 ? age / (FLASH / 4) : 1 - (age - FLASH / 4) / (FLASH * 3 / 4));
export function discs(f) {
  const m = Math.min(f.w, f.h);
  return DISCS.map((d, i) => {
    const k = f.drift ? (1 - Math.cos(Math.PI * f.t / d.d)) / 2 : 0; // ease in and out, there and back
    let b = 0; for (const n of f.notes) if (n.n !== -2 && (n.n + 1) % 7 === i) b = Math.max(b, pulse(f.t - n.t));
    return { x: (d.x + d.dx * k) * f.w, y: (d.y + d.dy * k) * f.h, r: d.s * m / 2, a: 0.55 + 0.4 * b };
  });
}
export function draw(g, f) {
  for (const d of discs(f)) {
    const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
    gr.addColorStop(0, css([215, 255, 245], 0.2 * d.a)); gr.addColorStop(0.45, css([215, 255, 245], 0.08 * d.a)); gr.addColorStop(0.7, css([215, 255, 245], 0));
    g.fillStyle = gr; g.fillRect(d.x - d.r, d.y - d.r, 2 * d.r, 2 * d.r);
  }
}

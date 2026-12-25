// Ink (SPEC §7 and §11.6, Mystic): five lines. Pure: a function of the frame, no memory.
// Each of the LINES slots holds one line at a time. Every mark is born, lives and fades: a line lives 40 to 56 s
// (life() of common.js), its lives laid end to end, so a new line is born in its slot as the old one ends. For the
// first DRAW (60 %) of its life the pen draws the path from start to end (eased at both ends); it then rests until
// REST, and fades out over the rest of its life. The path is a closed form of (slot, generation) through hash, no
// Math.random: two slow sine pairs in x and y (one to two turns each) plus a faint wobble, loops across most of the screen. Width follows the
// path's speed, like a brush: where the path runs fast between two points the line is wider, where it slows it thins.
// The head glows while it draws. "size" makes every line a little wider and brighter. Times are f.t × f.speed.
import { css, lift, hash, life } from './common.js';
export const LINES = 5, DRAW = 0.6, REST = 0.8, POINTS = 150, WSTEP = 0.35;
// the path of line (slot i, generation g) at s (0 to 1), in pixels
export function point(f, i, g, s) {
  const h = j => hash(i * 7 + 3, g, j), u = 2 * Math.PI * s;
  const a1 = 1 + 0.8 * h(1), a2 = 2.1 + 1.3 * h(2), b1 = 1 + 0.8 * h(3), b2 = 2.3 + 1.2 * h(4);
  const x = 0.5 + 0.33 * Math.sin(a1 * u + 6.28 * h(5)) + 0.08 * Math.sin(a2 * u + 6.28 * h(6)) + 0.003 * Math.sin(11 * u + 6.28 * h(9));
  const y = 0.5 + 0.31 * Math.sin(b1 * u + 6.28 * h(7)) + 0.08 * Math.sin(b2 * u + 6.28 * h(8)) + 0.003 * Math.sin(13 * u + 6.28 * h(10));
  return [f.w * x, f.h * y];
}
const ease = x => x * x * (3 - 2 * x);
// line i now: its generation, the drawn share of the path (0 to 1), its alpha (1 while it draws and rests, then fading)
export function stroke(f, i) {
  const { g, u } = life(f.t * f.speed, i, 40, 16, 61);
  return { i, g, u, drawn: ease(Math.min(1, u / DRAW)), a: u < REST ? 1 : 1 - ease((u - REST) / (1 - REST)) };
}
export const strokes = f => Array.from({ length: LINES }, (_, i) => stroke(f, i));
// the drawn part of line i as segments: two points, a width and an alpha
export function segments(f, i) {
  const s = stroke(f, i), end = s.drawn * POINTS, n = Math.ceil(end), out = [];
  if (s.a <= 0 || end <= 0) return out;
  const wide = 1 + 0.35 * f.size, bright = 0.4 + 0.2 * f.size, step = [];
  let p = point(f, i, s.g, 0), mean = 0;
  for (let j = 1, a = p; j <= POINTS; j++) { const b = point(f, i, s.g, j / POINTS); step.push(Math.hypot(b[0] - a[0], b[1] - a[1])); mean += step[j - 1] / POINTS; a = b; }
  for (let j = 1; j <= n; j++) {
    const q = point(f, i, s.g, Math.min(j, end) / POINTS);
    const speed = Math.min(1.6, step[j - 1] / mean) / 1.6; // the path's speed here against its mean, from the whole step (a growing last segment keeps its width)
    out.push({ p, q, w: (0.5 + 2.6 * speed) * wide, a: bright * s.a });
    p = q;
  }
  return out;
}
// the heads of the lines that are drawing now
export function tips(f) {
  const out = [];
  for (const s of strokes(f)) {
    if (s.drawn <= 0 || s.drawn >= 1) continue;
    const [x, y] = point(f, s.i, s.g, s.drawn), e = Math.min(1, s.u / 0.05, (DRAW - s.u) / 0.05);
    out.push({ x, y, r: 9 + 4 * f.size, a: 0.6 * Math.max(0, e), c: s.i });
  }
  return out;
}
export function draw(g, f) {
  const n = f.c.length;
  // runs of segments of nearly the same width are one path, so the see-through line has no beads at its joins;
  // a new run starts where the width has moved by WSTEP px
  g.lineCap = 'butt'; g.lineJoin = 'round';
  for (let i = 0; i < LINES; i++) {
    const sg = segments(f, i); if (!sg.length) continue;
    g.strokeStyle = css(lift(f.c[(i + 1) % n], 0.6), 1); g.globalAlpha = sg[0].a;
    for (let j = 0; j < sg.length;) {
      const w = sg[j].w; g.lineWidth = w; g.beginPath(); g.moveTo(sg[j].p[0], sg[j].p[1]);
      while (j < sg.length && Math.abs(sg[j].w - w) < WSTEP) { g.lineTo(sg[j].q[0], sg[j].q[1]); j++; }
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  for (const t of tips(f)) {
    const c = lift(f.c[(t.c + 1) % n], 0.8), gr = g.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.r);
    gr.addColorStop(0, css([255, 255, 255], t.a)); gr.addColorStop(0.3, css(c, 0.5 * t.a)); gr.addColorStop(1, css(c, 0));
    g.fillStyle = gr; g.fillRect(t.x - t.r, t.y - t.r, 2 * t.r, 2 * t.r);
  }
}

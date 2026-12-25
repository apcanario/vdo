// Rings, was Ripples (SPEC §7 and §11.6, Relax): each note is a set of 4 to 7 rings that spread and fade, with a bright
// core at birth. Pure: a function of the frame. A set lands at a place drawn from its note's index and start time
// (hash, no Math.random). Its rings leave the centre one after another, GAP apart, spread at 6 % of the shorter side a
// second (ding 1.3 ×, tap 0.6 ×; times f.speed) and fade over LIFE seconds; the core shines for CORE seconds.
// Seeded drops: a drop slot opens every DROP seconds of the clock; a drop is born in it when fewer than KEEP note sets
// are alive at that moment, so with few notes at least KEEP sets stay alive. A drop is a set like a note's, a little
// fainter. Rings are ellipses, flattened as on water seen at a slant. "size" brightens every ring a little.
import { css, lift, hash } from './common.js';
export const LIFE = 7, SPREAD = 0.06, GAP = 0.024, FLAT = 0.55, CORE = 1.6, KEEP = 6, DROP = LIFE / 8;
// the sets alive now: from the notes, then the drops
export function sets(f) {
  const out = [], alive = t => f.notes.filter(n => t >= n.t && t - n.t < (n.n === -2 ? LIFE / 2 : LIFE)).length;
  for (const n of f.notes) {
    const age = f.t - n.t, life = n.n === -2 ? LIFE / 2 : LIFE; if (age < 0 || age >= life) continue;
    out.push({ x: 0.1 + 0.8 * hash(n.n, n.t, 1), y: 0.12 + 0.76 * hash(n.n, n.t, 2), age, life, k: 4 + Math.floor(4 * hash(n.n, n.t, 3)),
      v: n.n === -1 ? 1.3 : n.n === -2 ? 0.6 : 1, a: Math.min(1, n.v), c: n.n, drop: false });
  }
  for (let s = Math.floor(f.t / DROP); s > (f.t - LIFE) / DROP; s--) {
    const t0 = s * DROP; if (t0 < 0 || alive(t0) >= KEEP) continue;
    out.push({ x: 0.08 + 0.84 * hash(s, 0, 4), y: 0.1 + 0.8 * hash(s, 0, 5), age: f.t - t0, life: LIFE, k: 4 + Math.floor(4 * hash(s, 0, 6)),
      v: 0.7 + 0.5 * hash(s, 0, 7), a: 0.55, c: s, drop: true });
  }
  return out.map(q => ({ ...q, x: q.x * f.w, y: q.y * f.h }));
}
// the rings of the sets: centre, radius, alpha, colour slot
export function rings(f) {
  const m = Math.min(f.w, f.h), n = f.c.length, out = [];
  for (const q of sets(f)) {
    const fade = 1 - q.age / q.life, lead = m * (0.012 + SPREAD * q.v * q.age * f.speed);
    for (let j = 0; j < q.k; j++) {
      const r = lead - j * m * GAP; if (r <= 0) break;
      out.push({ x: q.x, y: q.y, r, a: 0.5 * q.a * fade * fade * (1 - 0.1 * j) * (0.8 + 0.25 * f.size), c: ((q.c % n) + n) % n });
    }
  }
  return out;
}
// the bright cores of the sets born in the last CORE seconds
export const cores = f => sets(f).filter(q => q.age < CORE).map(q => ({ x: q.x, y: q.y, r: Math.min(f.w, f.h) * 0.05 * q.v, a: q.a * (1 - q.age / CORE) ** 2 }));
export function draw(g, f) {
  g.lineWidth = 1.3;
  for (const r of rings(f)) {
    g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * FLAT, 0, 0, 2 * Math.PI);
    g.strokeStyle = css(lift(f.c[r.c], 0.55), r.a); g.stroke();
  }
  for (const k of cores(f)) {
    const gr = g.createRadialGradient(k.x, k.y, 0, k.x, k.y, k.r);
    gr.addColorStop(0, css([255, 255, 255], 0.95 * k.a)); gr.addColorStop(0.25, css(lift(f.c[0], 0.7), 0.5 * k.a)); gr.addColorStop(1, css(f.c[0], 0));
    g.fillStyle = gr; g.fillRect(k.x - k.r, k.y - k.r, 2 * k.r, 2 * k.r);
  }
}

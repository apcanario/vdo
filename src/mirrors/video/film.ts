// One frame of the film: the parts of the poster in their places. No clock and no chance in here.
import type { Fill, Part, Parts, Shape, Trim } from '../../contract.ts';
import { poses, type Cast, type Moment, type Pose } from './ways.ts';
import type { Work } from './types.ts';

type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const LEN = [3, 3, 7, 1], paths = new WeakMap<Shape | Trim, Path2D>(), inks = new WeakMap<object, CanvasGradient>();
function path(s: Shape | Trim): Path2D { let p = paths.get(s); if (p) return p; const d = s.d; p = new Path2D(); for (let i = 0; i < d.length; i += LEN[d[i]]) d[i] === 0 ? p.moveTo(d[i + 1], d[i + 2]) : d[i] === 1 ? p.lineTo(d[i + 1], d[i + 2]) : d[i] === 2 ? p.bezierCurveTo(d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5], d[i + 6]) : p.closePath(); paths.set(s, p); return p; }
function ink(g: G, f: Fill): string | CanvasGradient { if (typeof f === 'string') return f; let r = inks.get(f); if (r) return r; const k = f.k; r = k.length === 6 ? g.createRadialGradient(k[0], k[1], k[2], k[3], k[4], k[5]) : g.createLinearGradient(k[0], k[1], k[2], k[3]); for (const [t, c] of f.stops) r.addColorStop(t, c); inks.set(f, r); return r; }
const box = (g: G, x: number, y: number, w: number, h: number) => { g.beginPath(); g.rect(x, y, w, h); g.clip(); };

function body(g: G, p: Part) {
  if (p.picture) { g.drawImage(p.picture, p.box.x, p.box.y, p.box.w, p.box.h); return; }
  for (const s of p.shapes!) {
    const cut = s.clip.length > 0; if (cut) { g.save(); for (const c of s.clip) g.clip(path(c), c.odd ? 'evenodd' : 'nonzero'); } g.globalAlpha = s.a;
    if (s.fill !== undefined) { g.fillStyle = ink(g, s.fill); g.fill(path(s), s.odd ? 'evenodd' : 'nonzero'); } else { g.strokeStyle = ink(g, s.line!); g.lineWidth = s.w!; g.lineCap = s.cap!; g.lineJoin = s.join!; g.miterLimit = s.miter!; g.setLineDash(s.dash ?? []); g.stroke(path(s)); } if (cut) g.restore();
  }
  g.globalAlpha = 1;
}
function place(g: G, p: Part, o: Pose) {
  g.translate(o.ax + o.x, o.ay + o.y); if (o.r) g.rotate(o.r); if (o.sx !== 1 || o.sy !== 1) { if (p.turn) g.rotate(p.turn); g.scale(o.sx, o.sy); if (p.turn) g.rotate(-p.turn); } g.translate(-o.ax, -o.ay);
}
/** Draws on a canvas of w px width. `rest`: the poster as it is. */
export function frame(g: G, w: number, h: number, c: Cast, work: Work, t: Moment | null) {
  const k = w / c.of.w, l = t ? poses(c, work, t) : []; g.save(); g.imageSmoothingQuality = 'high'; g.fillStyle = c.of.ground; g.fillRect(0, 0, w, h); g.scale(k, h / c.of.h); let held: Trim[] | null = null;
  const same = (a: Trim[], b: Trim[]) => a === b || (a.length === b.length && a.every((x, i) => x.d.length === b[i].d.length && x.d.every((y, j) => y === b[i].d[j])));
  c.l.forEach((a, i) => {
    const p = a.p, o = l[i], want = o?.whole || o?.bands ? null : p.hold ?? null;
    // parts with the same window are drawn behind it together: a cut costs more than a shape
    if (held && !(want && same(want, held))) { g.restore(); held = null; } if (want && !held) { g.save(); for (const q of want) g.clip(path(q), q.odd ? 'evenodd' : 'nonzero'); held = want; }
    if (!o) { body(g, p); return; } if (Math.abs(o.sx) < .004 || Math.abs(o.sy) < .004) return; g.save();
    if (o.frame) { g.translate(p.mid[0], p.mid[1]); g.rotate(p.turn); box(g, -o.frame[0], -o.frame[1], 2 * o.frame[0], 2 * o.frame[1]); g.rotate(-p.turn); g.translate(-p.mid[0], -p.mid[1]); }
    if (o.whole) { place(g, p, o); for (const q of p.hold!) g.clip(path(q), q.odd ? 'evenodd' : 'nonzero'); body(g, p); } else if (o.bands) bands(g, p, o.bands, c.of, k); else { place(g, p, o); body(g, p); } g.restore();
  });
  if (held) g.restore(); g.restore();
}
function bands(g: G, p: Part, b: NonNullable<Pose['bands']>, of: Parts, k: number) {
  const X = of.w / 2, Y = of.h / 2, c = Math.cos(b.turn), s = Math.sin(b.turn), far = Math.hypot(of.w, of.h), y = [[p.box.x, p.box.y], [p.box.x + p.box.w, p.box.y], [p.box.x, p.box.y + p.box.h], [p.box.x + p.box.w, p.box.y + p.box.h]].map(([u, v]) => -(u - X) * s + (v - Y) * c), lo = Math.min(...y), hi = Math.max(...y), snap = (v: number) => Math.round((v + Y) * k) / k - Y;
  for (const [from, to, d] of b.l) { if (to <= lo || from >= hi) continue; g.save(); g.translate(X, Y); g.rotate(b.turn); box(g, -far * 1.5, snap(from), far * 3, snap(to) - snap(from)); g.translate(d, 0); g.rotate(-b.turn); g.translate(-X, -Y); for (const q of p.hold ?? []) g.clip(path(q), q.odd ? 'evenodd' : 'nonzero'); body(g, p); g.restore(); }
}

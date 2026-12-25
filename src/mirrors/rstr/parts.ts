// A poster as its parts: every shape, plane, letter and line of small text by itself, with its place. The engine draws the poster as it always
// does, but on a pen that writes down what it is told; so nothing of the engine is changed, and a new graphic of it comes in by itself.
// A shape stays a path and is sharp at every size. A letter becomes a small picture, so who moves the parts needs no font.
import * as R from '#rstr';
import type { Fill, Part, Parts, Shape, Trim } from '../../contract.ts';

type M = [number, number, number, number, number, number];
interface Box { x: number; y: number; w: number; h: number }
const mul = (m: M, a: number, b: number, c: number, d: number, e: number, f: number): M => [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
const grow = (m: M) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
/** How many parts one graphic may have: more than that, and neighbours go together. */
const PLATES = ['card', 'pill', 'winbar', 'winbox', 'cell'], MOST = 44, /** px of all pictures together. */ ROOM = 9e6;

// a path is a row of numbers: 0 x y goes there, 1 x y is a line, 2 and six numbers a curve, 3 closes
const LEN = [3, 3, 7, 1];
export function boxOf(d: ArrayLike<number>): Box {
  let x = Infinity, y = Infinity, X = -Infinity, Y = -Infinity;
  for (let i = 0; i < d.length; i += LEN[d[i]]) for (let k = 1; k < LEN[d[i]]; k += 2) { x = Math.min(x, d[i + k]); X = Math.max(X, d[i + k]); y = Math.min(y, d[i + k + 1]); Y = Math.max(Y, d[i + k + 1]); }
  return x > X ? { x: 0, y: 0, w: 0, h: 0 } : { x, y, w: X - x, h: Y - y };
}
class Ramp { k: number[]; stops: [number, string][] = []; constructor(...k: number[]) { this.k = k; } addColorStop(t: number, c: string) { this.stops.push([t, c]); } }

interface Set2 { m: M; clip: Trim[]; fillStyle: string | Ramp; strokeStyle: string | Ramp; lineWidth: number; lineCap: CanvasLineCap; lineJoin: CanvasLineJoin; miterLimit: number; globalAlpha: number; dash: number[] }
const fresh = (): Set2 => ({ m: [1, 0, 0, 1, 0, 0], clip: [], fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, globalAlpha: 1, dash: [] });
class NoShape extends Error {}
/** The pen. What it cannot write down as a shape (letters, pixels, a blend) throws, and that item becomes a picture. */
class Pen {
  canvas: { width: number; height: number }; shapes: Shape[] = []; s = fresh(); was: Set2[] = []; d: number[] = []; x = 0; y = 0; x0 = 0; y0 = 0;
  constructor(width: number, height: number) { this.canvas = { width, height }; for (const k of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'globalAlpha'] as const) Object.defineProperty(this, k, { get: () => this.s[k], set: v => { (this.s as unknown as Record<string, unknown>)[k] = v; } }); }
  set globalCompositeOperation(v: string) { if (v !== 'source-over') throw new NoShape(v); } get globalCompositeOperation() { return 'source-over'; }
  set filter(v: string) { if (v !== 'none') throw new NoShape(v); } set shadowBlur(v: number) { if (v) throw new NoShape('shadow'); }
  save() { this.was.push({ ...this.s, m: [...this.s.m], clip: [...this.s.clip], dash: [...this.s.dash] }); } restore() { this.s = this.was.pop() ?? this.s; }
  getTransform() { const [a, b, c, d, e, f] = this.s.m; return { a, b, c, d, e, f }; }
  setTransform(a: number | DOMMatrix, b = 0, c = 0, d = 0, e = 0, f = 0) { this.s.m = typeof a === 'number' ? [a, b, c, d, e, f] : [a.a, a.b, a.c, a.d, a.e, a.f]; } resetTransform() { this.s.m = fresh().m; }
  transform(a: number, b: number, c: number, d: number, e: number, f: number) { this.s.m = mul(this.s.m, a, b, c, d, e, f); }
  translate(x: number, y: number) { this.transform(1, 0, 0, 1, x, y); } scale(x: number, y: number) { this.transform(x, 0, 0, y, 0, 0); } rotate(r: number) { this.transform(Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0); }
  setLineDash(l: number[]) { this.s.dash = [...l]; } getLineDash() { return this.s.dash; } set lineDashOffset(_: number) { /* where a dash begins is not seen */ }
  createLinearGradient(...k: number[]) { return new Ramp(...k); } createRadialGradient(...k: number[]) { return new Ramp(...k); }
  private at(x: number, y: number): [number, number] { const m = this.s.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  beginPath() { this.d = []; }
  moveTo(x: number, y: number) { this.d.push(0, ...this.at(x, y)); this.x = this.x0 = x; this.y = this.y0 = y; }
  lineTo(x: number, y: number) { if (!this.d.length) return this.moveTo(x, y); this.d.push(1, ...this.at(x, y)); this.x = x; this.y = y; }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { if (!this.d.length) this.moveTo(a, b); this.d.push(2, ...this.at(a, b), ...this.at(c, d), ...this.at(x, y)); this.x = x; this.y = y; }
  quadraticCurveTo(a: number, b: number, x: number, y: number) { const { x: p, y: q } = this; this.bezierCurveTo(p + (a - p) * 2 / 3, q + (b - q) * 2 / 3, x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, x, y); }
  closePath() { if (this.d.length) { this.d.push(3); this.x = this.x0; this.y = this.y0; } }
  rect(x: number, y: number, w: number, h: number) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  arc(x: number, y: number, r: number, a: number, b: number, back = false) { this.ellipse(x, y, r, r, 0, a, b, back); }
  ellipse(x: number, y: number, rx: number, ry: number, turn: number, a: number, b: number, back = false) {
    const T = Math.PI * 2; let go = b - a; if (back ? go <= -T : go >= T) go = back ? -T : T; else { go %= T; if (back ? go > 0 : go < 0) go += back ? -T : T; }
    const n = Math.max(1, Math.ceil(Math.abs(go) / (Math.PI / 2) - 1e-9)), step = go / n, k = 4 / 3 * Math.tan(step / 4), c = Math.cos(turn), s = Math.sin(turn), p = (u: number, v: number): [number, number] => [x + u * rx * c - v * ry * s, y + u * rx * s + v * ry * c];
    const from = p(Math.cos(a), Math.sin(a)); this.d.length ? this.lineTo(...from) : this.moveTo(...from);
    for (let i = 0; i < n; i++) { const u = a + i * step, v = u + step; this.bezierCurveTo(...p(Math.cos(u) - k * Math.sin(u), Math.sin(u) + k * Math.cos(u)), ...p(Math.cos(v) + k * Math.sin(v), Math.sin(v) - k * Math.cos(v)), ...p(Math.cos(v), Math.sin(v))); }
  }
  clip(a?: string) { this.s.clip = [...this.s.clip, { d: [...this.d], odd: a === 'evenodd' }]; }
  private paint(p: string | Ramp): Fill { if (typeof p === 'string') return p; const q = p.k, r = q.length === 6, m = grow(this.s.m); return { k: r ? [...this.at(q[0], q[1]), q[2] * m, ...this.at(q[3], q[4]), q[5] * m] : [...this.at(q[0], q[1]), ...this.at(q[2], q[3])], stops: p.stops }; }
  private put(d: number[], line: boolean, odd = false) {
    const s = this.s; if (!d.length || s.globalAlpha <= 0) return; const z = grow(s.m);
    this.shapes.push({ d: [...d], a: s.globalAlpha, clip: s.clip, ...(line ? { line: this.paint(s.strokeStyle), w: s.lineWidth * z, cap: s.lineCap, join: s.lineJoin, miter: s.miterLimit, ...(s.dash.length ? { dash: s.dash.map(x => x * z) } : {}) } : { fill: this.paint(s.fillStyle), odd }) });
  }
  fill(a?: string) { this.put(this.d, false, a === 'evenodd'); } stroke() { this.put(this.d, true); }
  private box(x: number, y: number, w: number, h: number, line: boolean) { const d = this.d; this.d = []; this.rect(x, y, w, h); this.put(this.d, line); this.d = d; }
  fillRect(x: number, y: number, w: number, h: number) { this.box(x, y, w, h, false); } strokeRect(x: number, y: number, w: number, h: number) { this.box(x, y, w, h, true); }
  fillText(t: string) { if (t.trim()) throw new NoShape('text'); } strokeText(t: string) { this.fillText(t); }
  drawImage() { throw new NoShape('picture'); } getImageData() { throw new NoShape('pixels'); } putImageData() { throw new NoShape('pixels'); } createPattern() { throw new NoShape('pattern'); } clearRect() { throw new NoShape('clear'); }
}

/** One stroke of the pen that made many separate shapes (a field of dots) is those shapes; where one lies in another (a hole) it stays whole. */
function apart(s: Shape): Shape[] {
  const l: number[][] = []; for (let i = 0; i < s.d.length; i += LEN[s.d[i]]) { if (s.d[i] === 0 || !l.length) l.push([]); l.at(-1)!.push(...s.d.slice(i, i + LEN[s.d[i]])); }
  const q = l.filter(d => d.length > 3); if (q.length < 2 || q.length > 900) return [s];
  if (s.fill !== undefined) { if (s.odd || s.a < 1) return [s]; const b = q.map(boxOf); if (q.length < 400 && b.some((a, i) => b.some((c, k) => k !== i && a.x >= c.x && a.y >= c.y && a.x + a.w <= c.x + c.w && a.y + a.h <= c.y + c.h))) return [s]; }
  return q.map(d => ({ ...s, d }));
}
const around = (l: Box[]): Box => { const x = Math.min(...l.map(b => b.x)), y = Math.min(...l.map(b => b.y)); return { x, y, w: Math.max(...l.map(b => b.x + b.w)) - x, h: Math.max(...l.map(b => b.y + b.h)) - y }; };
const meet = (a: Box, b: Box): Box => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y }; };
const outer = (s: Shape): Box => { const b = boxOf(s.d), p = (s.w ?? 0) / 2; return { x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p }; };

const canvas = (w: number, h: number) => { const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }); return { c, g: c.getContext('2d') as OffscreenCanvasRenderingContext2D }; };
const shot = (c: OffscreenCanvas | HTMLCanvasElement): ImageBitmap | HTMLCanvasElement => 'transferToImageBitmap' in c ? c.transferToImageBitmap() : c;
/** Shapes on a pen, in the measure of the poster. */
export function lay(g: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D, shapes: Shape[], hold: Trim[] = []) {
  const path = (d: ArrayLike<number>) => { const p = new Path2D(); for (let i = 0; i < d.length; i += LEN[d[i]]) d[i] === 0 ? p.moveTo(d[i + 1], d[i + 2]) : d[i] === 1 ? p.lineTo(d[i + 1], d[i + 2]) : d[i] === 2 ? p.bezierCurveTo(d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5], d[i + 6]) : p.closePath(); return p; };
  const ink = (f: Fill) => { if (typeof f === 'string') return f; const k = f.k, r = k.length === 6 ? g.createRadialGradient(k[0], k[1], k[2], k[3], k[4], k[5]) : g.createLinearGradient(k[0], k[1], k[2], k[3]); for (const [t, c] of f.stops) r.addColorStop(t, c); return r; };
  for (const s of shapes) { g.save(); for (const c of [...hold, ...s.clip]) g.clip(path(c.d), c.odd ? 'evenodd' : 'nonzero'); g.globalAlpha = s.a; if (s.fill !== undefined) { g.fillStyle = ink(s.fill); g.fill(path(s.d), s.odd ? 'evenodd' : 'nonzero'); } else { g.strokeStyle = ink(s.line!); g.lineWidth = s.w!; g.lineCap = s.cap!; g.lineJoin = s.join!; g.miterLimit = s.miter!; g.setLineDash(s.dash ?? []); g.stroke(path(s.d)); } g.restore(); }
}

/** The parts of a scene, from the back to the front. */
export function parts(sc: R.Scene, words: string[]): Omit<Parts, 'from' | 'name' | 'work'> {
  const W = sc.w, H = sc.h, out: Part[] = [], whole = (it: R.Item) => ({ ...sc, items: [it] });
  let room = ROOM;
  const cut = (b: Box): Box => { const x = Math.max(-W * .25, Math.floor(b.x)), y = Math.max(-H * .25, Math.floor(b.y)); return { x, y, w: Math.max(1, Math.min(W * 1.25, Math.ceil(b.x + b.w)) - x), h: Math.max(1, Math.min(H * 1.25, Math.ceil(b.y + b.h)) - y) }; };
  const picture = (b: Box, draw: (g: OffscreenCanvasRenderingContext2D) => void) => { const { c, g } = canvas(b.w, b.h); g.translate(-b.x, -b.y); draw(g); room -= b.w * b.h; return shot(c); };
  /** The engine sets the transform by itself, so its item is drawn whole and the piece is cut out. */
  const sheet = canvas(W, H), engine = (it: R.Item, b: Box) => { const { c, g } = sheet; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); R.paint(g, whole(it), null, { noGround: true }); const q: Box = { x: Math.max(0, b.x), y: Math.max(0, b.y), w: 0, h: 0 }; q.w = Math.max(1, Math.min(W, b.x + b.w) - q.x); q.h = Math.max(1, Math.min(H, b.y + b.h) - q.y); return { b: q, p: picture(q, g2 => g2.drawImage(c, 0, 0)) }; };
  const add = (p: Omit<Part, 'id'>) => { if (p.box.w > 0 && p.box.h > 0 && p.box.x < W && p.box.y < H && p.box.x + p.box.w > 0 && p.box.y + p.box.h > 0) out.push({ id: out.length, ...p }); };
  const pen = canvas(8, 8).g as OffscreenCanvasRenderingContext2D & { letterSpacing: string };
  sc.items.forEach((it, item) => {
    if (it.pass) return; // a layer over all of it, like a finish: it does not belong to a part
    if (it.kind === 'text') {
      const quad = it.quad as [number, number][], b = around(quad.map(([x, y]) => ({ x, y, w: 0, h: 0 }))), turn = it.xf?.rot ?? 0, title = it.slot === 'title' && !it.vertical, font = `${it.font.italic ? 'italic ' : ''}${it.font.weight} ${it.size}px "${it.font.family}"${it.font.alt ? `, "${it.font.alt}"` : ''}`; let n = 0;
      for (const r of it.runs as { s: string; x: number; y: number; sx?: number; sy?: number }[]) {
        pen.font = font; pen.letterSpacing = `${it.tracking}px`; const chars = title ? [...r.s] : [r.s], sx = r.sx ?? 1, sy = r.sy ?? 1;
        chars.forEach((s, i) => {
          if (!s.trim()) return; const from = title ? pen.measureText(chars.slice(0, i + 1).join('')).width - pen.measureText(s).width : 0, mt = pen.measureText(s), pad = 3 + (it.stroke?.width ?? 0) * 1.6, e = [{ dx: 0, dy: 0 }, ...(it.echoes ?? [])] as { dx: number; dy: number }[];
          const x = r.x + from * sx, near = around(e.map(q => ({ x: x - mt.actualBoundingBoxLeft * sx - pad + q.dx, y: r.y - mt.actualBoundingBoxAscent * sy - pad + q.dy, w: (mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight) * sx + 2 * pad, h: (mt.actualBoundingBoxAscent + mt.actualBoundingBoxDescent) * sy + 2 * pad })));
          const c = Math.cos(turn), q = Math.sin(turn), at = (px: number, py: number): Box => ({ x: (it.xf?.x ?? 0) + px * c - py * q, y: (it.xf?.y ?? 0) + px * q + py * c, w: 0, h: 0 }), world = cut(around([at(near.x, near.y), at(near.x + near.w, near.y), at(near.x, near.y + near.h), at(near.x + near.w, near.y + near.h)]));
          const one = engine({ ...it, ...(it.lineFill === 'split' && it.clip ? { clip: { ...it.clip, y: it.clip.y - 1, h: it.clip.h + 2 } } : {}), runs: [{ ...r, s, x }] }, world), mid = at(near.x + near.w / 2, near.y + near.h / 2);
          add({ kind: title ? 'title' : 'small', item, n: n++, box: one.b, mid: [mid.x, mid.y], turn, own: [near.w, near.h], picture: one.p, line: around([b]) });
        });
      }
      return;
    }
    let shapes: Shape[] | null = null; const p = new Pen(W, H); try { R.paint(p, whole(it), null, { noGround: true, noLayer: true }); shapes = p.shapes; } catch (e) { if (!(e instanceof NoShape)) throw e; }
    const kind = (b: Box, plain: boolean): Part['kind'] => it.kind === 'rect' && (it.plate === true || PLATES.includes(it.part)) ? 'plate' : b.w >= W * .97 && b.h >= H * .97 && plain ? 'ground' : plain && (b.w * b.h > W * H * .07 || it.name === 'photo') ? 'plane' : 'shape';
    if (!shapes) { const e = engine(it, cut(around((it.quad as [number, number][]).map(([x, y]) => ({ x, y, w: 0, h: 0 }))))); add({ kind: kind(e.b, it.name === 'photo'), item, n: 0, box: e.b, mid: [e.b.x + e.b.w / 2, e.b.y + e.b.h / 2], turn: 0, picture: e.p }); return; }
    // the page is no window: what is cut by it alone is free
    const free = (t: Trim) => { const b = boxOf(t.d); return !(t.d.length === 13 && !t.odd && b.x <= 1 && b.y <= 1 && b.x + b.w >= W - 1 && b.y + b.h >= H - 1); };
    const same = (a: Trim, b: Trim) => a.odd === b.odd && a.d.length === b.d.length && a.d.every((x, i) => Math.abs(x - b.d[i]) < .01), all = shapes.map(s => ({ ...s, clip: s.clip.filter(free).filter((c, i, q) => !i || !same(c, q[i - 1])) })); if (!all.length) return;
    // the cut that all of them share is a window that stays. Where shapes also cut each other, they are one part and move together
    let hold = all[0].clip; for (const s of all) { let i = 0; while (i < hold.length && i < s.clip.length && same(hold[i], s.clip[i])) i++; hold = hold.slice(0, i); }
    // a cut that takes nothing away is none: the shape is free
    if (hold.length && hold.every(c => { const k = boxOf(c.d), b = around(all.map(outer)); return (c.d.length === 13 && !c.odd && b.x >= k.x - 2 && b.y >= k.y - 2 && b.x + b.w <= k.x + k.w + 2 && b.y + b.h <= k.y + k.h + 2); })) { const n = hold.length; for (const s of all) s.clip = s.clip.slice(n); hold = []; }
    const rest = all.map(s => ({ ...s, clip: s.clip.slice(hold.length) })), one = it.kind === 'rect' || rest.some(s => s.clip.length), l = one ? rest : rest.flatMap(apart);
    const heavy = l.reduce((n, s) => n + s.d.length, 0) > 16000, most = one ? 1 : heavy ? 12 : MOST, per = Math.max(1, Math.ceil(l.length / most)), groups: Shape[][] = []; for (let i = 0; i < l.length; i += per) groups.push(l.slice(i, i + per));
    // very many points: the group becomes a picture, while there is room for it
    const window = hold.length ? hold.map(c => boxOf(c.d)).reduce(meet) : undefined;
    groups.forEach((s, n) => {
      let b = around(s.map(outer)); const seen = window ? meet(b, window) : b; if (seen.w <= 0 || seen.h <= 0) return;
      const plain = s.length === 1 && s[0].d.length < 16 && s[0].fill !== undefined, z = cut({ x: Math.max(b.x, -W * .1), y: Math.max(b.y, -H * .1), w: Math.min(b.w, W * 1.2), h: Math.min(b.h, H * 1.2) }), draw = heavy && room > z.w * z.h;
      if (draw) b = z; add({ kind: kind(hold.length ? seen : b, plain), item, n, box: b, mid: [b.x + b.w / 2, b.y + b.h / 2], turn: 0, ...(draw ? { picture: picture(z, g => lay(g, s)) } : { shapes: s }), ...(window ? { window, hold } : {}) });
    });
  });
  sheet.c.width = sheet.c.height = 0;
  return { kind: 'parts', w: W, h: H, ground: sc.ground as string, words, parts: out };
}

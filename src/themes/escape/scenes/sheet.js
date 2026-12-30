// The sheet: the one drawer of all scenes. Lines and flat shapes are written as pixels; a canvas of its own needs many times longer to stroke a frame full of lines.
//   const S = sheet(g, f); ... S.show();   g: the canvas, which may be scaled but not turned. f: { w, h, big, part }
// Two ways to draw, the same pixels under both:
//   by lists: S.line(tone, width) gives a list for lines; S.ink() draws all lists, in the order in which they came
//   by the words of a canvas: beginPath, moveTo, lineTo, quadraticCurveTo, arc, rect, closePath, fill, stroke, clip, save, restore, fillStyle, strokeStyle, lineWidth, lineJoin. So a drawing for the sheet can be tried on a canvas too
// Not all that a canvas knows: an arc begins a line of its own and runs forward, clip takes one rectangle or one circle, and only one circle at a time.
// Everything is opaque. Each edge is soft by the part of a pixel that it covers, as a canvas does it.
// First all marks are written down; show() then draws them band by band, from the top to the foot. A band is so low that its pixels stay in the fast memory of the processor: that is most of the speed.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const BAND = 120000; // pixels in a band

// ---- colours ----
const tones = new Map();
function toneOf(g, css) { let c = tones.get(css); if (c === undefined) { const was = g.fillStyle; g.fillStyle = css; const own = g.fillStyle, v = parseInt(own.slice(1), 16); g.fillStyle = was; if (!/^#[0-9a-f]{6}$/i.test(own)) throw new Error(`a scene takes opaque colours that a canvas writes back as six digits, not ${css}`); c = (255 << 24 | (v & 255) << 16 | v & 0xff00 | v >> 16) | 0; if (tones.size > 200) tones.clear(); tones.set(css, c); } return c; }
// a pixel that is covered in part, a of 256
const blend = (d, a, rb, gg) => { const q = 256 - a; return -16777216 | (Math.imul(d & 0xff00ff, q) + Math.imul(rb, a)) >>> 8 & 0xff00ff | (Math.imul(d & 0xff00, q) + Math.imul(gg, a)) >>> 8 & 0xff00; };

// ---- points: x, y, x, y ... with NaN before the start of a line. Already in pixels ----
let ma = 1, mb = 0, mc = 0, md = 1, me = 0, mf = 0; // from the px of a scene to the pixels of the sheet
class Points {
  v = new Float64Array(4096); n = 0; from = 0; x = 0; y = 0; // from: where the path begins that is drawn now. x, y: the start of its last line, for closePath
  room(n) { while (this.n + n > this.v.length) this.more(); }
  more() { const v = new Float64Array(2 * this.v.length); v.set(this.v); this.v = v; }
  moveTo(x, y) { if (this.n + 4 > this.v.length) this.more(); const { v, n } = this; v[n] = NaN; this.x = v[n + 2] = ma * x + mc * y + me; this.y = v[n + 3] = mb * x + md * y + mf; this.n = n + 4; }
  lineTo(x, y) { const n = this.n; if (n + 2 > this.v.length) this.more(); this.v[n] = ma * x + mc * y + me; this.v[n + 1] = mb * x + md * y + mf; this.n = n + 2; }
  closePath() { if (this.n + 2 > this.v.length) this.more(); this.v[this.n++] = this.x; this.v[this.n++] = this.y; }
  // an arc begins a line of its own
  arc(x, y, r, a, b) { const n = Math.max(3, Math.ceil((b - a) * Math.sqrt(r * Math.hypot(ma, mb)))), c = Math.cos((b - a) / n), s = Math.sin((b - a) / n); let p = r * Math.cos(a), q = r * Math.sin(a); this.moveTo(x + p, y + q); for (let i = 0; i < n; i++) { const o = p; p = p * c - q * s; q = o * s + q * c; this.lineTo(x + p, y + q); } }
}

// ---- lines ----
// Each piece of a line goes along its longer way pixel by pixel; how much of a pixel is covered comes from its distance to the line. All numbers of the inner loops are whole: 65536 is one pixel
const LONG = 9; let parts = new Int32Array(LONG * 4096), used = 0; // the pieces of all lines: first and last step, middle at the first step, change with each step, half the width, lean (256 is level), level or upright, top and foot
// the tone of a line at its soft edge on a flat ground, worked out before: one table of 257 for each pair of tones
const softs = new Map();
function softOf(col, ground) { const key = (col & 0xffffff) * 16777216 + (ground & 0xffffff); let t = softs.get(key); if (t) return t; if (softs.size > 60) softs.clear(); t = new Int32Array(257); for (let a = 0; a <= 256; a++) t[a] = blend(ground, a, col & 0xff00ff, col & 0xff00); softs.set(key, t); return t; }
// from points to pieces. hole: a disc outside of which nothing is drawn. sharp: 0 leaves corners as they are, 1 brings them to a point, 2 makes them round. corner(x, y, ...) is told where
function pieces({ v }, from, to, w, W, H, hole, sharp, corner) {
  const wide = w / 2 + .5, lap = w * .36 + .5; let x = 0, y = 0, way = 0;
  for (let p = from; p < to; p += 2) {
    if (v[p] !== v[p]) { x = v[p + 2]; y = v[p + 3]; p += 2; way = 0; continue; }
    let x0 = x, y0 = y, x1 = x = v[p], y1 = y = v[p + 1], dx = x1 - x0, dy = y1 - y0;
    const flat = Math.abs(dx) >= Math.abs(dy), turned = way !== 0 && way !== (flat ? 1 : 2); way = flat ? 1 : 2;
    if (sharp && p + 2 < to && v[p + 2] === v[p + 2]) {
      const ex = v[p + 2] - x1, ey = v[p + 3] - y1, along = dx * ex + dy * ey, all = (dx * dx + dy * dy) * (ex * ex + ey * ey);
      if (all > 1e-9 && (along < 0 || along * along < .6 * all)) { const cos = along / Math.sqrt(all); if (sharp === 2) corner(x1, y1); else if (cos > -.95) {
        // the outer sides of both pieces go on until they meet: the tip, between the two places where the pieces are cut
        const s = dx * ey - dy * ex > 0 ? w / 2 : -w / 2, d = Math.hypot(dx, dy), e = Math.hypot(ex, ey), ax = s * dy / d, ay = -s * dx / d, bx = s * ey / e, by = -s * ex / e, q = w * w / 4, m = 1 / (1 + cos);
        corner(x1, y1, flat ? x1 : x1 + q / ax, flat ? y1 + q / ay : y1, x1 + (ax + bx) * m, y1 + (ay + by) * m, Math.abs(ex) >= Math.abs(ey) ? x1 : x1 + q / bx, Math.abs(ex) >= Math.abs(ey) ? y1 + q / by : y1);
      } }
    }
    if (hole) { // only the piece that lies in the disc
      const l = dx * dx + dy * dy, ox = x0 - hole.x, oy = y0 - hole.y, b = ox * dx + oy * dy, c = ox * ox + oy * oy - hole.r * hole.r, q = b * b - l * c; if (q <= 0 || l < 1e-9) continue; const s = Math.sqrt(q), k0 = Math.max(0, (-b - s) / l), k1 = Math.min(1, (-b + s) / l); if (k0 >= k1) continue;
      x1 = x0 + dx * k1; y1 = y0 + dy * k1; x0 += dx * k0; y0 += dy * k0;
    }
    let a0 = flat ? x0 : y0, b0 = flat ? y0 : x0, a1 = flat ? x1 : y1, b1 = flat ? y1 : x1; if (Math.abs(a1 - a0) < 1e-6) continue; const m = (b1 - b0) / (a1 - a0), cos = 1 / Math.sqrt(1 + m * m), c = 256 * cos | 0;
    if (a0 > a1) { let t = a0; a0 = a1; a1 = t; t = b0; b0 = b1; b1 = t; if (turned) { a1 += lap; b1 += m * lap; } } else if (turned) { a0 -= lap; b0 -= m * lap; } // where the longer way changes, two pieces lie a little over each other, so that no corner is open
    const out = wide / cos, lo = Math.min(b0, b1) - out, hi = Math.max(b0, b1) + out, end = Math.min(flat ? W : H, Math.ceil(a1 - .5)), i0 = Math.max(0, Math.ceil(a0 - .5)); if (i0 >= end || hi < 0 || lo > (flat ? H : W)) continue;
    if (used + LONG > parts.length) { const more = new Int32Array(2 * parts.length); more.set(parts); parts = more; }
    const u = used; parts[u] = i0; parts[u + 1] = end; parts[u + 2] = Math.round((b0 + m * (i0 + .5 - a0) - .5) * 65536); parts[u + 3] = Math.round(m * 65536); parts[u + 4] = out * 65536; parts[u + 5] = c; parts[u + 6] = flat ? 1 : 0; parts[u + 7] = flat ? Math.floor(lo) - 1 : i0; parts[u + 8] = flat ? Math.ceil(hi) + 1 : end; used += LONG;
  }
}
// ground: the tone on which these lines mostly lie
// the pieces from..to, as far as they lie in the rows y0 to y1 and the columns x0 to x1. px holds the band that begins at row Y
function strokes(px, W, Y, from, to, col, ground, x0, x1, y0, y1) {
  const rb = col & 0xff00ff, gg = col & 0xff00, all = parts, soft = softOf(col, ground);
  for (let u = from; u < to; u += LONG) {
    if (all[u + 8] <= y0 || all[u + 7] >= y1) continue;
    const first = all[u], step = all[u + 3], o = all[u + 4], c = all[u + 5], flat = all[u + 6] === 1, b0 = flat ? y0 : x0, b1 = (flat ? y1 : x1) - 1, da = flat ? 1 : W, db = flat ? W : 1; let i0 = first, end = all[u + 1], mid = all[u + 2];
    if (flat) { // only the steps that can touch the band
      if (i0 < x0) i0 = x0; if (end > x1) end = x1;
      if (step !== 0 && (all[u + 7] < y0 || all[u + 8] > y1)) { const p = first + (y0 * 65536 - o - mid) / step, q = first + (y1 * 65536 + o - mid) / step, lo = Math.floor(p < q ? p : q) - 1, hi = Math.ceil(p < q ? q : p) + 1; if (lo > i0) i0 = lo; if (hi < end) end = hi; }
    } else { if (i0 < y0) i0 = y0; if (end > y1) end = y1; }
    if (i0 >= end) continue; mid = mid + Math.imul(step, i0 - first) | 0;
    const last = mid + Math.imul(step, end - 1 - i0) | 0, low = (mid < last ? mid : last) - o >> 16, high = (mid < last ? last : mid) + o >> 16; let row = (flat ? i0 - Y * W : (i0 - Y) * W) | 0;
    if (low >= b0 && high < b1 && c * (o >> 8) >= 65536) { // the usual piece: from the one edge into the line, from the other edge into it, and then all between
      for (let i = i0; i < end; i = i + 1 | 0, mid = mid + step | 0, row = row + da | 0) {
        const lo = mid - o | 0, hi = mid + o | 0, q = lo + 65535 >> 16, z = hi >> 16; let at = row + Math.imul(q, db) | 0, till = row + Math.imul(z, db) | 0, a = Math.imul((q << 16) - lo >> 8, c) >> 8;
        while (a < 256) { const d = px[at]; px[at] = d === ground ? soft[a] : blend(d, a, rb, gg); at = at + db | 0; a = a + c | 0; }
        a = Math.imul(hi - (z << 16) >> 8, c) >> 8;
        while (a < 256) { const d = px[till]; px[till] = d === ground ? soft[a] : blend(d, a, rb, gg); till = till - db | 0; a = a + c | 0; }
        while (at <= till) { px[at] = col; at = at + db | 0; }
      }
    } else for (let i = i0, most = Math.min(256, o / 128 - 65536 / c | 0); i < end; i++, mid = mid + step | 0, row = row + da | 0) { // at the rim, or thinner than a pixel: then no pixel is covered whole (most)
      const lo = mid - o | 0, hi = mid + o | 0; let q = lo + 65535 >> 16, z = hi >> 16; if (q < b0) q = b0; if (z > b1) z = b1;
      for (let at = row + q * db; q <= z; q++, at += db) { const a = Math.min(most, Math.imul(Math.min((q << 16) - lo, hi - (q << 16)) >> 8, c) >> 8); px[at] = a === 256 ? col : blend(px[at], a, rb, gg); }
    }
  }
}

// ---- flat shapes: the part of each pixel that lies inside, by the exact area under each edge ----
let room = { area: new Float32Array(0), near: new Uint8Array(0), left: new Int32Array(0), right: new Int32Array(0) };
function shape(px, W, H, Y, pts, from, to, col, x0, x1, y0, y1, hole) {
  let u0 = 1e9, u1 = -1e9; for (let p = from; p < to; p += 2) { const q = pts.v[p]; if (q < u0) u0 = q; if (q > u1) u1 = q; } u0 = clamp(Math.floor(u0), 0, W); u1 = clamp(Math.ceil(u1), 0, W); if (u0 >= u1) return;
  const X = u0, wide = u1 - u0, N = wide + 9 & ~7; if (room.area.length < N * H || room.left.length < H) room = { area: new Float32Array(N * H), near: new Uint8Array(N * H >> 3), left: new Int32Array(H).fill(1e9), right: new Int32Array(H).fill(-1) };
  const { area, near, left, right } = room, v = pts.v, low = y0 - Y, high = y1 - Y; let top = H, foot = 0, sx = 0, sy = 0, x = 0, y = 0;
  for (let p = from; p <= to; p += 2) {
    const ends = p === to || v[p] !== v[p], ox = x, oy = y; if (ends) { x = sx; y = sy; } else { x = v[p] - X; y = v[p + 1] - Y; } // at its end a line goes back to its start
    let ax = ox, ay = oy, bx = x, by = y, dir = 1; if (ay > by) { ax = x; ay = y; bx = ox; by = oy; dir = -1; }
    if (ends && p < to) { x = sx = v[p + 2] - X; y = sy = v[p + 3] - Y; p += 2; }
    if (by <= low || ay >= high || by - ay < 1e-9) continue;
    const m = (bx - ax) / (by - ay); if (ay < low) { ax += m * (low - ay); ay = low; } if (by > high) by = high;
    const j0 = ay | 0, j1 = Math.ceil(by); if (j0 < top) top = j0; if (j1 > foot) foot = j1;
    for (let j = j0; j < j1; j = j + 1 | 0) {
      const dy = (j + 1 < by ? j + 1 : by) - (j > ay ? j : ay), next = ax + m * dy, d = dy * dir; let a = ax < next ? ax : next, b = ax < next ? next : ax; ax = next; if (a < 0) a = 0; else if (a > wide) a = wide; if (b < 0) b = 0; else if (b > wide) b = wide;
      const i = a | 0, line = Math.imul(j, N), at = line + i | 0; let e = Math.ceil(b) | 0; if (e <= i) e = i + 1 | 0; if (i < left[j]) left[j] = i; if (e > right[j]) right[j] = e;
      for (let q = at >> 3, z = line + e >> 3; q <= z; q = q + 1 | 0) near[q] = 1; // the blocks of 8 pixels in which an edge lies
      if (e === i + 1) { const k = d * (.5 * (a + b) - i); area[at] += d - k; area[at + 1] += k; }
      else {
        const s = 1 / (b - a), f = a - i, l = b - e + 1, first = .5 * s * (1 - f) * (1 - f), last = .5 * s * l * l; area[at] += d * first;
        if (e === i + 2) area[at + 1] += d * (1 - first - last); else { const two = s * (1.5 - f); area[at + 1] += d * (two - first); for (let q = i + 2; q < e - 1; q++) area[line + q] += d * s; area[line + e - 1] += d * (1 - two - (e - i - 3) * s - last); }
        area[line + e] += d * last;
      }
    }
  }
  const rb = col & 0xff00ff, gg = col & 0xff00;
  for (let j = top; j < foot; j++) {
    let i = left[j]; const e = right[j]; left[j] = 1e9; right[j] = -1; if (e < 0) continue; let a0 = x0 - X, a1 = x1 - X; if (hole) { const h = hole.r * hole.r - (j + Y + .5 - hole.y) ** 2, r = h > 0 ? Math.sqrt(h) : 0; a0 = Math.max(a0, Math.round(hole.x - r) - X); a1 = Math.min(a1, Math.round(hole.x + r) - X); }
    let sum = 0, a = 0; const row = j * W + X, up = j * N;
    while (i <= e) {
      const q = up + i >> 3; let stop = (q + 1 << 3) - up; if (stop > e + 1) stop = e + 1;
      if (near[q] === 0) { let n = q + 1; while (near[n] === 0 && (n << 3) - up <= e) n++; stop = (n << 3) - up; if (stop > e + 1) stop = e + 1; if (a > 128) { const b = i < a0 ? a0 : i, c = stop > a1 ? a1 : stop; if (c - b > 40) px.fill(col, row + b, row + c); else for (let x = row + b, z = row + c; x < z; x++) px[x] = col; } i = stop; continue; } // far from an edge a stretch is all inside or all outside
      near[q] = 0;
      for (; i < stop; i++) { const d = area[up + i]; if (d !== 0) { area[up + i] = 0; sum += d; a = (sum < 0 ? -sum : sum) * 256 + .5 | 0; } if (a === 0 || i < a0 || i >= a1) continue; if (a >= 255) px[row + i] = col; else px[row + i] = blend(px[row + i], a, rb, gg); }
    }
  }
}

// ---- the sheet itself ----
let page = { W: 0, H: 0 }, store = new ArrayBuffer(0), asked = ''; const lists = [], pen = new Points(), tips = new Points(), kept = new Map();
function pageOf(W, H) { if (page.W === W && page.H === H) return page; const n = W * H * 4; if (store.byteLength < n) store = new ArrayBuffer(n); return page = { W, H, px: new Int32Array(store, 0, W * H), im: new ImageData(new Uint8ClampedArray(store, 0, n), W, H) }; }
// f.part: { x, y, w, h }, the part of the frame that is seen; without it all of it is drawn. The pixels go on the canvas as they are: a clip of the canvas does not hold them, f.part does
export function sheet(g, f) {
  const M = g.getTransform(), k = M.a, p = f.part ?? { x: 0, y: 0, w: f.w, h: f.h }, L = Math.max(0, Math.floor(p.x * k)), O = Math.max(0, Math.floor(p.y * k)), W = Math.max(1, Math.min(Math.round(f.w * k), Math.ceil((p.x + p.w) * k)) - L), H = Math.max(1, Math.min(Math.round(f.h * k), Math.ceil((p.y + p.h) * k)) - O);
  const kinds = new Map(), ground = toneOf(g, f.big), marks = [], was = [], discs = []; ma = md = k; mb = mc = 0; me = -L; mf = -O; used = tips.n = pen.n = pen.from = 0;
  let box = { x0: 0, y0: 0, x1: W, y1: H }, hole = null, round = null, rect = null, free = 0, base = ground, last = ground, still = null, keep = null; // base: what lies under all marks. last: the tone of the last flat shape. still: what is laid down in place of the bare ground. keep: its marks end here, and it is kept
  // a mark: its first and last row, and draw(px, Y, y0, y1), which draws the rows y0 to y1 into the band that begins at Y
  const mark = (top, foot, draw) => { top = Math.max(0, Math.floor(top)); foot = Math.min(H, Math.ceil(foot)); if (top < foot) marks.push({ top, foot, draw }); };
  const lines = (pts, from, to, width, tone, sharp) => {
    const w = width * k, col = toneOf(g, tone), a = used, b = box, h = hole, on = last, corners = []; pieces(pts, from, to, w, W, H, hole, sharp, (...c) => corners.push(c)); const e = used; let top = 1e9, foot = -1; for (let u = a; u < e; u += LONG) { if (parts[u + 7] < top) top = parts[u + 7]; if (parts[u + 8] > foot) foot = parts[u + 8]; }
    if (a < e) mark(Math.max(top, b.y0), Math.min(foot, b.y1), (px, Y, y0, y1) => strokes(px, W, Y, a, e, col, on, b.x0, b.x1, Math.max(y0, b.y0), Math.min(y1, b.y1)));
    for (const c of corners) {
      if (c.length === 2) { discOf(c[0], c[1], w / 2, col, 0, b, [], h); continue; }
      const from = tips.n; tips.room(10); tips.v.set([NaN, 0, ...c], from); const n = tips.n += 10; mark(Math.max(b.y0, Math.min(c[1], c[3], c[5], c[7])), Math.min(b.y1, Math.max(c[1], c[3], c[5], c[7])), (px, Y, y0, y1) => shape(px, W, high, Y, tips, from, n, col, b.x0, b.x1, y0, y1, h));
    }
  };
  // a disc in pixels, or a band with round ends. over: discs that cover it
  const discOf = (X, C, R, col, long, b, over, h = null) => {
    const rb = col & 0xff00ff, gg = col & 0xff00, far = X + long;
    mark(Math.max(b.y0, C - R - 1), Math.min(b.y1, C + R + 1), (px, Y, y0, y1) => { for (let j = y0; j < y1; j++) {
      const d = j + .5 - C, o2 = (R + .5) ** 2 - d * d; if (o2 <= 0) continue; const out = Math.sqrt(o2), f2 = (R - .5) ** 2 - d * d, full = R > .5 && f2 > 0 ? Math.sqrt(f2) : 0, row = (j - Y) * W, a0 = Math.ceil(X - full), a1 = full ? Math.floor(far + full) : a0; let i = Math.max(b.x0, Math.floor(X - out)), e = Math.min(b.x1, Math.ceil(far + out));
      if (h) { const q = h.r * h.r - (j + .5 - h.y) ** 2, r = q > 0 ? Math.sqrt(q) : 0; i = Math.max(i, Math.round(h.x - r)); e = Math.min(e, Math.round(h.x + r)); }
      for (; i < e; i++) {
        if (!over.length && i >= a0 && i < a1) { const to = Math.min(e, a1); px.fill(col, row + i, row + to); i = to - 1; continue; }
        const q = i + .5; if (over.length && over.some(o => (q - o.x) ** 2 + (j + .5 - o.y) ** 2 < o.q)) continue;
        const c = q < X ? X - q : q > far ? q - far : 0, a = R + .5 - Math.sqrt(c * c + d * d); if (a >= 1) px[row + i] = col; else if (a > 0) px[row + i] = blend(px[row + i], a * 256 | 0, rb, gg);
      }
    } });
  };
  // the shape of the points from..n of the path
  const flat = (from, n, col, b, h) => {
    if (n - from < 6) return; const v = pen.v; let top = 1e9, foot = -1e9; for (let i = from + 1; i < n; i += 2) { const y = v[i]; if (v[i - 1] !== v[i - 1]) continue; if (y < top) top = y; if (y > foot) foot = y; }
    mark(Math.max(b.y0, top), Math.min(b.y1, foot), (px, Y, y0, y1) => shape(px, W, high, Y, pen, from, n, col, b.x0, b.x1, y0, y1, h));
  };
  const S = {
    // ---- lists ----
    line(tone, width) { const key = tone + width; let l = kinds.get(key); if (!l) { l = lists[free++] ??= new Points(); l.n = 0; l.tone = tone; l.width = width; kinds.set(key, l); } return l; },
    ink() { for (const l of kinds.values()) lines(l, 0, l.n, l.width, l.tone, 0); kinds.clear(); free = 0; },
    // a flat shape: a disc, or a long band with round ends when it has a length
    // low: nothing is drawn under this height. over: newer discs that cover it
    disc(x, y, r, tone, long = 0, low = 1e9, over = []) {
      const y1 = Math.min(H, Math.round(low * k) - O); discOf(x * k - L, y * k - O, r * k, toneOf(g, tone), long * k, { ...box, y1 }, over.map(({ o }) => ({ x: o.x * k - L, y: o.y * k - O, q: (o.r * k) ** 2 })));
    },
    // the ground again, from an edge down to a height
    under(from, to, top, foot) {
      const a = Math.max(0, Math.round(from * k) - L), e = Math.min(W, Math.round(to * k) - L), end = Math.round(foot * k) - O, at = []; let high = H; for (let i = a; i < e; i++) { const j = Math.round(top((i + L + .5) / k) * k) - O; at.push(j); if (j < high) high = j; }
      mark(high, end, (px, Y, y0, y1) => { for (let i = a; i < e; i++) for (let j = Math.max(y0, at[i - a]); j < y1; j++) px[(j - Y) * W + i] = ground; });
    },
    clear(from) { mark(Math.round(from * k) - O, H, (px, Y, y0, y1) => px.fill(ground, (y0 - Y) * W, (y1 - Y) * W)); }, // the ground again, from this height down
    // all that follows is turned round a point
    turn(a, x, y) { const c = Math.cos(a) * k, s = Math.sin(a) * k; ma = c; mb = s; mc = -s; md = c; me = x * k - L; mf = y * k - O; },
    // ---- the words of a canvas ----
    fillStyle: f.big, strokeStyle: f.big, lineWidth: 1, lineJoin: 'miter',
    beginPath() { pen.from = pen.n; round = rect = null; discs.length = 0; },
    moveTo(x, y) { round = rect = null; pen.moveTo(x, y); }, lineTo(x, y) { round = null; pen.lineTo(x, y); }, closePath() { pen.closePath(); },
    quadraticCurveTo(a, b, x, y) { const x0 = (pen.v[pen.n - 2] - me) / k, y0 = (pen.v[pen.n - 1] - mf) / k; for (let i = 1; i <= 12; i++) { const q = i / 12, o = 1 - q; pen.lineTo(o * o * x0 + 2 * o * q * a + q * q * x, o * o * y0 + 2 * o * q * b + q * q * y); } },
    arc(x, y, r, a, b) { const c = b - a < 6.28 ? null : { x: x * k - L, y: y * k - O, r: r * k, from: pen.n }; round = pen.n > pen.from ? null : c; rect = null; pen.arc(x, y, r, a, b); if (c) { c.to = pen.n; discs.push(c); } },
    rect(x, y, w, h) { rect = pen.n > pen.from ? null : { x0: Math.max(box.x0, Math.round(x * k) - L), y0: Math.max(box.y0, Math.round(y * k) - O), x1: Math.min(box.x1, Math.round((x + w) * k) - L), y1: Math.min(box.y1, Math.round((y + h) * k) - O) }; pen.moveTo(x, y); pen.lineTo(x + w, y); pen.lineTo(x + w, y + h); pen.lineTo(x, y + h); pen.closePath(); },
    fill() {
      const col = toneOf(g, S.fillStyle), b = box, h = hole; last = col;
      if (rect && !h && !still && !keep && rect.x1 - rect.x0 === W && rect.y1 - rect.y0 === H) { base = col; marks.length = 0; return; } // all is covered: a new ground
      let from = pen.from; for (const c of discs) { flat(from, c.from, col, b, h); discOf(c.x, c.y, c.r, col, 0, b, [], h); from = c.to; } flat(from, pen.n, col, b, h); // whole circles are quicker as discs
    },
    stroke() { lines(pen, pen.from, pen.n, S.lineWidth, S.strokeStyle, S.lineJoin === 'round' ? 2 : 1); },
    save() { was.push([box, hole]); }, restore() { [box, hole] = was.pop(); },
    // a path of one rectangle or of one circle
    clip() { if (round && !hole) hole = round; else if (rect) box = rect; else throw new Error('only a rectangle or a circle can hold the sheet'); },
    // what stands still, as the first thing of a scene: drawn once for its name, then laid down again. A name that is asked for only once is not kept
    keep(name, draw) { const key = [name, L, O, W, H, k].join(); still = kept.get(key); if (still) return; draw(S); if (asked === key) { if (kept.size > 1) kept.clear(); keep = { px: new Int32Array(W * H), after: marks.length }; kept.set(key, keep.px); } asked = key; },
    show() {
      const { px, im } = pageOf(W, high);
      for (let Y = 0; Y < H; Y += high) {
        const y1 = Math.min(H, Y + high); if (still) px.set(still.subarray(Y * W, y1 * W)); else px.fill(base);
        for (let i = 0; i <= marks.length; i++) { if (keep?.after === i) keep.px.set(px.subarray(0, (y1 - Y) * W), Y * W); if (i === marks.length) break; const m = marks[i]; if (m.foot > Y && m.top < y1) m.draw(px, Y, Math.max(Y, m.top), Math.min(y1, m.foot)); }
        g.putImageData(im, M.e + L, M.f + O + Y, 0, 0, W, y1 - Y);
      }
    },
  };
  const high = clamp(Math.round(BAND / W), 32, H);
  return S;
}

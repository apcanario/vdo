// The six scenes of esc as line art, after Japanese patterns: overlapping waves, raked gravel, mist, woven cloth. Rings is the measure.
// Close parallel lines fill flat shapes, one over the other, from edge to edge. No glow, no gradient, nothing see-through, no empty ground. One strong colour, in a few lines or one shape.
// Nothing fades: a line goes under what lies before it. What is hidden is worked out and not drawn, so that a picture costs little.
// Each scene is a function (g, f) with no memory. f = { w, h, t, size, T, sun, big, notes }: T are four steps of tone from quiet to strong, size is the breath (0 to 1), big the ground, which the scene paints itself.
import { clamp, ease, hash, life, span, TAU } from './hand.js';
import { sheet } from './sheet.js';

// a row of points as a line, only where there is room: room(k) > 0 is seen, below 0 is covered. It ends exactly on the edge that covers it
function trace(path, n, X, Y, room) {
  let was = 0, on = false;
  for (let k = 0; k < n; k++) {
    const r = room(k);
    if (r > 0) { if (!on) { if (k) { const c = was / (was - r); path.moveTo(X(k - 1) + (X(k) - X(k - 1)) * c, Y(k - 1) + (Y(k) - Y(k - 1)) * c); } else path.moveTo(X(k), Y(k)); on = true; } if (k) path.lineTo(X(k), Y(k)); }
    else if (on) { const c = was / (was - r); path.lineTo(X(k - 1) + (X(k) - X(k - 1)) * c, Y(k - 1) + (Y(k) - Y(k - 1)) * c); on = false; }
    was = r;
  }
}
// layers from the back to the front. Each has an upper edge, top(x), and lines under it that follow the edge, gap(x) apart. A layer covers all that is behind it
function layers(S, list, { from, to, step, foot }) {
  const n = Math.ceil((to - from) / step) + 1, X = k => from + k * step, cover = new Float32Array(n).fill(foot), edges = [];
  for (let i = list.length - 1; i >= 0; i--) {
    const l = list[i], y = new Float32Array(n), gap = new Float32Array(n), at = new Float32Array(n); for (let k = 0; k < n; k++) { at[k] = y[k] = l.top(X(k)); gap[k] = l.gap(X(k)); }
    const over = cover.slice(); edges.push(() => trace(S.line(l.edge, l.bold), n, X, k => y[k], k => over[k] - y[k]));
    for (let j = 1, seen = true; seen && j < 200; j++) {
      seen = false; for (let k = 0; k < n; k++) { at[k] += gap[k]; if (at[k] < cover[k]) seen = true; }
      if (seen) trace(S.line(l.tone(j), l.width ?? 1.5), n, X, k => at[k], k => cover[k] - at[k]);
    }
    for (let k = 0; k < n; k++) cover[k] = Math.min(cover[k], y[k]);
  }
  S.ink(); for (const e of edges) e(); S.ink(); // the edges lie on the ends of the lines
}

// Tide (Calm): swells one before the other, each full of lines that follow its crest. They slide past each other, and the lines come closer and part
function tide(g, f) {
  const S = sheet(g, f), n = Math.round(clamp(f.h / 66, 9, 16)), list = [];
  for (let i = -1; i <= n; i++) {
    const h = k => hash(i, 7, k), far = i / n, base = f.h * (.02 + far) - f.size * f.h * .02 * (.3 + far), a = (13 + 9 * h(1)) * (.7 + .6 * far), len = (250 + 190 * h(2)) * (.75 + .5 * far), v = (i % 2 ? 1 : -1) * (6 + 7 * h(3)), p = 900 * h(4);
    const pitch = (5.6 + 2.6 * far) * (1 + .22 * Math.sin(f.t * TAU / (37 + 20 * h(5)) + 6 * h(6))), strong = i % 3 === 0, pop = i % 4 === 2;
    list.push({ top: x => base + 9 * Math.sin(f.t * TAU / (23 + 14 * h(8)) + p) - a * (Math.exp(.95 * Math.sin(TAU * (x + p + v * f.t) / len)) - 1.25) - a * .5 * Math.sin(TAU * (x - p - v * .7 * f.t) / (len * 1.73)),
      gap: () => pitch, tone: j => pop && j === 2 ? f.sun : f.T[strong ? 3 : 1], edge: pop ? f.sun : f.T[strong ? 3 : 2], bold: pop ? 3 : 2 });
  }
  layers(S, list, { from: -4, to: f.w + 12, step: 10, foot: f.h + 4 }); S.show();
}
// Rings (Relax): raked gravel. Rings grow round a stone, slowly, and the newer ones lie over the older ones. A note lays a stone
function rings(g, f) {
  const m = Math.min(f.w, f.h), R0 = clamp(m * .3, 96, 190), cols = Math.ceil(f.w / (R0 * .8)) + 1, rows = Math.ceil(f.h / (R0 * .8)) + 1, K = cols * rows, all = [], S = sheet(g, f), edges = [], stones = [];
  for (let i = 0; i < K; i++) { const L = 46 + 34 * hash(i, 0, 31), { g: q, u } = life(f.t, i, 46, 34, 31); all.push({ i, u, age: u * L, h: k => hash(i, q, k) }); }
  all.sort((a, b) => b.age - a.age);
  for (const s of all) {
    const grow = 1 - (1 - clamp(s.u / .7)) ** 2; s.r = R0 * (.55 + .6 * s.h(33)) * (.06 + .94 * grow) * ease(clamp((1 - s.u) / .12)) * (1 + .03 * f.size);
    s.x = f.w * ((s.i % cols) + s.h(34)) / cols; s.y = f.h * (Math.floor(s.i / cols) + s.h(35)) / rows; // a loose grid, so that no place stays empty
  }
  const seen = all.filter(s => s.r >= 2);
  seen.forEach((s, n) => {
    const over = []; for (let k = n + 1; k < seen.length; k++) { const o = seen[k], d = Math.hypot(o.x - s.x, o.y - s.y); if (d < o.r + s.r) over.push({ o, d, a: Math.atan2(o.y - s.y, o.x - s.x) }); }
    // the parts of a ring that no newer ring covers
    const arcs = (q, path) => {
      if (s.x + q < 0 || s.x - q > f.w || s.y + q < 0 || s.y - q > f.h) return; const hid = [];
      for (const { o, d, a } of over) { if (d + q <= o.r) return; if (d >= q + o.r || d + o.r <= q) continue; const half = Math.acos(clamp((d * d + q * q - o.r * o.r) / (2 * d * q), -1, 1)), b = (a - half + 2 * TAU) % TAU; if (b + 2 * half > TAU) hid.push([b, TAU], [0, b + 2 * half - TAU]); else hid.push([b, b + 2 * half]); }
      const arc = (a, b) => { if (b - a > 1e-3) { path.moveTo(s.x + q * Math.cos(a), s.y + q * Math.sin(a)); path.arc(s.x, s.y, q, a, b); } };
      if (!hid.length) return arc(0, TAU); hid.sort((a, b) => a[0] - b[0]); let at = 0; for (const [a, b] of hid) { if (a > at) arc(at, a); at = Math.max(at, b); } arc(at, TAU);
    };
    edges.push(() => arcs(s.r, S.line(f.T[2], 1.5))); const own = S.line(f.T[s.i % 3 === 0 ? 3 : 1], 1.5); for (let q = s.r - 8; q > 9; q -= 8) arcs(q, own);
    const q = Math.min(4.5, s.r / 4); if (over.some(({ o, d }) => d + q <= o.r)) return;
    stones.push(() => S.disc(s.x, s.y, q, s.i % 2 ? f.sun : f.T[3], 0, 1e9, over.filter(({ d, o }) => d < q + o.r + 1)));
  });
  for (const s of stones) s(); S.ink(); for (const e of edges) e(); S.ink(); S.show();
  for (const n of f.notes) { // the last notes: each a small stone with two rings, gone after six seconds
    const age = (f.t - n.t) / 6; if (age < 0 || age > 1) continue;
    const [, b] = span(age, .2), k = b * ease(clamp((1 - age) / .3)), x = f.w * (.05 + .9 * hash(n.n, n.t, 1)), y = f.h * (.05 + .9 * hash(n.n, n.t, 2));
    g.beginPath(); g.arc(x, y, 24 * k, 0, TAU); g.fillStyle = f.big; g.fill(); g.strokeStyle = f.T[3]; g.lineWidth = 1.5; g.stroke(); g.beginPath(); g.arc(x, y, 15 * k, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, 6 * k, 0, TAU); g.fillStyle = f.sun; g.fill();
  }
}
// Light (Happy): the sun goes down into the sea. The lines of the sky run round it as raked gravel runs round a stone, bands of mist cross it, and the lines of the sea come out of the horizon and part. The view goes nearer and away
function light(g, f) {
  const m = Math.min(f.w, f.h), zoom = 1 + .24 * Math.sin(f.t * TAU / 53 - .6) + .1 * Math.sin(f.t * TAU / 89), x0 = f.w / 2, r = m * (.215 + .012 * f.size) * zoom, y0 = f.h * .43, sea = y0 + r * .4, S = sheet(g, f), R = (r * .9) ** 2, step = 6, n = Math.ceil(f.w / step) + 2, X = k => (k - .5) * step;
  // the sky: c is the height of a line far away from the sun; near it the line gives way
  const pitch = 9 * zoom, up = Math.ceil((y0 + 40) / pitch), Y = new Float32Array(n);
  for (let c = -up; c * pitch < sea - y0 + 30; c++) {
    const far = (c + .5) * pitch, s = Math.sign(far);
    for (let k = 0; k < n; k++) { const x = X(k) - x0, e = Math.abs(far + 5 * Math.sin(X(k) / 118 + f.t * .11 + c * .16) * clamp(Math.abs(far) / 90)); let y = e + r; for (let q = 0; q < 6; q++) { const d = x * x + y * y; y -= (y - y * R / d - e) / (1 - R * (x * x - y * y) / (d * d)); } Y[k] = y0 + s * y; }
    trace(S.line(f.T[c % 6 === 0 ? 2 : 1], 1.5), n, X, k => Y[k], k => sea - Y[k]);
  }
  S.ink(); S.disc(x0, y0, r, f.sun, 0, sea);
  // the mist: long flat bands with round ends, full of lines, two and two, one resting on the other
  for (let i = 0; i < 8; i++) {
    const c = i >> 1, h = k => hash(c, 4, k), H = 42 * zoom, L = f.w * (i % 2 ? .4 + .2 * h(6) : .62 + .3 * h(1)) + 30, way = f.w * 2.2 + 80, y = y0 + r * [-1.42, -2.75, -.52, -4.2][c] + (i % 2 ? H * .75 : 0);
    const x = ((h(3) * way + (c % 2 ? 1 : -1) * f.t * (3.2 + 2 * h(4))) % way + way) % way - f.w * 1.1 - 40 + (i % 2 ? f.w * (.3 * h(7) - .08) : 0), a = x + H / 2, b = x + L - H / 2, p = S.line(f.T[3], 1.5);
    S.disc(a, y, H / 2, f.big, b - a, sea); for (let q = 4; q; q--) { const e = q * H / 8; p.arc(a, y, e, TAU / 4, TAU * .75); p.moveTo(a, y - e); p.lineTo(b, y - e); p.arc(b, y, e, -TAU / 4, TAU / 4); p.moveTo(b, y + e); p.lineTo(a, y + e); } S.ink();
  }
  // the sea
  S.clear(sea);
  const deep = f.h - sea, go = f.t / 7, cut = go % 1, many = Math.round(clamp(f.h / 19, 14, 44)), k0 = many / 44, shine = []; // fewer lines on a low screen, so that they do not touch
  for (let i = 0; i < many; i++) {
    const q = (i + cut) / (many - 1), d = q ** 1.4, id = i - Math.floor(go), rise = clamp(q * 9), a = (rise + 5 * d) * k0, len = 90 + 210 * d, w = rise * r * (.62 + .5 * d) * (.62 + .5 * hash(id, 1, 5)) * (1 + .22 * Math.sin(f.t * .7 + id * 2.1)), mid = x0 + r * .16 * Math.sin(id * 1.9 + f.t * .23);
    const y = x => sea + deep * 1.03 * d + a * (Math.sin(TAU * x / len + id * .5 + f.t * .35) + .5 * Math.sin(TAU * x / (len * 1.7) - id * .31 - f.t * .21));
    trace(S.line(f.T[id % 3 === 0 ? 3 : 2], 1.5), n, X, k => y(X(k)), () => 1);
    shine.push(() => { const l = S.line(f.sun, 2 + 3.4 * d * k0); for (let k = 0; k <= 16; k++) { const x = mid - w + 2 * w * k / 16; l[k ? 'lineTo' : 'moveTo'](x, y(x)); } });
  }
  const l = S.line(f.T[3], 2); l.moveTo(0, sea); l.lineTo(f.w, sea); S.ink(); for (const s of shine) s(); S.ink(); S.show();
}
// Wind (Energy): gusts lie one over the other across the frame. In each the lines are pressed together and let go again, and the narrow places run with the wind
function wind(g, f) {
  const lean = -.42, half = f.w / 2 * Math.cos(lean) + f.h / 2 * Math.abs(Math.sin(lean)) + 10, high = f.h / 2 * Math.cos(lean) + f.w / 2 * Math.abs(Math.sin(lean)) + 10, n = Math.round(clamp(2 * high / 105, 7, 14)), S = sheet(g, f), list = [];
  S.turn(lean, f.w / 2, f.h / 2);
  for (let i = -2; i <= n; i++) {
    const h = k => hash(i, 11, k), base = -high + 2 * high * i / n, a = 34 + 26 * h(1), len = 430 + 260 * h(2), v = 34 + 26 * h(3), p = 900 * h(4), strong = i % 3 === 0, pop = (i + 9) % 4 === 1, L2 = 380 + 200 * h(5);
    list.push({ top: x => base + a * Math.sin(TAU * (x - v * f.t + p) / len) + a * .5 * Math.sin(TAU * (x - v * 1.5 * f.t + 2 * p) / (len * .57)),
      gap: x => 9 + 3.6 * Math.sin(TAU * (x - v * 1.25 * f.t + 3 * p) / L2) + .4 * f.size, tone: j => pop && j % 5 === 2 ? f.sun : f.T[strong ? 3 : 1], edge: pop ? f.sun : f.T[strong ? 3 : 2], bold: pop ? 3 : 2 });
  }
  layers(S, list, { from: -half, to: half + 10, step: 9, foot: high }); S.show();
}
// Ink (Mystic): a cloth fills the frame, woven in stripes, and the wind goes through it. It folds, each fold lies over the next one, and what is under a fold is hidden
function ink(g, f) {
  const p = 5.6, over = 170, N = Math.ceil((f.w + 2 * over) / p), step = 12, M = Math.ceil(f.h / step) + 2, X = new Float32Array(N * M), room = new Float32Array(N * M), t = f.t, S = sheet(g, f), folds = [];
  // the sines of the threads are worked out one time, and turned for each row
  const turn = len => { const s = new Float32Array(N), c = new Float32Array(N); for (let i = 0; i < N; i++) { const z = (i * p - over) * TAU / len; s[i] = Math.sin(z); c[i] = Math.cos(z); } return (i, sa, ca) => s[i] * ca + c[i] * sa; }, w1 = turn(196), w2 = turn(330), w3 = turn(260 * TAU);
  let before = [];
  for (let k = 0; k < M; k++) {
    const y = (k - .5) * step, o = k * N, now = [], bend = 40 * Math.sin(y / 260 - t * .23) + 16 * Math.sin(y / 131 - t * .37 + 1), a = y / 135 - t * .5 + .8 * Math.sin(y / 230 + t * .13), b = 2 - y / 205 - t * .31, c = y / 190 - t * .21, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sc = Math.sin(c), cc = Math.cos(c);
    for (let i = 0; i < N; i++) X[o + i] = i * p - over + bend + (44 + 24 * w3(i, sc, cc) + 4 * f.size) * w1(i, sa, ca) + 26 * w2(i, sb, cb);
    for (let i = 0, most = -1e9; i < N; i++) { const x = X[o + i]; room[o + i] = x - most; if (x > most) { most = x; if (i && i < N - 1 && X[o + i + 1] <= x) now.push([i, x]); } }
    for (const [i, x] of now) { const q = before.find(q => Math.abs(q[0] - i) < 5); folds.push([q ? q[1] : k ? X[o - N + i] : x, y - step, x, y]); } // the edge of a fold, where the cloth turns back
    before = now;
  }
  for (let i = 0; i < N; i++) { const s = i % 26, own = s === 5 || s === 7, strong = s >= 13 && s < 22; trace(S.line(own ? f.sun : f.T[strong ? 3 : 1], own ? 2.5 : 1.5), M, k => X[k * N + i], k => (k - .5) * step, k => room[k * N + i]); }
  S.ink(); const e = S.line(f.T[3], 2); for (const [a, b, c, d] of folds) { e.moveTo(a, b); e.lineTo(c, d); } S.ink(); S.show();
}
// Drift (Sleep): hills in the night, one before the other, all of upright lines, and a small moon. The quietest one
function drift(g, f) {
  const n = 7, r = Math.min(f.w, f.h) * .085, list = [], S = sheet(g, f), step = 8, M = Math.ceil(f.w / step) + 2;
  for (let i = 1; i <= n; i++) { const h = k => hash(i, 3, k), base = f.h * (.2 + .125 * i), a = f.h * (.035 + .025 * h(1)), len = Math.max(420, f.w * .8) * (.8 + .7 * h(2)), v = (i % 2 ? 1 : -1) * (2.2 + 2 * h(3)), q = 900 * h(4); list.push(x => base - a * Math.sin(TAU * (x + v * f.t + q) / len) - a * .45 * Math.sin(TAU * (x - v * .6 * f.t + 2 * q) / (len * .46)) - 6 * f.size); }
  const low = (i, x) => { let y = f.h; for (let q = i; q < n; q++) y = Math.min(y, list[q](x)); return y; };
  for (let i = 0; i <= n; i++) {
    const pitch = i ? 5 + .45 * i : 8, tone = f.T[i ? [1, 2, 1][i % 3] : 1], from = -4 * pitch;
    for (let c = 0; from + c * pitch < f.w + 4 * pitch; c++) { const u = from + c * pitch, x = u + 13 * Math.sin(u / 31 + f.t * .07 * (i % 2 ? 1 : -1) + i * 2) , top = i ? list[i - 1](x) : 0, end = low(i, x); if (end > top) { const l = S.line(tone, 1.5); l.moveTo(x, top); l.lineTo(x, end); } }
    S.ink(); if (!i) { const x = f.w * .66, y = f.h * .21; S.disc(x, y, r, f.sun); S.under(x - r - 2, x + r + 2, x => low(0, x), y + r + 2); } // the moon goes under the first hill, and under each that stands higher
  }
  for (let i = 1; i <= n; i++) trace(S.line(f.T[i % 3 === 1 ? 3 : 2], 2), M, k => (k - .5) * step, k => list[i - 1]((k - .5) * step), k => low(i, (k - .5) * step) - list[i - 1]((k - .5) * step));
  S.ink(); S.show();
}
export const SIX = { tide, rings, light, wind, ink, drift };

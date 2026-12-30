// Living pictures: five drawings in lines, made by code. Close parallel lines fill flat shapes, one laid over the other, from edge to edge, as in Rings of escape. No picture knows a colour: it knows five names, and takes them from the look of the frame (sides).
// Each picture is a function of the frame, and the same frame gives the same picture. g is the sheet (sheet.js), or a canvas: only the words of a canvas are used.
//   frame: { w, h, t, big, T, sun, thick, dense, keep }   thick and dense are 1, or more
//   keep(g, draw): what stands still is drawn once and laid down again. Without it, it is drawn each time
// Nothing fades and nothing is see-through: a mark comes and goes by its edges, and what is in front covers what is behind.
import { clamp, ease, hash, mix, TAU } from './hand.js';
// the lighter and the darker one of paper and line: foam, snow and light are light in the dark too. No sixth colour
const light = c => { const v = c.startsWith('#') ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number); return .3 * v[0] + .6 * v[1] + .1 * v[2]; };
const sides = f => { const C = { paper: f.big, plane: f.T[0], mass: f.T[1], line: f.T[3], loud: f.sun }, dark = light(C.paper) < light(C.line); return { ...C, dark, high: dark ? C.line : C.paper, low: dark ? C.paper : C.line }; };
const unit = f => clamp(Math.min(f.w, f.h) / 390, .55, 2);

// ---- the shared hand: a smooth line through points, water that runs along it, a claw ----
const long = (x, y) => Math.sqrt(x * x + y * y); // Math.hypot is many times slower
const cat = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3);
// points -> an even list of places, each with its normal and its way from the start
function path(pts, step = 16) {
  const P = []; let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], n = clamp(Math.round(long(c[0] - b[0], c[1] - b[1]) / step), 3, 40);
    for (let j = 0, k = 0; j < n + (i === pts.length - 2 ? 1 : 0); k = ++j / n) P.push({ x: cat(a[0], b[0], c[0], d[0], k), y: cat(a[1], b[1], c[1], d[1], k) });
  }
  for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = long(b.x - a.x, b.y - a.y) || 1; P[i].nx = -(b.y - a.y) / d; P[i].ny = (b.x - a.x) / d; if (i) len += long(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); P[i].s = len; }
  P.len = len; return P;
}
const after = (P, s) => { let a = 1, b = P.length - 1; while (a < b) { const m = a + b >> 1; if (P[m].s < s) a = m + 1; else b = m; } return a; }; // the first place that is not before s
const at = (P, s) => { const i = after(P, s), a = P[i - 1], b = P[i], k = clamp((s - a.s) / (b.s - a.s || 1)); return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), nx: mix(a.nx, b.nx, k), ny: mix(a.ny, b.ny, k), s }; };
const trace = (g, P) => { for (let i = 0; i < P.length; i++) g[i ? 'lineTo' : 'moveTo'](P[i].x, P[i].y); };
// one stroke of a brush from a to b along P: it swells and ends in a point. wide: a number, or what the place gives
function stroke(g, P, a, b, wide, tip) {
  a = Math.max(a, 0); b = Math.min(b, P.len); if (b - a < 2) return;
  const Q = [at(P, a)]; for (let i = after(P, a); i < P.length && P[i].s < b; i++) if (P[i].s > a) Q.push(P[i]); Q.push(at(P, b));
  const W = Q.map(p => (typeof wide === 'number' ? wide : wide(p.s / P.len)) / 2 * Math.sqrt(clamp(Math.min(p.s - a, b - p.s) / tip)));
  for (let i = 0; i < Q.length; i++) g[i ? 'lineTo' : 'moveTo'](Q[i].x + Q[i].nx * W[i], Q[i].y + Q[i].ny * W[i]);
  for (let i = Q.length - 1; i >= 0; i--) g.lineTo(Q[i].x - Q[i].nx * W[i], Q[i].y - Q[i].ny * W[i]);
  g.closePath();
}
// water: strokes run along P for ever. Each has its own length, so no moment comes back
function run(g, P, t, { id, pitch, speed, wide, full = .72, tip = pitch * .3, cut }) {
  const o = speed * t + pitch * 9 * hash(id, 1, 5);
  for (let n = Math.floor((-pitch - o) / pitch); n * pitch + o < P.len; n++) { const a = n * pitch + o + pitch * .25 * hash(n, id, 6); stroke(g, P, a, a + pitch * full * (.55 + .6 * hash(n, id, 7)), wide, tip); cut?.(); }
}
// cut ends one piece and begins the next: many small pieces are far quicker to draw than one with thousands of points
const fill = (g, c, draw) => { g.beginPath(); g.fillStyle = c; draw(() => { g.fill(); g.beginPath(); }); g.fill(); };
const line = (g, c, w, draw) => { g.beginPath(); g.strokeStyle = c; g.lineWidth = w; draw(() => { g.stroke(); g.beginPath(); }); g.stroke(); };
// a talon: a hook that starts broad and ends in a point
function talon(g, x, y, dir, len, curl, broad) {
  const n = 5, L = [], R = [];
  for (let i = 0; i <= n; i++) { const k = i / n, a = dir + curl * k ** 1.4, w = broad * (1 - k) ** 1.05; L.push([x - Math.sin(a) * w, y + Math.cos(a) * w]); R.push([x + Math.sin(a) * w, y - Math.cos(a) * w]); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; }
  const Q = [...R, ...L.reverse()]; // turned the same way as an arc, so that both join into one form
  for (let i = 0; i < Q.length; i++) g[i ? 'lineTo' : 'moveTo'](...Q[i]); g.closePath();
}

// a current: lines that lie close beside each other and slide slowly across, so that they come closer and go apart.
// On each, a part swells and runs along it: so one sees where the water goes. at(v) gives the line at v, 0 to 1
function current(g, C, t, { n, at, drift = 0, lw, pitch, speed, big, loud = 5, banks = true }) {
  const o = t * drift, L = []; for (let i = 0; i < n; i++) { const id = i - Math.floor(o); const v = (i + o % 1) / n; L.push([at(v), id, banks ? ease(clamp(Math.min(v, 1 - v) / .1)) : 1]); }
  line(g, C.line, lw, cut => { for (const [P] of L) { trace(g, P); cut(); } });
  for (const [c, k] of [[C.mass, 0], [C.loud, 1]]) fill(g, c, cut => { for (const [P, id, rim] of L) { const own = ((id % loud) + loud) % loud; if (k ? own === 2 : own % 2 === 0 && own !== 2) run(g, P, t, { id, pitch: pitch * (k ? 1.3 : 1), speed: speed * (.85 + .3 * hash(id, 3)), cut, wide: q => big(q) * rim * (k ? 1.15 : 1), full: k ? .5 : .7, tip: pitch * .3 }); } });
}
// rings round a point, out to far: they grow slowly. tight below 1: closer at the edge, above 1: closer in the middle
const rings = (g, t, x, y, from, far, n, tight, on = 0) => { for (let i = 0; i < n; i++) { const q = from + (far - from) * ((i + t % 1) / n) ** tight; if (q > 1.5) { g.beginPath(); g.arc(x, y - on * q, q, 0, TAU); g.stroke(); } } g.beginPath(); };

// a small strong disc: its rings grow and go under its own edge
const disc = (g, C, t, x, y, q, n, lw, on = 0) => { fill(g, C.loud, () => g.arc(x, y, q, 0, TAU)); line(g, C.paper, lw, () => rings(g, t, x, on ? y + q : y, 0, q, n, 1, on)); line(g, C.loud, lw * 2.4, () => g.arc(x, y, q, 0, TAU)); };

// ---- 1. The wave. It stands, as a wave stands in a river, and the water runs through it: out of the trough, up the face, over the crest, into the claws ----
// Four lines carry it, from the hollow face (first) to the back (last). x to the right, y up from the sea, 1 is the width of a phone
const WAVE = [
  [[1.9, -.02], [1.2, -.13], [.76, -.12], [.47, .04], [.335, .29], [.33, .54], [.42, .72], [.565, .79], [.70, .74]],
  [[1.8, -.62], [1.05, -.5], [.58, -.30], [.31, .02], [.21, .32], [.225, .60], [.335, .81], [.54, .885], [.735, .80]],
  [[.5, -1.5], [.22, -.80], [.10, -.32], [.06, .08], [.08, .42], [.14, .70], [.29, .92], [.53, .975], [.765, .85]],
  [[-1.6, -.3], [-.95, -.02], [-.50, .26], [-.20, .54], [.0, .78], [.20, .965], [.45, 1.05], [.66, 1.0], [.80, .87]],
];
const LIP = [[.02, .80], [.17, .955], [.33, 1.045], [.51, 1.065], [.675, 1.0], [.79, .88], [.80, .755], [.715, .70], [.61, .765], [.54, .785]];
function wave(g, f) {
  const C = sides(f), t = f.t, u = unit(f), tall = f.h > f.w, S = tall ? Math.min(f.w * .93, f.h * .60) : Math.min(f.h * .62, f.w * .56), X = tall ? 0 : f.w * .13, Y = tall ? Math.max(f.h * .5 + S * .34, S * 1.28) : f.h * .83, lw = 1.25 * u * f.thick;
  const go = (p, k = 0) => [X + S * (p[0] + .008 * Math.sin(t * .11 + p[1] * 3 + k)), Y - S * (p[1] + .010 * Math.sin(t * .083 + p[0] * 2.4 + k))];
  const end = (f.w - X) / S + .35, far0 = p => p[0] > 1.5 ? [Math.max(p[0], end), p[1] - .06] : p; // the sea goes on to the edge of a wide window
  const flow = v => { const z = v * 3, i = Math.min(2, Math.floor(z)), k = z - i; return path(WAVE[0].map((_, j) => go([0, 1].map(c => cat(...[Math.max(0, i - 1), i, i + 1, Math.min(3, i + 2)].map(w => far0(WAVE[w][j])[c]), k)))), 13 * u); };
  const face = flow(0), back = flow(1), mx = X + S * (tall ? .74 : 1.25), sea = Y + S * .03, mw = S * .23, mh = S * .165, far = Math.hypot(Math.max(mx, f.w - mx), sea) + 9;
  // the sky: rings go out from a small sun behind the mountain
  const sunY = sea - mh * 1.02, sun = S * .085; g.save(); g.beginPath(); g.rect(0, 0, f.w, sea); g.clip(); line(g, C.mass, lw, () => rings(g, t * .06, mx, sunY, sun, far, Math.round(far / (13 * u) * f.dense), 1.12 + .1 * Math.sin(t * .05))); g.restore();
  disc(g, C, t * .045, mx, sunY, sun, Math.round(3 * f.dense), lw);
  // the mountain, small and far, filled with lines that fall from its top; and the far sea
  const slope = k => { g.moveTo(mx + mw * .07 * k, sea - mh); g.quadraticCurveTo(mx + mw * .3 * k, sea - mh * .55, mx + mw * k, sea); };
  fill(g, C.paper, () => { g.moveTo(mx - mw, sea); g.quadraticCurveTo(mx - mw * .3, sea - mh * .55, mx - mw * .07, sea - mh); g.lineTo(mx + mw * .07, sea - mh); g.quadraticCurveTo(mx + mw * .3, sea - mh * .55, mx + mw, sea); g.closePath(); });
  const M = Math.round(8 * f.dense); line(g, C.line, lw, () => { for (let i = 0; i <= M; i++) slope(2 * i / M - 1); g.moveTo(mx - mw * .07, sea - mh); g.lineTo(mx + mw * .07, sea - mh); });
  line(g, C.line, lw, () => { for (let y = 0; y < S * .3; y += 6 * u / f.dense) { g.moveTo(0, sea + y); g.lineTo(f.w, sea + y); } });
  // the body
  fill(g, C.plane, () => { trace(g, back); for (let i = face.length - 1; i >= 0; i--) g.lineTo(face[i].x, face[i].y); g.lineTo(f.w + 40, f.h + 40); g.lineTo(-40, f.h + 40); g.closePath(); });
  const n = Math.round(28 * f.dense);
  current(g, C, t, { n, at: flow, drift: .035, lw, pitch: S * .9, speed: S * .055, big: k => S * mix(.036, .010, clamp(k * 1.25) ** .8) * 28 / n * Math.min(1.4, .6 + .4 * f.thick) });
  line(g, C.line, lw * 1.8, () => { trace(g, back); g.moveTo(face[0].x, face[0].y); trace(g, face); });
  // the foam. Hands of claws go along the lip as on a band; each grows, reaches down, bends, and is drawn in again at the end
  const lip = path(LIP.map(p => go(p)), 9 * u);
  const band = (slots, pace, salt) => { const o = t * pace + salt * .37, list = []; for (let k = 0; k < slots; k++) { const q = (k + o % 1) / slots, id = k - Math.floor(o); list.push({ q, h: s => hash(id, salt, s), p: at(lip, lip.len * q), grow: ease(clamp(q / .45)) * ease(clamp((1 - q) / .14)) }); } return list; };
  const REACH = [[0, -1.2], [.28, -.75], [.46, -.15], [.6, .55], [.74, 1.15], [1, 1.45]], reach = q => { let i = 0; while (i < 4 && REACH[i + 1][0] < q) i++; const [a, b] = [REACH[i], REACH[i + 1]]; return mix(a[1], b[1], (q - a[0]) / (b[0] - a[0])); };
  const hands = (list, big, main, cut, part = 1) => { for (const { p, q, h, grow } of list) {
    const len = S * big * (.75 + .5 * h(2)) * grow * mix(1, .62, clamp((q - .62) / .25)), dir = reach(q) + .24 * (h(3) - .5), curl = .95 + .45 * h(4); if (len < 2) continue;
    if (main && part === 1) { g.moveTo(p.x + len * .24, p.y); g.arc(p.x, p.y, len * .24, 0, TAU); }
    if (main) talon(g, p.x, p.y, dir, len, curl, len * .24 * part); else
    for (const [k, l] of [[.30, .66], [.62, .50]]) { const e = dir + curl * k ** 1.4, a = dir + curl * .35 * k; talon(g, p.x + Math.cos(a) * len * k * .97, p.y + Math.sin(a) * len * k * .97, e - .95, len * l, 1.5, len * l * .27 * part); }
    cut();
  } };
  g.lineJoin = 'round';
  for (const [list, big, c, fine] of [[band(7, .049, 1), .42, C.plane, C.line], [band(7, .049, 2), .38, C.high, C.dark ? C.mass : C.line]]) for (const main of [false, true]) { // first the side hooks, then the claw over their roots
    line(g, C.line, lw * 2, cut => hands(list, big, main, cut)); fill(g, c, cut => hands(list, big, main, cut)); line(g, fine, lw * .8, cut => { hands(list, big, main, cut, .62); hands(list, big, main, cut, .22); }); // lines inside run to the point
  }
  // the foam itself: discs with rings, one laid over the other as scales, from the claws back to the water
  const scale = (x, y, r) => { if (r < 1) return; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = C.high; g.fill(); g.strokeStyle = C.dark ? C.mass : C.line; g.lineWidth = lw; g.stroke(); g.beginPath(); const gap = 7.5 * u * (S / u / 363) / f.dense; for (let q = r - gap; q > 1.5; q -= gap) { g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); } g.stroke(); };
  const heart = go([.625, .86]);
  for (const [depth, slots, size] of [[0, 14, .080], [.36, 10, .080], [.74, 6, .074]]) for (const { p, q, h, grow } of band(slots, (.09 * slots / 14), 5 + depth)) { if (depth && q < .42) continue; const inside = depth ? ease(clamp((q - .42) / .08)) : 1; scale(mix(p.x, heart[0], depth), mix(p.y, heart[1], depth), S * size * (.8 + .4 * h(1)) * grow * inside); }
}

// ---- 2. The aurora: one curtain that winds from the horizon to over our heads. Lines lie along it in flat bands, and upright lines stand on them as its rays ----
function aurora(g, f) {
  const C = sides(f), t = f.t, u = unit(f), lw = 1.25 * u * f.thick, sea = f.h * .87, N = Math.round(300 * clamp(f.w / 390, 1, 2.2) * f.dense), Q = [];
  // the night sky: upright lines, as raked. Over the curtain the same lines are strong: its rays
  const step = 9 * u / f.dense; line(g, C.mass, lw, () => { for (let x = step / 2; x < f.w; x += step) { g.moveTo(x, 0); g.lineTo(x, f.h); } });
  for (let i = 0; i <= N; i++) { const s = i / N, near = s ** 1.25, a = TAU * s;
    Q.push([f.w * (.50 + (.16 + .52 * near) * Math.sin(a * 1.55 + .6 + .12 * Math.sin(t * .05)) + .105 * near ** .6 * Math.sin(a * 6.1 - t * .115) + .02 * Math.sin(a * 13 - t * .19) - 4 * Math.max(0, s - .9)),
      mix(sea - f.h * .035, f.h * .43, near) + f.h * near * (.045 * Math.cos(a * 6.1 - t * .115) + .02 * Math.sin(a * 2.3 + t * .06)),
      f.h * mix(.05, .44, near) * (.78 + .12 * Math.sin(a * 3.1 - t * .09) + .07 * Math.sin(a * 7.3 + t * .13)), s]); }
  const runs = []; let k = 0; while (k < N) { const way = Q[k + 1][0] >= Q[k][0]; let e = k + 1; while (e < N && (Q[e + 1][0] >= Q[e][0]) === way) e++; runs.push([k, e, way]); k = e; }
  const along = (a, b, h, first = true) => { for (let i = a; i <= b; i++) g[i > a || !first ? 'lineTo' : 'moveTo'](Q[i][0], Q[i][1] - Q[i][2] * h); };
  const strip = (a, b, lo, hi) => { along(a, b, lo); for (let i = b; i >= a; i--) g.lineTo(Q[i][0], Q[i][1] - Q[i][2] * hi); g.closePath(); };
  const broad = runs.map(([a, b]) => Math.abs(Q[b][0] - Q[a][0])), fold = i => ease(clamp(Math.min(...runs.map(([a, b], k) => a === i || b === i ? broad[k] : 1e9)) / (26 * u))); // a new fold is narrow: its upright line grows with it
  for (const [a, b, front] of runs) {
    fill(g, C.plane, () => strip(a, b, 0, .46));
    line(g, C.line, lw, () => { for (let i = a; i < b; i++) { const [x0, y0, h0] = Q[i], [x1, y1, h1] = Q[i + 1], lo = Math.min(x0, x1), hi = Math.max(x0, x1); for (let c = Math.ceil(lo / step - .5); (c + .5) * step < hi; c++) { const x = (c + .5) * step, k = (x - x0) / (x1 - x0 || 1), y = mix(y0, y1, k), h = mix(h0, h1, k); g.moveTo(x, y - h * .46); g.lineTo(x, y - h * (c % 2 ? .82 : 1)); } } });
    // the bands: lines along the foot. They climb slowly, close together below and wide apart above; three at the foot carry the colour
    // they are drawn in pieces, each as thick as its place allows: far away the curtain is low, and its lines thin
    const m = Math.round(10 * f.dense); for (let q = Math.floor(a / 20) * 20; q < b; q += 20) {
      const c = Math.max(a, q), d = Math.min(b, q + 20), high = Q[Math.min(N, q + 10)][2], thin = Math.min(lw, high * .33 / (10 * f.dense) * .55), bold = Math.min(lw * 2.2, high * .04 * .7);
      line(g, C.line, thin, () => { for (let j = 0; j < m; j++) along(c, d, .13 + .33 * ((j + t * .05 % 1) / m) ** 1.5); along(c, d, .13); along(c, d, .46); });
      line(g, front ? C.loud : C.line, front ? bold : thin, () => { for (const h of [.03, .065, .10]) along(c, d, h); });
      line(g, C.line, Math.min(lw * 1.6, thin * 2.5), () => { along(c, d, 0); for (const i of [a, b]) if (i === c || i === d) { g.moveTo(Q[i][0], Q[i][1]); g.lineTo(Q[i][0], Q[i][1] - Q[i][2] * .46 * fold(i)); } });
    }
  }
  // the land: low hills, one before the other, filled with lines that follow their backs
  for (let r = 0; r < 3; r++) { const back = d => { for (let i = 0; i <= 40; i++) { const x = i / 40; g[i ? 'lineTo' : 'moveTo'](f.w * x, sea + f.h * (.045 * r - .035 * Math.sin(x * 5.2 + r * 2.3) ** 2 * (1 - r * .2)) + d); } };
    fill(g, C.paper, () => { back(0); g.lineTo(f.w, f.h); g.lineTo(0, f.h); g.closePath(); }); line(g, C.line, lw, () => { for (let d = 0; d < f.h * .16; d += 6 * u / f.dense) back(d); }); }
}

// ---- 3. Mountain, sun and calm water ----
function mountain(g, f) {
  const C = sides(f), t = f.t, u = unit(f), tall = f.h > f.w, M = tall ? f.w : Math.min(f.h * 1.05, f.w * .7), X = (f.w - M) / 2, sea = f.h * .68, r = M * .25, sx = X + M * .30, lw = 1.25 * u * f.thick;
  const ax = X + M * .68, ay = sea - M * .507, half = [M * .18, M * .22];
  // rings go out from the sun and fill the sky, wider above it than below; the circles in the sun stand on the water
  const far = Math.hypot(Math.max(sx, f.w - sx), sea) * 1.25, K = Math.round(far / (11 * u) * f.dense), tight = 1.1 + .14 * Math.sin(t * .06);
  g.save(); g.beginPath(); g.rect(0, 0, f.w, sea); g.clip();
  line(g, C.mass, lw, () => { for (let i = 0; i < K; i++) { const q = r + far * ((i + t * .07 % 1) / K) ** tight, y = sea - r - (q - r) * .28; g.beginPath(); g.arc(sx, y, q, 0, TAU); g.stroke(); } }); g.restore();
  disc(g, C, t * .06, sx, sea - r, r, Math.round(9 * f.dense), lw, 1);
  // the mountain: two sides, filled with lines that lie along its slopes; one side close, the other wide
  const foot = ax - half[0] + (half[0] + half[1]) * (.40 + .05 * Math.sin(t * .05)), side = (from, to, n) => { for (let i = 0; i <= n; i++) { const q = i / n; g.moveTo(mix(ax, from, q), mix(ay, sea, q)); g.lineTo(mix(to, from, q) , sea); } };
  fill(g, C.paper, () => { g.moveTo(ax, ay); g.lineTo(ax + half[1], sea); g.lineTo(ax - half[0], sea); g.closePath(); });
  fill(g, C.line, () => { g.moveTo(ax, ay); g.lineTo(ax + half[1], sea); g.lineTo(foot, sea); g.closePath(); });
  line(g, C.line, lw, () => side(ax - half[0], foot, Math.round(9 * f.dense))); line(g, C.paper, lw, () => side(ax + half[1], foot, Math.round(9 * f.dense)));
  line(g, C.line, lw * 1.6, () => { g.moveTo(ax - half[0], sea); g.lineTo(ax, ay); g.lineTo(ax + half[1], sea); });
  // the water: level lines, close at the horizon. They swell a little, and the light of the sun lies on them
  fill(g, C.plane, () => g.rect(0, sea, f.w, f.h - sea)); const n = Math.round((f.h - sea) / (8.5 * u) * f.dense), open = 1.4 + .16 * Math.sin(t * .07), Y = j => sea + (f.h - sea) * ((j + t * .07 % 1) / n) ** open;
  // one line more than there is room for: the last one leaves under the edge of the picture
  const id = j => j - Math.floor(t * .07), deep = j => (j + t * .07 % 1) / n, wavy = (x, j) => 2.2 * u * deep(j) * Math.sin(x / (46 * u) + id(j) * 1.3 + t * .22);
  line(g, C.line, lw, () => { for (let j = 0; j <= n; j++) for (let x = 0; x <= f.w + 12 * u; x += 12 * u) g[x ? 'lineTo' : 'moveTo'](x, Y(j) + wavy(x, j)); g.moveTo(0, sea); g.lineTo(f.w, sea); });
  for (let j = 0; j <= n; j++) line(g, C.loud, Math.min(lw * 2.6, (Y(j + 1) - Y(j)) * .5), () => { const w = r * (1.8 - deep(j)) * (.78 + .22 * Math.sin(t * .31 + id(j) * 1.9)) * ease(clamp(deep(j) * n * 1.5)), x0 = sx + r * .12 * Math.sin(t * .23 + id(j) * 2.4) - w / 2; for (let k = 0; k <= 8; k++) { const x = x0 + w * k / 8; g[k ? 'lineTo' : 'moveTo'](x, Y(j) + wavy(x, j)); } });
}

// ---- 4. A river through raked gravel: the gravel is still, the water runs ----
function river(g, f) {
  const C = sides(f), t = f.t, u = unit(f), lw = 1.3 * u * f.thick, wide = Math.min(f.w * .34, 210 * u), mid = y => f.w * (.5 + (f.h > f.w ? .20 : .13) * Math.sin(y / f.h * TAU * .95 + .5) + .03 * Math.sin(y / f.h * TAU * 2.1));
  const gap = 11 * u / f.dense, N = Math.ceil(f.w / gap);
  const bank = d => { const pts = []; for (let i = -1; i <= 13; i++) { const y = f.h * i / 12, m = mid(y), far = Math.abs(d) - wide / 2, k = Math.exp(-far / (f.w * .5)); pts.push([mix(f.w / 2, m, d && far > 0 ? k : 1) + d, y]); } return path(pts, 9 * u); };
  const gravel = g => {
    line(g, C.line, lw, () => { for (let i = 0; i < N; i++) for (const s of [-1, 1]) trace(g, bank(s * (wide / 2 + gap * (i + 1)))); });
    const stones = f.h > f.w ? [[.17, .24, .062], [.80, .60, .085], [.84, .90, .045]] : [[.17, .35, .06], [.80, .62, .09], [.90, .14, .04]], m = Math.min(f.w, f.h);
    for (const [x, y, r] of stones) for (let k = 5; k >= 0; k--) { g.beginPath(); g.arc(x * f.w, y * f.h, r * m + k * gap, 0, TAU); g.fillStyle = k ? C.paper : C.line; g.fill(); g.strokeStyle = C.line; g.lineWidth = lw; g.stroke(); }
  };
  if (f.keep) f.keep(g, gravel); else gravel(g);
  const L = bank(-wide / 2), R = bank(wide / 2);
  fill(g, C.plane, () => { trace(g, L); for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i].x, R[i].y); g.closePath(); });
  const n = Math.round(17 * f.dense);
  current(g, C, t, { n, at: v => bank((v + .11 * Math.sin(TAU * v) * Math.sin(t * .05) / 2 - .5) * wide), drift: .05, lw, pitch: 300 * u, speed: 30 * u, big: () => wide / n * .5 * Math.min(1.3, .6 + .4 * f.thick) });
  line(g, C.line, lw * 2, () => { trace(g, L); trace(g, R); });
}

// ---- 5. The whirl: three whirlpools, one laid over the other, as in the strait of Naruto. The water runs along every line into the eye ----
function whirl(g, f) {
  const C = sides(f), t = f.t, u = unit(f), lw = 1.25 * u * f.thick, tall = f.h > f.w, m = Math.min(f.w, f.h), all = tall ? [[.44, .47, 0, 1], [.86, .13, .30, -1], [.10, .87, .34, -1]] : [[.46, .52, 0, 1], [.86, .20, .30, -1], [.10, .84, .34, -1]];
  all.forEach(([px, py, size, way], k) => {
    const x = f.w * (px + .012 * Math.sin(t * .06 + k * 2)), y = f.h * (py + .010 * Math.sin(t * .05 + k)), far = size ? m * size : Math.hypot(Math.max(x, f.w - x), Math.max(y, f.h - y)) + 20, eye = m * (size ? .035 : .075);
    const n = 5 * Math.round((size ? 5 : 7) * f.dense), turns = Math.log(far / eye) / (size ? 1.9 : 1.75);
    // an arm: a line that comes nearer to the eye by the same part in each turn. So the lines are close within and wide without
    const arm = v => { const P = [], K = Math.ceil(turns * 14); for (let i = 0; i <= K; i++) { const q = i / K, d = far * 1.12 * (eye * .8 / far) ** q, a = way * (v * TAU + q * turns * TAU * .62 + t * .035); P.push([x + Math.cos(a) * d * (1 + .035 * Math.sin(2 * a + k + t * .07)), y + Math.sin(a) * d * (1 + .035 * Math.sin(2 * a + k + t * .07))]); } return path(P, 13 * u); };
    fill(g, size ? C.paper : C.plane, () => size ? g.arc(x, y, far * 1.035, 0, TAU) : g.rect(0, 0, f.w, f.h));
    g.save(); if (size) { g.beginPath(); g.arc(x, y, far * 1.035, 0, TAU); g.clip(); }
    current(g, C, t, { n, at: arm, banks: false, lw, pitch: m * (size ? .5 : .95), speed: m * (size ? .045 : .07), big: q => far * (eye / far) ** q * TAU / n * .13 * Math.min(1.4, .6 + .4 * f.thick) }); g.restore();
    if (size) line(g, C.line, lw * 1.8, () => g.arc(x, y, far * 1.035, 0, TAU));
    disc(g, C, t * .045, x, y, eye, Math.round((size ? 2 : 4) * f.dense), lw); line(g, C.line, lw * 1.6, () => g.arc(x, y, eye + lw, 0, TAU));
  });
}
export const FIVE = { wave, aurora, mountain, river, whirl };

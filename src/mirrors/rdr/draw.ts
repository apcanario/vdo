// The pictures of rdr: rings, pad and bloom. Flat: no glow, no shade. The colours of the notes are the only colours, and round things are
// notes. It reads the engine and changes nothing in it, but for the hits, which it forgets when they have faded.
import { B, C, H, S, angle, bp, derive, hp, layout, padNow, padPitch, padRange, scalePcs, turnNow, type Settings } from '#rdr';
import type { Draw, Pen } from '../../contract.ts';
import { fingers, ghosts, type Finger } from './sound.ts';
import { NAMES, mod, noteName, picked, progOf, type St } from './state.ts';

const TAU = Math.PI * 2, FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', HIT = .45;
/** The six colours of the notes: on dark grey, and on light grey. */
export const COL = { dark: ['#ff6b6b', '#f4a261', '#e9c46a', '#3fb8a5', '#5fa3cc', '#b07cf0'], light: ['#c9342f', '#a8541a', '#866300', '#1d7568', '#2f6c93', '#7440bd'] };
/** The words on the picture. Drafts. */
export const SAY = { pad: 'Play here', padMore: 'Up is higher, right is brighter' };
const RIM = .465, OUTER = .4, MIDDLE = .3, ACROSS = 6, EDGE = .08;

const light = (c: string) => parseInt(c.slice(1, 3), 16) > 128, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
interface Now { P: Settings; T: number; now: number; still: boolean }
interface Lay { g: Pen; w: number; h: number; u: number; col: string[]; mark: string; soft: string; page: string }
const dot = (g: Pen, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const write = (l: Lay, t: string, x: number, y: number, z: number, c: string, at: CanvasTextAlign = 'left') => { const { g } = l; g.fillStyle = c; g.font = `400 ${z * l.u}px ${FONT}`; g.textAlign = at; g.textBaseline = 'alphabetic'; g.fillText(t, x, y); };
/** Room at the foot: the chords, and over them the held voices. */
const foot = (h: number, u: number) => h > 230 * u ? 46 * u : 0, two = (h: number, u: number) => h > 230 * u ? 74 * u : 0;
/** Where the round picture stands: its middle and its side. */
const round = (w: number, h: number, u: number) => { const H2 = h - two(h, u); return { x: w / 2, y: H2 / 2, side: Math.min(w, H2) }; };
/** The name of a chord: its root, and m where the third is minor. */
const chord = (pcs: number[]) => NAMES[pcs[0]] + (pcs.includes(mod(pcs[0] + 3, 12)) && !pcs.includes(mod(pcs[0] + 4, 12)) ? 'm' : '');

export function draw({ g, w, h, s, for: why, ink }: Draw<St>): null {
  const kept = why === 'kept', u = kept ? h / 300 : Math.min(3, globalThis.devicePixelRatio || 1), old = [C.P, C.scaleKey, C.progKey, C.mine, C.manual, C.view, C.playing, C.T] as const;
  // a kept piece is drawn at rest: for that moment the engine reads its settings
  if (kept) { Object.assign(C, { P: { ...C.P, ...s.work.P, bProg: s.work.own ? B.PROGRESSIONS.length : s.work.P.bProg }, scaleKey: s.work.scale, progKey: s.work.prog, mine: s.work.own ? [s.work.own] : [], manual: null, playing: false, view: 'radar', T: 0 }); derive(); }
  try {
    const now = S.now(), life = Math.min(4, Math.max(.6, C.P.len)); if (!kept) { C.flashes = C.flashes.filter(f => now - f.at < life); C.thumps = C.thumps.filter(t => now - t < HIT); had = { w: w / u, h: h / u }; }
    const l: Lay = { g, w, h, u, col: light(ink.plane) ? COL.light : COL.dark, mark: ink.mark, soft: ink.soft, page: light(ink.plane) ? '#e4e3df' : '#161618' }, q: Now = { P: C.P, T: turnNow(), now, still: calm() };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'butt';
    if (kept || s.desk.view === 'rings') rings(l, q, life, kept); else if (s.desk.view === 'pad') pad(l, q); else bloom(l, q, s);
    g.restore();
  } finally { if (kept) { [C.P, C.scaleKey, C.progKey, C.mine, C.manual, C.view, C.playing, C.T] = old as unknown as [typeof C.P, string, string, typeof C.mine, unknown, typeof C.view, boolean, number]; derive(); } }
  return null;
}

// ---- rings ----
function rings(l: Lay, { P, T, now, still }: Now, life: number, kept: boolean) {
  const { g, w, h, u, col } = l, { x: cx, y: cy, side } = round(w, h, u), R = side * OUTER, rim = side * RIM, A = (t: number) => t * TAU - Math.PI / 2, n = P.rings, lay = layout(P);
  const level = (ring: number, d: number) => { let v = 0; if (!kept) for (const f of C.flashes) if (f.ring === ring && f.dot === d && now >= f.at) v = Math.max(v, 1 - (now - f.at) / life); return v; };
  // the rim: a fine scale, and the eight points. A full one plays
  g.strokeStyle = l.soft; g.lineWidth = u; g.globalAlpha = .45; g.beginPath(); for (let k = 0; k < 64; k++) if (k % 8) { const a = A(k / 64), r = R + side * .03; g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r + 5 * u), cy + Math.sin(a) * (r + 5 * u)); } g.stroke(); g.globalAlpha = 1;
  P.bars.forEach((on, k) => { const a = A(k / 8), x = cx + Math.cos(a) * rim, y = cy + Math.sin(a) * rim, z = (on ? 14 : 11) * u; if (on) { g.strokeStyle = l.mark; g.globalAlpha = .35; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; g.fillStyle = l.mark; g.fillRect(x - z / 2, y - z / 2, z, z); } else { g.strokeStyle = l.soft; g.lineWidth = 1.5 * u; g.strokeRect(x - z / 2, y - z / 2, z, z); } });
  // a ring breathes while its note sounds, and bends while the chord glides, as in the real app
  const k = hp(), at = H.progress(k, T), bend = kept || still || at.g >= 1 ? 0 : Math.sin(Math.PI * at.g) * (at.n % 2 ? 1 : -1) * R * .014;
  const ring = (r: number, i: number, v: number) => { const a = still ? 0 : v * R * .018; if (!a && !bend) { g.arc(cx, cy, r, 0, TAU); return; } for (let q = 0; q < 96; q++) { const th = q / 96 * TAU, z = r + a * Math.sin(6 * th + now * .9 + i * 1.7) + bend * Math.sin(3 * th - now * 1.4 + i); q ? g.lineTo(cx + Math.cos(th) * z, cy + Math.sin(th) * z) : g.moveTo(cx + Math.cos(th) * z, cy + Math.sin(th) * z); } g.closePath(); };
  // the rings: grey at rest, in the colour of their note while it sounds
  const lit = lay.map((ds, i) => ds.map((_, d) => level(i, d))), size = Math.max(3.4, Math.min(7, R / u / n * .2)) * u;
  lay.forEach((_, i) => { const r = R * (i + 1) / n, v = Math.max(0, ...lit[i]); g.lineWidth = 1.5 * u; g.strokeStyle = l.soft; g.globalAlpha = .4; g.beginPath(); ring(r, i, v); g.stroke(); if (v > 0) { g.strokeStyle = col[i % 6]; g.globalAlpha = v; g.lineWidth = (1.5 + 2 * v) * u; g.stroke(); } g.globalAlpha = 1; });
  lay.forEach((ds, i) => ds.forEach((a0, d) => {
    const r = R * (i + 1) / n, v = lit[i][d], e = v * v * (3 - 2 * v), at = angle(P, i, still ? 0 : T, a0), a = A(at), c = col[i % 6];
    if (!still) { g.strokeStyle = c; g.globalAlpha = .45; g.lineWidth = size * (.6 + .5 * e); g.beginPath(); g.arc(cx, cy, r, A(at - .035 - .05 * e), a); g.stroke(); g.globalAlpha = 1; }
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; dot(g, x, y, size * (1.5 + 1.1 * e), l.page); dot(g, x, y, size * (1 + 1.1 * e), c); if (e > .25) dot(g, x, y, size * .9 * e, l.mark);
  }));
  // the thump: a disc in the middle that goes out
  if (!kept) for (const t of C.thumps) if (now >= t) { const v = 1 - (now - t) / HIT; g.globalAlpha = v; dot(g, cx, cy, (6 + (still ? 0 : (1 - v) * 12)) * u, l.mark); g.globalAlpha = 1; }
  if (!kept && foot(h, u)) { voices(l, T); chords(l, T); }
}
/** Where the eight voices and the bass stand, low at the left. */
function voices(l: Lay, T: number) {
  const { g, w, h, u, col } = l, k = hp(), pcs = H.chordPcs(k, H.progress(k, T).n), y = h - 54 * u, x0 = 12 * u, x1 = w - 12 * u, lo = k.centre - k.span * 6 - 1, hi = k.centre + k.span * 6 + 1, X = (n: number) => x0 + (Math.max(lo, Math.min(hi, n)) - lo) / (hi - lo) * (x1 - x0), v = padNow(T);
  g.fillStyle = l.soft; for (let n = Math.ceil(lo); n <= hi; n++) { const on = pcs.includes(mod(n, 12)); g.globalAlpha = on ? .9 : .35; g.fillRect(Math.round(X(n)), on ? y - 9 * u : y - 4 * u, Math.max(1, u), (on ? 18 : 8) * u); } g.globalAlpha = 1;
  g.fillStyle = l.mark; g.fillRect(X(v[8]) - 1.5 * u, y - 14 * u, 3 * u, 28 * u); for (let i = 0; i < 8; i++) dot(g, X(v[i]), y, 5 * u, col[i % 6]);
}
/** The chords of the progression in a row, the one of now white: a change of key, scale or chords is seen at once. */
function chords(l: Lay, T: number) {
  const { w, h, u } = l, k = hp(), n = k.degrees.length, now = mod(H.progress(k, T).n, n), W = Math.min(96 * u, w / 4), x = w / 2 - W * (n - 1) / 2;
  for (let i = 0; i < n; i++) write(l, chord(H.chordPcs(k, i)), x + i * W, h - 10 * u, 24, i === now ? l.mark : l.soft, 'center');
}
/** The point of the rim that a tap means, or -1 in the middle. x, y: 0 to 1. */
export function pointAt(x: number, y: number): number { const { w, h } = box(), q = round(w, h, 1), dx = x * w - q.x, dy = y * h - q.y; return Math.hypot(dx, dy) < q.side * MIDDLE ? -1 : Math.round(mod((Math.atan2(dy, dx) + Math.PI / 2) / TAU, 1) * 8) % 8; }

// ---- the pad ----
let played = false;
/** One finger on the pad, on the picture and on the strip. */
function touchOf(l: Lay, t: Finger, X: (x: number) => number, Y: (y: number) => number, now: number, gone: boolean) {
  const { g, u } = l, c = l.col[[0, 3, 2, 5][t.slot]]; g.strokeStyle = c; g.lineWidth = 4 * u; g.lineCap = 'round';
  for (let k = 1; k < t.trail.length; k++) { const a = t.trail[k - 1], b = t.trail[k], v = 1 - (now - b[2]) / .7; if (v <= 0) continue; g.globalAlpha = v; g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.stroke(); } g.globalAlpha = 1; g.lineCap = 'butt';
  if (!gone) dot(g, X(t.x), Y(t.y), 26 * u, c);
}
function pad(l: Lay, { T, now }: Now) {
  const { g, w, u } = l, h = l.h - foot(l.h, u), [lo, hi] = padRange(), Y = (n: number) => h * (hi - n) / (hi - lo), sc = scalePcs(), k = hp(), pcs = H.chordPcs(k, H.progress(k, T).n);
  for (let n = Math.ceil(lo); n <= hi; n++) { const p = mod(n, 12); if (!sc.includes(p)) continue; const on = pcs.includes(p), y = Math.round(Y(n)), name = on && y > 10 * u && y < h - 6 * u; g.fillStyle = on ? l.mark : l.soft; g.globalAlpha = on ? .75 : .3; g.fillRect(name ? 48 * u : 8 * u, y - (on ? u : u / 2), w - (name ? 56 : 16) * u, on ? 2 * u : u); g.globalAlpha = 1; if (name) write(l, noteName(n), 8 * u, y + 5 * u, 14, l.mark); }
  // the voices that are held under the finger, in their colours: they go over to the next chord as they sound
  padNow(T).slice(0, 8).forEach((n, i) => { const y = Y(n); if (y < 0 || y > h) return; g.fillStyle = l.col[i % 6]; g.globalAlpha = C.playing ? 1 : .55; g.fillRect(48 * u, y - 1.5 * u, w - 56 * u, 3 * u); g.globalAlpha = 1; });
  if (foot(l.h, u)) chords(l, T);
  if (fingers.size) played = true; const many = fingers.size > 2;
  for (const t of ghosts) touchOf(l, t, x => x * w, y => y * h, now, true);
  for (const t of fingers.values()) if (!t.fixed) {
    touchOf(l, t, x => x * w, y => y * h, now, false); const y = Y(padPitch(t, now)), x = t.x * w, right = x > w / 2; g.fillStyle = l.mark; g.fillRect(x - 40 * u, y - 1.5 * u, 80 * u, 3 * u);
    if (many) write(l, noteName(t.target), x, y > 70 * u ? y - 36 * u : y + 56 * u, 24, l.mark, 'center'); else write(l, noteName(t.target), x + (right ? -52 : 52) * u, Math.max(44 * u, Math.min(h - 10 * u, y - 14 * u)), 46, l.mark, right ? 'right' : 'left');
  }
  if (!played && !fingers.size) { const y = h / 2; g.fillStyle = l.page; g.fillRect(w / 2 - 130 * u, y - 34 * u, 260 * u, 62 * u); write(l, SAY.pad, w / 2, y - 4 * u, 28, l.mark, 'center'); write(l, SAY.padMore, w / 2, y + 18 * u, 14, l.soft, 'center'); }
}
/** A place on the picture as a place on the pad: the chords stand under it. */
export const padY = (y: number) => { const { h } = box(); return Math.min(1, y * h / (h - foot(h, 1))); };
/** The same pad on the strip: u along it is the note, c across it the brightness. */
export function padStrip({ g, w, h, upright, ink }: { g: Pen; w: number; h: number; upright: boolean; ink: { mark: string; soft: string; plane: string } }) {
  const l: Lay = { g, w, h, u: 1, col: light(ink.plane) ? COL.light : COL.dark, mark: ink.mark, soft: ink.soft, page: ink.plane }, [lo, hi] = padRange(), long = upright ? h : w, across = upright ? w : h, at = (n: number) => { const v = (n - lo) / (hi - lo); return upright ? long * (1 - v) : long * v; }, sc = scalePcs(), k = hp(), pcs = H.chordPcs(k, H.progress(k, turnNow()).n);
  g.save(); g.fillStyle = ink.plane; g.fillRect(0, 0, w, h);
  for (let n = Math.ceil(lo); n <= hi; n++) { const p = mod(n, 12); if (!sc.includes(p)) continue; const on = pcs.includes(p), a = Math.round(at(n)); g.fillStyle = on ? l.mark : l.soft; g.globalAlpha = on ? .8 : .4; const z = on ? 2 : 1, from = upright && on ? 38 : 0; if (upright) g.fillRect(from, a - z / 2, across - from, z); else g.fillRect(a - z / 2, 0, z, across - (on ? 20 : 0)); g.globalAlpha = 1; if (on && a > 14 && a < long - 14) upright ? write(l, noteName(n), 6, a + 5, 13, l.mark) : write(l, noteName(n), a, h - 5, 13, l.mark, 'center'); }
  const now = S.now(); for (const t of fingers.values()) if (!t.fixed) touchOf(l, t, x => (upright ? x : 1 - t.y) * w, y => (upright ? y : 1 - t.x) * h, now, false);
  g.restore();
}

// ---- bloom: time goes to the right, the voices are lines, the past is bright ----
const range = () => { const b = bp(), p = typeof b.progression === 'object' ? b.progression : B.PROGRESSIONS[b.progression], all = [...B.stage(b, -1), ...p.stages.flat()]; return [Math.min(...all) - 2, Math.max(...all) + 2]; };
/** Where all stands: with less motion the picture rests, and the head goes over it. */
function place(w: number, h: number, u: number, T: number, still: boolean) { const L = C.P.stageLaps, H2 = h - foot(h, u), [lo, hi] = range(), span = ACROSS * L, mid = still ? (Math.floor(T / span) + .5) * span : T, x = (t: number) => w / 2 + (t - mid) / span * w; return { L, x, head: x(T), time: (x: number) => mid + (x - w / 2) / w * span, y: (n: number) => EDGE * H2 + (1 - 2 * EDGE) * H2 * (hi - n) / (hi - lo), H2, span, mid }; }
function bloom(l: Lay, { T, still }: Now, s: St) {
  const { g, w, h, u, col } = l, q = place(w, h, u, T, still), n = progOf(s.work).stages.length, sel = picked(s), from = Math.floor((q.mid - q.span / 2) / q.L), to = Math.ceil((q.mid + q.span / 2) / q.L), b = bp(), v = padNow(T);
  for (let k = from; k < to; k++) { const x = q.x(k * q.L), W = w / ACROSS; if (sel && mod(k, n) === sel.stage && k >= 0) { g.fillStyle = l.mark; g.globalAlpha = .1; g.fillRect(x, 0, W, q.H2); g.globalAlpha = 1; } g.fillStyle = l.soft; g.globalAlpha = .4; g.fillRect(Math.round(x), 0, Math.max(1, u), q.H2); g.globalAlpha = 1; if (k >= 0) write(l, String(mod(k, n) + 1), x + W / 2, q.H2 - 6 * u, 13, k === Math.floor(T / q.L) ? l.mark : l.soft, 'center'); }
  // the lines are the pitches of the pad itself, so what is seen is what sounds. A sample for each 4 px is enough for the eye
  const many = Math.max(24, Math.min(140, Math.round(w / u / 4))), past: [number, number[]][] = [], next: [number, number[]][] = [[q.head, v]]; for (let i = 0; i <= many; i++) { const t = q.time(w * i / many); if (t < T) past.push([q.x(t), C.manual ? padNow(t) : B.voicesAt(b, t)]); else next.push([q.x(t), C.manual ? padNow(t) : B.voicesAt(b, t)]); } past.push([q.head, v]);
  for (const [pts, a, z] of [[next, .5, 1.5], [past, 1, 2.5]] as const) for (let k = 0; k < 8; k++) { g.strokeStyle = col[k % 6]; g.globalAlpha = a; g.lineWidth = (sel?.voice === k ? z + 2.5 : z) * u; g.beginPath(); pts.forEach(([x, p], i) => { i ? g.lineTo(x, q.y(p[k])) : g.moveTo(x, q.y(p[k])); }); g.stroke(); }
  g.globalAlpha = .6; g.fillStyle = l.mark; g.fillRect(q.head - u / 2, 0, u, q.H2 - 22 * u); g.globalAlpha = 1;
  for (let k = 0; k < 8; k++) { const y = q.y(v[k]); if (sel?.voice === k) dot(g, q.head, y, 11 * u, l.mark); dot(g, q.head, y, 8.5 * u, l.page); dot(g, q.head, y, 6 * u, col[k % 6]); }
  if (foot(h, u)) { const k = mod(Math.floor(T / q.L), n), p = progOf(s.work).stages[k]; write(l, `${k + 1}`, 10 * u, h - 10 * u, 28, l.mark); g.font = `400 ${28 * u}px ${FONT}`; write(l, `/ ${n}`, 14 * u + g.measureText(`${k + 1}`).width, h - 10 * u, 14, l.soft); g.font = `400 ${14 * u}px ${FONT}`; const names = [...new Set(p.map(x => NAMES[mod(Math.round(x), 12)]))]; write(l, names.join('  '), w - 10 * u, h - 11 * u, 14, l.soft, 'right'); }
}
/** The stage and the line under a finger; voice -1: no line is near. */
export function lineAt(x: number, y: number, s: St): { stage: number; voice: number; note: number } | null {
  const { w, h } = box(), q = place(w, h, 1, turnNow(), calm()), t = q.time(x * w); if (t < 0 && Math.floor(t / q.L) < -1) return null;
  const v = padNow(t); let voice = -1, near = 22; for (let k = 0; k < 8; k++) { const d = Math.abs(q.y(v[k]) - y * h); if (d < near) { near = d; voice = k; } } return { stage: mod(Math.floor(t / q.L), progOf(s.work).stages.length), voice, note: voice < 0 ? 0 : v[voice] };
}
let had = { w: 390, h: 480 };
/** The size of the picture on the screen, px of the page. The second, small picture is the same one, only smaller. */
const box = () => had;

// Generative melody. No audio here: pure data, so node can test it.
// One cycle = one breath: a list of events { s: step, n: note, v: velocity, off: seconds after the step, decay: tail × this }.
// n = -1 ding (low centre note), -2 shell tap, 0..span-1 index into the scale notes.
// Each mood has a formula (engine/moods.js). Three hand layers sound together (SPEC §15): the left hand (bassCell, tapCell),
// a melody that answers it off the beat (melodyCell), and the two hands together (ding with a tone, two tones, rolls).
// opts.breath names the breath pattern (engine/breath.js). Loudness follows its "size"; in a hold only a ding at its start sounds.
import { size, cycle, marks, curve, DEFAULT } from './breath.js';
import { rng as row } from '../engines/random.js';
export const rng = seed => row(seed).next; // the melody takes its numbers from a function
// Loudness follows the breath clock: x = place in the cycle, 0..1.
const shape = id => { const c = cycle(id); return x => size(id, x * c); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// What a caller gets when it gives no formula (the tests): a plain minor profile on D Kurd with the 3-3-2 groove.
const PLAIN = { group: 4, bar: 16, style: 'tresillo', chords: [[-1, 0, 3, 5, 7]], stable: [-1, 0, 3], contour: 'arch', intervalWeights: { 0: 0.08, 1: 0.42, 2: 0.32, 3: 0.13, 4: 0.05 },
  chordBias: 2, clashWindow: 1.5, bassCell: [0, 6, 12], melodyCell: [3, 8, 10, 14], tapCell: [4, 12], dyadProb: 0.3, dingDyadProb: 0.4, strumMs: 16,
  rollProb: 0.2, rollStyle: 'pickup', ghostProb: 0.1, swing: 0 };
const KURD = [57, 58, 60, 62, 64, 65, 67, 69], CONSONANT = [3, 4, 5, 7, 8, 9, 12];
const full = o => ({ steps: 16, density: 0.45, span: 8, breath: DEFAULT, midiNotes: KURD, ...PLAIN, ...o });
// The time between two notes of a roll: half a step, never under 75 ms. A cascade has its own spacing.
const rollStep = dt => Math.max(0.075, dt * 0.5), CASCADE = 0.095;
// The speed of a mood for the slider's place 0..1: the low end of its range at 0, 1 at the slider's default (0.3), the
// high end at 1. The step count of the mood is multiplied by it (engine/main.js).
export const speedFor = (rate, [lo, hi] = [1, 1]) => { const x = clamp(rate, 0, 1); return x <= 0.3 ? lo + (1 - lo) * x / 0.3 : 1 + (hi - 1) * (x - 0.3) / 0.7; };

// The step where the first `out` phase starts: the first breakpoint of "size" after which it falls.
export function exhaleStep(id, steps) {
  const p = curve(id), i = p.findIndex((q, k) => k < p.length - 1 && p[k + 1][1] < q[1]);
  return Math.round(p[Math.max(0, i)][0] * steps / cycle(id)) % steps;
}

// The base of a phrase: where each hand falls in the cycle, and one set of seeded numbers for each note. It is never
// changed; each cycle of the phrase is read from it (realize), so A can come back exactly and the groove holds.
// bass: the left hand (step 0 and the start of the out-breath carry the weight; the other steps of bassCell sound or rest).
// slots: the melody (a fixed part of melodyCell). taps: shell taps of tapCell on steps with no note. A slot may carry a
// roll; the steps a roll reaches are checked here, so nothing lands in a hold.
function makeBase(r, o) {
  const { steps, group, bar } = o, dt = cycle(o.breath) / steps, mark = marks(o.breath, steps), ex = exhaleStep(o.breath, steps);
  const play = s => s >= 0 && s < steps && mark[s] === 'play', stepAt = (s, off) => Math.floor((s * dt + off) / dt + 1e-6);
  const open = (s, a, b) => { for (let q = stepAt(s, a); q <= stepAt(s, b); q++) if (!play(q)) return false; return true; }; // every step from a to b seconds around s plays
  const nums = () => ({ u: r(), u2: r(), u3: r(), u4: r(), j: r(), vj: r() });
  const tile = cell => { const out = []; for (let b0 = 0; b0 < steps; b0 += bar) cell.forEach((c, i) => { if (c < bar && play(b0 + c)) out.push({ s: b0 + c, i, bar: b0 / bar }); }); return out; };
  const swell = o.style === 'swell', rubato = o.style === 'rubato', lastBar = Math.ceil(steps / bar) - 1;
  // left hand
  const keep = clamp(0.45 + 0.7 * o.density, 0.2, 0.95), cellSteps = tile(o.bassCell);
  let bass = [{ s: 0, kind: 'ding', main: true, ...nums() }];
  for (const q of cellSteps) { const u = r(), k = r(), n = nums(), head = q.i === 0 && o.bassCell[0] === 0 && !rubato; // head: a bar starts
    if (q.s === 0 || swell || (!head && u > keep * (q.bar === lastBar ? 0.85 : 1))) continue;
    bass.push({ s: q.s, kind: head || rubato || k < 0.5 ? 'ding' : 'root', main: head || rubato, ...n }); } // Mystic: each sparse anchor is a full ding
  const exU = r(), exN = nums(), onCell = cellSteps.some(q => q.s === ex);
  if (ex > 0 && play(ex) && steps >= 12 && (onCell && !swell || exU < 0.5)) { bass = bass.filter(b => b.s !== ex); bass.push({ s: ex, kind: 'ding', main: true, ...exN }); }
  bass.sort((a, b) => a.s - b.s);
  // melody: a fixed part of the cell. Sleep keeps 2 to 4 moments in a cycle, the first step and the out-breath anchor counted.
  const act = clamp(0.5 + 0.7 * o.density, 0.2, 0.95), cand = tile(o.melodyCell).filter(q => q.s > 0).map(q => ({ ...q, pick: r(), ...nums() }));
  let mel;
  if (swell) { const want = Math.max(1, 1 + Math.floor(r() * 3) - (bass.length - 1)); mel = [...cand].sort((a, b) => a.pick - b.pick).slice(0, want); }
  else { mel = cand.filter(q => q.pick < act);
    for (let t = 0; mel.length < 3 && t < 200; t++) { const s = 1 + Math.floor(r() * (steps - 1)); if (play(s) && !mel.some(q => q.s === s)) mel.push({ s, i: 1, bar: Math.floor(s / bar), ...nums() }); } }
  mel.sort((a, b) => a.s - b.s);
  if (rubato && steps >= 2 * bar) { // no steady beat: the second bar never repeats the first
    const rel = k => [...bass, ...mel].filter(q => Math.floor(q.s / bar) === k).map(q => q.s % bar).sort((a, b) => a - b).join();
    if (rel(0) === rel(1)) { const i = mel.findLastIndex(q => Math.floor(q.s / bar) === 1); if (i >= 0) mel.splice(i, 1); else bass = bass.filter(b => Math.floor(b.s / bar) !== 1); }
  }
  // accents and rolls
  const rs = rollStep(dt), strum = o.strumMs / 1000, slots = []; let mute = -1;
  for (const q of mel) {
    if (q.s <= mute) continue; // a cascade rings into silence
    const busy = s => bass.some(b => b.s === s) || mel.some(m => m.s === s && m.s > mute);
    const accent = swell || rubato || q.s % group === 0 || q.i % 2 === 0, sl = { s: q.s, accent, u: q.u, u2: q.u2, u3: q.u3, u4: q.u4, j: q.j, vj: q.vj, roll: null, count: 0 };
    const want = r() < o.rollProb, cu = r(), mu = r();
    if (want && accent && play(Math.min(steps - 1, q.s + 1))) switch (o.rollStyle) {
      case 'pickup': if (open(q.s, -rs, 0)) sl.roll = 'pickup'; break;
      case 'arp3': if (open(q.s, 0, 2 * rs) && !busy(stepAt(q.s, 2 * rs))) { sl.roll = 'arp3'; sl.count = 2; } break;
      case 'upRun': case 'fastRoll': { sl.count = cu < 0.5 && open(q.s, 0, 2 * rs) && !busy(stepAt(q.s, 2 * rs)) ? 2 : 1; if (open(q.s, 0, sl.count * rs)) sl.roll = o.rollStyle; break; }
      case 'cascade': { sl.count = cu < 0.5 ? 3 : 4; if (open(q.s, 0, (sl.count - 1) * CASCADE)) { sl.roll = 'cascade'; mute = q.s + 4 + Math.floor(mu * 3); } break; }
      case 'echo': if (open(q.s, 0, strum + 2 * rs) && !busy(stepAt(q.s, strum + 2 * rs))) sl.roll = 'echo'; break;
    }
    slots.push(sl);
  }
  const taps = [];
  for (const q of tile(o.tapCell)) { const u = r(), v = r(); if (u < o.ghostProb && !bass.some(b => b.s === q.s) && !slots.some(m => m.s === q.s)) taps.push({ s: q.s, v: 0.18 + 0.18 * v }); }
  return Object.freeze({ bass, slots, taps, ex, mark });
}

// Where the melody wants to be: an index into the scale notes, from the place in the cycle and the breath.
function target(contour, { x, z, top, inhale, beat, prev }) {
  switch (contour) {
    case 'pendulum': return Math.min(top, 3.5 + 1.5 * Math.sin(4 * Math.PI * x));
    case 'ascend': return inhale ? 1.5 + z * (top - 1.5) : 3.5 + z * (top - 3.5);
    case 'ostinato': return beat % 2 ? Math.min(top, 5) : 1;
    case 'wide': return prev === null ? top / 2 : prev < top / 2 ? top - 1 : 1;
    case 'descend': return inhale ? top * 0.6 : 2 + z * (top * 0.6 - 2);
    default: return 1 + z * (top - 2); // arch
  }
}

// One cycle of the phrase. idx = the cycle's number in the phrase: its chord is chords[idx mod count], and
// idx mod 4 gives A, A' (the last two melody notes vary), A, B (the last two vary and the last note lands on a stable tone).
// before = the events of the cycle before, so the semitone guard also sees across the cycle line.
// Loudness: first step > melody accent > off-beat answer > tap; the breath moves it a little. Tails (decay): ding anchors
// and two-hand notes 1.0 to 1.1, off-beat answers 0.85, roll notes 0.6 to 0.7.
function realize(base, o, idx = 0, before = []) {
  const { steps, span, group, midiNotes: midi } = o, sec = cycle(o.breath), dt = sec / steps, loud = shape(o.breath), strum = o.strumMs / 1000, rs = rollStep(dt);
  const chord = new Set(o.chords[idx % o.chords.length]), phase = idx % 4, last = base.slots.length - 1, top = span - 1;
  const tones = [...chord].filter(p => p >= 0 && p < span).sort((a, b) => a - b), swell = o.style === 'swell';
  const recent = before.filter(e => e.n >= 0 && e.n < span).map(e => ({ m: midi[e.n], t: e.s * dt + (e.off ?? 0) - sec }));
  const clash = (p, t) => recent.some(q => Math.abs(midi[p] - q.m) === 1 && Math.abs(t - q.t) < o.clashWindow);
  const ev = [], used = new Map(), low = new Set(base.bass.map(b => b.s));
  const put = (s, n, v, off, decay) => { ev.push({ s, n, v: clamp(v, 0.05, 1), off, decay }); if (n >= 0) { recent.push({ m: midi[n], t: s * dt + off }); used.set(s, (used.get(s) ?? new Set()).add(n)); } };
  const free = (p, s, off) => p >= 0 && p < span && !used.get(s)?.has(p) && !clash(p, s * dt + off);
  const jit = (q, s) => (s ? Math.max(base.mark[s - 1] === 'play' ? -1 : 0, (s % 2 ? o.swing : 0) - 0.004 + 0.014 * q.j) : 0), // never early into a hold
    strumOf = q => strum * (1 + 0.2 * (q.j - 0.5));
  let prev = null, leap = 0, i = -1;
  for (const q of [...base.bass.map(b => ({ ...b, bass: true })), ...base.slots].sort((a, b) => a.s - b.s || Number(!!b.bass) - Number(!!a.bass))) {
    const s = q.s, z = loud(s / steps), off = jit(q, s);
    if (q.bass) { // the left hand
      const roots = [0, 1, 2].filter(p => free(p, s, off)), inChord = roots.filter(p => chord.has(p)), from = inChord.length ? inChord : roots;
      if (q.kind === 'root' && from.length) { put(s, from[Math.floor(q.u * from.length)], 0.5 + 0.12 * q.vj, off, 1.0); continue; }
      const v = s === 0 ? 0.85 : q.main ? (s === base.ex ? 0.58 : 0.7) + 0.1 * z : 0.45 + 0.2 * q.vj;
      put(s, -1, v, off, s === 0 ? 1.1 : q.main ? 1.05 : 1.0);
      if (q.main && q.u2 < o.dingDyadProb) { // the ding with an upper chord tone; Sleep rolls a chord of two or three tones on the first step
        const up = tones.filter(p => p >= 2), n0 = Math.floor(q.u3 * up.length), count = swell && s === 0 ? 2 + (q.u4 < 0.5 ? 1 : 0) : 1; let k = 0;
        for (let c = 0; c < up.length && k < count; c++) { const p = up[(n0 + c) % up.length], o2 = off + strumOf(q) * (k + 1); if (free(p, s, o2)) { put(s, p, v * 0.82 * 0.92 ** k, o2, 1.05); k++; } }
      }
      continue;
    }
    i++; // the melody
    const u = (phase === 1 || phase === 3) && i >= last - 1 ? (q.u + 0.38 * phase) % 1 : q.u, near = low.has(s - 1) || low.has(s) || low.has(s + 1);
    const goal = target(o.contour, { x: s / steps, z, top, inhale: s < base.ex, beat: Math.floor(s / group), prev });
    const w = []; let clean = 0;
    for (let p = 0; p < span; p++) {
      let k = chord.has(p) ? o.chordBias : 1 / o.chordBias;
      if (prev !== null) {
        const d = p - prev; k *= o.intervalWeights[Math.min(4, Math.abs(d))] ?? 0.02;
        if (Math.abs(leap) >= 3 && d * leap < 0 && Math.abs(d) <= 2) k *= 2;                                  // fill the gap after a leap
        if (o.contour === 'ostinato' && ((prev === 3 && p === 4) || (prev === 4 && p === 3))) k *= 1.6;     // Hijaz: E♭ to F♯
      }
      k *= 0.15 + Math.exp(-((p - goal) ** 2) / (2 * (span * 0.28) ** 2));                                    // contour
      if (near) k *= p >= 2 ? 1.5 : 0.25;                                                                     // over a low note the melody stays up
      if (phase === 3 && i === last && o.stable.includes(p)) k *= 10;                                          // cadence
      if (used.get(s)?.has(p)) k = 0;
      w.push(k); if (k > 0 && !clash(p, s * dt + off)) clean += k;
    }
    for (let p = 0; p < span; p++) if (clash(p, s * dt + off)) w[p] *= clean > 0 ? 0 : 0.02;                 // semitone guard
    let sum = 0; for (const k of w) sum += k;
    let n = 0, acc = u * sum; while (n < top && ((acc -= w[n]) > 0 || w[n] === 0)) n++;
    if (w[n] === 0) n = w.findIndex(k => k > 0);
    if (n < 0) continue;
    leap = prev === null ? 0 : n - prev; prev = n;
    const v = clamp((q.accent ? 0.42 + 0.26 * z : 0.32 + 0.2 * z) + (s % group === 0 ? 0.05 : 0) + (q.vj - 0.5) * 0.1, 0.15, 1);
    const pair = q.accent && q.u2 < o.dyadProb ? [...Array(span).keys()].filter(p => p % 2 !== n % 2 && CONSONANT.includes(Math.abs(midi[p] - midi[n])) && free(p, s, off + strumOf(q))) : [];
    const cascade = q.roll === 'cascade';
    put(s, n, cascade ? 0.72 * (0.85 + 0.15 * z) : v, off, pair.length ? 1.05 : q.accent ? 1.0 : 0.85);
    if (pair.length) put(s, pair[Math.floor(q.u3 * pair.length)], v * 0.8, off + strumOf(q), 1.0); // a second note with the other hand
    if (q.roll === 'pickup') { const p = [n - 1, n + 1, n - 2, n + 2].find(p => free(p, s, off - rs)); if (p !== undefined) put(s, p, v * 0.55, off - rs, 0.7); } // one soft note before
    if (cascade) { // two or three more chord tones, fast and fading, then silence (the base keeps the next steps empty)
      const line = [...tones.filter(p => p > n), ...tones.filter(p => p < n)]; let k = 1;
      for (const p of line) { if (k >= q.count) break; if (free(p, s, off + k * CASCADE)) { put(s, p, [0.72, 0.58, 0.46, 0.36][k] * (0.85 + 0.15 * z), off + k * CASCADE, 0.95); k++; } }
    }
    if (q.roll === 'arp3') { // a wave of chord tones: up on the in-breath, down on the out-breath
      const dir = s < base.ex ? 1 : -1; let cur = n;
      for (let k = 1; k <= q.count; k++) { const p = (dir > 0 ? tones : [...tones].reverse()).find(p => (p - cur) * dir > 0 && free(p, s, off + k * rs)); if (p === undefined) break; put(s, p, v * (0.82 - 0.12 * k), off + k * rs, 0.85); cur = p; }
    } else if (q.roll === 'upRun' || q.roll === 'fastRoll') { // one or two fast notes, the hands in turn, upward; Energy crosses E♭ and F♯
      let cur = n;
      for (let k = 1; k <= q.count; k++) { const ok = p => free(p, s, off + k * rs), other = p => p > cur && p % 2 !== cur % 2 && ok(p);
        const p = q.roll === 'fastRoll' && (cur === 3 || cur === 4) && ok(7 - cur) ? 7 - cur : tones.find(other) ?? [...Array(span).keys()].find(other);
        if (p === undefined) break; put(s, p, v * (0.78 - 0.08 * k), off + k * rs, 0.6); cur = p; }
    } else if (q.roll === 'echo' && pair.length) { // one very soft high tone after a rolled chord
      const p = [...tones].reverse().find(p => p >= 2 && free(p, s, off + strum + 2 * rs)); if (p !== undefined) put(s, p, 0.24 + 0.1 * q.u4, off + strum + 2 * rs, 1.15);
    }
  }
  for (const g of base.taps) ev.push({ s: g.s, n: -2, v: g.v, off: 0, decay: 0.55 });
  base.mark.forEach((m, s) => { if (m === 'ding' && !ev.some(e => e.s === s)) ev.push({ s, n: -1, v: 0.5, off: 0, decay: 1.0 }); }); // the start of a hold
  return ev.sort((a, b) => a.s - b.s || Number(b.n === -1) - Number(a.n === -1) || a.off - b.off);
}

// One cycle from a new base. opts.cycleIdx chooses the cycle of the phrase (0 = A).
export function newMotif(r, opts = {}) { const o = full(opts); return realize(makeBase(r, o), o, opts.cycleIdx ?? 0); }
// One small change to a list of events: a note moves one step in the scale, leaves, or a soft note arrives.
export function mutate(r, motif, { steps = 16, span = 8, breath = DEFAULT } = {}) {
  const mark = marks(breath, steps), loud = shape(breath);
  const m = motif.map(e => ({ ...e })), idx = m.map((e, i) => (e.n >= 0 ? i : -1)).filter(i => i >= 0);
  if (!idx.length) return m;
  const k = idx[Math.floor(r() * idx.length)], roll = r();
  if (roll < 0.6) m[k].n = clamp(m[k].n + (r() < 0.5 ? -1 : 1), 0, span - 1);
  else if (roll < 0.8 && idx.length > 3) m.splice(k, 1);
  else {
    const free = []; for (let s = 1; s < steps; s++) if (!m.some(e => e.s === s) && mark[s] === 'play') free.push(s);
    if (free.length) { const s = free[Math.floor(r() * free.length)];
      m.push({ s, n: clamp(m[k].n + (r() < 0.5 ? -1 : 1), 0, span - 1), v: 0.3 + 0.3 * loud(s / steps), off: 0, decay: 0.85 }); }
  }
  return m.sort((a, b) => a.s - b.s);
}
// rate 0 = a phrase stays about 5 minutes. rate 1 = about 20 seconds.
export const repeatsFor = rate => Math.round(2 + 28 * (1 - clamp(rate, 0, 1)) ** 1.5);

// The phrase clock. Ask for one cycle at a time. A phrase is one base read as A, A', A, B, again and again, with the
// chord moving on each cycle, until the clock (rate) replaces the base.
const KEYS = ['id', 'scale', 'density', 'steps', 'span', 'breath'];
export class Stream {
  constructor(seed = Date.now(), opts = {}) { this.r = rng(seed); this.opts = opts; this.base = null; this.motif = null; this.cycleIdx = 0; this.age = 0; this.changes = 0; this.rest = false; }
  set(opts) { if (KEYS.some(k => opts[k] !== this.opts[k])) { this.motif = null; this.base = null; this.cycleIdx = 0; } this.opts = opts; }
  skip() { this.age = Infinity; }
  nextCycle(rate = 0.3) {
    const o = full(this.opts);
    if (!this.base) { this.base = makeBase(this.r, o); this.age = 0; this.cycleIdx = 0; }
    else if (this.age >= repeatsFor(rate)) {
      this.changes++; this.age = 0;
      if (this.changes % 4 === 0 && !this.rest) { // a breath of near silence before a fully new phrase
        this.rest = true; this.age = Infinity; return this.motif = [{ s: 0, n: -1, v: 0.7, off: 0, decay: 1.1 }];
      }
      this.rest = false; this.base = makeBase(this.r, o); this.cycleIdx = 0;
    }
    this.age++;
    return this.motif = realize(this.base, o, this.cycleIdx++, this.motif ?? []);
  }
}

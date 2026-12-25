// Handpan voice: modal synthesis. One note = fundamental + octave + fifth above the octave
// (the three partials that a handpan tone field is tuned to). A strike is: a dull thump of the hand, a short metallic
// twang 10 ms later, then the tuned tones with a long tail.
// Scales: ding (low centre note) + 8 tone fields, as MIDI numbers. Sources: docs/scales.md.
import { hz } from '../engines/pitch.js';
export const SCALES = {
  'D Kurd':      { ding: 50, notes: [57, 58, 60, 62, 64, 65, 67, 69], kind: 'natural minor' },
  'D Celtic':    { ding: 50, notes: [57, 60, 62, 64, 65, 67, 69, 72], kind: 'minor, six notes' },
  'D SaBye':     { ding: 50, notes: [55, 57, 59, 61, 62, 64, 66, 69], kind: 'major' },
  'D Hijaz':     { ding: 50, notes: [57, 60, 62, 63, 66, 67, 69, 72], kind: 'Middle Eastern' },
  'D Akebono':   { ding: 50, notes: [57, 58, 62, 64, 65, 69, 70, 74], kind: 'Japanese, five notes' },
  'F Low Pygmy': { ding: 53, notes: [55, 56, 60, 63, 65, 67, 68, 72], kind: 'five notes' },
};
export const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

const noiseCache = new WeakMap();
export function noise(ctx, kind = 'white', sec = 6) {
  let c = noiseCache.get(ctx); if (!c) noiseCache.set(ctx, c = {});
  if (c[kind]) return c[kind];
  const n = Math.floor(sec * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    if (kind === 'brown') { // close the loop without a step
      const f = Math.floor(0.05 * ctx.sampleRate);
      for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }
    }
  }
  return c[kind] = b;
}

function impulse(ctx, sec) {
  const n = Math.floor(sec * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.45 * t); // darker with time
      d[i] = lp * (1 - t) ** 2.6;
    }
  }
  return b;
}

// Signal path: voices -> tone (lowpass) -> dry + reverb -> limiter -> master. The ambient layers enter at master, after
// the limiter (SPEC §14): through it they drove it and it pumped the pan and the layers together.
// room: the echo of another bus of the same context; making one takes time.
export function makeBus(ctx, dest = ctx.destination, room = impulse(ctx, 3.4)) {
  const input = ctx.createGain(), tone = ctx.createBiquadFilter(), dry = ctx.createGain(), wet = ctx.createGain();
  const conv = ctx.createConvolver(), comp = ctx.createDynamicsCompressor(), master = ctx.createGain();
  tone.type = 'lowpass'; tone.frequency.value = 7000; tone.Q.value = 0.3;
  conv.buffer = room; dry.gain.value = 0.8; wet.gain.value = 0.42; master.gain.value = 0.9;
  comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.3;
  input.connect(tone); tone.connect(dry); tone.connect(conv); conv.connect(wet);
  dry.connect(comp); wet.connect(comp); comp.connect(master); master.connect(dest);
  return { input, tone, wet, master, pre: comp, room };
}

// Live notes of a context, oldest first. Over MAX_VOICES the oldest fades in 30 ms and stops, so a phone never carries
// more than MAX_VOICES tails at once (SPEC §14). A tail that is taken is far down already.
export const MAX_VOICES = 16;
const voices = new WeakMap();
export const liveVoices = (ctx, t = ctx.currentTime) => (voices.get(ctx) ?? []).filter(v => v.end > t).length;

// One struck note. vel 0..1. ding = the low centre note (longer, rounder). pan: -1 left to 1 right (the hand's side).
// attack: seconds of the rise. tapGain: level of the hand noise. The mood's formula gives the last two (engine/moods.js).
// decay: the length of every tone × this, 0.35 to 1.5 (SPEC §15): fast notes and fast moods ring shorter. A body tone never
// ends before its first drop does (attack + 0.3 s), so the two-stage tail of SPEC §13 holds.
export function strike(ctx, out, midi, t, vel = 0.7, { ding = false, bright = 1, pan = 0, attack = 0.004, tapGain = 0.5, decay = 1 } = {}) {
  const f = hz(midi), v = Math.max(0.05, Math.min(1, vel)), scale = Math.max(0.35, Math.min(1.5, decay));
  const g = ctx.createGain(); g.gain.value = 1; let end0 = g;
  if (ctx.createStereoPanner) { end0 = ctx.createStereoPanner(); end0.pan.value = pan; g.connect(end0); }
  end0.connect(out);
  const high = midi < 67 ? 1 : Math.max(0.55, 1 - 0.45 * (midi - 67) / 7); // the high fields stay warm on a phone speaker
  // Partial levels and decays follow a measured real note (audio/pan/c-sharp-3.mp3): strong fifth-above
  // and double octave, which also carry the note on a phone speaker; a short low body tone on the ding.
  // Tail: the two body tones drop fast at first (to 0.38 in 0.3 s) and then ring out slowly, as struck steel does.
  const parts = /** @type {[number, number, number, boolean?][]} */ ([
    [1, 1, ding ? 9 : 6.5, true],
    [1.0025, 0.28, ding ? 7.5 : 5.2, true],        // slow beat = shimmer
    [2, (ding ? 0.5 : 0.42) * bright * (0.6 + 0.4 * v), ding ? 5 : 3.6],
    [3, 0.42 * bright * (0.5 + 0.5 * v) * high, 3.0],
    [4, 0.2 * bright * v * high, 3.6],
  ]);
  if (ding) parts.push([0.55, 0.3, 0.7]);
  let end = 0; const oscs = [];
  for (const [ratio, amp, raw, body] of parts) {
    const o = ctx.createOscillator(), e = ctx.createGain(), peak = 0.17 * v * amp, dec = body ? Math.max(attack + 0.4, raw * scale) : raw * scale;
    o.frequency.value = f * ratio; e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(peak, t + attack);
    if (body) e.gain.exponentialRampToValueAtTime(peak * 0.38, t + attack + 0.3);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(e); e.connect(g); o.start(t); o.stop(t + dec + 0.05); end = Math.max(end, dec); oscs.push(o);
  }
  let list = voices.get(ctx); if (!list) voices.set(ctx, list = []);
  for (let i = list.length - 1; i >= 0; i--) if (list[i].end <= t) list.splice(i, 1);
  while (list.length >= MAX_VOICES) { const old = list.shift(); old.g.gain.setValueAtTime(1, t); old.g.gain.linearRampToValueAtTime(0, t + 0.03);
    for (const o of old.oscs) try { o.stop(t + 0.04); } catch { /* already stopped */ } }
  list.push({ g, oscs, end: t + end });
  // Twang: two short tones that are not in tune with the note, 10 ms after the hand lands, so the metal cuts through
  // after the thump. Harder hits ring more. They are gone in a quarter of a second.
  const tw = Math.max(1800, Math.min(5200, f * 5.4));
  for (const [fr, amp, dec] of [[tw, 0.2, 0.24], [tw * 1.47, 0.11, 0.15]]) {
    const o = ctx.createOscillator(), e = ctx.createGain(), t1 = t + 0.01;
    o.frequency.value = fr; e.gain.setValueAtTime(0, t1);
    e.gain.linearRampToValueAtTime(0.17 * amp * bright * v ** 1.5, t1 + 0.003);
    e.gain.exponentialRampToValueAtTime(0.0001, t1 + dec);
    o.connect(e); e.connect(g); o.start(t1); o.stop(t1 + dec + 0.02);
  }
  thump(ctx, g, t, v * tapGain);
  setTimeout(() => { g.disconnect(); end0.disconnect(); }, (t - ctx.currentTime + end + 0.3) * 1000);
}

// The hand on the steel: a short, dull thump (noise under 600 Hz). It comes first; the twang follows.
function thump(ctx, out, t, vel) {
  const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), e = ctx.createGain();
  s.buffer = noise(ctx); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 0.7;
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.5 * vel, t + 0.003);
  e.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  s.connect(lp); lp.connect(e); e.connect(out);
  s.start(t, Math.random() * 4); s.stop(t + 0.08);
}

// Unpitched hand tap (ghost note).
export function tap(ctx, out, t, vel = 0.3, freq = 2400) {
  const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), e = ctx.createGain();
  s.buffer = noise(ctx); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.1;
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.22 * vel, t + 0.002);
  e.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(bp); bp.connect(e); e.connect(out);
  s.start(t, Math.random() * 4); s.stop(t + 0.07);
}

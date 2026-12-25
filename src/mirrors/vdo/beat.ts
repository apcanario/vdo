// A small beat of its own: a drum, a click, a low tone. Made of nothing but numbers, so an export has the same one.
import { chance, pick } from '../../engine/chance.ts';

const LOW = [55, 65.41, 49, 73.42, 41.2];
let hiss: { rate: number; data: Float32Array<ArrayBuffer> } | null = null;
const noise = (ctx: BaseAudioContext) => { if (hiss?.rate !== ctx.sampleRate) { const data = new Float32Array(Math.round(ctx.sampleRate * .2)); for (let i = 0; i < data.length; i++) data[i] = chance(5, i) * 2 - 1; hiss = { rate: ctx.sampleRate, data }; } const b = ctx.createBuffer(1, hiss.data.length, ctx.sampleRate); b.copyToChannel(hiss.data, 0); return b; };
/** The sounds of one beat, from the time `at` on. n: which beat, long: its seconds. */
export function beat(ctx: BaseAudioContext, out: AudioNode, seed: number, n: number, at: number, long: number) {
  const env = (t: number, top: number, fall: number) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + fall); g.connect(out); return g; };
  const tone = (t: number, from: number, to: number, bend: number, top: number, fall: number, type: OscillatorType = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + bend); o.connect(env(t, top, fall)); o.start(t); o.stop(t + fall + .02); };
  const tick = (t: number, top: number, fall: number, high = 7000) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise(ctx); f.type = 'highpass'; f.frequency.value = high; s.connect(f).connect(env(t, top, fall)); s.start(t); s.stop(t + fall + .02); };
  const bar = Math.floor(n / 4), k = n % 4; tone(at, 132, 46, .09, .75, .3); tick(at + long / 2, .16, .06); if (k % 2) tick(at, .2, .13, 1800);
  for (const q of [.25, .75]) if (chance(seed, n % 16, q * 4) < .42) tick(at + long * q, .09, .035);
  const root = LOW[(Math.floor(chance(seed, 1) * LOW.length) + (bar % 4 === 3 ? 1 : 0)) % LOW.length]; for (const q of [.5, .75]) if (chance(seed, n % 8, 20 + q * 4) < .6) tone(at + long * q, root * pick([1, 1, 1.5, 2], chance(seed, n % 8, 30 + q)), root, .02, .26, long * .42, 'triangle');
}

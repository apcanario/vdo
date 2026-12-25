// What the film hears. The live sound and the recorded one go through the same steps, so an export moves as the film on the screen did.
import type { Beat } from '../../contract.ts';
import type { Ear } from './types.ts';

export const SIZE = 1024;
/** Power of the low, the middle and the high part of a piece of sound, in dB. */
export type Bands = [low: number, middle: number, high: number, all: number];
const re = new Float32Array(SIZE), im = new Float32Array(SIZE), win = Float32Array.from({ length: SIZE }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / SIZE)), EDGE = [[28, 170], [170, 1900], [1900, 9000]];
export function listenTo(x: Float32Array, from: number, rate: number): Bands {
  let j = 0; for (let i = 0; i < SIZE; i++) { re[j] = (x[from + i] ?? 0) * win[i]; im[j] = 0; let b = SIZE >> 1; while (j & b) { j ^= b; b >>= 1; } j |= b; }
  for (let n = 2; n <= SIZE; n <<= 1) { const h = n >> 1, w = -2 * Math.PI / n, c = Math.cos(w), s = Math.sin(w); for (let i = 0; i < SIZE; i += n) { let u = 1, v = 0; for (let k = i; k < i + h; k++) { const a = re[k + h] * u - im[k + h] * v, b = re[k + h] * v + im[k + h] * u; re[k + h] = re[k] - a; im[k + h] = im[k] - b; re[k] += a; im[k] += b; const q = u * c - v * s; v = u * s + v * c; u = q; } } }
  const out: number[] = []; let all = 0; for (const [a, b] of EDGE) { let p = 0; for (let k = Math.max(1, Math.round(a * SIZE / rate)); k <= Math.min(SIZE / 2 - 1, Math.round(b * SIZE / rate)); k++) p += re[k] * re[k] + im[k] * im[k]; p /= SIZE * SIZE / 8; all += p; out.push(10 * Math.log10(p + 1e-9)); }
  return [...out, 10 * Math.log10(all + 1e-9)] as Bands;
}

/** Levels from 0 to 1 that rise at once and fall softly. They measure between the softest and the loudest of the last seconds, so a quiet app moves the poster too, and a held chord
 *  does not freeze it at its end. */
export class Follower {
  ears: Record<Ear, number> = { beat: 0, bass: 0, middle: 0, high: 0, all: 0, none: 0 }; /** The same, but it follows a phrase and not a beat. */ slow: Record<Ear, number> = { beat: 0, bass: 0, middle: 0, high: 0, all: 0, none: 0 }; private top = [-40, -40, -40, -40]; private low = [-60, -60, -60, -60]; /** A low tone is longer than the piece that is looked at: its level is the mean of a few. */ private deep = 0; private was = -90; private hit = 0; private since = 9;
  /** dt: seconds. b: null when there is no sound: then the beat alone moves it. beat: where the film is, in beats; null when the sound has no tempo. hold: 0 to 1, how long a sound is seen. */
  step(dt: number, b: Bands | null, beat: number | null, long: number, hold: number) {
    this.next(dt, b, beat, long, hold); for (const k of Object.keys(this.slow) as Ear[]) this.slow[k] += (this.ears[k] - this.slow[k]) * (1 - Math.exp(-dt / .6));
  }
  private next(dt: number, b: Bands | null, beat: number | null, long: number, hold: number) {
    const fall = .09 + .9 * hold * hold, soft = (k: Ear, v: number, up = .022) => { const e = this.ears[k]; this.ears[k] = e + (v - e) * (1 - Math.exp(-dt / (v > e ? up : fall))); }, near = (n: number) => { const f = ((beat ?? 0) % n) * long; return Math.exp(-f / (.1 + fall * .5)); };
    if (!b) { const t = beat ?? 0; this.ears.beat = near(1) * rise(t, 1, long); this.ears.bass = near(2) * rise(t, 2, long); this.ears.middle = .5 - .5 * Math.cos(Math.PI * t / 2); this.ears.high = near(1) * .6 * rise(t, 1, long); this.ears.all = .5; return; }
    this.deep += (10 ** (b[0] / 10) - this.deep) * (1 - Math.exp(-dt / .045)); const v = ([10 * Math.log10(this.deep + 1e-9), b[1], b[2], b[3]] as Bands).map((x, i) => { const t = this.top[i] = Math.max(x, this.top[i] - dt * 2.2, -62), l = this.low[i] = Math.max(t - 24, Math.min(x, this.low[i] + dt * 3.5)); return x < -66 ? 0 : Math.max(0, Math.min(1, (x - l) / Math.max(10, t - l))) ** 1.5; });
    soft('bass', v[0]); soft('middle', v[1]); soft('high', v[2]); soft('all', v[3]);
    // a beat: by the tempo of the app, as loud as the music is; with no tempo, where the sound jumps up. Never two of them within a third of a second
    this.since += dt; if (beat !== null) this.hit = near(1) * (.35 + .65 * v[3]) * (b[3] > -70 ? 1 : 0); else { const jump = b[3] - this.was; this.hit *= Math.exp(-dt / (.1 + fall * .5)); if (jump > 2.2 && b[3] > this.top[3] - 16 && this.since > .36) { this.hit = 1; this.since = 0; } }
    this.was += (b[3] - this.was) * (1 - Math.exp(-dt / .05)); soft('beat', this.hit, .03);
  }
}
const rise = (t: number, n: number, long: number) => Math.min(1, (t % n) * long / .05);

/** The tempo of a film with no sound, and of one whose sound has none. */
export const OWN: Beat = { long: .6, at: 0, bar: 4 };
/** A loop of whole bars, as near as it can be to the seconds that were asked for; where a bar is much longer than that, of whole beats. */
export function loopOf(seconds: number, b: Beat): number { const bar = b.bar * b.long; return bar > seconds * 1.5 ? Math.max(2, Math.round(seconds / b.long)) : Math.max(1, Math.round(seconds / bar)) * b.bar; }

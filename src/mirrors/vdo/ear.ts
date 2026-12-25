// What the film hears. The live sound and the recorded one go through the same steps, so an export moves as the film on the screen did.
type Ear = 'bass' | 'middle' | 'high' | 'all';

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

/** Seconds from one swell to the next, at least. */
export const GAP = .6;
/** Levels from 0 to 1 that rise at once and fall softly. They measure between the softest and the loudest of the last seconds, so a quiet sound moves the picture too, and a held chord
 *  does not freeze it at its end. */
export class Follower {
  ears: Record<Ear, number> = { bass: 0, middle: 0, high: 0, all: 0 }; private top = [-40, -40, -40, -40]; private low = [-60, -60, -60, -60]; /** A low tone is longer than the piece that is looked at: its level is the mean of a few. */ private deep = 0; private up: Partial<Record<Ear, boolean>> = {}; private since: Record<Ear, number> = { bass: 9, middle: 9, high: 9, all: 9 };
  /** The last blow: how hard it was, and the seconds since it. A blow is where the bass begins to rise, so there are at most two in a second. */ struck = 0; age = 9;
  get heard() { return { ...this.ears, beat: this.struck, age: this.age }; }
  /** dt: seconds. b: null when there is no sound. hold: 0 to 1, how long a sound is seen. */
  step(dt: number, b: Bands | null, hold: number) {
    // a level begins to rise at most twice in a second, whatever the sound does: a fast one makes the picture swell and not flicker
    const fall = .12 + .9 * hold * hold, soft = (k: Ear, v: number, up = .035) => { const e = this.ears[k]; this.since[k] += dt; if (v <= e) this.up[k] = false; else if (!this.up[k]) { if (this.since[k] < GAP) return; this.up[k] = true; this.since[k] = 0; if (k === 'bass') { this.age = 0; this.struck = 0; } } this.ears[k] = e + (v - e) * (1 - Math.exp(-dt / (v > e ? up : fall))); if (k === 'bass' && this.up[k]) this.struck = Math.max(this.struck, this.ears.bass); }; this.age = Math.min(9, this.age + dt);
    if (!b) { for (const k of Object.keys(this.ears) as Ear[]) soft(k, 0); return; }
    this.deep += (10 ** (b[0] / 10) - this.deep) * (1 - Math.exp(-dt / .045)); const v = ([10 * Math.log10(this.deep + 1e-9), b[1], b[2], b[3]] as Bands).map((x, i) => { const t = this.top[i] = Math.max(x, this.top[i] - dt * 2.2, -62), l = this.low[i] = Math.max(t - 24, Math.min(x, this.low[i] + dt * 3.5)); return x < -66 ? 0 : Math.max(0, Math.min(1, (x - l) / Math.max(10, t - l))) ** 1.5; });
    soft('bass', v[0]); soft('middle', v[1]); soft('high', v[2]); soft('all', v[3]);
  }
}

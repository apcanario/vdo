// The tempo and the bar of Play. The tempo comes from a finger that taps it, or from what is heard.
/** Beats of a bar. */ export const BAR = 4;
/** Seconds of a beat: 40 to 160 in a minute, as the film can go. */ const SHORT = 60 / 160, LONG = 60 / 40;
/** The bar after this moment. `least`: a tap that comes so close before it waits for the one after. */
export const nextBar = (beat: number, least = .1) => Math.ceil((beat + least) / BAR - 1e-9) * BAR;
/** Taps, in seconds. The third one and each after it give a tempo, and the first tap of a row is the first beat of a bar. */
export class Taps {
  private l: number[] = [];
  /** Gives the seconds of a beat, and which beat this tap is; or only the beat, while there is no tempo yet. */
  tap(t: number): { long: number | null; beat: number } {
    const last = this.l.at(-1); if (last !== undefined && t - last < .15) return { long: null, beat: (this.l.length - 1) % BAR };
    // a pause, or another tempo: a new row
    const mean = this.l.length > 1 ? (last! - this.l[0]) / (this.l.length - 1) : 0; if (last !== undefined && (t - last > 2 || (mean && Math.abs((t - last) / mean - 1) > .35))) this.l = [];
    this.l.push(t); if (this.l.length > 16) this.l = this.l.slice(BAR); const n = this.l.length; let long = n > 2 ? (t - this.l[0]) / (n - 1) : null; if (long) { while (long < SHORT) long *= 2; while (long > LONG) long /= 2; } return { long, beat: (n - 1) % BAR };
  }
}
/** The tempo that is heard: how often the low part of a sound begins anew. It needs some seconds, and says nothing while it is not sure. */
const RATE = 60, KEEP = 8 * RATE;
export class Ear {
  private l: number[] = []; private from = 0; private last = -99; private next = 0;
  /** t: seconds; low: how loud the low part is, in dB, or null for no sound. The answer now and then: seconds of a beat, and a moment on which a beat fell. */
  hear(t: number, low: number | null): { long: number; at: number } | null {
    if (low === null) { this.l = []; this.last = -99; return null; } if (!this.l.length || t - (this.from + this.l.length / RATE) > .5) { this.l = []; this.from = t; this.last = low; this.next = t + 4; }
    const up = Math.max(0, Math.min(18, low - this.last)); this.last = low > this.last ? low : this.last + (low - this.last) * .5; const to = Math.floor((t - this.from) * RATE); while (this.l.length <= to) this.l.push(0); this.l[to] = Math.max(this.l[to], low > -60 ? up : 0);
    if (this.l.length > KEEP) { const n = this.l.length - KEEP; this.l.splice(0, n); this.from += n / RATE; } if (t < this.next) return null; this.next = t + .5; return this.find();
  }
  private find() {
    // each start a little wider, so a beat that is one picture early still meets the others
    const a = this.l, n = a.length, w = a.map((v, i) => v + .7 * ((a[i - 1] ?? 0) + (a[i + 1] ?? 0)) + .3 * ((a[i - 2] ?? 0) + (a[i + 2] ?? 0))), m = w.reduce((s, v) => s + v, 0) / n, x = w.map(v => v - m), same = (d: number) => { let s = 0; for (let i = d; i < n; i++) s += x[i] * x[i - d]; return s / (n - d); }, all = same(0); if (all < .5) return null;
    // two beats and four must fit too: so one beat is found to a small part of a picture. The range is that in which people tap: 75 to 160
    let best = 0, much = -1; for (let q = SHORT * RATE; q <= .8 * RATE; q += .1) { const at = (d: number) => { const i = Math.floor(d), f = d - i; return same(i) * (1 - f) + same(i + 1) * f; }, v = at(q) + at(q * 2) * .9 + (q * 4 < n * .8 ? at(q * 4) * .8 : 0); if (v > much) { much = v; best = q; } }
    if (much / all < .75) return null; let at = 0, sum = -1; for (let p = 0; p < best; p += .5) { let s = 0; for (let i = p; i < n; i += best) s += w[Math.round(i)] ?? 0; if (s > sum) { sum = s; at = p; } } return { long: best / RATE, at: this.from + at / RATE };
  }
}

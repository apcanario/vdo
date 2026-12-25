// Ambient layers. Each layer plays a recording from audio/ if audio/files.json names one.
// If not, a synthesised stand-in plays, so the app works with no files.
import { noise } from './pan.js';
import { curve } from './breath.js';
export const LAYERS = ['rain', 'leaves', 'birds', 'river', 'waves', 'brown'];
// Level of one layer alone. With several layers on, each gets quieter (1 / sqrt(count)).
export const LEVEL = { rain: 0.3, leaves: 0.5, birds: 0.6, river: 0.4, waves: 0.5, brown: 0.5 };

const FILE_GAIN = 2; // recordings are stored at -24 LUFS
// Background (SPEC §14): one level for all layers together. value 0 to 100; the gain is its square, so the low half is fine.
export const bgGain = v => (Math.max(0, Math.min(100, v)) / 100) ** 2;

export class Ambient {
  constructor(ctx, out) {
    this.ctx = ctx; this.buffers = {}; this.live = {}; this.timers = []; this.swell = [];
    this.out = ctx.createGain(); this.out.gain.value = bgGain(70); this.to(out);
    this.gain = {}; for (const n of LAYERS) { const g = ctx.createGain(); g.gain.value = 0; g.connect(this.out); this.gain[n] = g; }
  }
  to(dest) { if (dest === this.dest) return; if (this.dest) this.out.disconnect(); this.out.connect(this.dest = dest); }
  level(v, sec = 0.15) { this.out.gain.setTargetAtTime(bgGain(v), this.ctx.currentTime, Math.max(0.001, sec / 3)); }
  // audio/files.json lists the recordings that exist, for example {"rain":"rain.ogg","river":"river.ogg"}.
  async load(base = 'audio/') {
    let list = {}; try { const r = await fetch(base + 'files.json'); if (r.ok) list = await r.json(); } catch { /* no files */ }
    await Promise.all(Object.entries(list).filter(([n]) => LAYERS.includes(n)).map(async ([n, file]) => {
      // A layer that plays its stand-in keeps it (#start runs one time), so its recording is not kept: rain and waves are 51 MB. It is loaded all the same: the next visit has it from the cache.
      try { const r = await fetch(base + file); if (r.ok) { const b = await this.ctx.decodeAudioData(await r.arrayBuffer()); if (!this.live[n]) this.buffers[n] = b; } } catch { /* stand-in plays */ }
    }));
    return Object.keys(this.buffers);
  }
  // on = the names of the layers that play. Any mix is allowed.
  set(on, sec = 3) {
    const t = this.ctx.currentTime, list = [...on], k = 1 / Math.sqrt(Math.max(1, list.length));
    for (const n of LAYERS) {
      const v = list.includes(n) ? LEVEL[n] * k : 0; if (v > 0 && !this.live[n]) this.#start(n);
      this.gain[n].gain.setTargetAtTime(v, t, sec / 3);
    }
  }
  // The swell follows the breath clock's "size" for one cycle that starts at t0: value = lo + (hi - lo) × size.
  // Only events after t0 are cancelled: the ramp of the cycle before ends exactly at t0 and must stay.
  breathe(t0, id) {
    const pts = curve(id);
    for (const { param, lo, hi } of this.swell) {
      param.cancelScheduledValues(t0 + 0.001); param.setValueAtTime(lo + (hi - lo) * pts[0][1], t0);
      for (const [t, v] of pts.slice(1)) param.linearRampToValueAtTime(lo + (hi - lo) * v, t0 + t);
    }
  }
  stop() { this.timers.forEach(clearTimeout); this.timers = []; }
  #start(n) { this.live[n] = true; (this.buffers[n] ? this.#file(n) : this[`_${n}`]()); }
  #src(kind, off = 0) { const s = this.ctx.createBufferSource(); s.buffer = noise(this.ctx, kind); s.loop = true; s.start(0, off); return s; }
  #filt(type, f, q = 0.7) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  #lfo(hzv, depth, target) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = hzv; g.gain.value = depth; o.connect(g); g.connect(target); o.start(); }
  // Recording, looped with a 2 s crossfade so the seam is not audible.
  #file(n) {
    const ctx = this.ctx, buf = this.buffers[n], xf = Math.min(2, buf.duration / 4), hop = buf.duration - xf;
    const play = at0 => {
      const at = Math.max(at0, ctx.currentTime + 0.05); // a late timer never starts a file in the past (that would cut its fade-in)
      const s = ctx.createBufferSource(), e = ctx.createGain(); s.buffer = buf;
      e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(FILE_GAIN, at + xf);
      e.gain.setValueAtTime(FILE_GAIN, at + hop); e.gain.linearRampToValueAtTime(0, at + buf.duration);
      s.connect(e); e.connect(this.gain[n]); s.start(at); s.stop(at + buf.duration + 0.1);
      this.timers.push(setTimeout(() => play(at + hop), (at + hop - ctx.currentTime - 1) * 1000));
    };
    play(ctx.currentTime + 0.05);
  }
  _brown() { const g = this.ctx.createGain(); g.gain.value = 0.9; this.#src('brown').connect(this.#filt('lowpass', 500)).connect(g).connect(this.gain.brown); }
  _waves() { // swell follows the breath clock (breathe): body 0.1 to 0.9, foam 0.005 to 0.065, the range of the old 10 s sine
    const body = this.ctx.createGain(), foam = this.ctx.createGain(); body.gain.value = 0.5; foam.gain.value = 0.035;
    this.swell.push({ param: body.gain, lo: 0.1, hi: 0.9 }, { param: foam.gain, lo: 0.005, hi: 0.065 });
    this.#src('brown', 1).connect(this.#filt('lowpass', 900)).connect(body).connect(this.gain.waves);
    this.#src('white', 2).connect(this.#filt('bandpass', 2600, 0.5)).connect(foam).connect(this.gain.waves);
  }
  _rain() {
    const g = this.ctx.createGain(), low = this.ctx.createGain(); g.gain.value = 0.11; low.gain.value = 0.25;
    this.#src('white').connect(this.#filt('highpass', 1700)).connect(this.#filt('lowpass', 8500)).connect(g).connect(this.gain.rain);
    this.#src('brown', 3).connect(this.#filt('lowpass', 300)).connect(low).connect(this.gain.rain);
    this.#lfo(0.13, 0.03, g.gain);
  }
  _leaves() { // wind in leaves
    const g = this.ctx.createGain(), hi = this.ctx.createGain(); g.gain.value = 0.3; hi.gain.value = 0.02;
    this.#src('brown', 2).connect(this.#filt('bandpass', 700, 0.4)).connect(g).connect(this.gain.leaves);
    this.#src('white', 1).connect(this.#filt('bandpass', 4200, 0.6)).connect(hi).connect(this.gain.leaves);
    this.#lfo(0.07, 0.18, g.gain); this.#lfo(0.11, 0.015, hi.gain);
  }
  _river() { // steady water with a little bubbling
    const g = this.ctx.createGain(), b = this.ctx.createGain(); g.gain.value = 0.1; b.gain.value = 0.05;
    this.#src('white', 3).connect(this.#filt('highpass', 350)).connect(this.#filt('lowpass', 2600)).connect(g).connect(this.gain.river);
    this.#src('white', 5).connect(this.#filt('bandpass', 1500, 3)).connect(b).connect(this.gain.river);
    this.#lfo(5.3, 0.02, b.gain); this.#lfo(7.9, 0.015, b.gain); this.#lfo(0.21, 0.02, g.gain);
  }
  _birds() { // a few soft calls, left and right
    const bird = () => {
      const ctx = this.ctx, t0 = ctx.currentTime + 0.1, base = 2400 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 3);
      const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(this.gain.birds);
      for (let i = 0; i < n; i++) {
        const t = t0 + i * 0.17, o = ctx.createOscillator(), e = ctx.createGain();
        o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 1.3, t + 0.05); o.frequency.linearRampToValueAtTime(base * 1.05, t + 0.11);
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.06, t + 0.02); e.gain.linearRampToValueAtTime(0, t + 0.12);
        o.connect(e); e.connect(pan); o.start(t); o.stop(t + 0.14);
      }
      this.timers.push(setTimeout(bird, 2500 + Math.random() * 8000));
    };
    this.timers.push(setTimeout(bird, 1200));
  }
}

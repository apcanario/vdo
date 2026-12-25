// The sounds round the pan: rain, leaves, birds, river, waves, brown. The engine makes each of them, or plays a recording of it when it has one.
// Here: a recording is asked for when its sound is wanted. Until it is there the made sound plays, and then it glides over into the recording.
import { Ambient, LAYERS, RECORDINGS } from '#esc';

/** One sound from one source, with a gate of its own. The engine makes a sound softer when it knows that more of them play; the gate does that here. */
interface One { amb: Ambient; gate: GainNode; on: boolean }
/** Seconds: how long a sound waits for its recording before the made one starts; how long one glides into the other. */
const WAIT = 0.9, OVER = 4;

export class Layers {
  private ctx: BaseAudioContext; private out: GainNode; private dest: AudioNode; private bg: number; private files: boolean; private want: string[] = []; private made = new Map<string, One>(); private real = new Map<string, One>(); private asked = new Map<string, Promise<void>>(); private gone = false;
  /** files: false in the build that is one file. */
  constructor(ctx: BaseAudioContext, dest: AudioNode, bg: number, files: boolean) { this.ctx = ctx; this.bg = bg; this.files = files; this.out = ctx.createGain(); this.dest = dest; this.out.connect(dest); }
  /** Which of them play from a recording. */
  get recorded() { return [...this.real.keys()]; }
  /** Which of them sound now as the engine makes them. */
  get sounding() { return [...this.made].filter(([, o]) => o.on).map(([n]) => n); }
  to(dest: AudioNode) { if (dest === this.dest) return; this.out.disconnect(); this.out.connect(this.dest = dest); }
  level(v: number) { this.bg = v; for (const o of this.all()) o.amb.level(v); }
  /** Any mix. It takes about `sec` seconds. */
  set(want: string[], sec: number) {
    this.want = want; const t = this.ctx.currentTime, k = 1 / Math.sqrt(Math.max(1, want.length));
    if (want.length) for (const o of this.all()) o.gate.gain.setTargetAtTime(k, t, sec / 3);
    for (const n of LAYERS) {
      if (!want.includes(n)) { for (const m of [this.made, this.real]) this.put(m.get(n), n, false, sec); continue; }
      const real = this.real.get(n); if (real) { this.put(real, n, true, sec); continue; }
      if (!this.files || !RECORDINGS[n] || this.made.get(n)) this.put(this.make(this.made, n), n, true, sec); else setTimeout(() => { if (this.open(n)) this.put(this.make(this.made, n), n, true, sec); }, WAIT * 1000);
      if (this.files && RECORDINGS[n]) void this.load(n, sec);
    }
  }
  /** The swell of the waves goes with the breath. */
  breathe(t0: number, pattern: string) { for (const o of this.all()) o.amb.breathe(t0, pattern); }
  /** All is free: an open recording has 25 to 45 MB. */
  end() { this.gone = true; this.want = []; for (const o of this.all()) { o.amb.stop(); o.amb.buffers = {}; } this.made.clear(); this.real.clear(); this.asked.clear(); this.out.disconnect(); }

  private all() { return [...this.made.values(), ...this.real.values()]; }
  /** It is wanted, and nothing of it plays yet. */
  private open(n: string) { return !this.gone && this.want.includes(n) && !this.real.has(n) && !this.made.get(n)?.on; }
  private put(o: One | undefined, n: string, on: boolean, sec: number) { if (!o || o.on === on) return; o.on = on; o.amb.set(on ? [n] : [], sec); }
  private make(into: Map<string, One>, n: string): One {
    let o = into.get(n); if (o) return o; const gate = this.ctx.createGain(); gate.gain.value = 1 / Math.sqrt(Math.max(1, this.want.length)); gate.connect(this.out);
    o = { amb: new Ambient(this.ctx, gate), gate, on: false }; o.amb.level(this.bg, 0); into.set(n, o); return o;
  }
  private load(n: string, sec: number): Promise<void> {
    let p = this.asked.get(n); if (p) return p;
    p = (async () => {
      try {
        const r = await fetch(RECORDINGS[n]()); if (!r.ok) throw new Error(String(r.status)); const b = await this.ctx.decodeAudioData(await r.arrayBuffer()); if (this.gone) return;
        const made = this.made.get(n), o = this.make(this.real, n); o.amb.buffers[n] = b;
        if (this.want.includes(n)) { this.put(o, n, true, made?.on ? OVER : sec); this.put(made, n, false, OVER); }
      } catch { this.asked.delete(n); /* no network: the made sound plays on, and the next time it is asked for again */ }
    })();
    this.asked.set(n, p); return p;
  }
}

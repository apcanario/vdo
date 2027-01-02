// Where the sound comes from: the beat of its own, a file, the microphone. One audio context, opened at a touch.
import { beat } from './beat.ts';
import { listenTo, SIZE, type Bands } from './ear.ts';
import type { Source } from './types.ts';

const AHEAD = .16;
export class Sounds {
  ctx: AudioContext | null = null; /** All that is heard goes through it. */ out: GainNode | null = null; private node: AnalyserNode | null = null; private buf = new Float32Array(SIZE);
  /** The one that runs. */ on: Source = 'none'; private stream: MediaStream | null = null; private src: AudioBufferSourceNode | null = null; private from = 0; private next = 0; private turn = 0; private asks = 0;
  /** The file of the person, and its name. */ file: { name: string; buffer: AudioBuffer } | null = null; /** What a person has to know. */ note = '';

  private open() { if (!this.ctx) { this.ctx = new AudioContext({ latencyHint: 'interactive' }); this.node = this.ctx.createAnalyser(); this.node.fftSize = SIZE * 2; this.node.smoothingTimeConstant = 0; } void this.ctx.resume(); return this.ctx; }
  async load(f: File) { const c = this.open(); try { this.file = { name: f.name, buffer: await c.decodeAudioData(await f.arrayBuffer()) }; this.note = ''; this.from = 0; } catch { throw new Error('This browser cannot read that file'); } }
  /** Seconds in the file. */ get place() { return this.src && this.ctx && this.file ? (this.ctx.currentTime - this.from) % this.file.buffer.duration : this.turn; }
  async start(of: Source, pos: number): Promise<void> {
    this.stop(); const ask = ++this.asks; this.note = ''; if (of === 'none') return; if (of === 'file' && !this.file) { this.note = 'Tap the picture to choose a sound file'; return; }
    const c = this.open(), out = this.out = c.createGain(); out.gain.value = .9; out.connect(this.node!);
    if (of === 'mic') {
      this.note = 'The browser asks: may this page hear the microphone?';
      try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (ask !== this.asks) { s.getTracks().forEach(t => t.stop()); return; } this.stream = s; this.note = ''; c.createMediaStreamSource(s).connect(out); }
      catch { if (ask === this.asks) this.note = 'The microphone is not open to this page. The film goes on by itself'; return; }
    } else { out.connect(c.destination); if (of === 'file') { const s = this.src = c.createBufferSource(); s.buffer = this.file!.buffer; s.loop = true; s.connect(out); s.start(0, this.turn % this.file!.buffer.duration); this.from = c.currentTime - this.turn; } else this.next = Math.ceil(pos - .02); }
    this.on = of;
  }
  /** The sound goes on over a film that counts its beats from another place: Play opens, or Watch comes back. */ again(pos: number) { if (this.on === 'beat') this.next = Math.ceil(pos - .02); }
  /** Keeps the beat some moments ahead of the film. `pos`: beats of now. */
  tick(pos: number, long: number, seed: number) { if (this.on !== 'beat' || !this.ctx || !this.out) return; if (this.next < pos - 1) this.next = Math.ceil(pos); while ((this.next - pos) * long < AHEAD) { beat(this.ctx, this.out, seed, this.next, this.ctx.currentTime + Math.max(.005, (this.next - pos) * long), long); this.next++; } }
  hear(): Bands | null { if (this.on === 'none' || this.ctx?.state !== 'running') return null; this.node!.getFloatTimeDomainData(this.buf as Float32Array<ArrayBuffer>); return listenTo(this.buf, 0, this.ctx.sampleRate); }
  stop() {
    this.asks++; this.turn = this.src ? this.place : this.turn; try { this.src?.stop(); } catch { /* it has ended */ } this.src?.disconnect(); this.src = null; this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.on = 'none';
    if (this.out && this.ctx) { const o = this.out; o.gain.setTargetAtTime(0, this.ctx.currentTime, .015); setTimeout(() => o.disconnect(), 120); } this.out = null;
  }
  rest() { this.stop(); void this.ctx?.suspend(); }
}

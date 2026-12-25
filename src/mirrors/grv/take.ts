// A take: the sound as it is, a WAV file. The engine of grv records what is heard and hands blocks of samples to a worker that makes an MP3; its
// encoder has another licence and is not here. This stands in the place of that worker, speaks its language, and keeps the samples.
interface Block { type: 'chunk' | 'end'; l: Int16Array; r: Int16Array }
const PACK = 1 << 20;

/** The head of a WAV file: two channels of 16 bits. */
export function wavHead(bytes: number, rate: number): ArrayBuffer {
  const b = new ArrayBuffer(44), v = new DataView(b), t = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, bytes, true);
  return b;
}
class Taker {
  onmessage: ((e: { data: unknown }) => void) | null = null; onerror: ((e: unknown) => void) | null = null;
  private blobs: Blob[] = []; private part: Int16Array<ArrayBuffer>[] = []; private size = 0; private bytes = 0; private rate = 48000; private name = ''; private told = 0;
  postMessage(m: { type: string; port: MessagePort; sampleRate: number; name: string }) { if (m.type !== 'init') return; this.rate = m.sampleRate; this.name = m.name; m.port.onmessage = e => this.block(e.data as Block); }
  private block(m: Block) {
    if (m.type === 'end') { this.pack(); this.say({ type: 'done', file: new File([wavHead(this.bytes, this.rate), ...this.blobs], this.name.replace(/\.mp3$/, '.wav'), { type: 'audio/wav' }), bytes: this.bytes + 44, frames: this.bytes / 4, sampleRate: this.rate }); this.blobs = []; return; }
    const o = new Int16Array(m.l.length * 2); for (let i = 0; i < m.l.length; i++) { o[2 * i] = m.l[i]; o[2 * i + 1] = m.r[i]; }
    this.part.push(o); this.size += o.byteLength; this.bytes += o.byteLength; if (this.size > PACK) this.pack(); if (this.bytes - this.told > this.rate * 4) { this.told = this.bytes; this.say({ type: 'progress', bytes: this.bytes, frames: this.bytes / 4 }); }
  }
  /** A browser may put a Blob on the disk: the samples of a long take do not stay in the memory of the page. */
  private pack() { if (this.part.length) this.blobs.push(new Blob(this.part)); this.part = []; this.size = 0; }
  private say(data: unknown) { this.onmessage?.({ data }); }
  terminate() {}
}
/** The engine hires its worker inside these calls and nowhere else. */
export function taking<T>(f: () => T): T { const g = globalThis as unknown as { Worker: unknown }, was = g.Worker; g.Worker = Taker; try { return f(); } finally { g.Worker = was; } }

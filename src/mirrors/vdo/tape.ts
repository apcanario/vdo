// The sound of a film, read in parts: a film of minutes never has all of it in the memory. What is short is one part.
import type { Disk } from './disk.ts';

export type Two = [l: Float32Array<ArrayBuffer>, r: Float32Array<ArrayBuffer>];
/** So many samples from this place on. */ export type Read = (from: number, count: number) => Promise<Two>;
/** `n` samples of a film, `rate` of them in a second. */ export interface Snd { rate: number; n: number; read: Read }
/** Seconds of the longest sound that is one part, and of a part of a longer one. */ const SHORT = 61, PART = 20;
/** Samples of a part. */ export const partOf = (all: number, rate: number) => all <= SHORT * rate ? all : PART * rate;

/** What `make` gives for whole parts, read from any place. The last two parts are kept: who reads on over a join has both. */
export function parts(all: number, rate: number, make: Read): Read {
  const one = partOf(all, rate), had = new Map<number, Two>(); const part = async (k: number) => { let p = had.get(k); if (!p) { p = await make(k * one, Math.min(one, all - k * one)); if (had.size > 1) had.delete(had.keys().next().value!); had.set(k, p); } return p; };
  return async (from, count) => { const o: Two = [new Float32Array(count), new Float32Array(count)]; for (let at = 0; at < count && from + at < all;) { const k = Math.floor((from + at) / one), p = await part(k), i = from + at - k * one, n = Math.min(count - at, p[0].length - i); for (const c of [0, 1]) o[c].set(p[c].subarray(i, i + n), at); at += n; } return o; };
}

/** What a microphone gives, on the disk: second by second, both sides by turns. What did not come is silence. */
export class Tape {
  private disk: Disk; private rate: number; private block: Float32Array<ArrayBuffer>; private at = 0;
  constructor(disk: Disk, rate: number) { this.disk = disk; this.rate = rate; this.block = new Float32Array(rate * 2); }
  put(at: number, l: Float32Array, r: Float32Array) { for (let i = 0; i < l.length; i++) { while (at + i >= this.at + this.rate) this.flush(); const q = at + i - this.at; if (q >= 0) { this.block[q * 2] = l[i]; this.block[q * 2 + 1] = r[i]; } } }
  /** Throws in words when the disk took no more. */ ready() { return this.disk.room(); }
  private flush() { this.disk.write(this.at * 8, new Uint8Array(this.block.buffer)); this.at += this.rate; this.block = new Float32Array(this.rate * 2); }
  async read(): Promise<Read> { this.flush(); const f = await this.disk.close(); return async (from, count) => { const x = new Float32Array(await f.slice(from * 8, (from + count) * 8).arrayBuffer()), o: Two = [new Float32Array(count), new Float32Array(count)]; for (let i = 0; i < x.length >> 1; i++) { o[0][i] = x[i * 2]; o[1][i] = x[i * 2 + 1]; } return o; }; }
}

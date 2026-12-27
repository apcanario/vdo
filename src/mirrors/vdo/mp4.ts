// A small writer of MP4 files: one track of pictures, one of sound, both encoded by the browser. The index stands before the data. What comes
// in goes out again at once, in pieces of half a second; the writer keeps only how long and how large each picture is, for the index.
export interface Bit { data: Uint8Array; /** In ticks of the track. */ long: number; key: boolean }
export interface Track { kind: 'video' | 'audio'; codec: string; /** What the decoder needs first: avcC, the AudioSpecificConfig, OpusHead. */ extra?: Uint8Array; rate: number; w?: number; h?: number; /** Samples at the front that are no sound. */ skip?: number; /** Length of what is played, in ticks. */ long: number; colour?: { primaries?: string | null; transfer?: string | null; matrix?: string | null; fullRange?: boolean | null } }

type In = number[] | Uint8Array;
const join = (l: In[]): Uint8Array => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of l) { o.set(x, at); at += x.length; } return o; };
const u16 = (n: number) => [n >> 8 & 255, n & 255], u32 = (n: number) => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255], txt = (t: string) => [...t].map(c => c.charCodeAt(0)), nil = (n: number) => new Array<number>(n).fill(0);
const box = (t: string, ...l: In[]) => { const b = join(l); return join([u32(b.length + 8), txt(t), b]); }, full = (t: string, v: number, flags: number, ...l: In[]) => box(t, [v, ...u32(flags).slice(1)], ...l);
const TILE = [...u32(65536), ...nil(12), ...u32(65536), ...nil(12), ...u32(0x40000000)];

function entry(t: Track): Uint8Array {
  if (t.kind === 'video') {
    const x = t.extra ?? new Uint8Array(), c = t.colour, P: Record<string, number> = { bt709: 1, bt470bg: 5, smpte170m: 6 }, M: Record<string, number> = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 }, T: Record<string, number> = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 };
    const colr = c?.matrix ? [box('colr', txt('nclx'), u16(P[c.primaries ?? ''] ?? 2), u16(T[c.transfer ?? ''] ?? 2), u16(M[c.matrix] ?? 2), [c.fullRange ? 128 : 0])] : [], v = t.codec.split('.').map(Number);
    const head = [...nil(6), 0, 1, ...nil(16), ...u16(t.w!), ...u16(t.h!), ...u32(0x480000), ...u32(0x480000), ...nil(4), 0, 1, ...nil(32), 0, 24, 255, 255];
    return t.codec.startsWith('avc1') ? box('avc1', head, box('avcC', x), ...colr) : box('vp09', head, full('vpcC', 1, 0, [v[1] || 0, v[2] || 40, (v[3] || 8) << 4 | 1 << 1 | +!!c?.fullRange, P[c?.primaries ?? ''] ?? 2, T[c?.transfer ?? ''] ?? 2, M[c?.matrix ?? ''] ?? 2, 0, 0]), ...colr);
  }
  const head = [...nil(6), 0, 1, ...nil(8), 0, 2, 0, 16, ...nil(4), ...u16(t.rate), 0, 0], x = t.extra ?? new Uint8Array();
  if (t.codec === 'opus') return box('Opus', head, box('dOps', [0, 2, ...u16(t.skip ?? 312), ...u32(48000), 0, 0, 0]));
  const tag = (n: number, ...l: In[]) => { const b = join(l); return join([[n, 0x80, 0x80, 0x80, b.length], b]); };
  return box('mp4a', head, full('esds', 0, 0, tag(3, [0, 1, 0], tag(4, [0x40, 0x15, 0, 0, 0, ...u32(192000), ...u32(160000)], tag(5, x)), tag(6, [2]))));
}


/** Seconds of a piece: picture and sound by turns, so a player reads forward only. */ const PIECE = .5;
/** The most that a place in the file can be: it has 32 bits. */ const END = 2 ** 32 - 1;
const LARGE = 'The film is too large for one file. No file was made', TOP = box('ftyp', txt('isom'), u32(512), txt('isomiso2mp41'));
/** Bytes that are enough for all that stands before the data, for so many pictures and seconds: every picture with its own length, as a key, and small parts of sound. */
export const frontOf = (pictures: number, seconds: number) => 4096 + pictures * 16 + Math.ceil(seconds + 1) * (60 * 12 + 2 / PIECE * 16);
type List = { size: number[]; long: number[]; key: number[] };
export class Writer {
  /** Bytes of the data so far. */ size = 0; /** Bytes that wait for the other track. */ held = 0;
  private parts: { t: number; n: number; at: number }[] = []; private list: List[]; private wait: Bit[][]; private came: number[]; private went: number[]; private over: boolean[]; private until = PIECE; private rates: number[]; private out: (at: number, data: Uint8Array[]) => void;
  /** `rates`: the ticks in a second of each track. `out` takes the bytes that belong at this place of the data; the writer does not keep them. */
  constructor(rates: number[], out: (at: number, data: Uint8Array[]) => void) { this.rates = rates; this.out = out; this.list = rates.map(() => ({ size: [], long: [], key: [] })); this.wait = rates.map(() => []); this.came = rates.map(() => 0); this.went = rates.map(() => 0); this.over = rates.map(() => false); }
  add(t: number, b: Bit) { const l = this.list[t]; l.size.push(b.data.length); l.long.push(b.long); if (b.key) l.key.push(l.size.length); this.wait[t].push(b); this.came[t] += b.long; this.held += b.data.length; this.flow(); }
  /** Nothing more comes for this track. */ end(t: number) { this.over[t] = true; this.flow(); }
  /** A piece goes out as soon as each track has all of it. */
  private flow() {
    while (this.wait.some(l => l.length) && this.rates.every((r, t) => this.over[t] || this.came[t] / r >= this.until)) {
      this.wait.forEach((l, t) => { let n = 0; for (; n < l.length && this.went[t] / this.rates[t] < this.until; n++) this.went[t] += l[n].long; if (!n) return; const data = l.splice(0, n).map(b => b.data), size = data.reduce((q, d) => q + d.length, 0); if (this.size + size > END) throw new Error(LARGE); this.parts.push({ t, n, at: this.size }); const at = this.size; this.size += size; this.held -= size; this.out(at, data); });
      this.until += PIECE;
    }
  }
  /** What makes a file of the data: [place, bytes]. Without `room` the index is as long as it needs, and the data follows it. With it the data stands at `room` already: the index goes before it and the rest is filled; an index that finds no room there goes behind the data. */
  seal(tracks: Track[], room = 0): [at: number, data: Uint8Array][] {
    const need = TOP.length + this.index(tracks, 0).length + 8, at = room || need, fits = at === need || at >= need + 8, gap = at - TOP.length - 8 - (fits ? need - TOP.length - 8 : 0), index = this.index(tracks, at); if (at + this.size > END) throw new Error(LARGE);
    const front = join([TOP, fits ? index : [], gap ? [...u32(gap), ...txt('free')] : [], new Uint8Array(Math.max(0, gap - 8)), u32(this.size + 8), txt('mdat')]); return fits ? [[0, front]] : [[0, front], [at + this.size, index]];
  }
  private index(tracks: Track[], base: number): Uint8Array {
    const SCALE = 1000, whole = Math.round(Math.max(...tracks.map(t => t.long / t.rate)) * SCALE);
    const runs = <T>(l: T[]) => { const o: [number, T][] = []; for (const x of l) { const q = o.at(-1); if (q && q[1] === x) q[0]++; else o.push([1, x]); } return o; };
    return box('moov', full('mvhd', 0, 0, nil(8), u32(SCALE), u32(whole), u32(65536), [1, 0], nil(10), TILE, nil(24), u32(tracks.length + 1)), ...tracks.map((t, i) => {
      const mine = this.parts.filter(p => p.t === i), l = this.list[i], times = runs(l.long), chunks: [number, number][] = []; mine.forEach((p, n) => { if (chunks.at(-1)?.[1] !== p.n) chunks.push([n + 1, p.n]); });
      const v = t.kind === 'video';
      return box('trak', full('tkhd', 0, 3, nil(8), u32(i + 1), nil(4), u32(Math.round(t.long / t.rate * SCALE)), nil(8), [0, 0, 0, 0], v ? [0, 0] : [1, 0], [0, 0], TILE, u32((t.w ?? 0) << 16), u32((t.h ?? 0) << 16)),
        box('edts', full('elst', 0, 0, u32(1), u32(Math.round(t.long / t.rate * SCALE)), u32(t.skip ?? 0), [0, 1, 0, 0])),
        box('mdia', full('mdhd', 0, 0, nil(8), u32(t.rate), u32(l.long.reduce((n, x) => n + x, 0)), [0x55, 0xc4, 0, 0]), full('hdlr', 0, 0, nil(4), txt(v ? 'vide' : 'soun'), nil(12), txt(v ? 'Video' : 'Sound'), [0]),
          box('minf', v ? full('vmhd', 0, 1, nil(8)) : full('smhd', 0, 0, nil(4)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
            box('stbl', full('stsd', 0, 0, u32(1), entry(t)), full('stts', 0, 0, u32(times.length), times.flatMap(([n, d]) => [...u32(n), ...u32(d)])), ...(v ? [full('stss', 0, 0, u32(l.key.length), l.key.flatMap(u32))] : []),
              full('stsc', 0, 0, u32(chunks.length), chunks.flatMap(([f, n]) => [...u32(f), ...u32(n), ...u32(1)])), full('stsz', 0, 0, u32(0), u32(l.size.length), l.size.flatMap(u32)), full('stco', 0, 0, u32(mine.length), mine.flatMap(p => u32(base + p.at)))))));
    }));
  }
}

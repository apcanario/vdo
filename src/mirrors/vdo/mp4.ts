// A small writer of MP4 files: one track of pictures, one of sound, both encoded by the browser. The index stands before the data.
export interface Bit { data: Uint8Array; /** In ticks of the track. */ long: number; key: boolean }
export interface Track { kind: 'video' | 'audio'; codec: string; /** What the decoder needs first: avcC, the AudioSpecificConfig, OpusHead. */ extra?: Uint8Array; rate: number; bits: Bit[]; w?: number; h?: number; /** Samples at the front that are no sound. */ skip?: number; /** Length of what is played, in ticks. */ long: number; colour?: { primaries?: string | null; transfer?: string | null; matrix?: string | null; fullRange?: boolean | null } }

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

export function mp4(tracks: Track[]): Blob {
  const SCALE = 1000, whole = Math.round(Math.max(...tracks.map(t => t.long / t.rate)) * SCALE);
  // pieces of half a second, picture and sound by turns, so a player reads forward only
  const parts: { t: number; bits: Bit[]; at: number }[] = [], next = tracks.map(() => 0), time = tracks.map(() => 0); for (let until = .5; next.some((n, i) => n < tracks[i].bits.length); until += .5) tracks.forEach((t, i) => { const l: Bit[] = []; while (next[i] < t.bits.length && time[i] / t.rate < until) { const b = t.bits[next[i]++]; l.push(b); time[i] += b.long; } if (l.length) parts.push({ t: i, bits: l, at: 0 }); });
  const runs = <T>(l: T[]) => { const o: [number, T][] = []; for (const x of l) { const q = o.at(-1); if (q && q[1] === x) q[0]++; else o.push([1, x]); } return o; };
  const index = () => box('moov', full('mvhd', 0, 0, nil(8), u32(SCALE), u32(whole), u32(65536), [1, 0], nil(10), TILE, nil(24), u32(tracks.length + 1)), ...tracks.map((t, i) => {
    const mine = parts.filter(p => p.t === i), times = runs(t.bits.map(b => b.long)), chunks: [number, number][] = []; mine.forEach((p, n) => { if (chunks.at(-1)?.[1] !== p.bits.length) chunks.push([n + 1, p.bits.length]); });
    const keys = t.bits.flatMap((b, n) => b.key ? [n + 1] : []), v = t.kind === 'video';
    return box('trak', full('tkhd', 0, 3, nil(8), u32(i + 1), nil(4), u32(Math.round(t.long / t.rate * SCALE)), nil(8), [0, 0, 0, 0], v ? [0, 0] : [1, 0], [0, 0], TILE, u32((t.w ?? 0) << 16), u32((t.h ?? 0) << 16)),
      box('edts', full('elst', 0, 0, u32(1), u32(Math.round(t.long / t.rate * SCALE)), u32(t.skip ?? 0), [0, 1, 0, 0])),
      box('mdia', full('mdhd', 0, 0, nil(8), u32(t.rate), u32(t.bits.reduce((n, b) => n + b.long, 0)), [0x55, 0xc4, 0, 0]), full('hdlr', 0, 0, nil(4), txt(v ? 'vide' : 'soun'), nil(12), txt(v ? 'Video' : 'Sound'), [0]),
        box('minf', v ? full('vmhd', 0, 1, nil(8)) : full('smhd', 0, 0, nil(4)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          box('stbl', full('stsd', 0, 0, u32(1), entry(t)), full('stts', 0, 0, u32(times.length), times.flatMap(([n, d]) => [...u32(n), ...u32(d)])), ...(v ? [full('stss', 0, 0, u32(keys.length), keys.flatMap(u32))] : []),
            full('stsc', 0, 0, u32(chunks.length), chunks.flatMap(([f, n]) => [...u32(f), ...u32(n), ...u32(1)])), full('stsz', 0, 0, u32(0), u32(t.bits.length), t.bits.flatMap(b => u32(b.data.length))), full('stco', 0, 0, u32(mine.length), mine.flatMap(p => u32(p.at)))))));
  }));
  const top = box('ftyp', txt('isom'), u32(512), txt('isomiso2mp41')); let at = top.length + index().length + 8; for (const p of parts) { p.at = at; for (const b of p.bits) at += b.data.length; }
  const data = parts.flatMap(p => p.bits.map(b => b.data)), size = data.reduce((n, d) => n + d.length, 0) + 8;
  return new Blob([top, index(), new Uint8Array([...u32(size), ...txt('mdat')]), ...data] as BlobPart[], { type: 'video/mp4' });
}

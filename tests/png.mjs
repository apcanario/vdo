// Reads a PNG that a script of ours has written: 8 bits, RGB or RGBA, not interlaced.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

/** Its size, if it has alpha, its bytes, and the colour of a point. */
export const png = f => {
  const b = readFileSync(new URL(`../${f}`, import.meta.url)), data = [], n = { 2: 3, 6: 4 }[b[25]]; if (b.toString('latin1', 1, 4) !== 'PNG' || b[24] !== 8 || !n || b[28]) throw new Error(`${f} is not a PNG of 8 bits with RGB or RGBA`);
  for (let i = 8; i < b.length; i += 12 + b.readUInt32BE(i)) if (b.toString('latin1', i + 4, i + 8) === 'IDAT') data.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), row = w * n; let out = null;
  const points = () => {
    const raw = inflateSync(Buffer.concat(data)), o = Buffer.alloc(row * h);
    for (let y = 0; y < h; y++) for (let x = 0, how = raw[y * (row + 1)]; x < row; x++) {
      const i = y * row + x, l = x >= n ? o[i - n] : 0, u = y ? o[i - row] : 0, c = x >= n && y ? o[i - row - n] : 0, p = l + u - c, dl = Math.abs(p - l), du = Math.abs(p - u), dc = Math.abs(p - c);
      o[i] = raw[y * (row + 1) + 1 + x] + (how === 0 ? 0 : how === 1 ? l : how === 2 ? u : how === 3 ? (l + u) >> 1 : dl <= du && dl <= dc ? l : du <= dc ? u : c);
    }
    return o;
  };
  return { size: [w, h], alpha: n === 4, bytes: b.length, at: (x, y) => { out ??= points(); const i = (Math.floor(y) * w + Math.floor(x)) * n; return `#${out.toString('hex', i, i + 3)}`; } };
};

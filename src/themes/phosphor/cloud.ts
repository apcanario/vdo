// The stuff that smoke is made of: soft chance in 256 x 256 points that goes on over its edges. The shader reads it at several sizes and speeds.
import { chance } from '../../engine/chance.ts';
export function cloud() {
  const size = 256, sum = new Float32Array(size * size), data = new Uint8Array(size * size); let lo = 9, hi = -9;
  for (let o = 0, cells = 4, much = 1; o < 6; o++, cells *= 2, much *= .55) { const g = Float32Array.from({ length: cells * cells }, (_, i) => chance(77, o, i)), at = Array.from({ length: size }, (_, x) => { const p = x / size * cells, i = Math.floor(p), f = p - i; return [i, (i + 1) % cells, f * f * f * (f * (f * 6 - 15) + 10)]; });
    for (let y = 0; y < size; y++) { const [c, d, v] = at[y]; for (let x = 0; x < size; x++) { const [a, b, u] = at[x], p = g[c * cells + a], q = g[d * cells + a]; const m = p + (g[c * cells + b] - p) * u, n = q + (g[d * cells + b] - q) * u; sum[y * size + x] += (m + (n - m) * v) * much; } } }
  for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); } sum.forEach((v, i) => { data[i] = Math.round((v - lo) / (hi - lo) * 255); }); return { size, data };
}

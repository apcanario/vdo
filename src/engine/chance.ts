/** Chance without a memory: the same seed and place give the same number, 0 to 1. */
export function chance(seed: number, ...at: number[]): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b); for (const a of at) { h = Math.imul(h ^ a, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; }
  return (h >>> 0) / 4294967296;
}
export const pick = <T>(l: readonly T[], k: number): T => l[Math.min(l.length - 1, Math.floor(k * l.length))];

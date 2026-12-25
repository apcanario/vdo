/**
 * Seeded random generator (mulberry32). Every random choice in the app comes from here. The numbers are those of the
 * toolkit's engine `random` (src/engines/random.js, a copy with a lock: never edited here); this file gives them the
 * methods that the app's code calls. src/engines.test.ts holds the two equal, number for number.
 */
import { pick, rng } from "../engines/random.js";

export interface Rng {
  /** Uniform in [0, 1). */
  next(): number;
  /** Integer in [0, n). */
  int(n: number): number;
  /** True with probability p. */
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
  /** An independent copy that goes on with exactly the same numbers (for the lanes' look-ahead). */
  clone(): Rng;
}

function dress(row: ReturnType<typeof rng>): Rng {
  const next = row.next;
  return {
    next,
    int: (n) => Math.floor(next() * n),
    chance: (p) => next() < p,
    pick: (items) => pick(row, items),
    clone: () => dress(row.clone()),
  };
}

export function createRng(seed: number): Rng {
  return dress(rng(seed));
}

/** Derive an independent seed from a seed and a stream number. */
export function deriveSeed(seed: number, stream: number): number {
  return createRng((seed ^ Math.imul(stream + 1, 0x9e3779b1)) >>> 0).int(0x7fffffff);
}

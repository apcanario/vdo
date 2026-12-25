// Pulse engine. Pure maths: no audio, no DOM, no clock, no state.
// Time is in CYCLES. The host decides what a cycle is: one melody lap (synced) or one bar at its own tempo (free).
//
//   hits    n hits per cycle
//   place   hit j sits at  a = j/n + random * r / n      r = fixed random in -0.4..0.4 from the seed
//           random 0 = evenly spaced (four on the floor when n = 4); 1 = scattered, each hit inside its own slice
//           grid > 0 snaps a to that many steps per cycle
//   fire    hit j sounds at cycle  C = m + a   for every integer m, so the pattern repeats every cycle

export const DEFAULTS = { hits: 4, random: 0, grid: 0, seed: 1 };

function rand(seed, a, b) {
  let h = (seed * 374761393 + a * 668265263 + b * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16;
  h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// Resting positions (0..1 through the cycle) of every hit.
export function layout(params) {
  const p = { ...DEFAULTS, ...params }, seen = new Set();
  for (let j = 0; j < p.hits; j++) {
    let a = j / p.hits + (j === 0 ? 0 : (p.random * 0.8 * (rand(p.seed, j, 5) - 0.5)) / p.hits);   // the first hit never moves: it is the downbeat
    if (p.grid > 0) a = Math.round(a * p.grid) / p.grid;
    seen.add(Math.round((((a % 1) + 1) % 1) * 1e6) / 1e6);
  }
  return [...seen].sort((x, y) => x - y);
}

// Every hit with C0 <= cycle < C1, sorted by time. The downbeat is the loudest.
export function events(params, C0, C1) {
  const p = { ...DEFAULTS, ...params }, out = [];
  layout(p).forEach((a, j) => {
    for (let m = Math.ceil(C0 - a - 1e-9); m + a < C1; m++) {
      if (m + a < C0) continue;
      out.push({ cycle: m + a, hit: j, velocity: j === 0 ? 1 : 0.75 + 0.2 * rand(p.seed + 9, j, m) });
    }
  });
  return out.sort((x, y) => x.cycle - y.cycle);
}

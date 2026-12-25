// Shared maths for the scenes (SPEC §7). Pure: no audio, no DOM, no clock.
// A colour is [r, g, b] (0 to 255). The scenes draw with the palette's three or four colours (c[i % c.length]), lifted toward white so that
// near-black palettes (Night) still show a faint line.
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) || 0);
export const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
export const lift = (c, k) => mix(c, [255, 255, 255], k);
export const css = (c, a) => `rgba(${c.map(Math.round).join(',')},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
// A number from 0 to 1 for a note (index, start time) and a salt: the same note always lands in the same place.
// It stands in for a random choice; the scenes never call Math.random().
export function hash(n, t, salt = 0) {
  const x = Math.sin(n * 12.9898 + t * 78.233 + salt * 37.719) * 43758.5453;
  return x - Math.floor(x);
}
// A mark's life (SPEC §11.6: every mark is born, lives and fades): mark i lives l0 to l0 + l1 seconds of scene time t,
// its lives laid end to end from a seeded offset. Gives the generation g (a new place and shape at each birth, through
// hash(i, g, salt)) and the share u (0 to 1) of the life lived.
export function life(t, i, l0, l1, salt) {
  const L = l0 + l1 * hash(i, 0, salt), x = t / L + hash(i, 0, salt + 1), g = Math.floor(x);
  return { g, u: x - g };
}

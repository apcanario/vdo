// What all drawings share: numbers that look like chance and are the same each time, and the ways in which a mark comes and goes.
export const TAU = Math.PI * 2;
export const hash = (n, t = 0, salt = 0) => { const x = Math.sin(n * 12.9898 + t * 78.233 + salt * 37.719) * 43758.5453; return x - Math.floor(x); };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
// a mark that comes again and again: which one it is (g), and how much of its life is over (u)
export const life = (t, i, l0, l1, salt) => { const L = l0 + l1 * hash(i, 0, salt), x = t / L + hash(i, 0, salt + 1), g = Math.floor(x); return { g, u: x - g }; };
// the part of a mark that is there: it grows from its start, stays, and is drawn in after its end
export const span = (u, edge = .28) => [ease(clamp((u - 1 + edge) / edge)), ease(clamp(u / edge))];

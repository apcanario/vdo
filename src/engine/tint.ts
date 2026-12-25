// The colours move: over the minutes a palette goes over into a related one, rests there, and goes on to the next. Light stays light and dark
// stays dark, so a form always stands out from its ground. A pure function of the time of the film, so two scenes that meet have the same colours.
import { station } from './life.ts';
import type { Rgb, Theme } from './types.ts';

type Lab = [number, number, number];
/** Seconds from one palette to the next, and of the way. */
const EVERY = 68, MOVE = 44;
const line = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, bend = (v: number) => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055;
const hexed = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
/** Lightness, and two axes of colour, even to the eye (OKLab). */
function lab([r, g, b]: Rgb): Lab { const [R, G, B] = [line(r), line(g), line(b)], l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; }
function unlab([L, a, b]: Lab): Rgb | null { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3, c = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; return c.some(v => v < -.002 || v > 1.002) ? null : c.map(v => bend(Math.max(0, Math.min(1, v)))) as Rgb; }
/** The nearest colour that a screen has: the same lightness and hue, less of the colour. */
function shown(L: number, C: number, h: number): Rgb { for (let k = 1; k > .02; k -= .04) { const c = unlab([L, C * k * Math.cos(h), C * k * Math.sin(h)]); if (c) return c; } const v = Math.max(0, Math.min(1, bend(Math.max(0, L) ** 3))); return [v, v, v]; }
const known = new WeakMap<Theme, Lab[][]>(), labs = (t: Theme) => { let l = known.get(t); if (!l) known.set(t, l = t.palettes.map(p => p.colours.map(c => lab(hexed(c))) as Lab[])); return l; };
/** The palettes that are related to one: as light or as dark a ground, the nearest first. */
export function related(theme: Theme, p: number): number[] { const all = labs(theme), side = (i: number) => all[i][0][0] > all[i][1][0], far = (i: number) => all[p].reduce((n, c, k) => n + Math.hypot(...c.map((v, j) => v - all[i][k][j])), 0); return all.map((_, i) => i).filter(i => i !== p && side(i) === side(p)).sort((a, b) => far(a) - far(b)); }
/** Lightness, how much colour, and which. */
const wheel = ([L, a, b]: Lab): Lab => [L, Math.hypot(a, b), Math.atan2(b, a)];
/** A dark yellow is a brown: a colour whose way would go through it goes round the wheel the other way, a little. */
const clear = (own: Lab, [L, C, h]: Lab, much = .85): Lab => { const d = Math.atan2(Math.sin(h - own[2]), Math.cos(h - own[2])); if (Math.min(L, own[0]) > .74 || own[1] < .05) return [L, C, h]; for (let q = .1; q < 1.05; q += .1) { const w = ((own[2] + d * q) * 180 / Math.PI % 360 + 360) % 360; if (w > 56 && w < 122) return [L, C, own[2] - Math.sign(d) * much]; } return [L, C, h]; };
/** The colour of a slot at station n: its own; then a palette that is related, and its own turned round the wheel, by turns. */
function at(theme: Theme, p: number, k: number, n: number): Lab {
  const own = wheel(labs(theme)[p][k]); if (n % 5 === 0) return own; const kin = related(theme, p), m = n % 5, turned: Lab = [own[0], own[1] * (m === 2 ? 1 : .92), own[2] + (m === 2 ? .9 : -2.2)]; if (m % 2 === 0 || !kin.length) return clear(own, turned, m === 2 ? .85 : 2.2);
  const o = wheel(labs(theme)[kin[(m >> 1) % kin.length]][k]); return clear(own, [own[0] + (o[0] - own[0]) * .35, k === 2 ? Math.max(o[1], own[1] * .9) : k === 0 ? Math.min(o[1], own[1] + .045) : o[1], o[2]]);
}
export function tint(theme: Theme, palette: number, slot: number, t: number, far: number): Rgb {
  const p = (palette + Math.floor(slot / 3)) % theme.palettes.length, k = slot % 3, s = station(t, EVERY, MOVE, 0), a = at(theme, p, k, s.i), b = at(theme, p, k, s.i + 1), own = labs(theme)[p][k], mix = (x: number, y: number, q: number) => x + (y - x) * q;
  // round the wheel the shorter way; a grey has no hue of its own and takes the other one's
  const way = (x: Lab, y: Lab, q: number): Lab => { const h = x[1] < .02 ? y[2] : x[2], z = y[1] < .02 ? h : y[2], d = Math.atan2(Math.sin(z - h), Math.cos(z - h)); return [mix(x[0], y[0], q), mix(x[1], y[1], q), h + d * q]; }, c = way(wheel(own), way(a, b, s.k), far); return shown(...c);
}

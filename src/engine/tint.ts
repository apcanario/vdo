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
function shown(L: number, C: number, h: number): Rgb { const of = (k: number) => unlab([L, C * k * Math.cos(h), C * k * Math.sin(h)]), whole = of(1); if (whole) return whole; let lo = 0, hi = 1; for (let i = 0; i < 12; i++) { const k = (lo + hi) / 2; if (of(k)) lo = k; else hi = k; } return of(lo) ?? [0, 1, 2].map(() => Math.max(0, Math.min(1, bend(Math.max(0, L) ** 3)))) as Rgb; }
const known = new WeakMap<Theme, Lab[][]>(), of = (colours: string[]) => colours.map(c => lab(hexed(c))), /** Each palette as the others see it. */ labs = (t: Theme) => { let l = known.get(t); if (!l) known.set(t, l = t.palettes.map(p => of(p.plain ?? p.colours))); return l; };
/** The palettes that are related to one: as light or as dark a ground, the nearest first. */
export function related(theme: Theme, p: number): number[] { const all = labs(theme).slice(); all[p] = of(theme.palettes[p].colours); const side = (i: number) => all[i][0][0] > all[i][1][0], far = (i: number) => all[p].reduce((n, c, k) => n + Math.hypot(...c.map((v, j) => v - all[i][k][j])), 0); return all.map((_, i) => i).filter(i => i !== p && side(i) === side(p)).sort((a, b) => far(a) - far(b)); }
/** Lightness, how much colour, and which. */
const wheel = ([L, a, b]: Lab): Lab => [L, Math.hypot(a, b), Math.atan2(b, a)];
/** How far round the wheel at each station: near, across, half way, a little back. So the minutes do not all tell of one colour. */
const ROUND = [0, .85, 3, 1.7, .35];
/** Where a colour stands at a station: its lightness, how much colour, and how far it has turned from its own hue. The turn is a way and no angle, so nothing flips from one side of the wheel to the other. */
type Stand = [L: number, C: number, turn: number];
/** A dark yellow is a brown: a colour whose way would go through it goes round the other way. */
const clear = (own: Lab, [L, C, turn]: Stand, much: number): Stand => { if (Math.min(L, own[0]) > .74 || own[1] < .05) return [L, C, turn]; for (let q = .1; q < 1.05; q += .1) { const w = ((own[2] + turn * q) * 180 / Math.PI % 360 + 360) % 360; if (w > 56 && w < 122) return [L, C, -Math.sign(turn) * much]; } return [L, C, turn]; };
/** The colour of a slot at station n: its own; then by turns one of a palette that is related, and its own turned. */
function at(theme: Theme, p: number, k: number, n: number, own: Lab, kin: number[]): Stand {
  const m = n % 5 && (n % 5 - 1 + p) % 4 + 1; /* each palette goes its own way */ if (m === 0) return [own[0], own[1], 0]; if (m % 2 === 0 || !kin.length) return clear(own, [own[0], own[1], m === 4 ? ROUND[m] : -ROUND[m]], ROUND[m]);
  const o = wheel(labs(theme)[kin[(m >> 1) % kin.length]][k]), turn = o[1] < .02 ? 0 : Math.atan2(Math.sin(o[2] - own[2]), Math.cos(o[2] - own[2])); return clear(own, [own[0] + (o[0] - own[0]) * .35, k === 2 ? Math.max(o[1], own[1] * .9) : k === 0 ? Math.min(o[1], own[1] + .045) : o[1], turn], ROUND[m]);
}
/** Of each palette, once: its three colours on the wheel, those that are related, and if its ground is one that a person has picked. */
interface Known { /** Its colours, and the same on the wheel. */ mine: Lab[]; own: Lab[]; kin: number[]; firm: boolean }
const facts = new WeakMap<Theme, Known[]>(), fact = (theme: Theme, p: number): Known => { let l = facts.get(theme); if (!l) facts.set(theme, l = []); if (l[p]) return l[p]; const mine = of(theme.palettes[p].colours); return l[p] = { mine, own: mine.map(wheel), kin: related(theme, p), firm: theme.palettes.length > 1 && theme.palettes.every(q => q.colours[0] === theme.palettes[p].colours[0]) }; };
export function tint(theme: Theme, palette: number, slot: number, t: number, far: number): Rgb {
  const p = (palette + Math.floor(slot / 3)) % theme.palettes.length, k = slot % 3, { mine, own: all, kin, firm } = fact(theme, p), own = all[k]; if (far <= 0 || (firm && k === 0)) return hexed(theme.palettes[p].colours[k]);
  // a grey has no hue: it goes straight to the colour of a relative and back, not round the wheel
  if (own[1] < .05) { const { i, k: way } = station(t, EVERY, MOVE), from = mine[k], to = (n: number): Lab => { if (n % 2 === 0 || n % 5 === 0 || !kin.length) return from; const o = labs(theme)[kin[(n % 5 >> 1) % kin.length]][k], C = Math.hypot(o[1], o[2]), less = k === 0 ? Math.min(1, (own[1] + .045) / Math.max(C, 1e-6)) : 1; return [from[0] + (o[0] - from[0]) * .35, o[1] * less, o[2] * less]; }, a = to(i), b = to(i + 1), c = from.map((v, n) => v + (a[n] + (b[n] - a[n]) * way - v) * far) as Lab; return shown(...wheel(c)); }
  const s = station(t, EVERY, MOVE), a = at(theme, p, k, s.i, own, kin), b = at(theme, p, k, s.i + 1, own, kin), go = (i: 0 | 1 | 2, from: number) => from + (a[i] + (b[i] - a[i]) * s.k - from) * far; return shown(go(0, own[0]), go(1, own[1]), own[2] + go(2, 0));
}

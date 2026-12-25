// Colours that have to read: how far two stand apart, what a light becomes on a ground, and the colours of a palette moved until they read on another ground.
import type { Palette, Rgb } from './types.ts';

const to = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, back = (v: number) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, one = (v: number) => Math.max(0, Math.min(1, v));
export const rgbOf = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
export const hexOf = (c: Rgb): string => '#' + c.map(v => Math.round(one(v) * 255).toString(16).padStart(2, '0')).join('');
/** How light a colour is, 0 to 1. */
export const lightOf = ([r, g, b]: Rgb) => .2126 * to(r) + .7152 * to(g) + .0722 * to(b);
/** How far two colours stand apart, 1 to 21. */
export const between = (a: Rgb, b: Rgb) => { const x = lightOf(a) + .05, y = lightOf(b) + .05; return x > y ? x / y : y / x; };
/** Lightness, and the two axes of colour (OKLab). */
export function lab(c: Rgb): Rgb { const [r, g, b] = c.map(to), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; }
function unlab([L, a, b]: Rgb): Rgb { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s] as Rgb; }
/** The same hue in another lightness, as strong as a screen can show it. */
function shade([L, a, b]: Rgb, by: number): Rgb { const l = one(L + by); for (let k = 1; k >= 0; k -= .05) { const c = unlab([l, a * k, b * k]); if (c.every(v => v > -.002 && v < 1.002)) return c.map(v => back(one(v))) as Rgb; } return [l, l, l]; }
/** How different two colours look, 0 to about 1. */
export const unlike = (a: Rgb, b: Rgb) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

/** A theme of light on a light ground: light cannot be seen there, so each element takes light away, as an ink does. 0: light, 1: ink. It goes with the ground, so a ground that goes over to another one takes the picture with it. */
export const inked = (ground: Rgb) => { const k = one((lightOf(ground) - .22) / .08); return k * k * (3 - 2 * k); };
/** What a theme of light has to draw with, so that full strength shows the colour `c` on the ground. */
export const lamp = (c: Rgb, g: Rgb): Rgb => { const k = inked(g); return k === 0 ? c : c.map((v, i) => v + (1 - Math.min(1, v / Math.max(g[i], .004)) - v) * k) as Rgb; };
/** What is seen of a colour on a ground, in full strength. */
export const seenOn = (c: Rgb, g: Rgb, light: boolean): Rgb => light && inked(g) < .5 ? c.map((v, i) => 1 - (1 - v) * (1 - g[i])) as Rgb : light ? c.map((v, i) => Math.min(v, g[i])) as Rgb : c;

/** How far from grey. */ const vivid = (c: Rgb) => { const l = lab(c); return Math.hypot(l[1], l[2]); };
/** What a form and an accent need: apart from the ground, and from each other. */
export const FORM = 3, ACCENT = 2, OTHER = .13;
/** The colours of a palette on another ground. A colour that does not read there gives its place to another one of the palette, and only then changes its lightness, never its hue. */
export function on(p: Palette, ground: string, light: boolean): Palette {
  const g = rgbOf(ground), [paper, ink, accent] = p.colours.map(rgbOf), see = (c: Rgb) => seenOn(c, g, light), thin = light && inked(g) > .5, need = thin ? FORM * 1.9 : FORM, least = thin ? ACCENT * 1.6 : ACCENT;
  /** The nearest lightness that is good enough. */ const near = (c: Rgb, good: (c: Rgb) => boolean, most = 1): Rgb | null => { const l = lab(c); for (let d = 0; d <= most; d += .02) for (const s of [d, -d]) { const q = shade(l, s); if (good(q)) return q; } return null; };
  const reads = (c: Rgb) => between(see(c), g) >= need + .05, form = (light ? [ink] : [ink, paper]).find(reads) ?? near(ink, reads) ?? near(accent, reads) ?? (lightOf(g) > .18 ? [0, 0, 0] as Rgb : [1, 1, 1] as Rgb);
  const second = (c: Rgb, other = OTHER) => between(see(c), g) >= least + .05 && unlike(see(c), see(form)) >= other + .005, tints = [accent, paper, ink].filter(c => c !== form && vivid(c) > .035), /** Yellow and orange turn to mud when they get darker, the others do not. */ far = (c: Rgb) => { const [, a, b] = lab(c); return b > .05 && a < b * 1.5 ? .16 : .34; }, first = <T>(l: T[], f: (x: T) => Rgb | null) => l.reduce<Rgb | null>((got, x) => got ?? f(x), null);
  // as it is; a little lighter or darker; white or black, better than a hue that has turned to mud; and only then as far as it needs
  const last = first(light ? [accent] : [accent, ink, paper], c => second(c, .16) ? c : null) ?? first(tints, c => near(c, q => second(q, .2), far(c))) ?? (light ? null : first([[.98, .97, .94], [.08, .08, .09]] as Rgb[], c => second(c, .2) ? c : null)) ?? first([...tints, accent, ink], c => near(c, q => second(q))) ?? form; return { ...p, colours: [ground, hexOf(form), hexOf(last)] };
}

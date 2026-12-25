// The sliders, 0 to 100, and what each one means for the letters.
import type { Setting, SliderKey, Values } from './types.ts';

const mix = (a: number, b: number, v: number) => a + (b - a) * v / 100;
export const SLIDERS: [SliderKey, string][] = [['weight', 'Weight'], ['width', 'Width'], ['contrast', 'Contrast'], ['serifs', 'Serifs'], ['shape', 'Shape'], ['bends', 'Smooth to square'], ['corners', 'Corners'], ['print', 'Old print'], ['spacing', 'Spacing']];
export const MORE: [SliderKey, string][] = [['thick', 'Serif thickness'], ['curve', 'Serif curve'], ['ap', 'Aperture'], ['cut', 'End cut'], ['xh', 'X-height'], ['asc', 'Ascenders'], ['desc', 'Descenders'], ['cap', 'Capital height'], ['capw', 'Capital widths'], ['trap', 'Ink traps'], ['point', 'Sharp points']]; // under the fold. X-height: small (tall letters) to large (compact). Capital widths: even to old (narrow E and S, wide O)
export const ALL = [...SLIDERS, ...MORE];
export const START: Setting = { weight: 35, width: 50, contrast: 20, serifs: 0, shape: 50, corners: 0, print: 0, spacing: 50, a: 0, g: null, thick: 50, curve: 80, ap: 50, xh: 50, asc: 50, desc: 50, cap: 50, capw: 50, trap: 0, point: 0, bends: 0, cut: 50 };
/** A slider that stands only at some places: their names, from 0 to 100 in equal steps. */
export const STOPS: Partial<Record<SliderKey, string[]>> = { bends: ['Smooth', 'Eight sides', 'Six sides', 'Cut corners', 'Square'] };
/** The form of a: at Cut corners and Square a letter a with one storey would be an o, so it always has two there. */
export const aOf = (s: Setting) => s.bends > 62 ? 0 : s.a;
/** The form of g: a choice made by hand always counts; without one a letter with serifs gets two storeys, a letter without serifs one. */
export const gOf = (s: Setting) => s.g ?? (s.serifs > 0 ? 100 : 0);
// how much a thin stroke can wear: a quarter of its thickness. From two thirds of that on the slider goes slower, so that it still does something at its end
const wearOf = (w: number, thin: number) => { const most = Math.min(1, thin / 48), k = most * 0.66; return w <= k ? w : k + (w - k) * (most - k) / (1 - k); };
/** Places of a slider that have a name; between them it shows its number. */
export const NAMES: Partial<Record<SliderKey, Record<number, string>>> = { cut: { 0: 'Level', 50: 'Square to the curve', 100: 'Upright' } };
export function values(s: Setting): Values {
  const side = (k: SliderKey) => (s[k] - 50) / 50, hx = side('xh'), em = hx > 0 ? 1 - 0.13 * hx : 1 - 0.32 * hx; // a small x-height gets a larger em, so its strokes are a little thicker against it
  const wd = Math.max(0.12, s.width < 50 ? 0.55 + 0.45 * s.width / 50 : 1 + 0.8 * (s.width - 50) / 50), pen = mix(16, 210, s.weight) * (1 + (wd < 1 ? 0.45 : 0.25) * Math.min(0.3, wd - 1)) * em ** 0.75, less = em > 1 && s.weight > 100 ? em ** (-0.7 * Math.min(1, (s.weight - 100) / 37)) : 1, /* black with small x-height: the larger em may not make the strokes still thicker */ U0 = pen * less * (1 - 0.88 * s.contrast / 100), V = U0 < 10 ? pen * Math.sqrt(10 / U0) : pen * less, /* a hairline stays 10 thick, so that it prints; past that the stems get thicker and carry the contrast */ U = U0 < 10 ? 10 : U0 <= 130 ? U0 : 130 + 45 * Math.tanh((U0 - 130) / 130); // past 130 the level strokes hardly get thicker, as in black faces
  const far = Math.min(1, Math.max(0, (U0 - 130) / 90, (s.weight - 100) / 50)); /* 0 inside the limits of letters 9: all that is built for beyond them hangs on it */ const wide = Math.min(1, Math.max(0, (wd - 1.8) / 0.96)), slim = Math.min(1, Math.max(0, (0.55 - wd) / 0.36)); /* beyond the widths of letters 9 */ const dark = Math.min(1, Math.max(0, (1 - wd) / 0.36)) * Math.min(1, Math.max(0, (V - 60) / 50)), hair = Math.min(1, Math.max(0, (s.contrast - 100) / 3, (10 - U0) / 2, (0.32 * dark - U / V) / 0.06 - 0.001)); /* hair: more contrast than letters 9 allowed: its thin joins are held apart */ return { hair, far, wide, slim, h: { x: hx, a: side('asc'), d: side('desc'), c: side('cap'), w: side('capw') }, V, U, wd, form: s.shape / 100, sL: s.serifs <= 100 ? 152 * (s.serifs / 100) ** 0.5 : 152 + 73 * (s.serifs - 100) / 80, round: s.corners <= 100 ? mix(0, 45, s.corners) : 45 + 2 * (s.corners - 100), bends: Math.round((s.bends) / 25), wear: wearOf(s.print / 100, Math.min(U, V)), track: (s.spacing - 50) / 50, trackW: -(0.4 + 0.55 * Math.min(1, s.weight / 90)) * wide - 0.25 * slim * (1 - far), tight: Math.max(0, -s.spacing / 38), /* 1: letters may touch */ aForm: s.a >= 50 ? 1 : 0, gForm: gOf(s) >= 50 ? 1 : 0, thick: s.thick / 100, curve: s.curve / 100, ap: s.ap / 100, point: s.point / 100, trapT: s.trap / 100, cutQ: (s.cut - 50) / 50 };
}

/** The ends of a slider in the numbers inside; one that is not here goes from 0 to 100. Old settings keep their numbers and so their letters: the ends of letters 10 lie past the old ones. No slider stops another one: the letters adapt. */
export const ENDS: Partial<Record<SliderKey, [number, number]>> = {
  weight: [0, 137], width: [-40, 160], serifs: [0, 180], thick: [-40, 150], spacing: [-38, 134], contrast: [0, 107],
  corners: [0, 150], xh: [-25, 150], asc: [-10, 150], desc: [-35, 147], cap: [-50, 150], capw: [-15, 150],
};
export const ends = (k: SliderKey) => ENDS[k] ?? [0, 100];
/** What a person sees: 0 to 100 over the whole way. And back. */
export const shown = (k: SliderKey, v: number) => { const [a, b] = ends(k); return (v - a) / (b - a) * 100; };
export const inside = (k: SliderKey, x: number) => { const [a, b] = ends(k); return a + (b - a) * x / 100; };

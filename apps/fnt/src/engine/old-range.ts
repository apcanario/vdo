// For the tests: the limits that the sliders had up to letters 9. Inside them no letter may be wrong. Beyond them, in the space of
// letters 10, some letters are known to be wrong: see known.ts. The app itself has no limits any more.
import { plan } from './letters.ts';
import { ALL, values } from './sliders.ts';
import type { Setting, SliderKey } from './types.ts';

// the strokes and the serifs as the sliders gave them there; `values` holds them inside bounds of its own today
function numbers(s: Setting) {
  const v = values({ ...s, contrast: 0 }), V = v.V, U = V * (1 - 0.88 * s.contrast / 100), g = () => plan(values(s)); // at contrast 0 no hairline makes the stem thicker
  return { V, U, wd: v.wd, thick: s.thick / 100, round: 0.45 * s.corners, sL: 152 * (s.serifs / 100) ** 0.5, track: (s.spacing - 50) / 50, g };
}
type Numbers = ReturnType<typeof numbers>;
const within = (v: number) => Math.min(1, Math.max(0, v));
// each rule: which sliders share it, and how much room is left. 0 or more is good
const RULES: { by: SliderKey[]; room: (v: Numbers) => number }[] = [
  { by: ['contrast', 'width', 'weight', 'xh'], room: v => v.U / v.V - 0.32 * within((1 - v.wd) / 0.36) * within((v.V - 60) / 50) },
  { by: ['weight', 'contrast', 'width', 'xh'], room: v => 130 - v.U },
  { by: ['weight', 'contrast', 'width', 'xh'], room: v => v.U - 10 },
  { by: ['serifs', 'width', 'weight', 'shape', 'xh'], room: v => 0.42 * v.g().cN - v.sL },
  { by: ['thick', 'weight', 'contrast', 'width', 'xh'], room: v => 120 - v.U * (0.45 + 0.8 * v.thick) },
  { by: ['corners', 'weight', 'contrast', 'width', 'xh'], room: v => 0.48 * Math.min(v.U, v.V) - v.round },
  { by: ['spacing', 'serifs', 'width', 'weight', 'shape', 'xh'], room: v => { const g = v.g(), n = (0.545 - 0.045 * g.geo) * g.cN + 0.1 * g.V; return n + (v.track < 0 ? 0.45 : 0.9) * n * v.track - 0.9 * v.sL - 8; } },
];
/** Is this setting inside the old limits? */
export const inside9 = (s: Setting) => ALL.every(([k]) => s[k] >= 0 && s[k] <= 100) && RULES.every(r => r.room(numbers(s)) >= -1e-6);
/** The free part of one slider inside the old limits, when the setting is inside them. */
export function range9(s: Setting, key: SliderKey) {
  const rules = RULES.filter(r => r.by.includes(key)), free = (v: number) => { const n = numbers({ ...s, [key]: v }); return rules.every(r => r.room(n) >= -1e-6); };
  let lo = s[key], hi = s[key]; while (lo > 0 && free(lo - 1)) lo--; while (hi < 100 && free(hi + 1)) hi++; return { lo, hi };
}

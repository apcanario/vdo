// The fixed settings of the letter test (docs/idea.md, heading 7), and the ten letters that a person judges.
import { START } from './sliders.ts';
import type { Setting } from './types.ts';

export const TEN = [...'aefginosvR'];
const test = (o: Partial<Setting>): Setting => ({ ...START, ...o });
export const TESTS = [
  test({ weight: 34, contrast: 18, shape: 58 }), // even sans
  test({ weight: 30, contrast: 10, shape: 0, a: 100 }), // circles and lines
  test({ weight: 38, width: 47, spacing: 46, contrast: 58, serifs: 28, shape: 35, g: 100, thick: 40, curve: 90, corners: 8, ap: 55, xh: 42 }), // old-style book serif
  test({ weight: 40, width: 36, contrast: 9, shape: 88 }), // narrow, with straight sides
  test({ weight: 50, width: 48, contrast: 88, serifs: 26, shape: 42, g: 100, thick: 44, curve: 12, ap: 40 }), // high contrast, thin flat serifs
  test({ weight: 43, spacing: 46, contrast: 30, serifs: 26, shape: 80, g: 100, thick: 52, curve: 0 }), // slab
];

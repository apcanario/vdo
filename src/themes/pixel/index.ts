// The theme Pixel: a coarse grid as the material. Shades out of whole cells, rules, order, land; all of it in steps.
import type { Theme } from '../../engine/types.ts';
import { PALETTES } from './colours.ts';
import { PRESETS } from './presets.ts';
import { SCENES } from './scenes.ts';
import { SHADER, SIZE } from './shader.ts';
export const pixel: Theme = { id: 'pixel', name: 'Pixel', scenes: SCENES, palettes: PALETTES, presets: PRESETS, shader: SHADER, size: SIZE, layers: 1,
  does: 'A coarse grid that lives in steps', about: 'Cells of a coarse grid that walk and become others', middle: 'Voices and chords push rows aside', high: 'High sounds make cells flash' };

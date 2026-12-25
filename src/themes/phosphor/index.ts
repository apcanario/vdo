// The theme Phosphor: light on black, with depth, and an echo behind all that moves.
import type { Theme } from '../../engine/types.ts';
import { PALETTES } from './colours.ts';
import { PRESETS } from './presets.ts';
import { SCENES } from './scenes.ts';
import { COLS, ECHO, ELEMENT, ROWS, SIZE } from './shader.ts';
import { signs } from './signs.ts';
export const phosphor: Theme = { id: 'phosphor', name: 'Phosphor', scenes: SCENES, palettes: PALETTES, presets: PRESETS, shader: '', size: SIZE, layers: 1,
  light: { elements: COLS * ROWS, element: ELEMENT, echo: ECHO, signs, left: n => n[27] <= 0 ? 0 : .62 + .31 * n[27] } };

// The theme Swiss: flat forms, one or two colours, a grid, much empty space.
import type { Theme } from '../../engine/types.ts';
import { PALETTES } from './colours.ts';
import { PRESETS } from './presets.ts';
import { SCENES } from './scenes.ts';
import { LAYERS, SHADER, SIZE } from './shader.ts';
export const swiss: Theme = { id: 'swiss', name: 'Swiss', scenes: SCENES, palettes: PALETTES, presets: PRESETS, shader: SHADER, size: SIZE, layers: LAYERS };

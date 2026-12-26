// The theme Swiss: flat forms, one or two colours, a grid, much empty space.
import type { Theme } from '../../engine/types.ts';
import { ANSWER } from './touch.ts';
import { PALETTES } from './colours.ts';
import { ENTRIES } from './entries.ts';
import { MARKS, MORE, MORE_ENTRIES } from './more.ts';
import { SCENES } from './scenes.ts';
import { LAYERS, SHADER, SIZE } from './shader.ts';
import { open, SIMILARS } from '../similars.ts';
export const swiss: Theme = { id: 'swiss', name: 'Swiss', scenes: SIMILARS ? [...SCENES, ...MORE] : SCENES, palettes: PALETTES, entries: open(ENTRIES, MORE_ENTRIES, SCENES.length), shader: SHADER(SIMILARS ? MARKS : undefined), size: SIZE, layers: LAYERS, play: ANSWER };

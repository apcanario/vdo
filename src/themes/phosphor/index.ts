// The theme Phosphor: light on black, with depth, and an echo behind all that moves.
import type { Theme } from '../../engine/types.ts';
import { LIT } from './feel.ts';
import { ANSWER } from './touch.ts';
import { PALETTES } from './colours.ts';
import { ENTRIES } from './entries.ts';
import { SCENES } from './scenes.ts';
import { cloud } from './cloud.ts';
import { COLS, ECHO, ELEMENT, HAND, ROWS, SIZE, SKIN, SMOKE } from './shader.ts';
import { signs } from './signs.ts';
export const phosphor: Theme = { id: 'phosphor', name: 'Phosphor', scenes: SCENES, palettes: PALETTES, entries: ENTRIES, shader: '', size: SIZE, layers: 1,
  light: { elements: COLS * ROWS, element: ELEMENT, echo: ECHO, air: LIT(SMOKE, HAND), skin: SKIN, cloud, signs, left: n => Math.min(.62 + .31 * n[27], n[27] * 20) }, play: ANSWER };

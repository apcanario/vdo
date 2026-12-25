// The theme Brutalist: heavy flat slabs that push, hit and crowd each other.
import type { Theme } from '../../engine/types.ts';
import { PALETTES } from './colours.ts';
import { PRESETS } from './presets.ts';
import { SCENES } from './scenes.ts';
import { BODIES, SHADER, SIZE } from './shader.ts';
export const brutalist: Theme = { id: 'brutalist', name: 'Brutalist', scenes: SCENES, palettes: PALETTES, presets: PRESETS, shader: SHADER, bodies: BODIES, size: SIZE, layers: 1,
  does: 'Heavy slabs that push and hit', about: 'Slabs that hit and become others', middle: 'Voices and chords open the hatching', high: 'High sounds knock single slabs aside' };

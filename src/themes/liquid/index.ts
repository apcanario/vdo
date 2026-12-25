// The theme Liquid: forms that melt together and part, slow and heavy as oil. The only one with colours that go over into each other.
import type { Theme } from '../../engine/types.ts';
import { ANSWER } from './touch.ts';
import { PALETTES } from './colours.ts';
import { ENTRIES } from './entries.ts';
import { MORE, MORE_ENTRIES, MORE_SHADER } from './more.ts';
import { SCENES } from './scenes.ts';
import { open, SIMILARS } from '../similars.ts';
import { SHADER, SIZE } from './shader.ts';
export const liquid: Theme = { id: 'liquid', name: 'Liquid', scenes: SIMILARS ? [...SCENES, ...MORE] : SCENES, palettes: PALETTES, entries: open(ENTRIES, MORE_ENTRIES, SCENES.length), shader: SHADER(SIMILARS ? MORE_SHADER : ''), size: SIZE, layers: 1, free: true,
  does: 'Ink on water, seen from above', about: 'Ink on water that flows and becomes others', middle: 'Voices and chords stir the current', high: 'High sounds make the lines shiver', play: ANSWER };

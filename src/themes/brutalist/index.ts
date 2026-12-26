// The theme Brutalist: heavy flat slabs that push, hit and crowd each other.
import type { Theme } from '../../engine/types.ts';
import { ANSWER } from './touch.ts';
import { PALETTES } from './colours.ts';
import { ENTRIES } from './entries.ts';
import { MORE, MORE_ENTRIES } from './more.ts';
import { SCENES } from './scenes.ts';
import { BODIES, SHADER, SIZE } from './shader.ts';
import { open, SIMILARS } from '../similars.ts';
export const brutalist: Theme = { id: 'brutalist', name: 'Brutalist', scenes: SIMILARS ? [...SCENES, ...MORE] : SCENES, palettes: PALETTES, entries: open(ENTRIES, MORE_ENTRIES, SCENES.length), shader: SHADER, bodies: BODIES, size: SIZE, layers: 1,
  does: 'Heavy slabs that push and hit', about: 'Slabs that hit and become others', middle: 'Voices and chords open the gaps', high: 'High sounds knock single slabs aside', play: ANSWER };

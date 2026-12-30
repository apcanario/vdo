// The theme Escape: the eleven living pictures of the app escape, in lines. Their drawings are a copy (scenes/, lock.json); here stands what a film needs beside them.
import type { Theme } from '../../engine/types.ts';
import { ENTRIES, PALETTES } from './colours.ts';
import { paint } from './paint.ts';
import { SCENES } from './films.ts';
import { SHADER, SIZE } from './shader.ts';
import { ANSWER } from './touch.ts';
export const escape: Theme = { id: 'escape', name: 'Escape', scenes: SCENES, palettes: PALETTES, entries: ENTRIES, shader: SHADER, size: SIZE, layers: 1, free: true, paint,
  does: 'Water, wind and light, drawn in lines', about: 'Lines that flow as water, wind and light', middle: 'Voices and chords make the lines sway', high: 'High sounds make the lines shiver', play: ANSWER };

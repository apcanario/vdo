// How each scene begins when a person picks it: its colours, its pace, its form, and the scenes that it goes on to. The first one opens the theme.
import type { Entry } from '../../engine/types.ts';
const all = ['weave', 'maze', 'map', 'life', 'sort', 'terrain'];
export const ENTRIES: Entry[] = [
  { scene: 'terrain', was: ['screen'], seed: 9, palette: 'night', inks: 2, evolve: 85, speed: 50, density: 50, size: 50, pool: all },
  { scene: 'life', was: ['rules'], seed: 16, palette: 'signal', inks: 2, evolve: 70, speed: 50, density: 60, size: 50, pool: ['life', 'weave', 'maze', 'sort'] },
  { scene: 'map', was: ['atlas'], seed: 27, palette: 'leaf', inks: 2, evolve: 60, speed: 45, density: 65, size: 50, pool: ['map', 'terrain'] },
  { scene: 'weave', was: ['loom'], seed: 33, palette: 'paper', inks: 2, evolve: 60, speed: 50, density: 55, size: 50, pool: ['weave', 'maze'] },
  { scene: 'maze', was: ['big'], seed: 45, palette: 'paper', inks: 2, evolve: 75, speed: 45, density: 15, size: 60, pool: ['maze', 'sort', 'map'] },
  { scene: 'sort', was: ['order'], seed: 52, palette: 'signal', inks: 2, evolve: 80, speed: 65, density: 70, size: 40, pool: ['sort', 'weave', 'life'] },
];

// How each scene begins when a person picks it: its colours, its pace, its form, and the scenes that it goes on to. The first one opens the theme.
import type { Entry } from '../../engine/types.ts';
const all = ['contour', 'drops', 'comb', 'eddies'];
export const ENTRIES: Entry[] = [
  { scene: 'contour', was: ['chart'], seed: 35, palette: 'petrol', inks: 2, evolve: 55, speed: 35, density: 50, size: 50, pool: all },
  { scene: 'drops', was: ['paper'], seed: 22, palette: 'lagoon', inks: 2, evolve: 50, speed: 35, density: 50, size: 50, pool: all },
  { scene: 'comb', was: ['comb'], seed: 41, palette: 'syrup', inks: 2, evolve: 50, speed: 30, density: 60, size: 40, pool: ['comb', 'drops', 'contour'] },
  { scene: 'eddies', was: ['stream'], seed: 14, palette: 'magma', inks: 2, evolve: 50, speed: 35, density: 55, size: 50, pool: ['eddies', 'contour', 'drops'] },
];

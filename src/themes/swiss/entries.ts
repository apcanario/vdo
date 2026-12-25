// How each scene begins when a person picks it: its colours, its pace, its form, and the scenes that it goes on to. The first one opens the theme.
import type { Entry } from '../../engine/types.ts';
const all = ['dots', 'triangles', 'quarters', 'halftone', 'ball', 'stripes', 'disc', 'rings', 'moire', 'one', 'lift', 'globe', 'cone', 'corridor', 'cubes', 'sheet'];
export const ENTRIES: Entry[] = [
  { scene: 'one', was: ['signal', 'solo'], seed: 889, palette: 'red', inks: 2, evolve: 50, speed: 60, density: 50, size: 50, pool: all },
  { scene: 'globe', was: ['bodies'], seed: 15, palette: 'black', inks: 2, evolve: 50, speed: 50, density: 50, size: 50, pool: ['globe', 'lift', 'cone', 'cubes', 'ball', 'sheet', 'corridor'] },
  { scene: 'halftone', was: ['print'], seed: 21, palette: 'black', inks: 1, evolve: 50, speed: 45, density: 60, size: 50, pool: ['halftone', 'ball', 'dots', 'one'] },
  { scene: 'quarters', was: ['tiles'], seed: 4, palette: 'blue', inks: 2, evolve: 50, speed: 62, density: 45, size: 50, pool: ['quarters', 'triangles', 'dots'] },
  { scene: 'disc', was: ['grille'], seed: 9, palette: 'night', inks: 1, evolve: 50, speed: 50, density: 55, size: 50, pool: ['disc', 'stripes', 'moire', 'sheet', 'corridor'] },
  { scene: 'rings', was: ['arcs'], seed: 31, palette: 'yellow', inks: 2, evolve: 50, speed: 50, density: 50, size: 60, pool: ['rings', 'one', 'quarters', 'dots'] },
  { scene: 'triangles', was: ['giant'], seed: 17, palette: 'green', inks: 2, evolve: 50, speed: 50, density: 22, size: 60, pool: ['triangles', 'quarters', 'dots', 'cubes', 'one'] },
  { scene: 'stripes', was: ['rush'], seed: 40, palette: 'sky', inks: 2, evolve: 90, speed: 85, density: 60, size: 50, pool: all },
  { scene: 'dots', seed: 26, palette: 'cinnabar', inks: 2, evolve: 50, speed: 50, density: 50, size: 55, pool: ['dots', 'halftone', 'lift', 'quarters', 'triangles'] },
  { scene: 'ball', seed: 33, palette: 'cobalt', inks: 1, evolve: 50, speed: 42, density: 65, size: 55, pool: ['ball', 'halftone', 'globe', 'one', 'lift'] },
  { scene: 'moire', seed: 47, palette: 'carbon', inks: 1, evolve: 50, speed: 40, density: 60, size: 50, pool: ['moire', 'disc', 'sheet', 'stripes'] },
  { scene: 'lift', seed: 52, palette: 'ultra', inks: 2, evolve: 50, speed: 45, density: 65, size: 50, pool: ['lift', 'dots', 'globe', 'ball', 'sheet'] },
  { scene: 'cone', seed: 58, palette: 'tangerine', inks: 2, evolve: 50, speed: 45, density: 55, size: 50, pool: ['cone', 'rings', 'corridor', 'globe'] },
  { scene: 'corridor', seed: 63, palette: 'citron', inks: 2, evolve: 50, speed: 48, density: 50, size: 50, pool: ['corridor', 'cone', 'cubes', 'stripes'] },
  { scene: 'cubes', seed: 71, palette: 'petrol', inks: 2, evolve: 50, speed: 50, density: 45, size: 50, pool: ['cubes', 'triangles', 'quarters', 'corridor'] },
  { scene: 'sheet', seed: 77, palette: 'riviera', inks: 2, evolve: 50, speed: 42, density: 55, size: 50, pool: ['sheet', 'stripes', 'moire', 'lift'] },
];

// The presets: where a film begins, and how it goes on. What a preset does not name stays as the person has it.
import type { Preset } from '../../engine/types.ts';
const all = ['dots', 'triangles', 'quarters', 'halftone', 'ball', 'stripes', 'disc', 'rings', 'moire', 'one', 'lift', 'globe', 'cone', 'corridor', 'cubes', 'sheet'];
export const PRESETS: Preset[] = [
  { id: 'signal', name: 'Signal', seed: 889, scene: 'one', palette: 'red', inks: 2, evolve: 85, speed: 60, density: 50, size: 50, pool: all },
  { id: 'bodies', name: 'Bodies', seed: 15, scene: 'globe', palette: 'black', inks: 2, evolve: 70, speed: 50, density: 50, size: 50, pool: ['globe', 'lift', 'cone', 'cubes', 'ball', 'sheet', 'corridor'] },
  { id: 'print', name: 'Print', seed: 21, scene: 'halftone', palette: 'black', inks: 1, evolve: 60, speed: 45, density: 60, size: 50, pool: ['halftone', 'ball', 'dots', 'one'] },
  { id: 'tiles', name: 'Tiles', seed: 4, scene: 'quarters', palette: 'blue', inks: 2, evolve: 70, speed: 62, density: 45, size: 50, pool: ['quarters', 'triangles', 'dots'] },
  { id: 'solo', name: 'Solo', seed: 12, scene: 'one', palette: 'rose', inks: 2, evolve: 50, speed: 40, density: 40, size: 55, pool: ['one', 'ball', 'disc', 'rings', 'cone'] },
  { id: 'grille', name: 'Grille', seed: 9, scene: 'disc', palette: 'night', inks: 1, evolve: 65, speed: 50, density: 55, size: 50, pool: ['disc', 'stripes', 'moire', 'sheet', 'corridor'] },
  { id: 'arcs', name: 'Arcs', seed: 31, scene: 'rings', palette: 'yellow', inks: 2, evolve: 60, speed: 50, density: 50, size: 60, pool: ['rings', 'one', 'quarters', 'dots'] },
  { id: 'giant', name: 'Giant', seed: 17, scene: 'triangles', palette: 'green', inks: 2, evolve: 80, speed: 50, density: 22, size: 60, pool: ['triangles', 'quarters', 'dots', 'cubes', 'one'] },
  { id: 'rush', name: 'Rush', seed: 40, scene: 'stripes', palette: 'sky', inks: 2, evolve: 100, speed: 85, density: 60, size: 50, pool: all },
];

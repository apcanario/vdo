// The presets: where a film begins, and how it goes on.
import type { Preset } from '../../engine/types.ts';
const all = ['contour', 'drops', 'comb', 'eddies'];
export const PRESETS: Preset[] = [
  { id: 'chart', name: 'Chart', seed: 35, scene: 'contour', palette: 'petrol', inks: 2, evolve: 55, speed: 35, density: 50, size: 50, pool: all },
  { id: 'paper', name: 'Paper', seed: 22, scene: 'drops', palette: 'lagoon', inks: 2, evolve: 50, speed: 35, density: 50, size: 50, pool: all },
  { id: 'comb', name: 'Fine comb', seed: 41, scene: 'comb', palette: 'syrup', inks: 2, evolve: 50, speed: 30, density: 60, size: 40, pool: ['comb', 'drops', 'contour'] },
  { id: 'stream', name: 'Stream', seed: 14, scene: 'eddies', palette: 'magma', inks: 2, evolve: 50, speed: 35, density: 55, size: 50, pool: ['eddies', 'contour', 'drops'] },
];

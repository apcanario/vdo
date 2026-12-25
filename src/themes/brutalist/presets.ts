// The presets: where a film begins, and how it goes on.
import type { Preset } from '../../engine/types.ts';
const all = ['press', 'crush', 'type', 'break', 'hall', 'towers', 'topple', 'slice'];
export const PRESETS: Preset[] = [
  { id: 'heavy', name: 'Heavy', seed: 7, scene: 'crush', palette: 'concrete', inks: 2, evolve: 50, speed: 55, density: 50, size: 50, pool: all },
  { id: 'letters', name: 'Letters', seed: 12, scene: 'type', palette: 'hazard', inks: 2, evolve: 50, speed: 50, density: 50, size: 55, pool: ['type', 'crush', 'slice'] },
  { id: 'site', name: 'Site', seed: 23, scene: 'towers', palette: 'oxide', inks: 2, evolve: 50, speed: 50, density: 50, size: 50, pool: ['towers', 'hall', 'press', 'topple'] },
  { id: 'crash', name: 'Crash', seed: 31, scene: 'break', palette: 'tar', inks: 2, evolve: 50, speed: 70, density: 55, size: 55, pool: ['break', 'press', 'topple', 'crush'] },
  { id: 'monolith', name: 'Monolith', seed: 40, scene: 'slice', palette: 'concrete', inks: 1, evolve: 50, speed: 40, density: 35, size: 65, pool: ['slice', 'press', 'type', 'hall'] },
  { id: 'crowd', name: 'Crowd', seed: 55, scene: 'topple', palette: 'hazard', inks: 1, evolve: 50, speed: 60, density: 80, size: 45, pool: ['topple', 'break', 'crush', 'type'] },
];

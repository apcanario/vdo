// The presets: where a film begins, and how it goes on.
import type { Preset } from '../../engine/types.ts';
const all = ['lava', 'drip', 'ink', 'contour', 'silk', 'marble', 'mercury'];
export const PRESETS: Preset[] = [
  { id: 'lamp', name: 'Lamp', seed: 6, scene: 'lava', palette: 'magma', inks: 2, evolve: 50, speed: 40, density: 50, size: 50, pool: all },
  { id: 'pour', name: 'Pour', seed: 14, scene: 'drip', palette: 'syrup', inks: 2, evolve: 50, speed: 40, density: 50, size: 55, pool: ['drip', 'lava', 'mercury', 'silk'] },
  { id: 'paper', name: 'Paper', seed: 22, scene: 'marble', palette: 'lagoon', inks: 2, evolve: 50, speed: 30, density: 50, size: 50, pool: ['marble', 'contour', 'ink'] },
  { id: 'chart', name: 'Chart', seed: 35, scene: 'contour', palette: 'petrol', inks: 2, evolve: 50, speed: 35, density: 60, size: 40, pool: ['contour', 'marble', 'silk'] },
  { id: 'fold', name: 'Fold', seed: 41, scene: 'silk', palette: 'syrup', inks: 2, evolve: 50, speed: 30, density: 40, size: 55, pool: ['silk', 'marble', 'drip', 'ink'] },
  { id: 'metal', name: 'Metal', seed: 58, scene: 'mercury', palette: 'petrol', inks: 2, evolve: 50, speed: 45, density: 60, size: 50, pool: ['mercury', 'lava', 'contour'] },
];

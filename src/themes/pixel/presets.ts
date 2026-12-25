// The presets: where a film begins, and how it goes on.
import type { Preset } from '../../engine/types.ts';
const all = ['moon', 'life', 'sort', 'terrain', 'maze', 'map', 'weave'];
export const PRESETS: Preset[] = [
  { id: 'screen', name: 'Screen', seed: 9, scene: 'terrain', palette: 'night', inks: 2, evolve: 85, speed: 50, density: 50, size: 50, pool: all },
  { id: 'rules', name: 'Rules', seed: 16, scene: 'life', palette: 'signal', inks: 2, evolve: 70, speed: 50, density: 60, size: 50, pool: ['life', 'weave', 'maze', 'sort'] },
  { id: 'atlas', name: 'Atlas', seed: 27, scene: 'map', palette: 'leaf', inks: 2, evolve: 60, speed: 45, density: 65, size: 50, pool: ['map', 'terrain', 'moon'] },
  { id: 'loom', name: 'Loom', seed: 33, scene: 'weave', palette: 'paper', inks: 2, evolve: 60, speed: 50, density: 55, size: 50, pool: ['weave', 'maze'] },
  { id: 'big', name: 'Big', seed: 45, scene: 'moon', palette: 'paper', inks: 2, evolve: 75, speed: 45, density: 15, size: 60, pool: ['moon', 'sort', 'maze'] },
  { id: 'order', name: 'Order', seed: 52, scene: 'sort', palette: 'signal', inks: 2, evolve: 80, speed: 65, density: 70, size: 40, pool: ['sort', 'weave', 'life'] },
];

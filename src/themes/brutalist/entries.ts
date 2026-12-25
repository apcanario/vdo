// How each scene begins when a person picks it: its colours, its pace, its form, and the scenes that it goes on to. The first one opens the theme.
import type { Entry } from '../../engine/types.ts';
const all = ['press', 'crush', 'type', 'break', 'hall', 'towers', 'topple', 'slice'];
export const ENTRIES: Entry[] = [
  { scene: 'crush', was: ['heavy'], seed: 7, palette: 'concrete', inks: 2, evolve: 50, speed: 55, density: 50, size: 50, pool: all },
  { scene: 'type', was: ['letters'], seed: 12, palette: 'hazard', inks: 2, evolve: 50, speed: 50, density: 50, size: 55, pool: ['type', 'crush', 'slice'] },
  { scene: 'towers', was: ['site'], seed: 23, palette: 'oxide', inks: 2, evolve: 50, speed: 50, density: 50, size: 50, pool: ['towers', 'hall', 'press', 'topple'] },
  { scene: 'break', was: ['crash'], seed: 31, palette: 'tar', inks: 2, evolve: 50, speed: 70, density: 55, size: 55, pool: ['break', 'press', 'topple', 'crush'] },
  { scene: 'slice', was: ['monolith'], seed: 40, palette: 'concrete', inks: 1, evolve: 50, speed: 40, density: 35, size: 65, pool: ['slice', 'press', 'type', 'hall'] },
  { scene: 'topple', was: ['crowd'], seed: 55, palette: 'hazard', inks: 1, evolve: 50, speed: 60, density: 80, size: 45, pool: ['topple', 'break', 'crush', 'type'] },
  { scene: 'press', seed: 64, palette: 'oxide', inks: 2, evolve: 50, speed: 50, density: 45, size: 55, pool: ['press', 'slice', 'crush', 'topple'] },
  { scene: 'hall', seed: 73, palette: 'tar', inks: 2, evolve: 50, speed: 45, density: 50, size: 50, pool: ['hall', 'towers', 'slice', 'press'] },
];

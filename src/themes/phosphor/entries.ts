// How each scene begins when a person picks it: its colours, its pace, its form, and the scenes that it goes on to. The first one opens the theme.
import type { Entry } from '../../engine/types.ts';
const all = ['shaft', 'dunes', 'ribbon', 'meter', 'drift', 'script', 'orb', 'whirl', 'cable', 'passage', 'haze', 'chart', 'swarm'];
export const ENTRIES: Entry[] = [
  { scene: 'cable', was: ['embers'], seed: 5, palette: 'ember', inks: 2, evolve: 50, speed: 45, density: 50, size: 50, trail: 70, wander: true, pool: all },
  { scene: 'passage', was: ['eon'], seed: 61, palette: 'forge', inks: 2, evolve: 50, speed: 40, density: 60, size: 50, trail: 60, wander: true, pool: ['passage', 'haze', 'chart', 'swarm'] },
  { scene: 'haze', was: ['kiln'], seed: 72, palette: 'ember', inks: 2, evolve: 50, speed: 28, density: 60, size: 50, trail: 60, wander: true, pool: ['haze', 'passage', 'cable', 'dunes'] },
  { scene: 'chart', was: ['lore'], seed: 83, palette: 'frost', inks: 2, evolve: 50, speed: 26, density: 60, size: 50, trail: 50, wander: true, pool: ['chart', 'swarm', 'haze', 'whirl'] },
  { scene: 'swarm', was: ['merge'], seed: 94, palette: 'dusk', inks: 2, evolve: 50, speed: 30, density: 75, size: 50, trail: 65, wander: true, pool: ['swarm', 'chart', 'passage', 'whirl'] },
  { scene: 'shaft', was: ['dive'], seed: 24, palette: 'moss', inks: 2, evolve: 50, speed: 50, density: 60, size: 50, trail: 60, wander: true, pool: ['shaft', 'drift', 'orb', 'whirl'] },
  { scene: 'dunes', was: ['coast'], seed: 8, palette: 'dusk', inks: 2, evolve: 50, speed: 35, density: 75, size: 45, trail: 45, wander: true, pool: ['dunes', 'ribbon', 'script', 'drift'] },
  { scene: 'script', was: ['notes'], seed: 13, palette: 'brass', inks: 2, evolve: 50, speed: 40, density: 60, size: 50, trail: 55, wander: false, pool: ['script', 'meter', 'dunes'] },
  { scene: 'meter', was: ['console'], seed: 3, palette: 'tide', inks: 2, evolve: 50, speed: 50, density: 55, size: 50, trail: 40, wander: false, pool: ['meter', 'ribbon', 'shaft', 'cable'] },
  { scene: 'ribbon', was: ['silk'], seed: 19, palette: 'coral', inks: 2, evolve: 50, speed: 30, density: 80, size: 40, trail: 80, wander: true, pool: ['ribbon', 'cable', 'dunes', 'orb'] },
  { scene: 'whirl', was: ['deep'], seed: 31, palette: 'frost', inks: 2, evolve: 50, speed: 30, density: 85, size: 45, trail: 65, wander: true, pool: ['whirl', 'drift', 'orb'] },
  { scene: 'orb', was: ['quiet'], seed: 44, palette: 'lamp', inks: 1, evolve: 50, speed: 25, density: 50, size: 50, trail: 60, wander: false, pool: ['orb', 'whirl', 'dunes', 'ribbon'] },
  { scene: 'drift', was: ['surge'], seed: 52, palette: 'coral', inks: 2, evolve: 90, speed: 80, density: 65, size: 55, trail: 90, wander: true, pool: all },
];

// The presets: where a film begins, and how it goes on.
import type { Preset } from '../../engine/types.ts';
const all = ['shaft', 'dunes', 'ribbon', 'meter', 'drift', 'script', 'orb', 'whirl', 'cable', 'passage', 'haze', 'chart', 'swarm'];
export const PRESETS: Preset[] = [
  { id: 'embers', name: 'Embers', seed: 5, scene: 'cable', palette: 'ember', inks: 2, evolve: 85, speed: 45, density: 50, size: 50, trail: 70, wander: true, pool: all },
  { id: 'eon', name: 'Eon', seed: 61, scene: 'passage', palette: 'tide', inks: 2, evolve: 60, speed: 40, density: 60, size: 50, trail: 60, wander: true, pool: ['passage', 'haze', 'chart', 'swarm'] },
  { id: 'kiln', name: 'Kiln', seed: 72, scene: 'haze', palette: 'ember', inks: 2, evolve: 40, speed: 28, density: 60, size: 50, trail: 60, wander: true, pool: ['haze', 'passage', 'cable', 'dunes'] },
  { id: 'lore', name: 'Lore', seed: 83, scene: 'chart', palette: 'frost', inks: 2, evolve: 40, speed: 26, density: 60, size: 50, trail: 50, wander: true, pool: ['chart', 'swarm', 'haze', 'whirl'] },
  { id: 'merge', name: 'Merge', seed: 94, scene: 'swarm', palette: 'dusk', inks: 2, evolve: 45, speed: 30, density: 75, size: 50, trail: 65, wander: true, pool: ['swarm', 'chart', 'passage', 'whirl'] },
  { id: 'dive', name: 'Dive', seed: 24, scene: 'shaft', palette: 'moss', inks: 2, evolve: 70, speed: 50, density: 60, size: 50, trail: 60, wander: true, pool: ['shaft', 'drift', 'orb', 'whirl'] },
  { id: 'coast', name: 'Coast', seed: 8, scene: 'dunes', palette: 'dusk', inks: 2, evolve: 55, speed: 35, density: 75, size: 45, trail: 45, wander: true, pool: ['dunes', 'ribbon', 'script', 'drift'] },
  { id: 'notes', name: 'Notes', seed: 13, scene: 'script', palette: 'brass', inks: 2, evolve: 60, speed: 40, density: 60, size: 50, trail: 55, wander: false, pool: ['script', 'meter', 'dunes'] },
  { id: 'console', name: 'Console', seed: 3, scene: 'meter', palette: 'tide', inks: 2, evolve: 60, speed: 50, density: 55, size: 50, trail: 40, wander: false, pool: ['meter', 'ribbon', 'shaft', 'cable'] },
  { id: 'silk', name: 'Silk', seed: 19, scene: 'ribbon', palette: 'coral', inks: 2, evolve: 60, speed: 30, density: 80, size: 40, trail: 80, wander: true, pool: ['ribbon', 'cable', 'dunes', 'orb'] },
  { id: 'deep', name: 'Deep', seed: 31, scene: 'whirl', palette: 'frost', inks: 2, evolve: 50, speed: 30, density: 85, size: 45, trail: 65, wander: true, pool: ['whirl', 'drift', 'orb'] },
  { id: 'quiet', name: 'Quiet', seed: 44, scene: 'orb', palette: 'lamp', inks: 1, evolve: 45, speed: 25, density: 50, size: 50, trail: 60, wander: false, pool: ['orb', 'whirl', 'dunes', 'ribbon'] },
  { id: 'surge', name: 'Surge', seed: 52, scene: 'drift', palette: 'coral', inks: 2, evolve: 100, speed: 80, density: 65, size: 55, trail: 90, wander: true, pool: all },
];

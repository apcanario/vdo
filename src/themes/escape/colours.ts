// The colours of escape, each as ground, line and the strong colour, and how each scene begins when a person picks it.
import type { Entry, Palette } from '../../engine/types.ts';
export const PALETTES: Palette[] = [
  { id: 'lagoon', name: 'Lagoon', colours: ['#0b3558', '#2fb9c4', '#6df0b8'] },
  { id: 'sunset', name: 'Sunset', colours: ['#34124a', '#ee5c86', '#ffb04a'] },
  { id: 'reef', name: 'Reef', colours: ['#12305f', '#3cc6d2', '#ff9e80'] },
  { id: 'aurora', name: 'Aurora', colours: ['#0c3b40', '#5ad17a', '#b796ff'] },
  { id: 'dusk', name: 'Dusk', colours: ['#2a2552', '#b27fc0', '#f29a7e'] },
  { id: 'deep', name: 'Deep sea', colours: ['#0a2247', '#3a86d0', '#4fdce0'] },
  { id: 'forest', name: 'Forest', colours: ['#12382a', '#58ad76', '#d3e87c'] },
  { id: 'sand', name: 'Sand', colours: ['#4a3524', '#d09a5c', '#b4e0b8'] },
  { id: 'night', name: 'Night', colours: ['#131a2b', '#6f86b4', '#c3cfe8'] },
  { id: 'stone', name: 'Stone', colours: ['#ecebe6', '#4a4a4c', '#ef9a00'] },
];
const all = ['tide', 'rings', 'light', 'wind', 'ink', 'drift', 'wave', 'aurora', 'mountain', 'river', 'whirl'], entry = (scene: string, seed: number, palette: string): Entry => ({ scene, seed, palette, inks: 2, speed: 60, density: 50, size: 50, pool: all });
export const ENTRIES: Entry[] = [
  entry('tide', 11, 'lagoon'), entry('rings', 24, 'forest'), entry('light', 37, 'sunset'), entry('wind', 42, 'reef'), entry('ink', 58, 'dusk'), entry('drift', 63, 'night'),
  entry('wave', 71, 'deep'), entry('aurora', 86, 'aurora'), entry('mountain', 95, 'sunset'), entry('river', 104, 'sand'), entry('whirl', 118, 'lagoon'),
];

import type { Palette } from '../../engine/types.ts';
/** Three colours of a cheap old screen: its ground, what is on, and what is hot. */
export const PALETTES: Palette[] = [
  { id: 'paper', name: 'Paper', colours: ['#e9e6d8', '#1b1b3a', '#ff5a36'] },
  { id: 'night', name: 'Night', colours: ['#12122b', '#8d7bff', '#ffd166'] },
  { id: 'leaf', name: 'Leaf', colours: ['#dfe8c1', '#1e4d3a', '#e8622c'] },
  { id: 'signal', name: 'Signal', colours: ['#0e0e10', '#f3efe4', '#ff3d7f'] },
];

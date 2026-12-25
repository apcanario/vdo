import type { Palette } from '../../engine/types.ts';
/** Paper, ink, accent. Flat colours of print, few and far apart. */
export const PALETTES: Palette[] = [
  { id: 'red', name: 'Red', colours: ['#f1ede2', '#141414', '#e3301f'] },
  { id: 'black', name: 'Black', colours: ['#f4f3ef', '#111112', '#8d8d8a'] },
  { id: 'blue', name: 'Blue', colours: ['#efeee9', '#1238b8', '#f04a23'] },
  { id: 'yellow', name: 'Yellow', colours: ['#f7c600', '#161512', '#f5f0e1'] },
  { id: 'green', name: 'Green', colours: ['#ece9dc', '#0c4a3a', '#f2a03d'] },
  { id: 'rose', name: 'Rose', colours: ['#f3c6c9', '#a3182c', '#1d2a5e'] },
  { id: 'night', name: 'Night', colours: ['#101216', '#eceae4', '#e5402a'] },
  { id: 'sky', name: 'Sky', colours: ['#a9cfe4', '#14213d', '#f6f3ea'] },
  // the first eight keep their places: a film that was kept knows its colours by them (src/themes/grounds.ts)
  { id: 'cobalt', name: 'Cobalt', colours: ['#f3f1ea', '#1f3fe0', '#9fb0f5'] },
  { id: 'cinnabar', name: 'Cinnabar', colours: ['#f6efe3', '#dc3318', '#f3a58f'] },
  { id: 'bottle', name: 'Bottle', colours: ['#e8ebe0', '#0d5a41', '#8fb89d'] },
  { id: 'carbon', name: 'Carbon', colours: ['#131312', '#f3efe6', '#7d796f'] },
  { id: 'citron', name: 'Citron', colours: ['#e6e93c', '#17171a', '#2b39d9'] },
  { id: 'clay', name: 'Clay', colours: ['#ead9c4', '#7a2e1d', '#2f7f84'] },
  { id: 'riviera', name: 'Riviera', colours: ['#fbf3e4', '#0a5f80', '#ff6a4d'] },
  { id: 'olive', name: 'Olive', colours: ['#efe9d2', '#4b5320', '#e0531f'] },
  { id: 'plum', name: 'Plum', colours: ['#f0dfe3', '#4a1942', '#e86a33'] },
  { id: 'cinema', name: 'Cinema', colours: ['#b3191f', '#f7ead6', '#151313'] },
  { id: 'petrol', name: 'Petrol', colours: ['#0f3d46', '#f3e6c8', '#f0803c'] },
  { id: 'ultra', name: 'Ultra', colours: ['#2433c9', '#f4f1e8', '#ff9dba'] },
  { id: 'tangerine', name: 'Tangerine', colours: ['#f58220', '#1c1714', '#fff3dc'] },
  { id: 'mint', name: 'Mint', colours: ['#bfe3d0', '#123c36', '#e8452f'] },
  { id: 'lilac', name: 'Lilac', colours: ['#cfc3ee', '#2b1f63', '#f0522f'] },
  { id: 'kraft', name: 'Kraft', colours: ['#c9a77c', '#1d1a17', '#f6efe0'] },
];

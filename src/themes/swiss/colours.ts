import type { Palette } from '../../engine/types.ts';
/** Paper, ink, accent. Flat colours of print, few and far apart.
 *  `on`: on a strong ground most inks and papers of print become black and cream, and then many palettes are one and the same. Each of these shows a colour of its own there, in a lightness that reads. */
export const PALETTES: Palette[] = [
  { id: 'red', name: 'Red', colours: ['#f1ede2', '#141414', '#e3301f'], on: { orange: ['#141414', '#c4200f'] } },
  { id: 'black', name: 'Black', colours: ['#f4f3ef', '#111112', '#8d8d8a'], on: { orange: ['#111112', '#666663'], red: ['#111112', '#b0b0ad'], green: ['#111112', '#b0b0ad'] } },
  { id: 'blue', name: 'Blue', colours: ['#efeee9', '#1238b8', '#f04a23'] },
  { id: 'yellow', name: 'Yellow', colours: ['#f7c600', '#161512', '#f5f0e1'], on: { orange: ['#161512', '#ffe873'], pink: ['#161512', '#fff27a'], red: ['#161512', '#f7c600'], green: ['#161512', '#f7c600'] } },
  { id: 'green', name: 'Green', colours: ['#ece9dc', '#0c4a3a', '#f2a03d'] },
  { id: 'rose', name: 'Rose', colours: ['#f3c6c9', '#a3182c', '#1d2a5e'] },
  { id: 'night', name: 'Night', colours: ['#101216', '#eceae4', '#e5402a'], on: { yellow: ['#8f1d0e', '#101216'], orange: ['#8f1d0e', '#101216'], pink: ['#8f1d0e', '#101216'], blue: ['#ff7a66', '#101216'], violet: ['#ff806d', '#101216'] } },
  { id: 'sky', name: 'Sky', colours: ['#a9cfe4', '#14213d', '#f6f3ea'] },
  // the first eight keep their places: a film that was kept knows its colours by them (src/themes/grounds.ts)
  { id: 'cobalt', name: 'Cobalt', colours: ['#f3f1ea', '#1f3fe0', '#9fb0f5'] },
  { id: 'cinnabar', name: 'Cinnabar', colours: ['#f6efe3', '#dc3318', '#f3a58f'] },
  { id: 'bottle', name: 'Bottle', colours: ['#e8ebe0', '#0d5a41', '#8fb89d'] },
  { id: 'carbon', name: 'Carbon', colours: ['#131312', '#f3efe6', '#7d796f'], on: { orange: ['#4f4b43', '#f3efe6'], pink: ['#4f4b43', '#f3efe6'], red: ['#f3efe6', '#aca89d'], green: ['#f3efe6', '#aca89d'], blue: ['#b0aca2', '#131312'], violet: ['#b0aca2', '#131312'] } },
  { id: 'citron', name: 'Citron', colours: ['#e6e93c', '#17171a', '#2b39d9'] },
  { id: 'clay', name: 'Clay', colours: ['#ead9c4', '#7a2e1d', '#2f7f84'] },
  { id: 'riviera', name: 'Riviera', colours: ['#fbf3e4', '#0a5f80', '#ff6a4d'] },
  { id: 'olive', name: 'Olive', colours: ['#efe9d2', '#4b5320', '#e0531f'] },
  { id: 'plum', name: 'Plum', colours: ['#f0dfe3', '#4a1942', '#e86a33'] },
  { id: 'cinema', name: 'Cinema', colours: ['#b3191f', '#f7ead6', '#151313'], on: { red: ['#f7ead6', '#6e0a10'], green: ['#f7ead6', '#6e0a10'], blue: ['#f4a59c', '#151313'], violet: ['#f4a59c', '#151313'] } },
  { id: 'petrol', name: 'Petrol', colours: ['#0f3d46', '#f3e6c8', '#f0803c'] },
  { id: 'ultra', name: 'Ultra', colours: ['#2433c9', '#f4f1e8', '#ff9dba'] },
  { id: 'tangerine', name: 'Tangerine', colours: ['#f58220', '#1c1714', '#fff3dc'], on: { pink: ['#1c1714', '#b04a00'], red: ['#1c1714', '#f78a2c'], green: ['#1c1714', '#f58220'] } },
  { id: 'mint', name: 'Mint', colours: ['#bfe3d0', '#123c36', '#e8452f'] },
  { id: 'lilac', name: 'Lilac', colours: ['#cfc3ee', '#2b1f63', '#f0522f'] },
  { id: 'kraft', name: 'Kraft', colours: ['#c9a77c', '#1d1a17', '#f6efe0'], on: { orange: ['#63400f', '#f6efe0'], pink: ['#63400f', '#f6efe0'], red: ['#1d1a17', '#c9a77c'], green: ['#1d1a17', '#c9a77c'] } },
];

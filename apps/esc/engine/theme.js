// Colour (SPEC §6, §11.5). A palette has three or four gradient colours (c) and its own two base colours (b), the dark
// gradient under them. "Follow mood" uses the mood's palette (engine/moods.js). Pages and scenes read c[i % c.length],
// never a fixed 3. Pure: no audio, no DOM, no clock.
// The bases of the six older palettes, and the order of the swatches, are those of the approved mock-up
// (docs/archive/2026-12-20-mock-simplify/mock.html); Sunset, Reef and Aurora are SPEC §11.5's own numbers.
import { MOODS } from './moods.js';

export const PALETTES = {
  lagoon: { name: 'Lagoon',   c: ['#2a7fd0', '#19b3b0', '#35c48e'],            b: ['#0b3558', '#0f5a4c'] },
  sunset: { name: 'Sunset',   c: ['#6a2c91', '#e8457a', '#ff9a4a', '#ffd27a'], b: ['#2a1040', '#5a1f2e'] },
  reef:   { name: 'Reef',     c: ['#2f6fe0', '#27c4c9', '#f07fb0', '#ff9e80'], b: ['#12285e', '#17506a'] },
  aurora: { name: 'Aurora',   c: ['#1f9c8f', '#5ad17a', '#8a5fd6'],            b: ['#0a2433', '#1a1f4a'] },
  dusk:   { name: 'Dusk',     c: ['#5a4fa6', '#9c5596', '#cc7866'],            b: ['#1c1a40', '#3a2038'] },
  deep:   { name: 'Deep sea', c: ['#1b4a9c', '#1a68a6', '#14808e'],            b: ['#081a38', '#0a3340'] },
  forest: { name: 'Forest',   c: ['#2c7a56', '#3c955c', '#78a64c'],            b: ['#0c2a20', '#1a3a1c'] },
  sand:   { name: 'Sand',     c: ['#b08254', '#c29c68', '#8aa886'],            b: ['#3a2a1c', '#2c3a30'] },
  night:  { name: 'Night',    c: ['#161d30', '#11222b', '#151f1c'],            b: ['#05070d', '#080d12'] },
};
export const ORDER = ['lagoon', 'sunset', 'reef', 'aurora', 'dusk', 'deep', 'forest', 'sand', 'night'];
export const WAYS = 4; // the page has four colour slots (--c1 to --c4); slot i shows c[i % c.length]

// The palette for a Colour setting ('mood' or a palette id) and a mood id: { c, b }, copies.
// An unknown setting falls back to the mood's palette, an unknown mood to Lagoon.
export function colours(setting, mood) {
  const p = PALETTES[setting] ?? PALETTES[MOODS[mood]?.palette] ?? PALETTES.lagoon;
  return { c: [...p.c], b: [...p.b] };
}
// The four page slots for a palette's colours: c[i % c.length].
export const slots = c => Array.from({ length: WAYS }, (_, i) => c[i % c.length]);

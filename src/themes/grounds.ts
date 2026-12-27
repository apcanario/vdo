// The grounds that a person can put under any palette of any theme, and a theme as a film wears it: with this ground, and with the palettes that it knows.
import { on } from '../engine/paint.ts';
import type { Palette, Theme } from '../engine/types.ts';

export interface Ground { id: string; name: string; /** None: each palette has its own. */ colour: string }
export const GROUNDS: Ground[] = [
  { id: 'own', name: 'Own', colour: '' },
  { id: 'white', name: 'White', colour: '#fbfaf7' }, { id: 'paper', name: 'Paper', colour: '#f0eadb' }, { id: 'fog', name: 'Fog', colour: '#cfd3d4' }, { id: 'blush', name: 'Blush', colour: '#f3c9c7' }, { id: 'butter', name: 'Butter', colour: '#f6de95' }, { id: 'pistachio', name: 'Pistachio', colour: '#c3dfb9' }, { id: 'ice', name: 'Ice', colour: '#b4d6e8' },
  { id: 'yellow', name: 'Yellow', colour: '#f7c600' }, { id: 'orange', name: 'Orange', colour: '#f4811f' }, { id: 'pink', name: 'Pink', colour: '#ff82a8' }, { id: 'red', name: 'Red', colour: '#d42a1c' }, { id: 'green', name: 'Green', colour: '#0b7a52' }, { id: 'blue', name: 'Blue', colour: '#1a3fd0' }, { id: 'violet', name: 'Violet', colour: '#5a35c8' },
  { id: 'wine', name: 'Wine', colour: '#4c0f1c' }, { id: 'forest', name: 'Forest', colour: '#0b2e25' }, { id: 'midnight', name: 'Midnight', colour: '#0d1a3c' }, { id: 'slate', name: 'Slate', colour: '#24272c' }, { id: 'black', name: 'Black', colour: '#08080a' },
];
/** So many palettes a theme had before the others came. A film from then goes on among those, so it keeps the colours it was kept with. */
export const FIRST = 8;
/** All palettes of a theme on a ground. */
const all = new Map<string, Palette[]>();
export function palettesOn(t: Theme, ground: string): Palette[] { const g = GROUNDS.find(g => g.id === ground)?.colour; if (!g) return t.palettes; const key = `${t.id} ${ground}`; let l = all.get(key); if (!l) all.set(key, l = t.palettes.map(p => { const own = p.on?.[ground], plain = on(p, g, !!t.light); return own ? { ...p, colours: [g, ...own], plain: plain.colours } : plain; })); return l; }
/** The theme with these colours. The same words give the same thing. */
const worn = new Map<string, Theme>();
export function wear(t: Theme, ground: string, first: boolean): Theme { if (ground === 'own' && !first) return t; const key = `${t.id} ${ground} ${first}`; let w = worn.get(key); if (!w) { const l = palettesOn(t, ground); worn.set(key, w = { ...t, palettes: first ? l.slice(0, FIRST) : l }); } return w; }

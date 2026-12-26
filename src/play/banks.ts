// The scenes on the pads: eight in a bank, in the order of their theme. A theme with more has more banks.
import type { Theme } from '../engine/types.ts';
export const PADS = 8;
export interface Pad { theme: string; scene: string; name: string }
export interface Bank { theme: string; name: string; pads: Pad[] }
export const banks = (themes: Theme[]): Bank[] => themes.flatMap(t => { const n = Math.ceil(t.scenes.length / PADS); return Array.from({ length: n }, (_, i) => ({ theme: t.id, name: n > 1 ? `${t.name} ${i + 1}` : t.name, pads: t.scenes.slice(i * PADS, (i + 1) * PADS).map(s => ({ theme: t.id, scene: s.id, name: s.name })) })); });

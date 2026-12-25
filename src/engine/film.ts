// A film: the walk as a picture for each moment. The page plays one that never ends; an export has one with an end.
import { colour, Walk, type Piece, type Rules, type Visit } from './walk.ts';
import type { Ctx, Ears, Frame, Rgb, Theme } from './types.ts';

export const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
export interface Look { density: number; size: number; w: number; h: number; ears: Ears }
/** A full screen is a moment and no pause: a door that ends there gets faster towards it, and one that begins there starts fast. */
const HASTE = .5;
/** The picture of a piece at u, 0 to 1. `ink`: the colour of a slot. */
export function picture(theme: Theme, p: Piece, u: number, look: Look, ink: (slot: number) => Rgb): Frame {
  const m = Math.min(look.w, look.h), s = theme.scenes[p.visit.scene], c: Ctx = { ink: p.visit.inks.map(ink) as Ctx['ink'], w: look.w / m, h: look.h / m, density: look.density, size: look.size, ears: look.ears, v: p.visit.v };
  if (p.kind === 'loop') return s.loop(u, c); const to = p.kind === 'out' ? u : 1 - u; return s.doors[p.door!]!(p.door === 'cover' || p.door === 'clear' ? 1 - (1 - to) ** HASTE : to, c);
}
export const inkOf = (theme: Theme, palette: number) => (slot: number) => rgb(colour(theme, palette, slot));

const LONG = 4096;
/** A film of about so many beats from a visit on. `closed`: its end is its beginning, to the pixel; it is as many beats long as that needs. */
export function film(theme: Theme, rules: Rules, from: Visit, beats: number, closed: boolean): { beats: number; start(): Walk } {
  const steady: Rules = closed ? { ...rules, wander: false } : rules, start = (after = Infinity) => { const w = new Walk(theme, () => steady, from); if (closed && after < Infinity) w.home = { after, visit: from }; return w; }; if (!closed) return { beats, start };
  /** The length when it goes home after so many beats. A walk that has not left its first scene by then ends there. */
  const long = (after: number): number => { const w = start(after); for (let n = 0; n < LONG; n++) { w.go(1); if (w.at < 1e-6 && w.piece.kind === 'loop' && w.piece.visit === from && (w.step > 0 || w.total >= after - 1e-6)) return w.total; } return Infinity; };
  let best = 0, end = Infinity; for (let after = theme.scenes[from.scene].beats; after <= Math.max(beats, theme.scenes[from.scene].beats); after += 2) { const l = long(after); if (Math.abs(l - beats) < Math.abs(end - beats)) { end = l; best = after; } } return { beats: end, start: () => start(best) };
}

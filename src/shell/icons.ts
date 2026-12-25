// Small signs, one for each app, for the menu and the doors. Drawn with lines in the colour of the marks; x, y is the middle, h the height.
import type { Ink } from '../contract.ts';
import { FONT } from '../strip/strip.js';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2, circ = (g: G, x: number, y: number, r: number, fill = false) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); fill ? g.fill() : g.stroke(); };
const letter = (g: G, t: string, x: number, y: number, s: number) => { g.font = `700 ${s}px ${FONT}`; g.textAlign = 'center'; g.fillText(t, x, y + s * .3); };
const ICONS: Record<string, (g: G, x: number, y: number, h: number, ink: Ink) => void> = {
  vdo(g, x, y, h) { circ(g, x, y, h * .47, true); },
};
export function drawIcon(g: G, name: string, x: number, y: number, h: number, ink: Ink) { g.save(); const f = ICONS[name]; if (f) f(g, x, y, h, ink); else letter(g, name, x, y, h * .4); g.restore(); }

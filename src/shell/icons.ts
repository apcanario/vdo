// Small signs, one for each app, for the menu and the doors. Drawn with lines in the colour of the marks; x, y is the middle, h the height.
import type { Ink } from '../contract.ts';
import { FONT } from '../strip/strip.js';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2, circ = (g: G, x: number, y: number, r: number, fill = false) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); fill ? g.fill() : g.stroke(); };
const letter = (g: G, t: string, x: number, y: number, s: number) => { g.font = `700 ${s}px ${FONT}`; g.textAlign = 'center'; g.fillText(t, x, y + s * .3); };
const ICONS: Record<string, (g: G, x: number, y: number, h: number, ink: Ink) => void> = {
  rdr(g, x, y, h) { g.lineWidth = h / 26; [.95, .65, .35].forEach(k => circ(g, x, y, h / 2 * k)); circ(g, x + h * .33, y, h * .075, true); circ(g, x - h * .1, y - h * .14, h * .075, true); circ(g, x - h * .29, y + h * .37, h * .075, true); },
  grv(g, x, y, h) { for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) if ((i * 3 + k * 2) % 4) g.fillRect(x - h * .5 + k * h * .21, y - h * .42 + i * h * .23, h * .15, h * .14); },
  rstr(g, x, y, h, ink) { g.fillRect(x - h * .35, y - h * .47, h * .7, h * .94); g.fillStyle = ink.plane; circ(g, x + h * .06, y - h * .13, h * .2, true); g.fillRect(x - h * .26, y + h * .17, h * .42, h * .08); g.fillRect(x - h * .26, y + h * .3, h * .28, h * .06); },
  esc(g, x, y, h) { g.lineWidth = h / 26; circ(g, x, y, h * .47); circ(g, x, y, h * .13); for (let i = 0; i < 8; i++) circ(g, x + Math.cos(i * TAU / 8) * h * .31, y + Math.sin(i * TAU / 8) * h * .31, h * .075); },
  fnt(g, x, y, h) { letter(g, 'a', x, y - h * .06, h * 1.05); },
  video(g, x, y, h) { g.beginPath(); g.moveTo(x - h * .3, y - h * .4); g.lineTo(x + h * .42, y); g.lineTo(x - h * .3, y + h * .4); g.fill(); },
};
export function drawIcon(g: G, name: string, x: number, y: number, h: number, ink: Ink) { g.save(); const f = ICONS[name]; if (f) f(g, x, y, h, ink); else letter(g, name, x, y, h * .4); g.restore(); }

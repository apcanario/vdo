// Draws one of the eleven drawings on a 2d canvas, as large as the picture. A pure function of the numbers of the frame.
import type { Drawn, Paper } from '../../engine/types.ts';
import { SCENES } from './scenes/index.js';
/** For the end of a film that closes: its beginning, before it goes over the end. */ let other: Paper | null = null;
const paper = (w: number, h: number): Paper => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true })!; const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { alpha: false, willReadFrequently: true })!; };
function one(g: Paper, w: number, h: number, d: Drawn, t: number) {
  // the frame of the drawing; seen from nearer, only its middle is there
  const s = d.side / Math.min(w, h), W = w * s, H = h * s, k = d.near / s, x = W / 2 * (1 - 1 / d.near), y = H / 2 * (1 - 1 / d.near);
  g.setTransform(k, 0, 0, k, -x * k, -y * k); SCENES[d.id as keyof typeof SCENES](g as CanvasRenderingContext2D, { w: W, h: H, t, big: d.big, T: d.T, sun: d.sun, thick: d.thick, dense: d.dense, size: Math.max(0, Math.min(1, .5 + .3 * Math.sin(Math.PI * 2 * t / d.breath) + .3 * d.bass)), part: { x, y, w: W / d.near, h: H / d.near } });
}
export function paint(g: Paper, w: number, h: number, d: Drawn) {
  one(g, w, h, d, d.k === 1 ? d.t2! : d.t); if (!d.k || d.k === 1) return;
  if (!other || other.canvas.width !== w || other.canvas.height !== h) other = paper(w, h); one(other, w, h, d, d.t2!); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = d.k; g.drawImage(other.canvas, 0, 0); g.globalAlpha = 1;
}

// The clean picture in a window of its own: for a projector or a screen on a cable. It draws nothing by itself. It gets each picture in the moment in
// which the first window shows it, so it is never another one. docs/play-output.md says what else there is.
import { resize } from './film.ts';

/** On a phone or a tablet a second window is another page over the first one, and a covered page stands still. */
export const fits = () => !/Android|iPhone|iPad/.test(navigator.userAgent) && !(/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export class Output {
  private w: Window | null = null; private c: HTMLCanvasElement | null = null;
  /** False: the browser did not open it. */
  open(title: string): boolean {
    let w: Window | null = null; try { w = window.open('', 'vdo-output', 'popup,width=960,height=540'); } catch { /* a page inside another one may not */ } if (!w) return false;
    try { const d = w.document; d.title = title; d.body.replaceChildren(); d.documentElement.style.cssText = 'height:100%;background:#000'; d.body.style.cssText = 'margin:0;height:100%;overflow:hidden;background:#000;cursor:none'; const c = d.createElement('canvas'); c.style.cssText = 'display:block;width:100vw;height:100vh;object-fit:contain'; d.body.append(c); d.addEventListener('click', () => { void (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => {}); }); this.w = w; this.c = c; return true; } catch { w.close(); return false; }
  }
  get on() { return !!this.w && !this.w.closed; }
  /** Its shape in px, 1920 x 1080 points at most. */
  size(): [number, number] | null { const w = this.w; if (!w || w.closed || !w.innerWidth || !w.innerHeight) return null; const d = w.devicePixelRatio || 1, k = Math.min(d, Math.sqrt(1920 * 1080 / (w.innerWidth * w.innerHeight))); return [Math.round(w.innerWidth * k), Math.round(w.innerHeight * k)]; }
  /** So much of a picture over the one that is there, which stays at another size too. */
  show(p: CanvasImageSource, much: number, w: number, h: number) { const c = this.c; if (!c || !this.on) return; resize(c, w, h); const g = c.getContext('2d', { alpha: false })!; g.globalAlpha = much; g.drawImage(p, 0, 0, w, h); }
  close() { this.w?.close(); this.w = this.c = null; }
}

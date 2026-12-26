// The page on the TV: `index.html#output`. Only the picture, in the shape of that screen: no key, no sound, no touch. It is black until the film begins.
// It has a film of its own and takes each step that the phone takes, with the same numbers, so it is the same film; it draws it itself, so nothing is
// compressed. The limit of the flashes looks at these pictures too: they go through the same worker (engine/calm.ts).
import { host } from '../mirrors/vdo/host.ts';
import { clock, read, type State, type ToPhone, type ToScreen } from './display.ts';
import { PlayFilm } from './film.ts';

/** px at most: a TV with four times as many shows them larger. */ const MOST = 1920 * 1080;
export class Screen {
  film: PlayFilm | null = null; /** The step that is done, and the clock of the phone at it. */ n = 0; private c = 0; private shownAt: number[] = []; private late: number[] = []; private asked: number[] = []; private due = false; private canvas = document.createElement('canvas');
  constructor() {
    document.documentElement.style.cssText = 'height:100%;background:#000'; document.body.style.cssText = 'margin:0;height:100%;overflow:hidden;background:#000;cursor:none'; this.canvas.style.cssText = 'display:block;width:100vw;height:100vh;pointer-events:none'; document.body.replaceChildren(this.canvas); this.black();
    window.onVdoDisplayMessage = text => { const m = read<ToScreen>(text); if (m) this.take(m); }; this.say({ k: 'ready' }); setInterval(() => this.pace(), 1000);
    // a step is drawn as soon as it is there; what came too fast for this screen is drawn with its next frame
    const go = () => { requestAnimationFrame(go); if (this.due) this.draw(); }; requestAnimationFrame(go);
  }
  private hz = read<State>(window.VdoDisplay?.state() ?? '')?.hz || 60; private drawn = 0; /** When the last drawing was done, and how long it held this page. */ private done = 0; private took = 0;
  private draw() { if (!this.film) return; this.due = false; this.drawn = this.c; this.asked.push(this.c); const t = performance.now(); this.film.draw(); this.done = performance.now(); this.took = this.done - t; }
  private say(m: ToPhone) { window.VdoDisplay?.send(JSON.stringify(m)); }
  private black() { const g = this.canvas.getContext('2d', { alpha: false })!; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, this.canvas.width, this.canvas.height); }
  private size(): [number, number] { const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), k = Math.min(devicePixelRatio || 1, Math.sqrt(MOST / (w * h))); return [Math.round(w * k), Math.round(h * k)]; }
  private take(m: ToScreen) {
    if (m.k === 'bye') { this.film?.end(); this.film = null; this.due = false; this.black(); return; }
    if (m.k === 'start') { this.film = new PlayFilm(host, m.s.s, m.s); this.film.show = (p, much) => this.show(p, much); this.film.warm(m.s.s.work.theme); this.n = 0; return; }
    const f = this.film; if (!f) return; /* a step is missing: this film is no longer the same one */ if (m.n !== this.n + 1) { this.film = null; this.say({ k: 'ready' }); return; }
    m.a?.forEach(a => f.act(a)); f.tick(m.d, m.b, ...this.size()); this.n = m.n; this.c = m.c; this.due = true; /* where the page itself has to draw, the steps come first: it rests as long as it drew, so none of them waits behind a picture that is old already */ if (m.c - this.drawn > 900 / this.hz && performance.now() - this.done >= this.took) this.draw();
  }
  private show(p: CanvasImageSource, much: number) { if (!this.film) return; const [w, h] = this.size(), c = this.canvas; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d', { alpha: false })!; g.globalAlpha = much; g.drawImage(p, 0, 0, w, h); const now = clock(), of = this.asked.shift(); this.asked.splice(0, Math.max(0, this.asked.length - 2)); this.shownAt.push(now); if (of) this.late.push(now - of); }
  private pace() { if (!this.film) return; const l = this.late.sort((a, b) => a - b); this.say({ k: 'pace', fps: this.shownAt.length, sharp: +host.pipe.pace.scale.toFixed(2), late: Math.round(l[l.length >> 1] ?? 0) }); this.shownAt = []; this.late = []; }
}

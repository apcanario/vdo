// The whole screen, for Watch and for Play: the picture with no controls, and where the browser allows it also without the browser's own bars.
// The way back: the square key, Back on the phone, Escape.
import { LOOK } from '../look.ts';
import { W } from '../words.ts';
import type { Shell } from '../shell/shell.ts';

/** The two signs of the square key, drawn flat: open the picture, and bring the controls. */
const SIGN = { full: 'M4 9.5V4h5.5M14.5 4H20v5.5M20 14.5V20h-5.5M9.5 20H4v-5.5', controls: 'M3 7h9M18 7h3M3 17h3M12 17h9M12 4h6v6h-6zM6 14h6v6H6z' };
export const sign = (of: keyof typeof SIGN) => { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', SIGN[of]); s.append(p); return s; };

/** The sign of the key Loop, flat too: a ring, a disc while it records, a square that stops it. play.css shows the one of the state. */
export const loopSign = () => { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); for (const [cls, d] of [['ring', 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14z'], ['stop', 'M5 5h14v14H5z']]) { const p = document.createElementNS(N, 'path'); p.setAttribute('class', cls); p.setAttribute('d', d); s.append(p); } return s; };

export class Whole {
  on = false; private left = () => {}; /** A step of the history that Back takes, and no other page. */ private step = false; private mine = false;
  /** The first time only: this file is loaded in the worker too, where there is no page. */ private heard = false;
  private hear() {
    if (this.heard) return; this.heard = true; addEventListener('popstate', () => { if (this.mine) { this.mine = false; return; } this.step = false; this.leave(); });
    // the browser has ended it itself, by Back or Escape
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) this.leave(); });
  }
  /** Out of a tap: only then the browser gives its bars. `left`: it has ended, by whatever way. */
  enter(left: () => void) {
    if (this.on) return; this.hear(); this.on = true; this.left = left; try { history.pushState({ whole: true }, ''); this.step = true; } catch { /* a page in a box may have no history */ }
    try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => { /* then the page alone */ }); } catch { /* the same */ }
  }
  leave() {
    if (!this.on) return; this.on = false; if (this.step) { this.step = false; this.mine = true; history.back(); } if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); this.left();
  }
}
export const whole = new Whole();

/** Watch: one square key on the picture, in Simple and in Advanced. The picture stays in its place in the page and only gets all of the window, so the film goes on. */
export function wide(shell: Shell) {
  const b = document.createElement('button'), body = shell.root.querySelector('.body'), paint = () => { b.replaceChildren(sign(whole.on ? 'controls' : 'full')); b.setAttribute('aria-label', whole.on ? W.controls : W.whole); }; if (!body) return; b.type = 'button'; b.className = 'square'; if (LOOK.layout === 'strip') body.append(b); /* named places: the key `see` opens it, and a touch on the picture brings the rows back */ else body.addEventListener('click', e => { if (!whole.on) return; e.stopPropagation(); whole.leave(); }, true);
  if (LOOK.layout === 'rows') addEventListener('keydown', e => { if ((e.key !== 'Enter' && e.key !== ' ') || !shell.root.classList.contains('whole')) return; e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) whole.leave(); }, true);
  const see = () => LOOK.layout === 'strip' ? b : shell.root.classList.contains('whole') ? shell.run.stage : shell.root.querySelector<HTMLElement>('[data-name=see]');
  const go = () => { if (whole.on) { whole.leave(); return; } whole.enter(() => { shell.root.classList.remove('whole'); paint(); see()?.focus({ preventScroll: true }); }); shell.root.classList.add('whole'); paint(); see()?.focus({ preventScroll: true }); };
  b.addEventListener('click', go); shell.wide = go; paint();
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !shell.root.classList.contains('whole')) return; e.stopImmediatePropagation(); e.preventDefault(); whole.leave(); }, true);
}

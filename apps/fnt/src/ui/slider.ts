// One slider from 0 to 100, for a finger, a mouse and keys. A finger that goes up or down scrolls the page and moves nothing.
import { noThrow } from '../../lib/core.js';

export interface SliderActions {
  step: number;              // from one place to the next. 100 is the whole way; a place can be less than 1 of it
  page: number;              // how far the keys Page up and Page down go: whole places, so that the way back ends where it began
  value(): number;
  to(value: number): void;
  hold(on: boolean): void;   // a finger starts or ends to slide
  start(): () => void;       // called when the finger comes down; gives the way back, for a slide that was a scroll
}
export interface SliderView { value: number; say: string; note: string } // say: the value in words; note: why it does nothing now

export function slider(name: string, on: SliderActions) {
  const e = document.createElement('div'); e.className = 's'; e.tabIndex = 0;
  for (const [k, v] of [['role', 'slider'], ['aria-label', name], ['aria-valuemin', '0'], ['aria-valuemax', '100']]) e.setAttribute(k, v);
  e.innerHTML = '<div class="t"><span class="n"></span><span class="w"></span><span class="v"></span></div><div class="bar"><div class="fill"></div><div class="k"></div></div>';
  const [n, w, v, fill, knob] = ['.n', '.w', '.v', '.fill', '.k'].map(q => e.querySelector<HTMLElement>(q)!); n.textContent = name;

  let x0 = 0, sx = 0, sy = 0, v0 = 0, pid: number | null = null, moved = false, across = false, undo = () => {};
  const width = () => e.clientWidth - 22; // the bar has 11 px on each side, for half a knob
  e.addEventListener('pointerdown', ev => { if (pid !== null || ev.button) return; pid = ev.pointerId; x0 = sx = ev.clientX; sy = ev.clientY; v0 = on.value(); moved = false; across = false; undo = on.start(); });
  e.addEventListener('pointermove', ev => {
    if (ev.pointerId !== pid) return; if (!ev.buttons) { pid = null; e.removeAttribute('data-slides'); if (moved) on.hold(false); return; } // the mouse let go outside
    const dx = ev.clientX - sx, far = Math.abs(ev.clientX - x0), flat = far > Math.abs(ev.clientY - sy);
    if (flat && far > 16) across = true; e.toggleAttribute('data-slides', across || flat); // after 16 px across the browser does not scroll any more
    if (!moved) { if (Math.abs(dx) < 8 || Math.abs(dx) < 1.5 * Math.abs(ev.clientY - sy)) return; moved = true; e.setPointerCapture(ev.pointerId); on.hold(true); sx = ev.clientX; }
    on.to(v0 + (ev.clientX - sx) / width() * 100);
  });
  const end = (ev: PointerEvent) => {
    if (ev.pointerId !== pid) return; const box = e.getBoundingClientRect(); pid = null; e.removeAttribute('data-slides');
    if (moved) { if (ev.type === 'pointercancel') undo(); on.hold(false); } // cancel: the page scrolls
    else if (ev.type === 'pointerup' && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8 && ev.clientY - box.top > 24) on.to((ev.clientX - box.left - 11) / width() * 100); // a tap on the bar
  };
  noThrow(e, '[data-slides]'); // or a quick slide takes the next tap on the page away. Only while the finger goes across: up and down must still scroll
  e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end);
  e.addEventListener('keydown', ev => { const d = { ArrowRight: on.step, ArrowUp: on.step, ArrowLeft: -on.step, ArrowDown: -on.step, PageUp: on.page, PageDown: -on.page, Home: -100, End: 100 }[ev.key]; if (d) { ev.preventDefault(); on.to(on.value() + Math.sign(d) * Math.max(on.step, Math.abs(d))); } });

  const show = (x: SliderView) => {
    v.textContent = x.say; w.textContent = x.note; knob.style.left = fill.style.width = `${x.value}%`;
    e.setAttribute('aria-valuenow', `${Math.round(x.value)}`); e.setAttribute('aria-valuetext', [x.say, x.note].filter(Boolean).join('. '));
  };
  return { e, show };
}

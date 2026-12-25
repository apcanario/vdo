// esc in the suite: a place to listen to. A handpan that plays by itself or under a finger, sounds round it, a ring to breathe with, and a scene.
// The engine is apps/esc/, pinned in apps/lock.json; this file says where it goes in the wrapper. docs/esc.md tells the rest.
import { MOODS, SCENES } from '#esc';
import { mirror } from '../contract.ts';
import { controls } from './esc/controls.ts';
import { piece } from './esc/piece.ts';
import { bandAt, fieldAt, NAMED, onRing, Picture } from './esc/picture.ts';
import { host, type H, type S } from './esc/sound.ts';
import { desk, read, work, type Desk, type Seen, type Work } from './esc/types.ts';

const picture = new Picture(), /** For the small ones of Kept: the one on the screen goes on beside it. */ still = new Picture(), HIDE = 5000, HARD = 0.8, SLIDE = 0.75;
let hand: H | null = null, hide = 0, w = 1, h = 1, stage: HTMLCanvasElement | null = null; /** Every finger on the page, also beside the picture. */ const down = new Set<number>(), fingers = new Map<number, { last: number | null; x: number; y: number }>();
const slow = (s: S) => s.desk.motion === 'low' || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const played = (s: S) => s.desk.view !== 'breathe' && s.desk.see !== 1, bands = (s: S) => s.desk.view === 'play' && s.desk.pad === 'slide';

/** Full: the scene alone, or with the pan on it again. The pan goes away by itself 5 s after the last touch anywhere, and never while a finger is down or in Advanced. */
function see(q: H, to: Desk['see']) { hand = q; if (q.s.desk.see !== to) q.put(s => ({ ...s, desk: { ...s.desk, see: to } })); wait(); }
const panels = () => !!stage?.closest('[data-mode=advanced]');
function wait() { clearTimeout(hide); if (hand?.s.desk.see === 2 && hand.s.desk.autohide) hide = window.setTimeout(() => { if (hand!.s.desk.see === 2) down.size || panels() ? wait() : see(hand!, 1); }, HIDE); }
const under = (s: S, x: number, y: number) => bands(s) ? bandAt(y) : fieldAt(x * w, y * h, w, h);
function strike(q: H, n: number, v: number) { hand = q; void host.touch(n, v); q.draw(); }

/** The pan by keys, while esc is in front: 1 is the low note in the middle, 2 to 9 are the fields from low to high. */
function keys() {
  if (typeof document === 'undefined' || keysOn) return; keysOn = true;
  document.addEventListener('pointerdown', e => { down.add(e.pointerId); wait(); }, true); for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { down.delete((e as PointerEvent).pointerId); wait(); }, true); document.addEventListener('keydown', wait, true);
  document.addEventListener('keydown', e => { const n = +e.key - 2; if (!/^[1-9]$/.test(e.key) || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !stage?.isConnected || (e.target as HTMLElement).matches?.('input:not([type=range]),textarea')) return; const s = last; if (!s || !played(s)) return; void host.touch(n, HARD); if (hand) hand.draw(); });
}
let keysOn = false, last: S | null = null;

export default mirror<Work, Desk, Seen>({
  id: 'esc', name: 'esc', does: 'A place to listen to', engine: 'esc',
  start: () => ({ work: work(), desk: desk() }), read,
  controls,
  strip: (s, upright) => ['view', ...(upright && s.desk.view !== 'breathe' ? ['fields'] : []), s.desk.view === 'breathe' ? 'breath' : 'mood', 'sounds', 'volume', 'stop', 'colour', 'scene'],
  first: 'mood', views: 'view', menu: [],
  sections: [
    { name: 'Melody', tabs: [{ name: 'Mood', controls: ['mood', 'pace', 'next'] }, { name: 'Breath', controls: ['breath', 'ring'] }] },
    { name: 'Sounds', tabs: [{ name: 'Sounds', controls: ['sounds', 'volume'] }] },
    { name: 'Look', tabs: [{ name: 'Colour', controls: ['colour'] }, { name: 'Scene', controls: ['scene', 'motion', 'autohide'] }] },
    { name: 'Touch', tabs: [{ name: 'Touch', controls: ['fields', 'pad', 'haptics'] }] },
    { name: 'Timer', tabs: [{ name: 'Timer', controls: ['stop', 'starts'] }] },
  ],
  // in Pad there is nothing to look at without the pan: the wrapper then shows the picture as it is, large and played
  second: { get name() { return last?.desk.see === 2 ? 'Close' : 'Full'; }, run: (s, q) => { hand = q; clearTimeout(hide); return s.desk.view === 'play' && !s.desk.see ? s : { ...s, desk: { ...s.desk, see: s.desk.see && !panels() ? 0 : 1 } }; } },
  keep: { name: 'Kept' }, undo: true,

  sound: { playing: () => host.playing(), play: (s, q) => { if (q) hand = q; void host.play(s, q); }, stop: () => host.stop(), follow: s => { keys(); last = s; host.follow(s); }, leave: () => { clearTimeout(hide); host.leave(); }, listen: ear => host.listen(ear), beat: () => null },
  work: {
    at: 'page', name: 'Place', shape: () => null, small: ['fields'], full: s => s.desk.see === 1,
    draw(d) {
      if (d.for === 'kept') { still.draw(d, host.now(), true, false); return null; }
      last = d.s; const now = host.now(), c = d.g.canvas; if (typeof HTMLCanvasElement !== 'undefined' && c instanceof HTMLCanvasElement && c.isConnected) stage = c; w = d.w; h = d.h; const z = Math.max(1, Math.min(3, globalThis.devicePixelRatio || 1)); w /= z; h /= z;
      picture.draw(d, now, slow(d.s), now.on || !!hand); if (picture.moving && !now.on && hand && stage?.isConnected) hand.draw(); return null;
    },
    words: ({ work: q, desk: k }) => { const m = MOODS[q.mood]; return k.view === 'breathe' ? `A ring that grows and shrinks with the breath ${NAMED[q.breath]}. Press Enter to start or to stop it` : `A handpan in the mood ${m.name}, over the scene ${q.scene in SCENES ? q.scene : m.scene}. The keys 1 to 9 play it`; },
    // a tap where nothing is played: the ring, or a picture in Full
    tap(x, y, q) {
      hand = q; const s = q.s; const up = panels() || !s.desk.autohide ? 0 : 2; if (s.desk.see === 1 && s.desk.view !== 'breathe') { see(q, up); return; }
      if (s.desk.view === 'breathe') { if (s.desk.see === 1) see(q, up); else if (onRing(x * w, y * h, w, h)) { host.ring(s, q); q.draw(); wait(); } else if (s.desk.see === 2) see(q, 1); return; }
      strike(q, -1, HARD);
    },
    touch: {
      on: played,
      down(id, x, y, q) { const n = under(q.s, x, y); fingers.set(id, { last: n, x, y }); if (n !== null) strike(q, n, bands(q.s) ? SLIDE : HARD); else if (q.s.desk.see === 2) see(q, 1); if (n !== null) { hand = q; wait(); } },
      // a finger that slides plays each field that it comes into, and one field not two times in a row; a fast one passes over none
      move(id, x, y, q) { const f = fingers.get(id); if (!f) return; const steps = Math.min(24, Math.max(1, Math.ceil(Math.hypot((x - f.x) * w, (y - f.y) * h) / 12))); for (let i = 1; i <= steps; i++) { const n = under(q.s, f.x + (x - f.x) * i / steps, f.y + (y - f.y) * i / steps); if (n !== null && n !== f.last) { f.last = n; strike(q, n, SLIDE); } } f.x = x; f.y = y; },
      up(id) { fingers.delete(id); host.lift(); wait(); },
    },
  },
  gives: { sound: piece },
});
Object.assign(globalThis, { escHost: host, escPicture: picture }); // for the tests: no other code reads them

// The film from a worker. The page says what to draw (a few numbers) and shows what has come; the shader works beside it, so the finger never
// waits for a picture, however slow the phone is. Where a browser has no such worker, `ready` stays false and the page draws itself.
import { Calm, type Held } from './calm.ts';
import { Glass } from './glass.ts';
import { Light } from './light.ts';
import type { Frame, Theme } from './types.ts';

export type Live = { t: number; most: number; /** It is seen as soon as it is drawn: its flashes are counted in the time of the person, and not in that of the film, which can run after a delay. */ seen?: boolean; /** Which hold it belongs to (`Calm.begin`): at a new one nobody has looked at what is on the screen. */ hold?: number; /** For a new hold: what is on the screen, small. */ there?: ImageBitmap; /** So much of an old picture is still there when this one is shown (`Calm.share`). */ left?: number; /** What the page itself has put on the screen, in its order (`Calm.put`). */ puts?: Put[] }
/** null: black. */ export interface Put { n: number; p: ImageBitmap | null }
/** What there is room for after a picture: the screen may become black (`Calm.room`), and the light may turn so many more times (`Calm.spare`). */ export interface Room { black: boolean; spare: number };
interface Ask { glass: string; f: Frame; w: number; h: number; /** For Play: the time in seconds, and how much of the new picture may come over the last one. The answer says how much of it (calm.ts). */ live?: Live; /** Nobody has seen the picture before this one (`leave`, `Calm.back`). */ unseen?: boolean }
type Come = { picture: ImageBitmap; /** How long the drawing took, ms. */ ms: number; much?: number; room?: Room } | { none: true } | { /** The worker runs. Its first picture can still take seconds: the shader is made for it. */ here: true };
/** How sharp the film is drawn: 1 is each pixel of the screen. A machine that needs longer than a frame gets fewer pixels, so the film stays fluid; one that has time to spare gets more again. */
export class Pace {
  scale = 1; private mean = 0; private n = 0; /** Before the last step down: the scale, and what a picture took. */ private was: [number, number] | null = null; private useless = false;
  /** A picture took so many ms. */
  took(ms: number) {
    this.n++; if (this.n <= 3) return; this.mean = this.n === 4 ? ms : this.mean + (Math.min(ms, this.mean * 2 + 2) - this.mean) * .2; if (this.n < 10) return;
    // fewer pixels have not made it quicker: something else is slow, and the film gets them back
    if (this.was) { const [s, ms] = this.was; this.was = null; if (this.mean > ms * .85) { this.useless = true; this.to(s); return; } }
    if (this.mean > SLOW && this.scale > LEAST && !this.useless) { this.was = [this.scale, this.mean]; this.to(Math.max(LEAST, this.scale * Math.max(.5, Math.sqrt(GOAL / this.mean)))); } else if (this.n > 90 && this.scale < 1 && this.mean / (UP * UP) < GOAL) this.to(Math.min(1, this.scale / UP));
  }
  /** Another theme, or other effects: what was learnt of the last ones counts no more. The sharpness stays until it is known better. `hands`: an effect that is played, on and off in quick turns; what is being learnt goes on, else a slow machine never learns that it is slow. */ again(hands = false) { if (hands && this.n < 60) return; this.useless = false; this.was = null; this.n = 0; }
  private to(s: number) { this.scale = s; this.n = 0; }
}
const SLOW = 14, GOAL = 10, UP = .8, LEAST = .25;
/** ms until the page draws itself: the worker says nothing; it is there and has no picture. The slowest first picture that was measured took 19 s (backlog/19). */ const SILENT = 4000, SLOWEST = 30000;
export class Stream {
  private worker: Worker | null = null; private busy = false; private next: Ask | null = null; private now: ImageBitmap | null = null; private failed = false; private here = false; /** It took too long, and the page draws: it goes on until there is a picture. */ private late = false; private asked = 0; readonly pace = new Pace(); private kind = ''; /** Pictures that have come. */ count = 0; /** Play shows each picture as soon as it is there. */ live: ((p: ImageBitmap, much: number, /** The limit of the light has looked at it: it was asked for by who shows it, and not by a film before. */ seen: boolean, room?: Room) => void) | null = null; /** The picture that is on its way is of a film that has gone. */ private lost = false;
  constructor(address: string) {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { this.failed = true; return; }
    try { this.worker = new Worker(address, { type: 'module' }); } catch { this.failed = true; return; }
    this.worker.onmessage = (e: MessageEvent<Come>) => { if ('here' in e.data) { this.here = true; return; } if ('none' in e.data) { this.end(); return; } this.now?.close(); this.now = e.data.picture; this.busy = false; this.count++; this.pace.took(e.data.ms); const lost = this.lost; this.lost = false; if (!lost) this.live?.(this.now, e.data.much ?? 1, e.data.much !== undefined, e.data.room); const n = this.next; this.next = null; if (n) this.send(n); }; this.worker.onerror = e => { e.preventDefault(); this.end(); };
  }
  /** The newest picture that has come. */ get last(): ImageBitmap | null { return this.now; }
  private end() { this.failed = true; this.worker?.terminate(); this.worker = null; this.now?.close(); this.now = null; }
  /** False: the page has to draw. Beside a worker that is only slow it would make the same shader once more, and stand still for as long: so one that has said that it is there gets more time. */
  get ready() { if (this.failed) return false; if (this.now || !this.asked) return true; return !(this.late ||= performance.now() - this.asked > (this.here ? SLOWEST : SILENT)); }
  /** What was asked for is shown no more: something else is on the screen, and the next picture comes over that. The worker hears of it with that one. */ leave() { this.next = null; if (this.busy) this.lost = this.unseen = true; } private unseen = false;
  private send(a: Ask) { if (this.unseen) a.unseen = true; this.unseen = false; this.busy = true; this.asked ||= performance.now(); this.worker!.postMessage(a); }
  /** Shows the newest picture that is there, and asks for this one. */
  flow(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, w: number, h: number, f: Frame, theme: string, /** The light is held: this is on the screen. */ held?: Held, live?: Ask['live']) {
    const p = held?.there ? held.canvas : this.now; if (p) g.drawImage(p, 0, 0, w, h); this.ask(w, h, f, theme, live);
  }
  /** The glass of a theme is made before it is asked for: that takes a moment. */ warm(theme: string, f: Frame) { this.worker?.postMessage({ warm: theme, f }); }
  ask(w: number, h: number, f: Frame, theme: string, live?: Ask['live']) {
    const kind = `${theme} ${f.over?.on ?? ''}`; if (kind !== this.kind) { const hands = !!live && this.kind.startsWith(`${theme} `); this.kind = kind; this.pace.again(hands); }
    const k = this.pace.scale, a: Ask = { glass: theme, f, w: Math.max(2, Math.round(w * k)), h: Math.max(2, Math.round(h * k)), live }; if (this.busy) this.next = a; else this.send(a);
  }
}
/** The pipe that a theme needs. */
export const glassFor = (t: Theme): Glass | Light => t.light ? new Light(t) : new Glass(t);
/** The worker's side: `themes` are those that it can draw. */
export function serve(themes: Theme[]) {
  const all = new Map<string, Glass | Light>(); let c: OffscreenCanvas | null = null, here = false; const calm = new Calm(); addEventListener('message', (e: MessageEvent<Ask & { warm?: string }>) => {
    const q = e.data; if (!here && (q.warm || q.glass)) { here = true; postMessage({ here } satisfies Come); } if (q.warm) { try { let g = all.get(q.warm); if (!g) all.set(q.warm, g = glassFor(themes.find(t => t.id === q.warm)!)); g.draw(8, 8, q.f); } catch { /* it is made when it is needed */ } return; } if (!q.glass) return; const say = (m: Come, t: Transferable[] = []) => (postMessage as (m: unknown, t: Transferable[]) => void)(m, t);
    const t0 = performance.now(); if (q.unseen) calm.back(); calm.mark(); calm.shown(t0 / 1000, !q.live?.seen); try { let glass = all.get(q.glass); if (!glass) all.set(q.glass, glass = glassFor(themes.find(t => t.id === q.glass)!)); c ??= new OffscreenCanvas(q.w, q.h); if (c.width !== q.w || c.height !== q.h) { c.width = q.w; c.height = q.h; } glass.fit(q.w, q.h); if (!glass.copy(c.getContext('2d')!, q.w, q.h, q.f)) { say({ none: true }); return; } const now = q.live?.seen ? performance.now() / 1000 : q.live?.t ?? 0; if (q.live?.hold) calm.begin(q.live.hold, now, q.live.there); for (const { n, p } of q.live?.puts ?? []) calm.put(n, now, p); if (!q.live) calm.saw(c, performance.now() / 1000); const much = q.live && calm.look(c, now, q.live.left === undefined ? q.live.most : calm.share(q.live.left)), picture = c.transferToImageBitmap(); say({ picture, ms: performance.now() - t0, much, room: q.live && { black: calm.room(now), spare: calm.spare(now) } }, [picture]); } catch { say({ none: true }); }
  });
}

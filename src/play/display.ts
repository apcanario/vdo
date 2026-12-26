// The second display of the Android app, on a cable: what the two pages say to each other. The app gives both of them `window.VdoDisplay` and carries
// texts, in order and without losing one. The page on the phone plays; the page on the TV (screen.ts) takes the same steps and draws the same film.
import type { Act, Heard, Saved } from './film.ts';

interface Bridge { state(): string; open(): void; close(): void; send(text: string): void }
export interface State { state: 'none' | 'ready' | 'on'; w?: number; h?: number; hz?: number }
declare global { interface Window { VdoDisplay?: Bridge; onVdoDisplay?: (json: string) => void; onVdoDisplayMessage?: (text: string) => void } }
/** To the TV. start: all that the film knows; it begins there on both sides. go: one step: the clock of the phone, seconds, what is heard, what the hands did. bye: nothing is played, the screen is black. */
export type ToScreen = { k: 'start'; v: 1; s: Saved } | { k: 'go'; n: number; c: number; d: number; b: Heard; a?: Act[] } | { k: 'bye' };
/** From the TV. ready: it needs the start. pace: pictures in a second, how sharp they are, and ms from a step on the phone to its picture. */
export type ToPhone = { k: 'ready' } | { k: 'pace'; fps: number; sharp: number; late: number };
/** One clock for both pages: they run on one phone. ms. */
export const clock = () => performance.timeOrigin + performance.now();
const NONE: State = { state: 'none' };
export const read = <T>(text: string): T | null => { try { return JSON.parse(text) as T; } catch { return null; } };
/** Numbers of the wire. Both sides use them after they were made short, so both have the same. */
const short = (v: number, by: number) => Math.round(v * by) / by;
export const seconds = (v: number) => short(v, 1e5), heard = (b: Heard): Heard => b && b.map(v => short(v, 100)) as NonNullable<Heard>, at = (v: number) => short(v, 1e4);

/** The side of the phone. */
export class Display {
  /** What the app says of the cable. */ now: State = NONE; /** The film plays there too. */ live = false; private n = 0; private bad = 0; private good = 0; /** So many steps for one picture on the phone, and so much of its px: the TV comes first. */ every = 1; less = 1; pace: Extract<ToPhone, { k: 'pace' }> | null = null;
  /** The film has to begin on both sides: the page gives its data and goes on from the same. */ begin: () => Saved | null = () => null; /** Something is another one: the key follows. */ changed: () => void = () => {};
  constructor() { const w = window; w.onVdoDisplay = json => { this.now = read<State>(json) ?? NONE; if (this.now.state !== 'on') this.off(); this.changed(); }; w.onVdoDisplayMessage = text => { const m = read<ToPhone>(text); if (m?.k === 'ready') this.start(); else if (m?.k === 'pace') this.paced(m); }; this.look(); }
  private get to() { return window.VdoDisplay; }
  look() { this.now = (this.to && read<State>(this.to.state())) || NONE; }
  get there() { return this.now.state !== 'none'; } get on() { return this.now.state === 'on'; }
  toggle() { if (this.on) { this.off(); this.to?.close(); } else this.to?.open(); }
  private off() { this.live = false; this.every = this.less = 1; this.pace = null; }
  private say(m: ToScreen) { this.to?.send(JSON.stringify(m)); }
  /** The TV asks for the start, or Play opens while the display is on already. */
  start() { const s = this.on ? this.begin() : null; if (!s) return; this.live = true; this.n = 0; this.bad = this.good = 0; this.level(1); this.say({ k: 'start', v: 1, s }); }
  step(d: number, b: Heard, a: Act[]) { if (this.live) this.say({ k: 'go', n: ++this.n, c: Math.round(clock() * 10) / 10, d, b, ...(a.length ? { a } : {}) }); }
  /** Play is closed: so is the display. */ end() { if (this.live) this.say({ k: 'bye' }); if (this.on) this.to?.close(); this.off(); }
  private level(n: 1 | 2 | 3) { [this.every, this.less] = n === 1 ? [2, .6] : n === 2 ? [3, .5] : [4, .4]; }
  /** Two seconds under 55 pictures, or not sharp: the phone draws less. Ten good ones: it takes a step back. */
  private paced(m: Extract<ToPhone, { k: 'pace' }>) { this.pace = m; const hz = Math.min(60, this.now.hz || 60), slow = m.fps < hz * .92 || m.sharp < .8; this.bad = slow ? this.bad + 1 : 0; this.good = slow ? 0 : this.good + 1; const l = this.every - 1; if (this.bad >= 2 && l < 3) { this.bad = 0; this.level(l + 1 as 2 | 3); } else if (this.good >= 10 && l > 1) { this.good = 0; this.level(l - 1 as 1 | 2); } }
}

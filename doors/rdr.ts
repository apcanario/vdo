// What the suite uses of the engine of rdr. The files are in apps/rdr/, as they are in its repo. Never here: main.js, screen.js and plate.js,
// which are the page of the real app and write into its storage.
import { init } from '../apps/rdr/sound.js';
export { SCALES, layout, angle, events, home } from '../apps/rdr/engine.js';
export { C, PROG, fresh, change, derive, start, stop, padNow, turnNow, padRange, scalePcs, padPitch, hp, bp } from '../apps/rdr/clock.js';
export { hz } from '../apps/rdr/engines/pitch.js';
export { set as saw } from '../apps/rdr/saw.js';
export { awake } from '../apps/rdr/engines/wake-lock.js';
export { buzz } from '../apps/rdr/engines/haptics.js';
export * as H from '../apps/rdr/harmony.js';
export * as B from '../apps/rdr/bloom.js';
export * as S from '../apps/rdr/sound.js';

/** Builds the sound of the engine. All that it plays passes `out` before the speaker, so the suite can fade it, and another app can listen.
 *  The engine opens its AudioContext itself: only for that moment another class stands in its place, whose `destination` is `out`. */
export function open(settings: any, pitches: number[]): { ctx: AudioContext; out: GainNode } {
  const g = globalThis as any, had = Object.getOwnPropertyDescriptor(g, 'AudioContext'), Real: typeof AudioContext | undefined = g.AudioContext ?? g.webkitAudioContext; let got: { ctx: AudioContext; out: GainNode } | null = null;
  if (!Real) throw new Error('This browser has no sound');
  class Through extends Real { constructor(o?: AudioContextOptions) { super(o); const out = this.createGain(); out.connect(super.destination); got = { ctx: this, out }; } get destination(): any { return got?.ctx === this ? got.out : super.destination; } }
  Object.defineProperty(g, 'AudioContext', { value: Through, configurable: true, writable: true });
  try { init(settings, pitches); } finally { if (had) Object.defineProperty(g, 'AudioContext', had); else delete g.AudioContext; }
  return got!;
}

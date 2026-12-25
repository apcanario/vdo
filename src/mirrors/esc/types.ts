// The state of esc in the suite: plain data. `work` is the place that a person makes, `desk` is how the hand works in it.
import { breath, CHOICES, DEFAULTS, LAYERS, MOODS } from '#esc';

export const VIEWS = ['listen', 'play', 'breathe'] as const, PADS = ['circle', 'slide'] as const;
export type View = typeof VIEWS[number];
export interface Work { mood: string; /** Any mix, in the order of the list. */ sounds: string[]; volume: number; pace: number; colour: string; scene: string; breath: string }
export interface Desk { view: View; pad: typeof PADS[number]; haptics: string; /** Minutes, 0: never. */ stop: number; starts: string; motion: string; autohide: boolean;
  /** 0: the pan is there. 1: the scene alone. 2: the scene, and a touch has brought the pan back. */ see: 0 | 1 | 2 }
export type Seen = null;

export const work = (): Work => ({ mood: 'calm', sounds: ['rain', 'waves'], volume: DEFAULTS.bg, pace: 30, colour: DEFAULTS.colour, scene: DEFAULTS.scene, breath: 'unwind' });
export const desk = (): Desk => ({ view: 'listen', pad: 'circle', haptics: DEFAULTS.haptics, stop: DEFAULTS.end, starts: DEFAULTS.start, motion: DEFAULTS.motion, /* in the suite one tap ends Full, as Close does; the real app hides its controls again */ autohide: false, see: 0 });

const one = <T>(v: unknown, list: readonly T[], or: T): T => list.includes(v as T) ? v as T : or, hundred = (v: unknown, or: number) => typeof v === 'number' && v >= 0 && v <= 100 ? Math.round(v) : or;
const thing = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
/** What was stored, made whole. What it cannot read takes its start value. That it is full is not kept: nobody wants to come back to a screen with no controls. */
export function read(raw: unknown): { work: Work; desk: Desk } {
  const r = thing(raw), w = thing(r.work), d = thing(r.desk), W = work(), D = desk();
  return {
    work: { mood: one(w.mood, Object.keys(MOODS), W.mood), sounds: Array.isArray(w.sounds) ? LAYERS.filter(n => (w.sounds as unknown[]).includes(n)) : W.sounds, volume: hundred(w.volume, W.volume), pace: hundred(w.pace, W.pace), colour: one(w.colour, CHOICES.colour, W.colour), scene: one(w.scene, CHOICES.scene, W.scene), breath: one(w.breath, breath.NEED_ORDER, W.breath) },
    desk: { view: one(d.view, VIEWS, D.view), pad: one(d.pad, PADS, D.pad), haptics: one(d.haptics, CHOICES.haptics, D.haptics), stop: one(d.stop, CHOICES.end, D.stop), starts: one(d.starts, CHOICES.start, D.starts), motion: one(d.motion, CHOICES.motion, D.motion), autohide: one(d.autohide, CHOICES.autohide, D.autohide), see: 0 },
  };
}

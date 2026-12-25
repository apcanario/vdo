// The state of the video app in the suite: plain data. `work` is the film, `desk` is how the hand works on it.
import { migrate, state as poster, type Spec } from '#rstr';
import type { State } from '../../contract.ts';

export const WAYS = ['drift', 'swell', 'wave', 'stretch', 'build', 'step', 'turn', 'slice'] as const, ROLES = ['title', 'small', 'shape', 'plane'] as const;
export const EARS = ['beat', 'bass', 'middle', 'high', 'all', 'none'] as const, ORDERS = ['across', 'down', 'out', 'mixed'] as const, SOURCES = ['none', 'rdr', 'grv', 'esc'] as const, LENGTHS = [4, 6, 8, 12, 16, 24, 30] as const, WHO = ['every', ...ROLES] as const;
export type Way = typeof WAYS[number]; export type Role = typeof ROLES[number]; export type Ear = typeof EARS[number]; export type Order = typeof ORDERS[number]; export type Source = typeof SOURCES[number];
/** One kind of parts. way null: as the whole poster. */
export interface Own { way: Way | 'still' | null; ear: Ear; amount: number }
export interface Work {
  /** The design of rstr. The film is made of it, so it comes back with Undo and Keep. */ poster: Spec;
  seed: number; way: Way; /** 0 to 100. */ amount: number; /** 1 to 8. */ pace: number; /** How much the sound moves it, 0 to 100. */ pull: number;
  /** Who follows the beat. */ who: typeof WHO[number]; source: Source; /** Seconds, before it is made whole bars. */ seconds: number;
  parts: Record<Role, Own>; order: Order; /** How far apart the parts begin. */ spread: number; /** Soft to hard. */ snap: number; /** How long a sound is seen. */ hold: number;
}
export interface Desk { /** A new poster of rstr comes in by itself. */ follow: boolean; /** The one that came last. */ mark: string; frames: 30 | 60; sound: boolean }
export type St = State<Work, Desk>;
/** What the last drawing says: the length in whole bars, and whether the poster is there. */
export interface Seen { seconds: number; ready: boolean; note: string }

const own = (ear: Ear, amount = 100): Own => ({ way: null, ear, amount });
/** The first film: a poster that was looked for, not drawn by chance. */
export const FIRST = { layout: 78, colour: 33, graphic: 134, type: 21 };
export const start = (): St => ({
  work: { poster: { ...poster.withStyle(poster.newDesign(FIRST), 'swiss'), format: '3:4', finish: 'clean' }, seed: 7, way: 'stretch', amount: 60, pace: 5, pull: 60, who: 'every', source: 'grv', seconds: 8, parts: { title: own('middle'), small: own('none'), shape: own('beat'), plane: own('bass') }, order: 'across', spread: 50, snap: 60, hold: 35 },
  desk: { follow: true, mark: '', frames: 30, sound: true },
});
const thing = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, one = <T>(v: unknown, l: readonly T[], d: T): T => l.includes(v as T) ? v as T : d, num = (v: unknown, a: number, b: number, d: number) => typeof v === 'number' && v >= a && v <= b ? Math.round(v) : d;
export function read(raw: unknown): St {
  const S = start(), r = thing(raw), w = thing(r.work), d = thing(r.desk), W = S.work, p = thing(w.parts), was = (k: Role): Own => { const q = thing(p[k]), D = W.parts[k]; return { way: one(q.way, [...WAYS, 'still', null] as const, D.way), ear: one(q.ear, EARS, D.ear), amount: num(q.amount, 0, 100, D.amount) }; };
  let design = W.poster; try { if (w.poster && typeof w.poster === 'object') design = migrate(w.poster); } catch { /* it cannot be read: the first one */ }
  return {
    work: { poster: design, seed: num(w.seed, 0, 1e9, W.seed), way: one(w.way, WAYS, W.way), amount: num(w.amount, 0, 100, W.amount), pace: num(w.pace, 1, 8, W.pace), pull: num(w.pull, 0, 100, W.pull), who: one(w.who, WHO, W.who), source: one(w.source, SOURCES, W.source), seconds: one(w.seconds, LENGTHS, W.seconds as 8),
      parts: { title: was('title'), small: was('small'), shape: was('shape'), plane: was('plane') }, order: one(w.order, ORDERS, W.order), spread: num(w.spread, 0, 100, W.spread), snap: num(w.snap, 0, 100, W.snap), hold: num(w.hold, 0, 100, W.hold) },
    desk: { follow: d.follow !== false, mark: typeof d.mark === 'string' ? d.mark : '', frames: d.frames === 60 ? 60 : 30, sound: d.sound !== false },
  };
}

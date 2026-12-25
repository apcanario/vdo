// The state of vdo: plain data. `work` is the film, `desk` is how the hand works on it.
import type { State } from '../../contract.ts';
import type { Rules, Visit } from '../../engine/walk.ts';
import { first } from '../../engine/walk.ts';
import { chance } from '../../engine/chance.ts';
import { THEMES } from '../../themes/index.ts';

export const SOURCES = ['none', 'beat', 'mic', 'file'] as const, LENGTHS = [8, 15, 30, 60] as const, FORMATS = ['screen', '9:16', '4:5', '1:1', '16:9'] as const;
export type Source = typeof SOURCES[number]; export type Format = typeof FORMATS[number];
export interface Work {
  theme: string; /** The same seed gives the same walk. */ seed: number; /** The scene that it begins with. */ scene: string; /** One more each time a person asks for a scene. */ call: number;
  /** 0 to 100. */ evolve: number; speed: number; density: number; size: number;
  palette: string; /** 1 or 2 colours on the paper. */ inks: 1 | 2; /** The walk goes to other colours too. */ wander: boolean; /** The scenes that may come. */ pool: string[];
  source: Source; react: number; bass: number; high: number; /** How long a sound is seen. */ hold: number; format: Format;
}
export interface Desk { /** The scene stays, whatever Evolve says. */ held: boolean; frames: 30 | 60; sound: boolean; seconds: number; /** The film closes. */ closed: boolean }
export type St = State<Work, Desk>;
/** What the last drawing says. */
export interface Seen { scene: string; note: string }

export const themeOf = (w: Work) => THEMES.find(t => t.id === w.theme) ?? THEMES[0];
export const start = (): St => { const t = THEMES[0]; return { work: { theme: t.id, seed: 7, scene: 'dots', call: 0, evolve: 70, speed: 60, density: 50, size: 50, palette: t.palettes[0].id, inks: 2, wander: false, pool: t.scenes.map(s => s.id), source: 'none', react: 60, bass: 100, high: 60, hold: 35, format: 'screen' }, desk: { held: false, frames: 30, sound: true, seconds: 15, closed: true } }; };
const thing = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, one = <T>(v: unknown, l: readonly T[], d: T): T => l.includes(v as T) ? v as T : d, num = (v: unknown, a: number, b: number, d: number) => typeof v === 'number' && v >= a && v <= b ? Math.round(v) : d;
export function read(raw: unknown): St {
  const S = start(), r = thing(raw), w = thing(r.work), d = thing(r.desk), W = S.work, theme = one(w.theme, THEMES.map(t => t.id), W.theme), t = THEMES.find(q => q.id === theme)!, ids = t.scenes.map(s => s.id), pool = Array.isArray(w.pool) ? ids.filter(i => (w.pool as unknown[]).includes(i)) : ids;
  return {
    work: { theme, seed: num(w.seed, 0, 1e9, W.seed), scene: one(w.scene, ids, ids[0]), call: num(w.call, 0, 1e9, 0), evolve: num(w.evolve, 0, 100, W.evolve), speed: num(w.speed, 0, 100, W.speed), density: num(w.density, 0, 100, W.density), size: num(w.size, 0, 100, W.size),
      palette: one(w.palette, t.palettes.map(p => p.id), t.palettes[0].id), inks: w.inks === 1 ? 1 : 2, wander: w.wander === true, pool: pool.length ? pool : ids, source: one(w.source, SOURCES, W.source), react: num(w.react, 0, 100, W.react), bass: num(w.bass, 0, 100, W.bass), high: num(w.high, 0, 100, W.high), hold: num(w.hold, 0, 100, W.hold), format: one(w.format, FORMATS, W.format) },
    desk: { held: d.held === true, frames: d.frames === 60 ? 60 : 30, sound: d.sound !== false, seconds: one(d.seconds, LENGTHS, 15), closed: d.closed !== false },
  };
}
// ---- the words of the engine ----
export const paletteAt = (w: Work) => Math.max(0, themeOf(w).palettes.findIndex(p => p.id === w.palette)), sceneAt = (w: Work, id = w.scene) => Math.max(0, themeOf(w).scenes.findIndex(s => s.id === id));
export const rules = (s: St): Rules => ({ seed: s.work.seed, evolve: s.desk.held ? 0 : s.work.evolve, pool: s.work.pool.map(id => sceneAt(s.work, id)), colours: s.work.inks + 1, palette: paletteAt(s.work), wander: s.work.wander });
export const visit = (s: St): Visit => ({ scene: sceneAt(s.work), inks: first(rules(s)), v: [0, 1, 2, 3].map(i => chance(s.work.seed, s.work.call, 7 + i)) });
/** Seconds of a beat: 40 to 160 in a minute. */
export const beatOf = (w: Work) => 60 / (40 * 4 ** (w.speed / 100));
/** Width and height of the film, or null for the shape of the screen. */
export const shapeOf = (w: Work): [number, number] | null => ({ screen: null, '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] } as Record<Format, [number, number] | null>)[w.format];

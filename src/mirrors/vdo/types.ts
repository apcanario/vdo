// The state of vdo: plain data. `work` is the film, `desk` is how the hand works on it.
import type { State } from '../../contract.ts';
import type { Place, Rules, Visit } from '../../engine/walk.ts';
import type { Piece } from '../../engine/walk.ts';
import type { Entry, Theme } from '../../engine/types.ts';
import { join, MOST, type Behind } from '../../engine/past.ts';
import { first } from '../../engine/walk.ts';
import { chance } from '../../engine/chance.ts';
import { bar, type Bar } from '../../play/repeat.ts';
import { EFFECTS, type Effect } from '../../effects/index.ts';
import { FIRST, GROUNDS, palettesOn, wear } from '../../themes/grounds.ts';
import { THEMES } from '../../themes/index.ts';

export const SOURCES = ['none', 'beat', 'mic', 'file'] as const, LENGTHS = [8, 15, 30, 60, 300] as const, FORMATS = ['screen', '9:16', '4:5', '1:1', '16:9'] as const;
export type Source = typeof SOURCES[number]; export type Format = typeof FORMATS[number];
export interface Work {
  theme: string; /** The same seed gives the same walk. */ seed: number; /** The scene that it begins with. */ scene: string; /** One more each time a person asks for a scene. */ call: number; /** Where it begins, when it does not begin at the start of that scene: what was on the screen when it was kept. */ from: Place | null;
  /** 0 to 100. */ evolve: number; speed: number; density: number; size: number; /** How long the echo stays, in a theme that has one. */ trail: number;
  palette: string; /** The ground under it, by its id: 'own' is the one of the palette. */ ground: string; /** It was kept before there were more than the first palettes: it goes on among those. */ first: boolean; /** 1 or 2 colours on the paper. */ inks: 1 | 2; /** The walk goes to other colours too. */ wander: boolean; /** How far the colours go over the minutes; 0 keeps them. */ drift: number; /** The scenes that may come. */ pool: string[];
  source: Source; react: number; bass: number; middle: number; high: number; /** How long a sound is seen. */ hold: number; format: Format;
  /** The effect that Strength is for, or 'none'. It stays chosen at 0. */ effect: Effect | 'none'; /** The effects that lie over it, each 0 to 100. */ over: Record<Effect, number>; /** How much of the sound reaches them. */ kick: number;
  /** The bar of a hand that Loop has recorded in Play: it repeats. Not there: none, as in every film from before there was one. */ bar?: Bar;
}
export interface Desk { /** The scene stays, whatever Evolve says. */ held: boolean; frames: 30 | 60; sound: boolean; seconds: number; /** The film closes. */ closed: boolean;
  /** What was on when Next was tapped, by the `call` of the film then: Undo goes back to it. */ left: { call: number; visit: Visit }[] }
/** So many steps of Next can be taken back: as many as the wrapper keeps steps of undo. */ const LEFT = 60;
export type St = State<Work, Desk>;
/** What the last drawing says. */
export interface Seen { scene: string; note: string }

/** The theme as it is made. */ export const plainOf = (w: Work) => THEMES.find(t => t.id === w.theme) ?? THEMES[0];
/** The theme on the ground of this film, with the palettes that it knows. */ export const themeOf = (w: Work) => wear(plainOf(w), w.ground, w.first);
/** All palettes that can be chosen, on the ground of now. */ export const palettesOf = (w: Work) => palettesOn(plainOf(w), w.ground);
const NONE = Object.fromEntries(EFFECTS.map(e => [e.id, 0])) as Record<Effect, number>;
/** The one that Strength is for. */ export const lead = (w: Work): Effect | null => w.effect === 'none' ? null : w.effect;
/** Only this one, as strong as the one before. */ export const alone = (w: Work, id: Effect | null): Pick<Work, 'effect' | 'over'> => { const was = lead(w); return { effect: id ?? 'none', over: id ? { ...NONE, [id]: (was && w.over[was]) || 50 } : { ...NONE } }; };
/** One among several. Strength goes to it when it has nothing else to be for. */ export const lay = (w: Work, id: Effect, v: number): Pick<Work, 'effect' | 'over'> => ({ effect: v > 0 && !(w.effect !== 'none' && w.over[w.effect]) ? id : w.effect, over: { ...w.over, [id]: v } });
/** The scenes that come by themselves: those that can hold minutes. */ const walked = (t: Theme) => t.scenes.filter(s => !s.aside).map(s => s.id);
/** Evolve at the start: a scene stays for about four and a half minutes. */ export const EVOLVE = 50;
export const start = (): St => { const t = THEMES[0]; return { work: { theme: t.id, seed: 889, scene: 'one', call: 0, from: null, evolve: EVOLVE, speed: 60, density: 50, size: 50, trail: 60, palette: t.palettes[0].id, ground: 'own', first: false, inks: 2, wander: false, drift: 60, pool: walked(t), source: 'none', react: 60, bass: 100, middle: 80, high: 60, hold: 35, format: 'screen', effect: 'none', over: { ...NONE }, kick: 60 }, desk: { held: false, frames: 30, sound: true, seconds: 15, closed: true, left: [] } }; };
const thing = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, one = <T>(v: unknown, l: readonly T[], d: T): T => l.includes(v as T) ? v as T : d, num = (v: unknown, a: number, b: number, d: number) => typeof v === 'number' && v >= a && v <= b ? Math.round(v) : d;
const slots = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(i => Number.isInteger(i) && i >= 0);
/** A visit that can be drawn. */
function seat(raw: unknown, theme: Theme): raw is Visit { const v = thing(raw) as Partial<Visit>; return !!theme.scenes[v.scene!] && slots(v.inks) && Array.isArray(v.v) && v.v.length === 4 && v.v.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0) && (v.shift === undefined || Number.isFinite(v.shift)); }
/** A stored place is used only when each piece of it can be drawn. */
function place(raw: unknown, theme: Theme): Place | null {
  const p = thing(raw), row = Array.isArray(p.row) ? p.row as Piece[] : [], n = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0, last = row.at(-1);
  const good = (q: Piece) => { const v = thing(q).visit, s = seat(v, theme) && theme.scenes[v.scene]; return !!s && n(q.beats) && q.beats > 0 && (q.was === undefined || slots(q.was)) && (q.kind === 'loop' || ((q.kind === 'in' || q.kind === 'out') && !!q.door && !!s.doors[q.door])); };
  /** What stood behind it, when all of it can be drawn. */
  const past = (): { past?: Behind } => { const b = thing(p.past) as Partial<Behind>, share = (v: unknown) => n(v) && (v as number) <= 1; return theme.light && Array.isArray(b.row) && b.row.every(good) && Array.isArray(b.of) && b.of.length === b.row.length && b.of.every(i => Number.isInteger(i) && i > 0) && Array.isArray(b.u) && b.u.length > 0 && b.u.length <= MOST && b.u.every(share) && b.of.reduce((x, i) => x + i, 0) === b.u.length && share(b.part) ? { past: { ...join(b.row, b.of), u: b.u, ...(Array.isArray(b.t) && b.t.length === b.u.length && b.t.every(v => Number.isFinite(v)) ? { t: b.t } : {}), part: b.part! } } : {}; };
  return last && last.kind === 'loop' && row.length < 9 && row.every(good) && n(p.at) && (p.at as number) <= row[0].beats && n(p.step) && n(p.round) ? { row, at: p.at as number, step: p.step as number, round: p.round as number, ...(n(p.t) ? { t: p.t as number } : {}), ...(n(p.stood) ? { stood: p.stood as number } : {}), ...(n(p.time) ? { time: p.time as number } : {}), ...past() } : null;
}
export function read(raw: unknown): St {
  const S = start(), r = thing(raw), w0 = thing(r.work), d = thing(r.desk), W = S.work, theme = one(w0.theme, THEMES.map(t => t.id), W.theme), t = THEMES.find(q => q.id === theme)!,
    // the name of an old list in the place of a scene, or beside it: it opens as the scene that has taken it over
    old = (v: unknown) => t.scenes.some(q => q.id === v) ? undefined : t.entries.find(e => e.was?.includes(v as string)), entry = old(w0.scene) ?? (w0.scene === undefined ? t.entries.find(e => e.was?.includes(w0.preset as string)) : undefined), w: Record<string, unknown> = entry ? { drift: W.drift, ...of(entry), ...w0, scene: entry.scene } : w0, ids = t.scenes.map(s => s.id), pool = Array.isArray(w.pool) ? ids.filter(i => (w.pool as unknown[]).includes(i)) : walked(t),
    // a state from before scenes had a life: its Evolve meant something else
    evolve = w.drift === undefined && w.evolve !== 0 ? W.evolve : num(w.evolve, 0, 100, W.evolve);
  const hand = bar(w.bar); return {
    work: { theme, seed: num(w.seed, 0, 1e9, W.seed), scene: one(w.scene, ids, ids.includes(W.scene) ? W.scene : ids[0]), call: num(w.call, 0, 1e9, 0), from: place(w.from, t), evolve, speed: num(w.speed, 0, 100, W.speed), density: num(w.density, 0, 100, W.density), size: num(w.size, 0, 100, W.size), trail: num(w.trail, 0, 100, W.trail),
      palette: one(w.palette, t.palettes.map(p => p.id), t.palettes[0].id), ground: one(w.ground, GROUNDS.map(g => g.id), 'own'), first: typeof w.first === 'boolean' ? w.first : t.palettes.slice(0, FIRST).some(p => p.id === w.palette), inks: w.inks === 1 ? 1 : 2, wander: w.wander === true, drift: num(w.drift, 0, 100, W.drift), pool: pool.length ? pool : walked(t), source: one(w.source, SOURCES, W.source), react: num(w.react, 0, 100, W.react), bass: num(w.bass, 0, 100, W.bass), middle: num(w.middle, 0, 100, W.middle), high: num(w.high, 0, 100, W.high), hold: num(w.hold, 0, 100, W.hold), format: one(w.format, FORMATS, W.format),
      effect: one(w.effect, EFFECTS.map(e => e.id), 'none' as Effect | 'none'), over: Object.fromEntries(EFFECTS.map(e => [e.id, num(thing(w.over)[e.id], 0, 100, 0)])) as Work['over'], kick: num(w.kick, 0, 100, W.kick), ...(hand ? { bar: hand } : {}) },
    desk: { held: d.held === true, frames: d.frames === 60 ? 60 : 30, sound: d.sound !== false, seconds: one(d.seconds, LENGTHS, 15), closed: d.closed !== false, left: (Array.isArray(d.left) ? d.left as Desk['left'] : []).filter(l => Number.isInteger(thing(l).call) && seat(l.visit, t)).slice(-LEFT) },
  };
}
// ---- the words of the engine ----
export const paletteAt = (w: Work) => Math.max(0, themeOf(w).palettes.findIndex(p => p.id === w.palette)), sceneAt = (w: Work, id = w.scene) => Math.max(0, themeOf(w).scenes.findIndex(s => s.id === id));
export const rules = (s: St): Rules => ({ seed: s.work.seed, evolve: s.desk.held ? 0 : s.work.evolve, pool: s.work.pool.map(id => sceneAt(s.work, id)), colours: s.work.inks + 1, palette: paletteAt(s.work), wander: s.work.wander, firm: s.work.ground !== 'own', long: beatOf(s.work) });
/** The scene that the film begins with, or goes to. */
export const visit = (s: St): Visit => s.work.from?.row.at(-1)!.visit ?? ({ scene: sceneAt(s.work), inks: first(rules(s)), v: [0, 1, 2, 3].map(i => chance(s.work.seed, s.work.call, 7 + i)), shift: 0 });
/** What an entry sets: all of it, so nothing of the scene before is left. */
const of = ({ was: _w, ...e }: Entry): Partial<Work> => ({ wander: false, first: false, ...e, pool: [...e.pool], from: null });
/** Another theme: it begins with its first entry. Evolve, the sound, the format and what the ear does stay. */
export function dress(s: St, theme: Theme): St { return theme.id === s.work.theme ? s : { ...s, work: { ...s.work, theme: theme.id, ground: 'own', ...of(theme.entries[0]), call: s.work.call + 1 } }; }
/** A scene that a person picks comes with its colours, its pace, its form and the scenes that it goes on to. The ground, the effects, the sound, the format, Evolve and Hold stay: Evolve is at its middle until the person moves it. */
export function pick(s: St, id: string): St { const e = plainOf(s.work).entries.find(e => e.scene === id); return { ...s, work: { ...s.work, scene: id, from: null, ...(e ? of(e) : {}), call: s.work.call + 1 } }; }
/** The state after Next, when `on` was on the screen: one step of undo, and it knows what it has left. */
export const onward = (s: St, on: Visit): St => ({ work: { ...s.work, call: s.work.call + 1 }, desk: { ...s.desk, left: [...s.desk.left.filter(l => l.call !== s.work.call), { call: s.work.call, visit: on }].slice(-LEFT) } });
/** The visit that Undo goes back to, when what it takes back is a Next. */
export function undone(was: St, s: St): Visit | null { return was.work.call === s.work.call + 1 && JSON.stringify({ ...was.work, call: 0 }) === JSON.stringify({ ...s.work, call: 0 }) ? s.desk.left.find(l => l.call === s.work.call)?.visit ?? null : null; }
/** Seconds of a beat: 40 to 160 in a minute. */
export const beatOf = (w: Pick<Work, 'speed'>) => 60 / (40 * 4 ** (w.speed / 100));
/** Width and height of the film, or null for the shape of the screen. */
export const shapeOf = (w: Work): [number, number] | null => ({ screen: null, '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] } as Record<Format, [number, number] | null>)[w.format];

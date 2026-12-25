// The controls. The strip has those that change the film the most; the rest is in Advanced.
import type { Control, Range, Steps } from '../../contract.ts';
import { host } from './host.ts';
import { plan } from './out.ts';
import { EFFECTS } from '../../effects/index.ts';
import { GROUNDS } from '../../themes/grounds.ts';
import { THEMES } from '../../themes/index.ts';
import { stays } from '../../engine/walk.ts';
import { EVOLVE, FORMATS, LENGTHS, SOURCES, alone, beatOf, dress, lay, lead, palettesOf, plainOf, themeOf, type Desk, type Seen, type St, type Work } from './types.ts';

const work = (s: St, w: Partial<Work>): St => ({ ...s, work: { ...s.work, ...w } }), desk = (s: St, d: Partial<Desk>): St => ({ ...s, desk: { ...s.desk, ...d } });
type Num = 'speed' | 'density' | 'size' | 'trail' | 'kick' | 'react' | 'bass' | 'middle' | 'high' | 'hold' | 'drift';
const range = (id: Num, name: string, home: number, hint?: string): Range<St, Seen> => ({ id, name, rows: [name], kind: 'range', min: 0, max: 100, home, get: s => s.work[id], set: (s, v) => work(s, { [id]: v }), ...(hint ? { hint: () => hint } : {}) });
const steps = <T extends string | number>(id: string, name: string, list: readonly T[], word: (t: T) => string, get: (s: St) => T, set: (s: St, t: T) => St, hint?: (s: St) => string): Steps<St, Seen> => ({ id, name, rows: [name], kind: 'steps', steps: () => list.map(t => ({ id: String(t), name: word(t) })), get: s => list.indexOf(get(s)), set: (s, i) => set(s, list[i]), ...(hint ? { hint } : {}) });
const SOUND = { none: 'None', beat: 'Beat', mic: 'Mic', file: 'File' }, FORMAT = (f: string) => f === 'screen' ? 'Screen' : f;
const as = (w: Work) => themeOf(w).presets.findIndex(p => w.ground === 'own' && !w.first && p.seed === w.seed && p.palette === w.palette && p.evolve === w.evolve && p.speed === w.speed && p.density === w.density && p.size === w.size && p.inks === w.inks);

/** A time in few signs, for the strip. */
const brief = (s: number) => s < 95 ? `${Math.round(s / 5) * 5} s` : s < 570 ? `${String(Math.round(s / 30) / 2).replace('.5', '½')} min` : `${Math.round(s / 60)} min`;
/** A time in words. */
const long = (s: number) => s < 95 ? `${Math.round(s / 5) * 5} seconds` : s < 570 ? `${String(Math.round(s / 30) / 2).replace('.5', '½')} minutes` : `${Math.round(s / 60)} minutes`;
const lit = (s: St) => !!themeOf(s.work).light, only = <C extends Control<St, Seen>>(c: C, why: string): C => ({ ...c, there: lit, why });
export const controls: Control<St, Seen>[] = [
  { id: 'theme', name: 'Theme', rows: ['Theme'], kind: 'steps', steps: () => THEMES.map(t => ({ id: t.id, name: t.name })), get: s => THEMES.indexOf(plainOf(s.work)), set: (s, i) => dress(s, THEMES[i]), hint: s => themeOf(s.work).does ?? (lit(s) ? 'Light on black, with depth and an echo' : 'Flat forms on a grid') },
  { id: 'evolve', name: 'Evolve', rows: ['Evolve'], kind: 'range', min: 0, max: 100, home: EVOLVE, get: s => s.work.evolve, set: (s, evolve) => work(s, { evolve }), say: v => v ? brief(stays(v, .5)) : 'Hold', hint: s => s.desk.held ? 'Hold is on: the scene stays, and lives on' : s.work.evolve === 0 ? 'The scene stays for good, and lives on' : `A scene stays for about ${long(stays(s.work.evolve, .5))}` },
  { id: 'preset', name: 'Preset', rows: ['Preset'], kind: 'steps', steps: s => themeOf(s.work).presets.map(p => ({ id: p.id, name: p.name })), get: s => as(s.work), set: (s, i) => { const { id: _i, name: _n, ...p } = themeOf(s.work).presets[i]; return work(s, { ...p, pool: [...p.pool], ground: 'own', first: false, from: null, call: s.work.call + 1 }); } },
  { id: 'scene', name: 'Scene', rows: ['Scene'], kind: 'steps', steps: s => themeOf(s.work).scenes.map(q => ({ id: q.id, name: q.name })), get: (s, n) => themeOf(s.work).scenes.findIndex(q => q.id === (n?.scene ?? s.work.scene)), set: (s, i) => work(s, { scene: themeOf(s.work).scenes[i].id, from: null, call: s.work.call + 1 }), hint: () => 'It comes on the next beats, without a cut' },
  { id: 'held', name: 'Hold', rows: ['Hold'], kind: 'switch', get: s => s.desk.held, set: (s, held) => desk(s, { held }) },
  { id: 'pool', name: 'Scenes', rows: ['Scenes'], kind: 'mix', steps: s => themeOf(s.work).scenes.map(q => ({ id: q.id, name: q.name })), on: (s, i) => s.work.pool.includes(themeOf(s.work).scenes[i].id), flip: (s, i) => { const l = themeOf(s.work).scenes.map(q => q.id), id = l[i]; return work(s, { pool: l.filter(q => (q === id) !== s.work.pool.includes(q)) }); }, hint: s => s.work.pool.length > 1 ? 'Those that may come' : 'Two or more, else the film stays with one' },
  { id: 'walk', name: 'Walk', rows: ['Another film'], kind: 'act', acts: () => [{ id: 'new', name: 'Another film' }], run: (_, hand) => { hand.put(s => work(s, { seed: Math.floor(Math.random() * 1e6), from: null, call: s.work.call + 1 })); }, hint: s => `Number ${s.work.seed}: the same number gives the same film` },
  range('speed', 'Speed', 60), range('density', 'Density', 50, 'How many forms there are'), range('size', 'Size', 50), only(range('trail', 'Echo', 60, 'How long a picture stays behind the next one'), 'Only a theme of light has an echo'),
  { id: 'palette', name: 'Colour', rows: ['Colour'], kind: 'steps', steps: s => palettesOf(s.work).map(p => ({ id: p.id, name: p.name, colours: p.colours })), get: s => palettesOf(s.work).findIndex(p => p.id === s.work.palette), set: (s, i) => work(s, { palette: palettesOf(s.work)[i].id, first: false }), hint: s => palettesOf(s.work).find(p => p.id === s.work.palette)?.name ?? '' },
  { id: 'ground', name: 'Ground', rows: ['Ground'], kind: 'steps', steps: s => { const own = plainOf(s.work).palettes.find(p => p.id === s.work.palette)?.colours[0] ?? '#000000'; return GROUNDS.map(g => ({ id: g.id, name: g.name, colours: [g.colour || own] })); }, get: s => GROUNDS.findIndex(g => g.id === s.work.ground), set: (s, i) => work(s, { ground: GROUNDS[i].id, first: false }), hint: s => s.work.ground === 'own' ? 'Own: each set of colours brings its ground' : `${GROUNDS.find(g => g.id === s.work.ground)!.name}, under every set of colours` },
  steps('inks', 'Inks', [1, 2] as const, n => n === 1 ? 'One' : 'Two', s => s.work.inks, (s, inks) => work(s, { inks })),
  { id: 'wander', name: 'New colours', rows: ['New colours'], kind: 'switch', get: s => s.work.wander, set: (s, wander) => work(s, { wander, first: false }), hint: () => 'The next scene may have other colours' },
  range('drift', 'Colour drift', 60, 'How far the colours go over the minutes. 0 keeps them'),
  { id: 'effect', name: 'Effect', rows: ['Effect'], kind: 'steps', steps: () => [{ id: 'none', name: 'None' }, ...EFFECTS.map(e => ({ id: e.id, name: e.name }))], get: s => { const l = lead(s.work); return l ? EFFECTS.findIndex(e => e.id === l) + 1 : 0; }, set: (s, i) => work(s, alone(s.work, i ? EFFECTS[i - 1].id : null)), hint: s => { const n = EFFECTS.filter(e => s.work.over[e.id] > 0).length, l = lead(s.work); return n > 1 ? `${n} effects are on, see Mix. A choice here keeps only one` : l ? EFFECTS.find(e => e.id === l)!.does : 'The picture as it is'; } },
  { id: 'strength', name: 'Strength', rows: ['Strength'], kind: 'range', min: 0, max: 100, home: 50, there: s => !!lead(s.work), why: 'Choose an effect first', get: s => { const l = lead(s.work); return l ? s.work.over[l] : 0; }, set: (s, v) => { const l = lead(s.work); return l ? work(s, { over: { ...s.work.over, [l]: v } }) : s; }, hint: s => `Of ${EFFECTS.find(e => e.id === lead(s.work))?.name ?? 'the effect'}` },
  ...EFFECTS.map((e): Range<St, Seen> => ({ id: `over-${e.id}`, name: e.name, rows: [e.name], kind: 'range', min: 0, max: 100, home: 0, get: s => s.work.over[e.id], set: (s, v) => work(s, lay(s.work, e.id, v)) })),
  { ...range('kick', 'Trigger', 60, 'How much the sound drives them. Grain and Glow do not hear it'), there: s => s.work.source !== 'none', why: 'It needs a sound' },
  steps('source', 'Sound', SOURCES, o => SOUND[o], s => s.work.source, (s, source) => work(s, { source }), s => ({ none: 'The film goes by its own tempo', beat: 'A small beat in the tempo of the film', mic: 'What the microphone hears. Nothing of it is kept', file: host.sounds.file?.name ?? 'No file is chosen' })[s.work.source]),
  { id: 'file', name: 'File', rows: ['Sound file'], kind: 'act', acts: () => [{ id: 'open', name: 'Choose a sound file' }], run: (_, hand) => host.choose(hand) },
  range('react', 'React', 60, 'How much the sound moves the film'), range('bass', 'Bass', 100, 'Low sounds make the forms larger'), { ...range('middle', 'Middle', 80), hint: s => themeOf(s.work).middle ?? 'Voices and chords bend them', there: s => lit(s) || !!themeOf(s.work).middle, why: 'This theme does not hear them' }, { ...range('high', 'High', 60), hint: s => themeOf(s.work).high ?? (lit(s) ? 'High sounds make points flash up' : 'High sounds make them unlike each other') }, range('hold', 'Afterglow', 35, 'How long a sound is seen'),
  steps('format', 'Format', FORMATS, FORMAT, s => s.work.format, (s, format) => work(s, { format })),
  steps('seconds', 'Length', LENGTHS, n => `${n} s`, s => s.desk.seconds as 15, (s, seconds) => desk(s, { seconds }), s => s.desk.closed ? `The film has ${Math.round(plan(s).beats * beatOf(s.work))} s: a loop needs whole rounds` : ''),
  { id: 'closed', name: 'Ending', rows: ['Ending'], kind: 'switch', get: s => s.desk.closed, set: (s, closed) => desk(s, { closed }), words: ['Loop', 'Open'], hint: s => s.desk.closed ? 'The end is the beginning' : 'It goes on and ends' },
  steps('frames', 'Frames', [30, 60] as const, String, s => s.desk.frames, (s, frames) => desk(s, { frames })),
  { id: 'with', name: 'With sound', rows: ['With sound'], kind: 'switch', get: s => s.desk.sound, set: (s, sound) => desk(s, { sound }) },
];

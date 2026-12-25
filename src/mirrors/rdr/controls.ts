// The controls of rdr. Here stand their places, their words and how a number of the engine becomes one that a person reads: whole, and
// higher when there is more of it or when it is faster.
import { B, type Settings } from '#rdr';
import type { Act, Control, Mix, Range, Steps, Surface, Switch } from '../../contract.ts';
import { padStrip } from './draw.ts';
import { down, move, up } from './sound.ts';
import { KEYS, MAX, NAMES, PROGS, VIEWS, choose, edit, mineOf, mod, noteName, picked, progOf, type St } from './state.ts';

type Key = { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings];
const put = (s: St, k: keyof Settings, v: unknown): St => s.work.P[k] === v ? s : { ...s, work: { ...s.work, P: { ...s.work.P, [k]: v } } };
const laps = (v: number) => `${v} ${v === 1 ? 'lap' : 'laps'}`;

/** `by`: how many of the person's numbers make 1 of the engine. */
type More = Partial<Range<St, null>>;
const range = (id: Key, name: string, row: string, min: number, max: number, by: number, o: More = {}): Range<St, null> => ({ kind: 'range', id, name, rows: [row], min, max, home: 0, get: s => Math.round(s.work.P[id] * by), set: (s, v) => Math.round(s.work.P[id] * by) === v ? s : put(s, id, v / by), ...o });
const share = (id: Key, name: string, row: string, o: More = {}) => range(id, name, row, 0, 100, 100, o);
const percent = { say: (v: number) => `${v}%` };
const flip = (id: Key, name: string, row: string, words?: [string, string]): Switch<St, null> => ({ kind: 'switch', id, name, rows: [row], words, get: s => !!s.work.P[id], set: (s, on) => put(s, id, on ? 1 : 0) });
const list = (id: string, name: string, row: string, names: () => { id: string; name: string; short?: string }[], get: (s: St) => number, set: (s: St, i: number) => St): Steps<St, null> => ({ kind: 'steps', id, name, rows: [row], steps: names, get, set });
/** The same control a second time, with the word that the strip has for it. */
const again = <C extends Control<St, null>>(c: C, id: string, name: string, o: Partial<C> = {}): C => ({ ...c, id, name, ...o });

const free = { there: (s: St) => !s.work.P.dSync, why: 'The drum follows the rings. Set Drum tempo to Free' };
const own = { there: (s: St) => !!s.work.P.dOwn, why: 'The drum goes through the effects of the song. Set Effects to Own' };
const pickOne = 'Tap a stage on the picture, or pick one in Which stage';

const view = { ...list('view', 'View', 'Radar, Pad, Bloom button', () => [{ id: 'rings', name: 'Rings' }, { id: 'pad', name: 'Pad' }, { id: 'bloom', name: 'Bloom' }], s => VIEWS.indexOf(s.desk.view), (s, i) => ({ ...s, desk: { ...s.desk, view: VIEWS[i] } })), rows: ['Radar, Pad, Bloom button', 'Touch pad'] };
const WORDS: Record<string, [string, string?]> = { minorPent: ['Minor five'], majorPent: ['Major five'], dorian: ['Dorian'], lydian: ['Lydian'], minor: ['Minor'], major: ['Major'] };
const root = list('root', 'Root', 'Root', () => NAMES.map(n => ({ id: n, name: n })), s => s.work.P.root, (s, i) => put(s, 'root', i));
const scale = list('scale', 'Scale', 'Scale', () => KEYS.map(k => ({ id: k, name: WORDS[k]?.[0] ?? k })), s => KEYS.indexOf(s.work.scale), (s, i) => ({ ...s, work: { ...s.work, scale: KEYS[i] } }));
const chords = list('progression', 'Progression', 'Chord progression', () => PROGS.map(p => ({ id: p, name: p, short: p.replaceAll(' · ', ' ') })), s => PROGS.indexOf(s.work.prog), (s, i) => ({ ...s, work: { ...s.work, prog: PROGS[i] } }));
const bloomProg: Steps<St, null> = { kind: 'steps', id: 'bloom-progression', name: 'Bloom progression', rows: ['Bloom progression'], steps: s => [...B.PROGRESSIONS.map(p => ({ id: p.name, name: p.name })), ...mineOf(s).map(p => ({ id: `mine ${p.id}`, name: `My ${p.name}` }))], get: s => s.work.own ? B.PROGRESSIONS.length + mineOf(s).findIndex(m => m.id === s.work.own!.id) : s.work.P.bProg, set: choose };

/** Laps a minute, in halves: 15 is 7.5, a lap of 8 seconds. */
const speed: Range<St, null> = { kind: 'range', id: 'speed', name: 'Speed', rows: ['Loop'], min: 3, max: 60, home: 15, get: s => Math.max(3, Math.min(60, Math.round(120 / s.work.P.loop))), set: (s, v) => put(s, 'loop', 120 / v), say: v => String(v / 2), ruler: { unit: 14, every: 10 }, hint: s => `A lap takes ${Math.round(s.work.P.loop * 10) / 10} seconds` };
const reverb = share('space', 'Reverb', 'Reverb', { home: 50 }), tone = share('tone', 'Tone', 'Tone', { home: 100 }), stageLaps = range('stageLaps', 'Stage length', 'Stage length', 1, 8, 1, { home: 2, say: laps }), stagger = share('stagger', 'Stagger', 'Stagger', { home: 60, ...percent });

const points: Mix<St, null> = { kind: 'mix', id: 'points', name: 'Points', rows: ['Eight trigger points'], steps: s => s.work.P.bars.map((_, i) => ({ id: String(i), name: String(i + 1) })), on: (s, i) => !!s.work.P.bars[i], flip: (s, i) => put(s, 'bars', s.work.P.bars.map((b, k) => k === i ? +!b : b)) };
const notes: Surface<St, null> = { kind: 'surface', id: 'notes', name: 'Notes', rows: ['Touch pad'], down: (u, c, hand) => down('strip', c, 1 - u, hand), move: (u, c) => move('strip', c, 1 - u), up: () => up('strip'), draw: padStrip };

// ---- the stages of the bloom side ----
const stage: Steps<St, null> = { kind: 'steps', id: 'stage', name: 'Which stage', rows: ['Stage and voice on the picture'], steps: s => progOf(s.work).stages.map((_, i) => ({ id: String(i), name: String(i + 1) })), get: s => picked(s)?.stage ?? -1, set: (s, i) => ({ ...s, desk: { ...s.desk, sel: { stage: i, voice: picked(s)?.voice ?? -1 } } }) };
const voice: Steps<St, null> = { kind: 'steps', id: 'voice', name: 'Which voice', rows: ['Stage and voice on the picture'], there: s => !!picked(s), why: pickOne, steps: () => [{ id: 'all', name: 'All' }, ...Array.from({ length: 8 }, (_, i) => ({ id: String(i), name: String(i + 1) }))], get: s => (picked(s)?.voice ?? -1) + 1, set: (s, i) => ({ ...s, desk: { ...s.desk, sel: { stage: picked(s)?.stage ?? 0, voice: i - 1 } } }) };
const step = (s: St, d: number) => edit(s, (l, { stage, voice }) => { l[stage] = l[stage].map((p, k) => voice < 0 || k === voice ? Math.max(21, Math.min(108, p + d)) : p); });
const half: Act<St, null> = { kind: 'act', id: 'step', name: 'Step', rows: ['Down, Up a half step'], there: s => !!picked(s), why: pickOne, acts: () => [{ id: 'down', name: 'Half step down' }, { id: 'up', name: 'Half step up' }], run: (id, hand) => hand.put(s => step(s, id === 'up' ? 1 : -1)) };
const stageDo: Act<St, null> = { kind: 'act', id: 'stage-do', name: 'Stage', rows: ['Copy, Add, Delete stage'], there: s => !!picked(s), why: pickOne,
  acts: s => { const n = progOf(s.work).stages.length; return [{ id: 'copy', name: 'Copy', off: n >= MAX }, { id: 'add', name: 'Add', off: n >= MAX }, { id: 'delete', name: 'Delete', off: n <= 1 }]; },
  run: (id, hand) => hand.put(s => edit(s, (l, q) => {
    if (id === 'delete') { if (l.length < 2) return; l.splice(q.stage, 1); return { ...q, stage: Math.min(q.stage, l.length - 1) }; } if (l.length >= MAX) return;
    if (id === 'copy') { l.splice(q.stage + 1, 0, [...l[q.stage]]); return { ...q, stage: q.stage + 1 }; } l.push([...l[0]]); return { ...q, stage: l.length - 1 };
  })) };
/** A pitch is its nearest half step and the cents beside it: 61.75 is D at -25. A tie counts as the lower note at +50. */
const base = (p: number) => Math.ceil(Math.round(p * 100) / 100 - .5), pitch = (s: St) => { const q = picked(s); return q && q.voice >= 0 ? progOf(s.work).stages[q.stage][q.voice] : null; };
const fine: Range<St, null> = { kind: 'range', id: 'fine', name: 'Fine', rows: ['Fine'], min: -50, max: 50, home: 0, there: s => pitch(s) !== null, why: 'Pick one voice: tap its line, or use Which voice', get: s => { const p = pitch(s) ?? 0; return Math.round((p - base(p)) * 100); }, set: (s, v) => edit(s, (l, q) => { const p = l[q.stage][q.voice]; if (Math.round((p - base(p)) * 100) !== v) l[q.stage][q.voice] = Math.max(21, Math.min(108, base(p) + v / 100)); }), say: v => `${v > 0 ? '+' : ''}${v}`, hint: s => { const p = pitch(s); return p === null ? '' : `${noteName(base(p))} and hundredths of a half step`; } };

const haveMine = { there: (s: St) => mineOf(s).length > 0, why: 'Change a stage in Bloom, and the progression comes here' };
const mine: Steps<St, null> = { kind: 'steps', id: 'mine', name: 'My chords', rows: ['Mine: own progressions'], ...haveMine, steps: s => mineOf(s).map(m => ({ id: String(m.id), name: m.name })), get: s => s.work.own ? mineOf(s).findIndex(m => m.id === s.work.own!.id) : -1, set: (s, i) => { const t = choose(s, B.PROGRESSIONS.length + i); return { ...t, desk: { ...t.desk, view: 'bloom' } }; } };
const mineGone: Act<St, null> = { kind: 'act', id: 'mine-delete', name: 'Delete my chords', rows: [], there: s => !!s.work.own, acts: s => [{ id: 'delete', name: `Delete ${s.work.own?.name ?? ''}` }], run: (_, hand) => hand.put(s => { const o = s.work.own; if (!o) return s; const at = B.PROGRESSIONS.findIndex(p => o.name === p.name || o.name.startsWith(`${p.name} `)), t = choose(s, Math.max(0, at)); return { ...t, desk: { ...t.desk, mine: t.desk.mine.filter(m => m.id !== o.id) } }; }) };

const note = { say: noteName }, octaves = { say: (v: number) => `${v} ${v === 1 ? 'octave' : 'octaves'}` };
const VIEW: [string[], (s: St) => boolean, string][] = [
  [['root', 'scale', 'progression', 'chordLaps', 'glide', 'hCentre', 'hSpan', 'hGap'], s => s.desk.view !== 'bloom', 'Bloom has chords of its own. This is for Rings and Pad'],
  [['bloom-progression', 'stage', 'voice', 'step', 'fine', 'stage-do', 'stageLaps', 'bGlide', 'stagger', 'order', 'unison', 'rOver'], s => s.desk.view === 'bloom', 'This is heard in the view Bloom'],
  [['rings', 'maxDots', 'spread', 'grid', 'drift', 'probability', 'points'], s => s.desk.view === 'rings' || (s.desk.view === 'bloom' && !!s.work.P.rOver), 'The rings are silent in this view. In Bloom, Rings over it brings them in'],
  [['centre', 'span', 'gap'], s => s.desk.view !== 'bloom' || !!s.work.P.rOver, 'The rings are silent in this view. In Bloom, Rings over it brings them in'],
];
/** What the view of now does not play stands closed in its panel, with the reason. */
const inView = (q: Control<St, null>): Control<St, null> => { const v = VIEW.find(([ids]) => ids.includes(q.id)); if (!v) return q; const { there, why } = q; return { ...q, there: s => v[1](s) && (there?.(s, null) ?? true), why: s => v[1](s) && typeof why === 'string' ? why : v[2] }; };
export const controls: Control<St, null>[] = ([
  view, points, notes,
  range('rings', 'Rings', 'Rings', 2, 12, 1, { home: 5 }), range('maxDots', 'Max dots', 'Max dots', 1, 4, 1, { home: 2 }), share('spread', 'Spread', 'Spread', { home: 40 }),
  range('grid', 'Grid', 'Grid', 0, 16, 1, { home: 16, say: v => v ? String(v) : 'Off' }), range('drift', 'Drift', 'Drift', -100, 100, 100), share('probability', 'Probability', 'Probability', { home: 100, ...percent }),
  range('centre', 'Centre', 'Centre (melody)', 42, 90, 1, { home: 66, ...note }), range('span', 'Octaves', 'Octaves (melody)', 1, 5, 1, { home: 2, ...octaves }), share('gap', 'Gap', 'Gap (melody)'),
  root, again(root, 'key', 'Key'), scale, chords, again(chords, 'chords', 'Chords'),
  range('chordLaps', 'Chord length', 'Chord length', 1, 8, 1, { home: 4, say: laps }), range('glide', 'Glide', 'Glide', 0, 32, 4, { home: 8, say: v => laps(v / 4) }),
  range('hCentre', 'Chord centre', 'Centre (chords)', 36, 78, 1, { home: 57, ...note }), range('hSpan', 'Chord octaves', 'Octaves (chords)', 1, 5, 1, { home: 3, ...octaves }), share('hGap', 'Chord gap', 'Gap (chords)'),
  bloomProg, again(bloomProg, 'bloom-chords', 'Chords'), stage, voice, half, stageDo, fine,
  stageLaps, again(stageLaps, 'stage-laps', 'Stage', { say: String, hint: undefined }), range('bGlide', 'Bloom glide', 'Glide (bloom)', 0, 32, 4, { home: 3, say: v => laps(v / 4) }), stagger, again(stagger, 'stagger-strip', 'Stagger', { say: String }),
  list('order', 'Order', 'Order', () => B.ORDERS.map(o => ({ id: o, name: o[0].toUpperCase() + o.slice(1) })), s => B.ORDERS.indexOf(s.work.P.bOrder), (s, i) => put(s, 'bOrder', B.ORDERS[i])),
  flip('unison', 'Unison start', 'Unison start'), flip('rOver', 'Rings over it', 'Rings over it'),
  speed, range('len', 'Note length', 'Note length', 2, 60, 10, { home: 25, say: v => `${v / 10} s` }),
  share('bass', 'Bass note', 'Bass note', { home: 60, ...percent }), share('pad', 'Pad level', 'Pad level', { home: 50, ...percent }),
  flip('saw', 'Saw on the chords', 'Saw'), tone, share('sweep', 'Tone sweep', 'Tone sweep'), share('drive', 'Drive', 'Drive'),
  share('chorus', 'Chorus', 'Chorus'), share('phaser', 'Phaser', 'Phaser'), share('wobble', 'Tape wobble', 'Tape wobble'), share('echo', 'Echo', 'Echo'), reverb, again(reverb, 'space-strip', 'Space'),
  share('noise', 'Noise', 'Noise'), share('ncol', 'Noise colour', 'Noise colour', { home: 20 }), share('waves', 'Waves', 'Waves'), range('wlen', 'Wave length', 'Wave length', 3, 24, 1, { home: 10, say: v => `${v} s` }),
  share('drum', 'Drum level', 'Level (drum)'), share('dPunch', 'Punch', 'Punch', { home: 40 }), share('duck', 'Duck', 'Duck'),
  { ...share('dLen', 'Length', 'Length (drum)', { home: 31 }), get: (s: St) => Math.round((s.work.P.dLen - .08) / .0072), set: (s: St, v: number) => Math.round((s.work.P.dLen - .08) / .0072) === v ? s : put(s, 'dLen', .08 + v * .0072), hint: (s: St) => `${s.work.P.dLen.toFixed(2)} s` },
  range('dHits', 'Hits', 'Hits', 1, 32, 1, { home: 4, hint: s => s.work.P.dSync ? `${Math.round(s.work.P.dHits / s.work.P.loop * 60)} a minute` : 'In each bar' }), share('dRand', 'Random', 'Random', percent),
  list('dSync', 'Drum tempo', 'Tempo synced or free', () => [{ id: 'synced', name: 'With the rings' }, { id: 'free', name: 'Free' }], s => s.work.P.dSync ? 0 : 1, (s, i) => put(s, 'dSync', i ? 0 : 1)), range('dBpm', 'Tempo', 'Tempo', 40, 160, 1, { home: 100, ...free }),
  list('dOwn', 'Effects', 'Effects song or own', () => [{ id: 'song', name: 'Song' }, { id: 'own', name: 'Own' }], s => s.work.P.dOwn ? 1 : 0, (s, i) => put(s, 'dOwn', i ? 1 : 0)),
  share('dDrive', 'Drum drive', 'Drive (drum)', own), share('dTone', 'Drum tone', 'Tone (drum)', { home: 60, ...own }), share('dRev', 'Drum reverb', 'Reverb (drum)', { home: 10, ...own }),
  mine, mineGone,
] as Control<St, null>[]).map(inView);
/** The words of a screen reader for the picture. */
export function words(s: St): string {
  const { P } = s.work, on = P.bars.flatMap((b, i) => b ? [i + 1] : []);
  if (s.desk.view === 'pad') return `Pad in ${NAMES[P.root]} ${WORDS[s.work.scale][0]}. Up is higher, right is brighter. Arrow keys move, Enter plays`;
  if (s.desk.view === 'bloom') { const q = picked(s); return `Bloom, ${progOf(s.work).name}, ${progOf(s.work).stages.length} stages${q ? `. Picked: stage ${q.stage + 1}${q.voice < 0 ? '' : `, voice ${mod(q.voice, 8) + 1}`}` : ''}`; }
  return `${P.rings} rings in ${NAMES[P.root]} ${WORDS[s.work.scale][0]}. Points that play: ${on.join(', ') || 'none'}`;
}

// The state of rdr in the suite. `work` has the settings of the engine by the engine's own names and in its own measure, so a setting here is
// the same setting in the real app.
import { B, C, PROG, SCALES, fresh, type Prog, type Settings } from '#rdr';
import type { State } from '../../contract.ts';

/** A progression that a person made. `id`: its place in the list, for ever. */
export interface Own extends Prog { id: number }
export interface Work { P: Settings; scale: string; prog: string; /** The bloom side plays this one, and not the built-in `P.bProg`. */ own: Own | null }
export type View = 'rings' | 'pad' | 'bloom';
export interface Desk { view: View; /** What was picked on the bloom side; voice -1: the whole stage. */ sel: { stage: number; voice: number } | null; /** All own progressions. The one that plays stands in `work`, which is the newer one. */ mine: Own[] }
export type St = State<Work, Desk>;

export const VIEWS: View[] = ['rings', 'pad', 'bloom'], KEYS = Object.keys(SCALES).filter(k => k !== 'chromatic'), PROGS = Object.keys(PROG), MAX = 12;
export const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const mod = (a: number, n: number) => ((a % n) + n) % n;
export const noteName = (n: number) => { n = Math.round(n); return NAMES[mod(n, 12)] + (Math.floor(n / 12) - 1); };

const settings = (): Settings => { const { scale: _, chord: _2, barTranspose: _3, ...p } = fresh(); return p as Settings; };
const first = settings();
/** The settings by name. */
export const SET = Object.keys(first) as (keyof Settings)[];
// the ends that the engine can live with; what is not here is a share from 0 to 1
const ENDS: Partial<Record<keyof Settings, [number, number]>> = { rings: [2, 12], maxDots: [1, 4], grid: [0, 16], drift: [-1, 1], centre: [42, 90], span: [1, 5], root: [0, 11], seed: [0, 1e6], loop: [2, 40], len: [.2, 6], wlen: [3, 24], dHits: [1, 32], dBpm: [40, 160], dLen: [.08, .8], chordLaps: [1, 8], glide: [0, 8], hCentre: [36, 78], hSpan: [1, 5], bProg: [0, B.PROGRESSIONS.length - 1], stageLaps: [1, 8], bGlide: [0, 8] };
const WHOLE = new Set(['rings', 'maxDots', 'grid', 'centre', 'span', 'root', 'seed', 'dHits', 'chordLaps', 'hCentre', 'hSpan', 'bProg', 'stageLaps', 'dSync', 'dOwn', 'unison', 'rOver', 'saw']);

/** The real app takes 16 seconds until Bloom opens. Here it is one of three views, so it starts with shorter stages; all else is as there. */
export const start = (): St => ({ work: { P: { ...settings(), stageLaps: 2, bGlide: .75 }, scale: C0.scale, prog: C0.prog, own: null }, desk: { view: 'rings', sel: null, mine: [] } });
const C0 = { scale: C.scaleKey, prog: C.progKey };

const pitches = (x: unknown): x is number[] => Array.isArray(x) && x.length === 8 && x.every(n => Number.isFinite(n) && n >= 0 && n <= 127);
function own(x: any): Own | null {
  if (!x || typeof x.name !== 'string' || !Number.isInteger(x.id) || !Array.isArray(x.stages) || !x.stages.length || x.stages.length > MAX || !x.stages.every(pitches) || !(Number.isFinite(x.start) || pitches(x.start))) return null;
  return { name: x.name.slice(0, 60), key: String(x.key ?? '').slice(0, 30), start: x.start, stages: x.stages, id: x.id };
}
/** Never throws: what cannot be read takes its start value. */
export function read(raw: unknown): St {
  const s = start(), r = (raw ?? {}) as any, w = r.work ?? {}, d = r.desk ?? {}, p = w.P ?? {}, P = s.work.P as Record<string, any>;
  for (const k of SET) {
    if (k === 'bars') { if (Array.isArray(p.bars) && p.bars.length === 8) P.bars = p.bars.map((b: unknown) => b ? 1 : 0); }
    else if (k === 'bOrder') { if (B.ORDERS.includes(p.bOrder)) P.bOrder = p.bOrder; }
    else if (Number.isFinite(p[k])) { const [a, b] = ENDS[k] ?? [0, 1], v = Math.max(a, Math.min(b, p[k])); P[k] = WHOLE.has(k) ? Math.round(v) : v; }
  }
  if (KEYS.includes(w.scale)) s.work.scale = w.scale; if (PROGS.includes(w.prog)) s.work.prog = w.prog; s.work.own = own(w.own);
  if (VIEWS.includes(d.view)) s.desk.view = d.view;
  const ids = new Set<number>(); s.desk.mine = (Array.isArray(d.mine) ? d.mine : []).map(own).filter((m: Own | null): m is Own => !!m && !ids.has(m.id) && !!ids.add(m.id));
  if (d.sel && Number.isInteger(d.sel.stage) && d.sel.stage >= 0 && d.sel.stage < progOf(s.work).stages.length) s.desk.sel = { stage: d.sel.stage, voice: Number.isInteger(d.sel.voice) && d.sel.voice >= 0 && d.sel.voice < 8 ? d.sel.voice : -1 };
  return s;
}

// ---- the progressions of the bloom side ----
export const progOf = (w: Work): Prog => w.own ?? B.PROGRESSIONS[w.P.bProg];
/** What was picked, where the progression of now has it. After an undo it can have fewer stages. */
export const picked = (s: St) => s.desk.sel && s.desk.sel.stage < progOf(s.work).stages.length ? s.desk.sel : null;
/** The own ones, the one that plays as it is now. */
export const mineOf = (s: St): Own[] => { const o = s.work.own, l = s.desk.mine; return !o ? l : l.some(m => m.id === o.id) ? l.map(m => m.id === o.id ? o : m) : [...l, o]; };
/** Another progression: the built-in ones first, then the own ones. */
export function choose(s: St, i: number): St {
  const mine = mineOf(s), n = B.PROGRESSIONS.length, o = i < n ? null : mine[i - n] ?? null;
  return { work: { ...s.work, own: o, P: o ? s.work.P : { ...s.work.P, bProg: i } }, desk: { ...s.desk, mine, sel: null } };
}
/** A built-in progression is never changed: a copy is made, and the copy plays. */
export function edit(s: St, f: (stages: number[][], sel: { stage: number; voice: number }) => { stage: number; voice: number } | void): St {
  const sel = picked(s); if (!sel) return s; const mine = mineOf(s), p = progOf(s.work), n = mine.filter(m => m.name === p.name || m.name.startsWith(`${p.name} `)).length;
  const o: Own = { start: p.start, key: p.key, stages: p.stages.map(q => [...q]), name: s.work.own ? p.name : n ? `${p.name} ${n + 1}` : p.name, id: s.work.own?.id ?? Math.max(0, ...mine.map(m => m.id)) + 1 };
  const to = f(o.stages, { ...sel }) ?? sel; if (JSON.stringify(o.stages) === JSON.stringify(p.stages)) return s;
  return { work: { ...s.work, own: o }, desk: { ...s.desk, sel: to, mine: mineOf({ ...s, work: { ...s.work, own: o }, desk: { ...s.desk, mine } }) } };
}

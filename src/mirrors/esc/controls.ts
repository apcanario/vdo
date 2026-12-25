// Every control of esc: what a person sees, and where it goes in the state. Pure; the sound follows the state by itself.
import { breath, CHOICES, LAYERS, MOODS, PALETTES } from '#esc';
import type { Control, Step, Steps } from '../../contract.ts';
import { FONT } from '../../strip/strip.js';
import { NAMED, noteName } from './picture.ts';
import { host, type S } from './sound.ts';
import { PADS, VIEWS, type Desk, type Work } from './types.ts';

type C = Control<S, null>;
/** The engine names the more of these first; in the suite more stands to the right. */
const less = <T>(l: readonly T[]): T[] => [...l].reverse();
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
/** One of a list that stands in a part of the state. */
function list<P extends 'work' | 'desk', K extends keyof S[P] & string>(part: P, key: K, name: string, rows: string[], values: readonly unknown[], word: (v: any) => string | Omit<Step, 'id'>, more: Partial<Steps<S, null>> = {}): C {
  const steps: Step[] = values.map(v => { const w = word(v); return { id: String(v), ...(typeof w === 'string' ? { name: w } : w) }; });
  return { id: key, name, rows, kind: 'steps', steps: () => steps, get: s => values.indexOf((s[part] as any)[key]), set: (s, i) => ({ ...s, [part]: { ...s[part], [key]: values[i] } }), ...more } as C;
}
const work = <K extends keyof Work & string>(k: K, name: string, rows: string[], v: readonly unknown[], word: (v: any) => string | Omit<Step, 'id'>, more?: Partial<Steps<S, null>>) => list('work', k, name, rows, v, word, more);
const desk = <K extends keyof Desk & string>(k: K, name: string, rows: string[], v: readonly unknown[], word: (v: any) => string | Omit<Step, 'id'>, more?: Partial<Steps<S, null>>) => list('desk', k, name, rows, v, word, more);
const hundred = (key: 'volume' | 'pace', name: string, row: string, home: number, hint?: (s: S) => string): C => ({ id: key, name, rows: [row], kind: 'range', min: 0, max: 100, home, get: s => s.work[key], set: (s, v) => ({ ...s, work: { ...s.work, [key]: v } }), hint });

const secs = (p: string) => breath.PATTERNS[p].phases.reduce((l, q) => { const at = l.at(-1); if (at && at[0] === q.kind) at[1] += q.sec; else l.push([q.kind, q.sec]); return l; }, [] as [string, number][]).map(([k, n]) => `${k} ${n}`).join(', ');
const field = (u: number) => Math.max(0, Math.min(8, Math.floor(u * 9))) - 1; let held = -2;

export const controls: C[] = [
  { ...desk('view', 'View', ['Listen, Play, Breathe'], VIEWS, v => v === 'play' ? 'Pad' : cap(v)), set: (s: S, i: number): S => ({ ...s, desk: { ...s.desk, view: VIEWS[i], ...(VIEWS[i] === 'play' ? { see: 0 } : {}) } }) } as C,
  work('mood', 'Mood', ['Mood'], Object.keys(MOODS), v => MOODS[v].name),
  work('breath', 'Breath', ['Four breaths'], breath.NEED_ORDER, v => ({ name: NAMED[v] }), { hint: s => { const n = breath.NEEDS[s.work.breath]; return `${cap(secs(n.pattern))} seconds. ${n.min} minutes${n.min > 5 ? ', then the sound fades' : ''}`; } }),
  { id: 'ring', name: 'The ring', rows: ['Stop and again'], kind: 'act', acts: s => [{ id: 'ring', name: s.desk.view === 'breathe' ? 'Stop, or again' : 'Open the ring' }], run: (_, hand) => { if (hand.s.desk.view !== 'breathe') hand.put(s => ({ ...s, desk: { ...s.desk, view: 'breathe' } })); else host.ring(hand.s, hand); hand.draw(); } },
  { id: 'sounds', name: 'Sounds', rows: ['Sounds, six'], kind: 'mix', steps: () => LAYERS.map(n => ({ id: n, name: cap(n) })), on: (s, i) => s.work.sounds.includes(LAYERS[i]), flip: (s, i) => ({ ...s, work: { ...s.work, sounds: LAYERS.filter((n, k) => s.work.sounds.includes(n) !== (k === i)) } }) },
  hundred('volume', 'Volume', 'Background', 70, () => 'The sounds round the pan, not the pan'),
  hundred('pace', 'Pace of change', 'Pace of change', 30, () => 'More: faster, and a new pattern sooner'),
  { id: 'next', name: 'Next pattern', rows: ['Next pattern'], kind: 'act', acts: () => [{ id: 'next', name: 'Next pattern' }], run: (_, hand) => { host.skip(); hand.say(host.playing() ? 'New notes with the next breath' : 'Press Play first'); } },
  work('colour', 'Colour', ['Colour'], CHOICES.colour, v => v === 'mood' ? { name: 'As the mood', short: 'Mood' } : PALETTES[v].name),
  work('scene', 'Scene', ['Scene'], CHOICES.scene, v => v === 'mood' ? { name: 'As the mood', short: 'Mood' } : cap(v)),
  desk('stop', 'Timer', ['Stop after'], CHOICES.end, v => v ? { name: `${v} min`, short: String(v) } : 'Off'),
  desk('starts', 'Play starts', ['Play starts'], CHOICES.start, v => ({ sound: 'Sound', breathe: '+ Breathe', see: '+ Full' })[v as string]!),
  desk('pad', 'Pad', ['Pad: tap, slide'], PADS, v => v === 'circle' ? 'Tap' : 'Slide', { hint: () => 'Slide: nine bands, in the view Pad' }),
  desk('haptics', 'Haptics', ['Haptics'], CHOICES.haptics, cap),
  desk('motion', 'Motion', ['Motion'], less(CHOICES.motion), cap),
  desk('autohide', 'Auto-hide in Full', ['Auto-hide in See'], less(CHOICES.autohide), v => v ? 'On, 5 s' : 'Off'),
  { id: 'fields', name: 'Fields', rows: ['The pan, nine fields'], kind: 'surface',
    down: (u, _, hand) => { held = field(u); void host.touch(held, 0.75); hand.draw(); }, move: (u, _, hand) => { const n = field(u); if (n !== held) { held = n; void host.touch(n, 0.75); hand.draw(); } }, up: () => { held = -2; host.lift(); },
    draw({ g, w, h, upright, ink, s }) {
      const L = (upright ? h : w) / 9; g.font = `400 ${upright ? 22 : Math.min(19, L * 0.48)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 9; i++) { const n = i - 1, a = upright ? h - (i + 1) * L : i * L, on = n === held; g.fillStyle = on ? ink.mark : n < 0 ? ink.shut : ink.plane; if (upright) g.fillRect(0, a + 1, w, L - 2); else g.fillRect(a + 1, 0, L - 2, h); g.fillStyle = on ? ink.plane : ink.mark; g.fillText(noteName(s.work.mood, n), upright ? w / 2 : a + L / 2, upright ? a + L / 2 : h / 2); }
    } },
];

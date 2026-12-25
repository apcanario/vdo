// A toy for the tests: an app that sounds, draws in the page, has views and is played with a finger. It uses the parts of the contract that a
// poster does not need, so the wrapper is tested for them with no engine.
import { mirror, type Door } from '../../src/contract.ts';
type Work = { rings: number; tone: number; key: number; dots: boolean[]; text: string }; type Desk = { view: number; alone?: boolean };
const log: string[] = ((globalThis as any).toyLog = []); (globalThis as any).toyEnd = () => { on = false; }; let on = false, finger: [number, number] | null = null;
const toy = mirror<Work, Desk, { rings: number }>({
  id: 'toy', name: 'toy', does: 'A test', engine: 'toy', start: () => ({ work: { rings: 3, tone: 50, key: 0, dots: [true, false, false, true], text: 'Rivers' }, desk: { view: 0 } }), read: r => { const s = toy.start(), q = r as any; return { work: { ...s.work, ...(q?.work?.dots ? q.work : {}) }, desk: { view: q?.desk?.view === 1 ? 1 : 0 } }; },
  controls: [
    { id: 'view', name: 'View', rows: [], kind: 'steps', steps: () => [{ id: 'rings', name: 'Rings' }, { id: 'pad', name: 'Pad' }], get: s => s.desk.view, set: (s, view) => ({ ...s, desk: { view } }) },
    { id: 'rings', name: 'Rings', rows: [], kind: 'range', min: 2, max: 12, home: 3, get: s => s.work.rings, set: (s, rings) => ({ ...s, work: { ...s.work, rings } }) },
    { id: 'tone', name: 'Tone', rows: [], kind: 'range', min: 0, max: 100, home: 50, get: s => s.work.tone, set: (s, tone) => ({ ...s, work: { ...s.work, tone } }) },
    { id: 'dots', name: 'Points', rows: [], kind: 'mix', steps: s => s.work.dots.map((_, i) => ({ id: String(i), name: String(i + 1) })), on: (s, i) => s.work.dots[i], flip: (s, i) => ({ ...s, work: { ...s.work, dots: s.work.dots.map((d, k) => k === i ? !d : d) } }) },
    { id: 'notes', name: 'Notes', rows: [], kind: 'surface', down: (u, c) => { finger = [c, u]; log.push(`down ${u.toFixed(2)} ${c.toFixed(2)}`); }, move: (u, c) => { finger = [c, u]; log.push(`move ${u.toFixed(2)} ${c.toFixed(2)}`); }, up: () => { finger = null; log.push('up'); }, draw: ({ g, w, h }) => { for (let i = 0; i < 7; i++) g.fillRect(0, h * i / 7, w * .3, 2); } },
    { id: 'words', name: 'Text', rows: [], kind: 'text', get: s => s.work.text, set: (s, text) => ({ ...s, work: { ...s.work, text } }) },
  ],
  strip: (s, upright) => s.desk.view ? ['view', ...(upright ? ['notes'] : []), 'tone'] : ['view', ...(upright ? ['dots'] : []), 'rings', 'tone'], first: 'rings', views: 'view', menu: ['words'],
  sections: [{ name: 'Melody', tabs: [{ name: 'Pattern', controls: ['rings', 'dots'] }, { name: 'Play', controls: ['notes'] }] }, { name: 'Sound', tabs: [{ name: 'Tone', controls: ['tone'] }] }],
  second: { name: 'Dice', run: s => ({ ...s, work: { ...s.work, rings: s.work.rings === 12 ? 2 : s.work.rings + 1 } }) }, keep: { name: 'Kept' }, undo: true,
  sound: { playing: () => on, play: () => { on = true; log.push('play'); }, stop: () => { on = false; log.push('stop'); }, follow: s => { log.push(`follow ${s.work.rings} ${s.work.tone}`); }, leave: () => { on = false; log.push('leave'); } },
  work: { at: 'page', name: 'Rings', shape: () => null, words: s => `${s.work.rings} rings`, small: ['notes', 'dots'], full: s => !!s.desk.alone,
    draw: ({ g, w, h, s, t }) => { g.lineWidth = 4; for (let i = 1; i <= s.work.rings; i++) { g.strokeStyle = `hsl(${i * 40 + t * 90} 80% 60%)`; g.beginPath(); g.arc(w / 2, h / 2, Math.min(w, h) * .45 * i / s.work.rings, 0, 7); g.stroke(); } if (finger) { g.fillStyle = '#fff'; g.beginPath(); g.arc(finger[0] * w, (1 - finger[1]) * h, 20, 0, 7); g.fill(); } return { rings: s.work.rings }; },
    tap: (x, y, hand) => { hand.put(s => ({ ...s, work: { ...s.work, key: s.work.key + 1 } })); log.push(`tap ${x.toFixed(2)} ${y.toFixed(2)}`); },
    touch: { on: s => s.desk.view === 1, down: (id, x, y) => { log.push(`finger ${x.toFixed(2)} ${y.toFixed(2)}`); }, move: () => {}, up: () => { log.push('lift'); } } },
});
const other = { ...toy, id: 'other', name: 'other', takes: undefined, sound: undefined, main: { name: 'Next', run: toy.second && typeof toy.second === 'object' ? toy.second.run as any : undefined }, second: undefined };
export const MIRRORS = [toy, other]; export const DOORS: Door[] = []; export const ORDER = ['toy', 'other'];

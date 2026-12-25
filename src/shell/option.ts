// A control of a mirror as an option of the strip.
import type { Control, Mix, Range, Step, Steps } from '../contract.ts';
import { FONT, NUM, STEP, clamp, type Option } from '../strip/strip.js';
import { W } from '../words.ts';
import type { Run } from './run.ts';

// made when it is asked for: this file is loaded in the worker too, where no document is
let pen: CanvasRenderingContext2D | null = null;
/** The width of a step that has words: the widest one and a gap, so that all have one size. Upright the words stand over each other. */
export function room(list: string[], upright: boolean): number { if (upright) return 78; const g = pen ??= document.createElement('canvas').getContext('2d')!; g.font = `400 28px ${FONT}`; const w = (t: string) => g.measureText(t).width, one = (t: string) => { const l = t.split(' '); let b = w(t); for (let i = 1; i < l.length; i++) b = Math.min(b, Math.max(w(l.slice(0, i).join(' ')), w(l.slice(i).join(' ')))); return b; }; return Math.round(clamp(Math.max(0, ...list.map(one)) + 30, 78, 160)); }

/** `upright`: for a strip that stands. */
export function optionOf(run: Run, c: Control, upright = false): Option {
  const base = { k: c.id, get name() { return run.name(c); }, lock: c.lock };
  if (c.kind === 'range') {
    const r = c as Range<any, any>, ends = () => r.ends?.(run.s, run.n) ?? [r.min, r.max], [a, b] = ends(), few = r.ruler?.steps ?? b - a <= 16, say = (v: number) => r.say?.(v, run.s, run.n) ?? String(v), every = r.ruler?.every ?? (few ? 1 : b - a > 100 ? 20 : 10), words = few ? Array.from({ length: b - a + 1 }, (_, i) => say(a + i)) : [], fig = words.every(t => t.length < 4);
    return { ...(few ? STEP : NUM), ...base, unit: r.ruler?.unit ?? (few ? (fig ? 78 : room(words, upright)) : 8), every, fig, min: a, max: b, home: r.home, ...(!few && every !== 10 ? { tk: (n: number) => n % every === 0 ? 2 : n % (every / 2) === 0 ? 1 : 0 } : {}), range: () => { const [lo, hi] = ends(); return { lo, hi }; }, get: () => clamp(r.get(run.s, run.n), ...ends()), set: v => run.put(s => r.set(s, v, run.n)), say,
      ...(r.ahead ? { seen: (v: number) => void run.ahead(r.set(run.s, v, run.n)) } : {}) } as Option;
  }
  if (c.kind === 'steps') {
    const t = c as Steps<any, any>, list = (): Step[] => t.steps(run.s, run.n), name = (v: number) => list()[v]?.short ?? list()[v]?.name ?? '', names = list().map(x => x.short ?? x.name), fig = names.every(x => x.length < 3);
    return { ...STEP, ...base, unit: fig ? 78 : room(names, upright), fig, min: 0, get max() { return Math.max(0, list().length - 1); }, get: () => Math.max(0, t.get(run.s, run.n)), set: v => { const q = list()[v]; if (q && !q.off) run.put(s => t.set(s, v, run.n)); }, say: name,
      ...(t.ahead ? { seen: (v: number) => { if (v !== t.get(run.s, run.n)) run.ahead(t.set(run.s, v, run.n)); } } : {}) } as Option;
  }
  if (c.kind === 'switch') { const names = c.words ?? [W.on, W.off]; return { ...STEP, ...base, unit: room([...names], upright), min: 0, max: 1, get: () => +c.get(run.s, run.n), set: v => run.put(s => c.set(s, !!v, run.n)), say: v => names[v ? 0 : 1] } as Option; }
  if (c.kind === 'mix') {
    let at = 0; const m = c as Mix<any, any>, list = () => m.steps(run.s, run.n), word = (v: number) => list()[v]?.name ?? '';
    return { ...STEP, ...base, unit: list().every(x => x.name.length < 3) ? 78 : 112, min: 0, get max() { return Math.max(0, list().length - 1); }, get: () => Math.min(at, Math.max(0, list().length - 1)), set: v => { at = v; }, toggle: v => run.put(s => m.flip(s, v, run.n)), say: v => `${word(v)} ${(m.on(run.s, v, run.n) ? W.on : W.off).toLowerCase()}`, block: v => [word(v), m.on(run.s, v, run.n)] } as Option;
  }
  if (c.kind === 'surface') return { ...STEP, ...base, min: 0, max: 0, unit: 1, sub: 1, every: 1, tk: () => 0, get: () => 0, set() {}, pad: {
    down: (u, q) => { const v = upright; c.down(v ? 1 - u : u, v ? q : 1 - q, run.hand); }, move: (u, q) => { const v = upright; c.move(v ? 1 - u : u, v ? q : 1 - q, run.hand); }, up: () => c.up(run.hand),
    draw: (g, strip, off) => { g.save(); const w = strip.V ? strip.R : strip.L, h = strip.V ? strip.L : strip.R; g.translate(strip.V ? (strip.o.left ? 0 : strip.W - strip.R) : off, strip.V ? off : strip.O); c.draw({ g, w, h, upright: strip.V, ink: strip.col, s: run.s, n: run.n }); g.restore(); } } } as Option;
  throw new Error(`${c.id}: ${c.kind} cannot stand on the strip`);
}

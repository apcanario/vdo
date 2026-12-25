// The setting of fnt as plain data: what a person sees of it, how it is read back, its name in a file, and Shuffle.
import { ALL, ends, FAMILIES, FORMS, gOf, inside, inside9, shown, START, STOPS, TESTS, type Deco, type Form, type Setting, type SliderKey } from '#fnt';
import type { St } from './types.ts';
import { SHEETS } from './types.ts';

/** The number that a person sees, and back. The place of the start gives the start itself, though it lies between two whole numbers. */
export const seen = (k: SliderKey, s: Setting) => Math.round(shown(k, s[k]));
export const within = (k: SliderKey, x: number) => x === Math.round(shown(k, START[k])) ? START[k] : Math.round(inside(k, x));
export const same = (a: Setting, b: Setting) => ALL.every(([k]) => a[k] === b[k]) && a.a === b.a && gOf(a) === gOf(b) && JSON.stringify(a.deco ?? null) === JSON.stringify(b.deco ?? null);
/** The forms of a setting; no form and no mix is none at all, as the engine has it. */
export const withDeco = (s: Setting, d: Deco): Setting => { const { deco: _, ...rest } = s; return Object.keys(d.forms).length || d.two ? { ...rest, deco: d } : rest; };
export const decoOf = (s: Setting): Deco => s.deco ?? { forms: {}, two: false };

export function readSetting(raw: unknown): Setting {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, s: Setting = { ...START };
  for (const [k] of ALL) { const v = r[k], [a, b] = ends(k), step = STOPS[k] ? 100 / (STOPS[k].length - 1) : 1; if (typeof v === 'number' && Number.isFinite(v)) s[k] = Math.max(a, Math.min(b, Math.round(v / step) * step)); }
  s.a = r.a === 100 ? 100 : 0; s.g = r.g === 0 || r.g === 100 ? r.g : null;
  const d = r.deco as Partial<Deco> | undefined; if (!d || typeof d !== 'object') return s;
  return withDeco(s, { forms: Object.fromEntries(Object.entries(d.forms ?? {}).filter(([c, f]) => Object.hasOwn(FORMS, c) && FORMS[c].includes(f))), two: d.two === true });
}

/** The name in a saved file. It is the one that the real app gives, so the bytes are the same: which setting, and a code of its numbers. */
export function family(all: Setting): string {
  const i = TESTS.findIndex(t => same(t, all)), one = i < 0 ? all : TESTS[i], { deco, ...s } = one;
  const code = ([...Object.values({ ...s, g: gOf(s) }), ...[...(deco ? JSON.stringify(deco) : '')].map(c => c.charCodeAt(0))].reduce((h, v) => Math.imul(h, 31) + v | 0, 7) >>> 0).toString(36).slice(-3).toUpperCase();
  return `Letter ${i < 0 ? 'Mine 1' : `Test ${i + 1}`} ${code}`;
}

// ---- Shuffle ----
const R = Math.random, some = (a: number, b: number) => Math.round(a + (b - a) * R()), one = <T>(l: readonly T[]): T => l[Math.floor(R() * l.length)], often = (p: number) => R() < p;
/** A typeface of one of four kinds. Each is tried until it lies where the engine promises that every letter is right. */
function letters(text: string): Setting {
  const kind = one(['sans', 'sans', 'serif', 'serif', 'cut', 'show']), caps = FAMILIES.filter(f => [...f.of].some(c => text.includes(c)));
  for (let i = 0; i < 24; i++) {
    const s: Setting = { ...START, weight: often(.3) ? some(4, 20) : some(28, 92), width: some(8, 92), contrast: some(0, 30), shape: some(0, 100), ap: some(20, 90), xh: some(20, 85), asc: some(25, 75), capw: some(20, 90), cut: one([0, 50, 50, 100]), a: often(.35) ? 100 : 0, g: one([null, null, 0, 100]), corners: often(.25) ? some(30, 100) : 0, point: often(.2) ? 100 : 0 };
    if (kind === 'serif') Object.assign(s, { serifs: some(18, 70), thick: some(0, 90), curve: one([0, 0, 40, 90]), contrast: some(5, 90), print: often(.2) ? some(20, 70) : 0, a: 0 });
    if (kind === 'cut') Object.assign(s, { bends: one([25, 50, 75, 100]), weight: some(30, 95) });
    if (kind === 'show' && caps.length) { const f = one(caps), form: Form = f.form; s.weight = some(30, 90); s.deco = { forms: Object.fromEntries([...f.of].map(c => [c, form])), two: false }; }
    if (inside9(s)) return s;
  }
  return one(TESTS);
}
export function shuffle(st: St): St {
  const { work: w } = st, sheets = SHEETS.map((_, i) => i).filter(i => i !== w.sheet && i < 6);
  return { work: { ...w, s: letters(`${w.text} ${w.title}`), sheet: one(sheets), marks: [] }, desk: { ...st.desk, was: {} } };
}

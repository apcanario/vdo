// What stays on the phone: the choices of the wrapper, and for each app its state and what was kept. A phone that refuses the storage loses
// only that: nothing here throws.
import { LOOK } from '../look.ts';

/** A font that one app has from another: when the work there has changed (`of`, a sum of it), the font is made again. */
export interface Tie { from: string; of: string }
export interface Prefs { app: string | null; theme: 'dark' | 'light'; left: boolean; ties: Record<string, Tie> }
/** The same names in every home of vdo; a theme with its own key reads those of `from` until it has some. */
const KEY = LOOK.key, FROM = LOOK.from, read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } }, write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* no room, or refused */ } };
const wait = new Map<string, () => unknown>(); let clock = 0;
export const store = {
  prefs(p?: Prefs): Prefs { if (p) { write(KEY, p); return p; } const r = (read(KEY) ?? (FROM && read(FROM)) ?? {}) as Partial<Prefs>; return { app: typeof r.app === 'string' ? r.app : null, theme: r.theme === 'light' ? 'light' : 'dark', left: r.left === true, ties: Object.fromEntries(Object.entries(r.ties ?? {}).filter(([, t]) => typeof t?.from === 'string' && typeof t.of === 'string')) }; },
  read: (app: string): unknown => read(`${KEY}.${app}`) ?? (FROM ? read(`${FROM}.${app}`) : undefined) ?? undefined,
  /** Written a moment later: many changes are one writing. */
  app(app: string, what: () => unknown) { wait.set(app, what); if (!clock) clock = window.setTimeout(() => store.now(), 400); },
  now() { clearTimeout(clock); clock = 0; for (const [a, f] of wait) write(`${KEY}.${a}`, f()); wait.clear(); },
};

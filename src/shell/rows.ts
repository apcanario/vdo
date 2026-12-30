// The second frame: the same app in named places, for a theme that says `layout: 'rows'` (src/look.ts). It takes the place of `frame` in src/strip/strip.js and answers the same calls.
// From the top: `bar`, `picture`, `own` (the row of the app), `line` (the finer choice), `tiles` (what the group holds), `groups`, `foot` with `second` and `main`.
// The rows of the controls are those of the panel (panel.ts), so there is one markup for both frames. Where each place stands on the screen: rows.css, and the sheet of the theme.
import type { Mode, Frame, FrameAct, Strip } from '../strip/strip.js';
import { COLOURS } from '../strip/strip.js';
import { LOOK, type Group } from '../look.ts';
import { el } from './panel.ts';

export interface RowsApp {
  work: HTMLElement; first: string; groups: Group[]; words: { groups: string; own: string; finer: string };
  /** A key by its name, as it is now; null: the app has none. */ act(key: string): FrameAct | null;
  /** The name of a control that is there now, else null. */ name(id: string): string | null;
  /** Puts the rows of these controls into these boxes, in place of the ones before. */ fill(parts: { box: HTMLElement; list: string[] }[]): void;
}
/** px: as wide as this, all controls of a group are open at once. */ const WIDE = 900, HIGH = 481;
export const place = (name: string, ...inside: Node[]) => { const d = el('div'); d.dataset.slot = name; d.append(...inside); return d; };
/** A key: its word, or what the theme says for it. It changes in place, so a finger and the focus stay on it. */
export function face(b: HTMLElement, key: string, word: string, on = false) { const sig = `${word} ${on}`; if (b.dataset.sig === sig) return; b.dataset.sig = sig; const html = LOOK.face(key, word, on); if (html === null) { b.textContent = word; b.removeAttribute('aria-label'); } else { b.innerHTML = html; b.setAttribute('aria-label', word); } }
/** One of a row of names. */
export function names(label: string, list: [id: string, name: string][], on: string, pick: (id: string) => void) {
  const g = el('div', 'names'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); g.dataset.lane = '';
  for (const [id, name] of list) { const b = el('button', '', name); b.dataset.name = id; b.setAttribute('aria-pressed', String(id === on)); b.addEventListener('click', () => pick(id)); g.append(b); } return g;
}

/** A row that was made again stands where the one before stood (`left`), and the chosen one is in sight. */
export function sight(row: HTMLElement, left = 0) { row.scrollLeft = left; const on = row.querySelector('[aria-pressed=true], [aria-checked=true]'); if (!on || row.scrollWidth <= row.clientWidth) return; const a = on.getBoundingClientRect(), b = row.getBoundingClientRect(); if (a.left < b.left) row.scrollLeft += a.left - b.left; else if (a.right > b.right) row.scrollLeft += a.right - b.right; }
const LANES = '.names, .chips';

export function rows(root: HTMLElement, app: RowsApp): Frame {
  root.classList.add('places'); root.replaceChildren(); const keys = new Map<string, HTMLButtonElement>(), picked = new Map<string, string>(); let at = app.groups[0], drawn = '', group = '', wide = false;
  const key = (k: string) => { const b = el('button', k === 'main' ? 'main' : ''); b.dataset.name = k; b.addEventListener('click', () => { app.act(k)?.act(); paint(); }); keys.set(k, b); return b; };
  const fixed = (n: string) => { const s = el('span'); s.dataset.slot = n; s.innerHTML = LOOK.slots[n] ?? ''; s.hidden = !LOOK.slots[n]; return s; };
  const bar = place('bar', fixed('bar-start'), ...LOOK.places.bar.map(k => k === 'name' ? el('strong', 'sf-name', app.act(k)?.name) : key(k)), fixed('bar-end')), picture = place('picture', app.work), own = place('own', ...LOOK.places.own.map(key)), line = place('line'), tiles = place('tiles'), groups = place('groups'), second = key(LOOK.places.second), main = key('main'), foot = place('foot', second, main);
  second.dataset.slot = 'second'; main.dataset.slot = 'main'; own.setAttribute('role', 'group'); own.setAttribute('aria-label', app.words.own); root.append(bar, picture, own, line, tiles, groups, foot);
  /** Only what has another word or state is written. */
  function paint() { for (const [k, b] of keys) { const a = app.act(k); b.hidden = !a; if (!a) continue; face(b, k, a.name, !!a.on); if (b.disabled !== !!a.off) b.disabled = !!a.off; if (k !== 'main' && a.on !== undefined && b.getAttribute('aria-pressed') !== String(a.on)) b.setAttribute('aria-pressed', String(a.on)); else if (k === 'main') b.toggleAttribute('data-on', !!a.on); } }
  const here = () => at.controls.map(id => [id, app.name(id)] as const).filter((x): x is [string, string] => x[1] !== null);
  /** The rows are made again when the group, or the controls that it has now, are other ones. */
  function draw(force = false) {
    const l = here(), sig = JSON.stringify([at.name, wide, wide || at.lead ? 0 : picked.get(at.name), l]); if (sig === drawn && !force) return; drawn = sig;
    const all = [groups, tiles, line], was = document.activeElement as HTMLElement | null, back = all.find(p => p.contains(was)), name = was?.dataset.name, at_ = was?.dataset.at, of = was?.closest<HTMLElement>('[data-control]')?.dataset.control, lefts = all.map(p => p.querySelector(LANES)?.scrollLeft ?? 0), same = group === at.name; group = at.name;
    groups.replaceChildren(names(app.words.groups, app.groups.map(g => [g.name, g.name]), at.name, n => { at = app.groups.find(g => g.name === n)!; draw(); }));
    const a = el('div', 'fill'), b = el('div', 'fill'), ids = l.map(x => x[0]); line.replaceChildren(); tiles.replaceChildren();
    if (wide || l.length < 2) { tiles.append(a); app.fill([{ box: a, list: wide ? at.controls : ids }]); }
    else if (at.lead) { tiles.append(a); line.append(b); app.fill([{ box: a, list: ids.slice(0, 1) }, { box: b, list: at.controls.slice(1) }]); }
    else { const now = ids.find(id => id === picked.get(at.name)) ?? ids[0]; tiles.append(names(app.words.finer, l, now, id => { picked.set(at.name, id); draw(); })); line.append(b); app.fill([{ box: b, list: [now] }]); }
    if (back) (name ? [...back.querySelectorAll<HTMLElement>('[data-name]')].find(e => e.dataset.name === name) : all.flatMap(p => [...p.querySelectorAll<HTMLElement>('[data-at]')]).find(e => e.dataset.at === at_ && e.closest<HTMLElement>('[data-control]')?.dataset.control === of))?.focus({ preventScroll: true });
    all.forEach((p, i) => p.querySelectorAll<HTMLElement>(LANES).forEach((r, k) => sight(r, !k && (same || p === groups) ? lefts[i] : 0))); LOOK.drawn(root);
  }
  const go = (id: string) => { const g = app.groups.find(g => g.controls.includes(id)); if (!g) return; at = g; picked.set(g.name, id); draw(); };
  const ro = new ResizeObserver(() => { const w = root.clientWidth >= WIDE && root.clientHeight >= HIGH; if (w === wide) return; wide = w; root.toggleAttribute('data-wide', w); draw(); });
  wide = root.clientWidth >= WIDE && root.clientHeight >= HIGH; root.toggleAttribute('data-wide', wide); go(app.first); draw(); paint(); ro.observe(root);
  // nothing here is a strip: what the wrapper asks of one has a still answer
  const none = () => {}, strip = { V: true, busy: false, words: [], word: { k: app.first, name: '' }, locked: new Set<string>(), col: COLOURS.dark, kick: none, aria: none, paint: none, follow: none, size: none, end: none, letGo: none, destroy: none } as unknown as Strip;
  return { strip, mode: 'advanced' as Mode, chosen: app.first, setMode: none, open: none, close: none, setSide: none, setTheme: none, refresh() { draw(); paint(); }, options(k) { if (k) go(k); }, destroy() { ro.disconnect(); root.replaceChildren(); },
    /** How much of a file is made, 0 to 1; null: nothing is made. */ made(part) { root.toggleAttribute('data-making', part !== null); root.style.setProperty('--made', String(part ?? 0)); } };
}

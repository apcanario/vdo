// The panels of Advanced: a row for each control. A row changes in place, so a finger on a slider is never thrown off; it is made again
// only when the control itself is another one (other steps, other ends).
import type { Control, Group } from '../contract.ts';
import { Strip } from '../strip/strip.js';
import { LOOK } from '../look.ts';
import { W } from '../words.ts';
import { optionOf } from './option.ts';
import type { Run } from './run.ts';

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (tag === 'button') (e as unknown as HTMLButtonElement).type = 'button'; return e; };
interface Row { sig: string; box: HTMLElement; sync(): void; end?(): void }
export interface Panel { sync(): void; paint(): void; destroy(): void }
let ids = 0;
/** As many steps as this stand as buttons; more stand on a strip. */
const BUTTONS = 9;

export function panel(run: Run, box: HTMLElement, list: string[]): Panel {
  const rows = new Map<string, Row>(), strips = new Set<Strip>(); let gone = false;
  const said = (c: Control) => typeof c.why === 'function' ? c.why(run.s, run.n) : c.why;
  const flat = (cs: Control[]): Control[] => cs.flatMap(c => c.kind === 'group' ? (run.there(c) ? flat((c as Group<any, any>).of(run.s, run.n)) : []) : [c]);
  // what the thing of now does not have stands closed at the end: nothing is lost, and nothing is in the way
  const rest = el('details', 'rest'), sum = el('summary'); rest.append(sum); rest.addEventListener('toggle', () => { if (rest.open && !gone) rest.scrollIntoView({ block: 'nearest' }); });
  function sync() {
    if (gone) return;
    const all = flat(list.map(id => run.control(id)).filter(c => !!c)), here = all.filter(c => run.there(c)), not = all.filter(c => !run.there(c) && said(c)), keep = new Set([...here, ...not].map(c => c.id));
    for (const [id, r] of rows) if (!keep.has(id)) { r.end?.(); r.box.remove(); rows.delete(id); }
    const lay = (cs: Control[], into: HTMLElement, first: Element | null) => { let before = first; for (const c of cs) {
      const sig = signature(run, c); let r = rows.get(c.id);
      if (r?.sig !== sig) { const n = make(c, sig), inside = r?.box.contains(document.activeElement), at = (document.activeElement as HTMLElement | null)?.dataset.at; if (r) { r.end?.(); r.box.replaceWith(n.box); } rows.set(c.id, r = n); if (inside) [...n.box.querySelectorAll<HTMLElement>('[data-at]')].find(e => e.dataset.at === at)?.focus({ preventScroll: true }); }
      const want: Element | null = before ? before.nextElementSibling : into.firstElementChild; if (want !== r.box) into.insertBefore(r.box, want); before = r.box; r.sync();
    } };
    lay(here, box, null); lay(not, rest, sum); let told = ''; for (const c of not) { const q = rows.get(c.id)?.box.querySelector<HTMLElement>('.why'); if (!q) continue; q.hidden = q.textContent === told; told = q.textContent ?? ''; } if (not.length) { /* one alone says itself why */ const t = (not.length === 1 && said(not[0])) || W.notNow(not.length); if (sum.textContent !== t) sum.textContent = t; if (box.lastElementChild !== rest) box.append(rest); } else rest.remove();
    // an empty panel says at once why
    if (!here.length && not.length && !box.querySelector(':scope > .none')) rest.open = true;
    let no = box.querySelector(':scope > .none'); if (!here.length && !no) { no = el('p', 'none', W.nothing); box.prepend(no); } else if (here.length) no?.remove();
  }
  function make(c: Control, sig: string): Row {
    const row = el('div', `ctl ctl-${c.kind}`), id = `c${++ids}`, name = run.name(c), off = !run.there(c); row.dataset.control = c.id;
    const label = el('span', 'l', name); label.id = id; row.append(label);
    if (off) { row.classList.add('off'); row.append(el('span', 'why', said(c))); return { sig, box: row, sync() {} }; }
    // buttons have Auto among them; a slider and a strip have it beside them
    const few = c.kind === 'steps' && buttons(run, c), hint = el('small', 'hint'), auto = c.free && c.held && !few ? el('button', 'auto', W.auto) : null, more: (() => void)[] = []; let end: (() => void) | undefined;
    if (auto) { auto.dataset.at = 'auto'; auto.setAttribute('aria-label', `${name}: ${W.auto}`); auto.addEventListener('click', () => run.put(s => c.free!(s, run.n))); more.push(() => { auto.classList.toggle('held', c.held!(run.s, run.n)); }); }
    if (c.kind === 'range') {
      const i = el('input'), out = el('output'); i.type = 'range'; i.dataset.at = 'main'; [i.min, i.max] = (c.ends?.(run.s, run.n) ?? [c.min, c.max]).map(String); i.setAttribute('aria-labelledby', id);
      i.addEventListener('pointerdown', () => run.begin()); i.addEventListener('input', () => { run.begin(); run.put(s => c.set(s, i.valueAsNumber, run.n)); show(); }); for (const e of ['change', 'pointercancel']) i.addEventListener(e, () => run.end()); i.addEventListener('pointerup', () => setTimeout(() => run.end()));
      const show = () => { const v = c.get(run.s, run.n), t = c.say?.(v, run.s, run.n) ?? String(v); if (i.valueAsNumber !== v) i.value = String(v); out.textContent = t; i.setAttribute('aria-valuetext', t); i.style.setProperty('--at', `${(v - +i.min) / (+i.max - +i.min || 1) * 100}%`); }; more.push(show); row.append(i, out);
    } else if (c.kind === 'steps' && !buttons(run, c)) {
      row.classList.add('ctl-strip');
      const s = new Strip({ before: () => run.begin(), after: () => run.end() }), o = optionOf(run, c); strips.add(s); s.set([o], c.id); row.append(s.box); label.classList.add('sr'); end = () => { strips.delete(s); s.destroy(); }; more.push(() => { s.kick(); s.aria(); });
      s.line.inert = true;
    } else if (c.kind === 'steps' || c.kind === 'mix') {
      const steps = c.steps(run.s, run.n), g = el('div', c.kind === 'mix' && steps.length === 8 && steps.every(q => q.name.length < 3) ? 'chips cells' : 'chips'); g.setAttribute('role', c.kind === 'steps' ? 'radiogroup' : 'group'); g.setAttribute('aria-labelledby', id);
      const bs = steps.map((q, i) => { const b = el('button', '', q.name); b.dataset.at = String(i); b.disabled = !!q.off; if (q.colours) { b.textContent = ''; b.setAttribute('aria-label', q.name); for (const h of q.colours) { const d = el('i', 'dot'); d.style.background = h; b.append(d); } }
        b.addEventListener('click', () => run.put(s => c.kind === 'steps' ? c.set(s, i, run.n) : c.flip(s, i, run.n))); g.append(b); return b; });
      const free = few && c.kind === 'steps' && c.free && c.held ? el('button', '', W.auto) : null; if (free) { free.dataset.at = 'auto'; free.addEventListener('click', () => run.put(s => c.free!(s, run.n))); g.prepend(free); }
      if (c.kind === 'steps') { g.addEventListener('keydown', e => { const on = [...(free ? [free] : []), ...bs.filter(b => !b.disabled)], i = on.indexOf(document.activeElement as HTMLButtonElement), to = ({ ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: on.length - 1 } as Record<string, number>)[e.key]; if (to === undefined || i < 0) return; e.preventDefault(); const b = on[(to + on.length) % on.length]; b.focus(); b.click(); });
        more.push(() => { const now = c.get(run.s, run.n), loose = !!free && !c.held!(run.s, run.n), at = loose ? -1 : now, all = [...(free ? [free] : []), ...bs], stop = loose ? free! : (at >= 0 && !bs[at]?.disabled && bs[at]) || all.find(b => !b.disabled);
          bs.forEach((b, i) => { b.classList.toggle('drawn', loose && i === now); b.setAttribute('aria-checked', String(i === at)); }); free?.setAttribute('aria-checked', String(loose)); for (const b of all) { b.setAttribute('role', 'radio'); b.tabIndex = b === stop ? 0 : -1; } }); }
      else more.push(() => bs.forEach((b, i) => b.setAttribute('aria-pressed', String(c.on(run.s, i, run.n)))));
      row.append(g);
    } else if (c.kind === 'switch') {
      const b = el('button', 'switch'), t = c.words ?? [W.on, W.off]; b.setAttribute('role', 'switch'); b.setAttribute('aria-labelledby', id); b.dataset.at = 'main'; const say = el('span'), knob = el('i'); b.append(knob, say); b.addEventListener('click', () => run.put(s => c.set(s, !c.get(s, run.n), run.n))); more.push(() => { const on = c.get(run.s, run.n); b.setAttribute('aria-checked', String(on)); say.textContent = t[on ? 0 : 1]; }); row.append(b);
    } else if (c.kind === 'text') {
      const i = c.long ? el('textarea') : el('input'); i.dataset.at = 'main'; i.setAttribute('aria-labelledby', id); i.spellcheck = false; i.addEventListener('input', () => { run.put(s => c.set(s, i.value, run.n), `text ${c.id}`); }); more.push(() => { const v = c.get(run.s, run.n); if (document.activeElement !== i && i.value !== v) i.value = v; }); row.append(i);
    } else if (c.kind === 'colour') {
      const i = el('input', 'colour'); i.type = 'color'; i.dataset.at = 'main'; i.setAttribute('aria-labelledby', id); i.addEventListener('input', () => { run.put(s => c.set(s, i.value, run.n), `colour ${c.id}`); }); more.push(() => { const v = c.get(run.s, run.n); if (i.value !== v) i.value = v; }); row.append(i);
    } else if (c.kind === 'act') {
      const g = el('div', 'chips acts'); for (const a of c.acts(run.s, run.n)) { const b = el('button', '', a.name); b.dataset.at = a.id; b.disabled = !!a.off; b.addEventListener('click', () => void c.run(a.id, run.hand)); g.append(b); } g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', id); row.append(g); if (c.acts(run.s, run.n).length === 1) label.classList.add('sr');
    } else if (c.kind === 'surface') {
      const cv = el('canvas', 'surface'), at = (e: PointerEvent): [number, number] => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]; }; let on = -1;
      cv.addEventListener('pointerdown', e => { if (on >= 0 || e.button) return; on = e.pointerId; cv.setPointerCapture(on); c.down(...at(e), run.hand); }); cv.addEventListener('pointermove', e => { if (e.pointerId === on) c.move(...at(e), run.hand); }); for (const n of ['pointerup', 'pointercancel'] as const) cv.addEventListener(n, e => { if (e.pointerId === on) { on = -1; c.up(run.hand); } });
      more.push(() => { const d = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d')!; g.scale(d, d); c.draw({ g, w, h, upright: false, ink: run.house.ink(), s: run.s, n: run.n }); }); row.append(cv);
    }
    if (auto) row.append(auto); if (c.hint) { row.append(hint); more.push(() => { const t = c.hint!(run.s, run.n); hint.textContent = t; hint.hidden = !t; }); }
    return { sig, box: row, sync: () => more.forEach(f => f()), end };
  }
  sync();
  return { sync, paint() { strips.forEach(s => s.paint()); sync(); }, destroy() { gone = true; rows.forEach(r => r.end?.()); rows.clear(); } };
}
/** Few steps that change the work a little stand as buttons; colours too, however many: a person picks them by the eye; a list whose work is made ahead stands on a strip, to swipe through it. */
function buttons(run: Run, c: Control): boolean { if (c.kind !== 'steps' || c.ahead) return false; if (LOOK.layout === 'rows') return true; /* no strip stands there */ const l = c.steps(run.s, run.n); return l.length <= BUTTONS || l.every(q => q.colours); }
/** What decides the shape of a row. The values are not in it. */
function signature(run: Run, c: Control): string {
  const s = run.s, n = run.n, there = run.there(c); if (!there) return `off ${typeof c.why === 'function' ? c.why(s, n) : c.why}`;
  return JSON.stringify([c.kind, run.name(c), c.kind === 'range' ? c.ends?.(s, n) : c.kind === 'steps' || c.kind === 'mix' ? c.steps(s, n).map(q => [q.id, q.name, q.off, c.kind === 'steps' && buttons(run, c) ? q.colours : 0]) : c.kind === 'act' ? c.acts(s, n) : 0]);
}

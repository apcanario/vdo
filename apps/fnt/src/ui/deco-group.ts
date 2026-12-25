// The group of the decorative forms: one box for each family, and the forms of one letter one step deeper. All off at the start.
import './deco-group.css';
import { FAMILIES, formed, FORMS, NAME, type Deco, type Form } from '../engine/deco.ts';
import { letter } from '../engine/bends.ts';
import { plan } from '../engine/letters.ts';
import { aOf, values } from '../engine/sliders.ts';
import type { Letter, Setting } from '../engine/types.ts';

export interface DecoActions {
  setting(): Setting;
  text(): string;
  change(deco: Deco | undefined): void;
  noSerifs(): void; // the forms are drawn for letters without serifs
}
const SHOW: Partial<Record<Form, string>> = { line: 'HMO', dot: 'ACO', arch: 'AENM', cut: 'SNHR', fill: 'BDPR' }; // the letters in the picture of a box, when it has more than four or they are wide
const list = (l: string) => [...l].join(' ');

/** Letters side by side, as they look now. */
function picture(L: Letter[], cap: number, h: number) {
  const r = (n: number) => Math.round(n); let x = 0; const d = L.map(({ contours, width }) => { const s = contours.map(c => `M${r(c.x + x)} ${r(c.y)}` + c.segs.map(([k, ...n]) => k + n.map((v, i) => r(i % 2 ? v : v + x)).join(' ')).join('') + 'Z').join(''); x += width + 110; return s; }).join('');
  return `<svg viewBox="-10 ${r(-cap - 20)} ${r(x - 90)} ${r(cap + 150)}" height="${h}" aria-hidden="true"><path fill="currentColor" transform="scale(1 -1)" d="${d}"/></svg>`;
}

export function decoGroup(on: DecoActions) {
  const e = document.createElement('section'); e.id = 'deco';
  e.innerHTML = `<h2>Decorative letters</h2><div class="top"><p role="status"></p><button>Set Serifs to 0</button></div>
    <div class="boxes" role="group" aria-label="Decorative letters"></div>
    <button class="wide" role="checkbox"><i></i><span>Mix plain and changed letters in one word<small>Type small letters for the plain ones and capitals for the changed ones</small></span></button>
    <details><summary>Letter by letter</summary><div class="strip"></div><div class="forms"></div></details><div class="row"><button class="plain">All plain</button></div>`;
  const $ = <E extends HTMLElement = HTMLElement>(q: string) => e.querySelector<E>(q)!, top = $('.top p'), noSerifs = $('.top button'), two = $<HTMLButtonElement>('.wide'), fold = $<HTMLDetailsElement>('details'), strip = $('.strip'), forms = $('.forms'), plain = $('.plain');
  const deco = (): Deco => on.setting().deco ?? { forms: {}, two: false }, was: Record<string, Form | undefined> = {}; // was: the form that a letter had before a box took it
  let open = 'A', asked: (typeof FAMILIES)[number] | null = null, wiped: Deco | null = null; // asked: the last box that was ticked. wiped: what All plain took away
  const ticked = new Set<Form>(); // the boxes that a person ticked: one that lost its letters to a later box says so
  const give = (d: Deco) => { wiped = null; on.change(Object.keys(d.forms).length || d.two ? d : undefined); };
  const state = (f: Form, of: string) => { const d = deco().forms, n = [...of].filter(c => d[c] === f).length; return n === of.length ? 'true' : n ? 'mixed' : 'false'; };

  const boxes = FAMILIES.map(fam => {
    const b = document.createElement('button'); b.className = 'box'; b.setAttribute('role', 'checkbox'); b.innerHTML = `<div class="pic"></div><span><i></i>${fam.name}</span><small></small>`;
    b.onclick = () => {
      const d = { ...deco().forms }, off = state(fam.form, fam.of) === 'true';
      for (const c of fam.of) if (off) { const w = was[c]; if (w && w !== fam.form) d[c] = w; else delete d[c]; delete was[c]; } else if (d[c] !== fam.form) { was[c] = d[c]; d[c] = fam.form; }
      asked = off ? null : fam; if (off) ticked.delete(fam.form); else ticked.add(fam.form); give({ ...deco(), forms: d });
    };
    $('.boxes').append(b); return { fam, b };
  });
  two.onclick = () => give({ ...deco(), two: !deco().two }); noSerifs.onclick = on.noSerifs;
  plain.onclick = () => { if (wiped) { give(wiped); return; } const d = deco(); asked = null; ticked.clear(); for (const c in was) delete was[c]; wiped = d; on.change(undefined); }; // wiped first: a button that hides for a moment loses the keyboard
  const letters = Object.keys(FORMS).sort((a, b) => Number(a >= 'a') - Number(b >= 'a') || Number(a < 'A') - Number(b < 'A') || (a < b ? -1 : 1)).map(c => { const b = document.createElement('button'); b.textContent = c; b.onclick = () => { open = c; show(); }; strip.append(b); return b; });
  fold.ontoggle = () => show();

  function show() {
    const s = on.setting(), d = deco(), g = plan(values(s)), serifs = s.serifs > 0; top.textContent = serifs ? 'These only work without serifs.' : 'The boxes change capitals only.'; top.classList.toggle('no', serifs); noSerifs.hidden = !serifs; e.classList.toggle('rests', serifs);
    for (const { fam: { form, of, name }, b } of boxes) {
      const L = Object.fromEntries([...of].map(c => [c, formed(c, form, serifs ? { ...g, sL: 0 } : g)])), out = serifs ? '' : [...of].filter(c => !L[c]).join('');
      b.setAttribute('aria-checked', state(form, of)); b.disabled = serifs || out.length === of.length;
      b.querySelector('.pic')!.innerHTML = picture([...SHOW[form] ?? of].map(c => L[c] ?? letter(c, g)), g.cap, 38);
      const taken = serifs || state(form, of) === 'true' || state(form, of) === 'false' && !ticked.has(form) ? [] : [...of].filter(c => d.forms[c] && d.forms[c] !== form), by = [...new Set(taken.map(c => d.forms[c]))].map(f => `${list(taken.filter(c => d.forms[c] === f).join(''))}: ${FAMILIES.find(x => x.form === f)?.name ?? NAME[f]}`); // which letters another box has now
      const small = b.querySelector('small')!; small.textContent = by.length ? by.join(', ') : out ? `${list(out)}: stays plain` : list(of); small.classList.toggle('no', by.length > 0 || !!out); b.setAttribute('aria-label', `${name}: ${small.textContent}`);
    }
    two.setAttribute('aria-checked', `${d.two}`); const none = !Object.keys(d.forms).length; if (wiped && (!none || d.two)) wiped = null; plain.hidden = none && !d.two && !wiped; plain.textContent = wiped ? 'Undo All plain' : 'All plain';
    two.querySelector('small')!.textContent = d.two && none ? 'Now tick a box as well, or every letter just stays plain' : 'Type small letters for the plain ones and capitals for the changed ones';
    if (!fold.open) return; if (d.two && open >= 'a') open = open.toUpperCase() in FORMS ? open.toUpperCase() : 'A';
    for (const b of letters) { const c = b.textContent; b.hidden = d.two && c >= 'a'; b.disabled = serifs; b.setAttribute('aria-pressed', `${c === open}`); b.classList.toggle('on', c in d.forms); b.setAttribute('aria-label', c + (c in d.forms ? `, ${NAME[d.forms[c]].toLowerCase()}` : '')); }
    const held = [...forms.children].indexOf(document.activeElement!); // the new buttons keep the keyboard where it was
    forms.replaceChildren(...[null, ...FORMS[open]].map(f => {
      const b = document.createElement('button'), L = f ? formed(open, f, g) : letter(open, g), storeys = open === 'a' && f === 'cut' && !aOf(s); b.disabled = serifs || !L; b.setAttribute('aria-pressed', `${(d.forms[open] ?? null) === f}`);
      b.innerHTML = picture([L ?? letter(open, g)], Math.max(g.cap, open >= 'a' ? g.asc : 0), 44) + `<span>${f ? NAME[f] : 'Plain'}</span>`; if (!L && !serifs) b.lastElementChild!.textContent += storeys ? ': needs a with one storey' : ': not here';
      b.onclick = () => { const q = { ...d.forms }; if (f) q[open] = f; else delete q[open]; delete was[open]; asked = null; give({ ...d, forms: q }); }; return b;
    })); if (held >= 0) (forms.children[held] as HTMLElement | undefined)?.focus({ preventScroll: true });
  }
  /** What the line under the text says: a box was ticked, and no letter of it is in the text. */
  const hint = () => { if (!asked || on.setting().serifs > 0 || state(asked.form, asked.of) === 'false') return ''; /* another setting can be open now */ const base = on.text().normalize('NFD'); return [...asked.of].some(c => base.includes(c)) ? '' : `None of these are in your text yet, so type a capital ${list(asked.of.replace('0', '').slice(0, 6))}.`; };
  return { e, show, hint };
}

// The page of the letter test: a text in the made font, fixed settings, sliders, ten letters to judge, one font file.
import { VERSION } from './engine/letters.ts';
import { ALL, aOf, ends, gOf, inside, MORE, NAMES, shown as seen, STOPS } from './engine/sliders.ts';
import { TEN } from './engine/tests.ts';
import type { Setting, SliderKey } from './engine/types.ts';
import { fontFile } from './font/build.ts';
import { liveFont, missing } from './ui/live-font.ts';
import { decoGroup } from './ui/deco-group.ts';
import { Settings, type Entry, type Packed } from './ui/settings.ts';
import { slider } from './ui/slider.ts';

const $ = <E extends HTMLElement = HTMLElement>(q: string) => document.querySelector<E>(q)!, $$ = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const say = $<HTMLTextAreaElement>('#say'), label = Object.fromEntries(ALL), shown = () => $$('.dark [data-t]').map(e => e.textContent).join('');
let all = new Settings(), sliding = false;

// ---- the decorative letters ----
const group = decoGroup({ setting: () => all.now.s, text: () => say.value, noSerifs: () => set('serifs', 0), change: deco => { all.own(); all.now.s.deco = deco; show(); font.paint(); } });
$('#sliders').closest('section')!.after(group.e);

// ---- the font ----
const font = liveFont(() => ({ s: all.now.s, text: say.value + shown() + TEN.join('') + 'a' }), () => {
  const top = missing(say.value), page = missing(shown()), hint = top.length ? '' : group.hint();
  $('#lack').textContent = top.length ? 'Not drawn yet: ' + top.join(' ') : hint || 'Tap the text to write your own.'; $('#lack').classList.toggle('no', !!top.length || !!hint); $('#lack').classList.toggle('hint', !!hint); fit();
  $('#lack2').textContent = page.length ? 'Not drawn yet: ' + page.join(' ') : ''; remember();
});
function fit() { // the box keeps its height, so nothing below jumps; long text gets smaller
  for (let z = innerWidth < 760 ? 36 : 46; z >= 16; z -= 3) { say.style.fontSize = z + 'px'; if (say.scrollHeight <= say.clientHeight + 2) break; }
  $('header').style.marginBottom = `${29 - $('#lack').offsetHeight}px`; // a hint with a second line lies over the page, so nothing below jumps
}

// ---- the sliders ----
const isMore = (k: SliderKey) => MORE.some(m => m[0] === k);
const gap = (k: SliderKey) => STOPS[k] ? 100 / (STOPS[k].length - 1) : 1; // from one place of a slider to the next, in the numbers inside. seen(): the same place on the page, where each slider goes from 0 to 100
const rows = ALL.map(([k, name]) => {
  const row = slider(name, {
    step: seen(k, gap(k)) - seen(k, 0), page: seen(k, Math.round((ends(k)[1] - ends(k)[0]) / 10)) - seen(k, 0), value: () => seen(k, all.now.s[k]), to: v => set(k, inside(k, v)),
    hold: on => { sliding = on; font.fast(on); if (on) return; show(); const { print, corners, trap } = all.now.s; if (print || corners || trap) font.paint(); }, // the last picture has all points
    start: () => { const from = all.now, v = from.s[k]; return () => { all.back(from); from.s[k] = v; show(); font.paint(); }; },
  });
  $(isMore(k) ? '#more' : '#sliders').append(row.e); return { k, row };
});
function set(k: SliderKey, to: number) {
  const [lo, hi] = ends(k), v = Math.round(Math.max(lo, Math.min(hi, to)) / gap(k)) * gap(k);
  if (v !== all.now.s[k]) { all.own(); all.now.s[k] = v; font.paint(); } show();
}

// the form of a and of g: sliders with two places. In an own setting, a touch on the form that follows the serifs keeps it from now on
const FORMS = ['a', 'g'] as const, STOREYS = { a: ['Two storeys', 'One storey'], g: ['One storey', 'Two storeys'] };
const form = (k: 'a' | 'g', s: Setting) => k === 'g' ? gOf(s) : aOf(s), rest = (k: 'a' | 'g', s: Setting) => s.deco?.two ? 'rests with mixed letters' : k === 'a' && aOf({ ...s, a: 100 }) !== 100 ? `two storeys at ${STOPS.bends![Math.round(s.bends / gap('bends'))]}` : ''; // why it does nothing now
const forms = FORMS.map(k => {
  const row = slider(`Form of ${k}`, {
    step: 100, page: 100, value: () => form(k, all.now.s), hold: on => { sliding = on; font.fast(on); if (!on) { show(); font.paint(); } },
    to: v => { const to = v < 50 ? 0 : 100; if (rest(k, all.now.s) || to === (all.now.test ? form(k, all.now.s) : all.now.s[k])) return; all.own(); all.now.s[k] = to; show(); font.paint(); },
    start: () => { const from = all.now, v = from.s[k]; return () => { all.back(from); from.s = { ...from.s, [k]: v }; show(); font.paint(); }; },
  });
  $('#forms').append(row.e); return { k, row };
});

// ---- what the page shows ----
let listed = 0; // how many settings the lists show
function show() {
  const { s, marks, name, test } = all.now;
  for (const { k, row } of rows) { const rests = k === 'cut' && s.bends > 0, asks = k === 'serifs' && s.serifs > 0 && Object.keys(s.deco?.forms ?? {}).length > 0; row.show({ value: seen(k, s[k]), say: STOPS[k]?.[Math.round(s[k] / gap(k))] ?? (rests ? undefined : NAMES[k]?.[s[k]]) ?? `${Math.round(seen(k, s[k]))}`, note: rests ? `rests with ${label.bends}` : asks ? 'changed letters need 0' : '' }); }
  for (const { k, row } of forms) row.show({ value: form(k, s), say: rest(k, s) ? '' : STOREYS[k][form(k, s) / 100], note: rest(k, s) });
  if (sliding && listed === all.list.length) return; listed = all.list.length; // while a finger moves, only the sliders change
  if (!sliding) group.show();
  const mine = all.list.filter(x => !x.test); chips($('#tests'), all.list.filter(x => x.test)); chips($('#mine'), mine);
  $('#nomine').hidden = mine.length > 0; $('#mine').hidden = !mine.length; $('#drop').hidden = test; if (all.now === mine.at(-1)) $('#mine').scrollLeft = 1e5;
  $('#which').textContent = `Tap each letter that is wrong in ${name}. Tap again to undo.`;
  [...$('#ten').children].forEach((b, i) => { const on = marks.has(TEN[i]); b.setAttribute('aria-pressed', `${on}`); b.setAttribute('aria-label', TEN[i] + (on ? ', marked wrong' : '')); });
  $('#line').textContent = all.line(); remember();
}
function chips(box: HTMLElement, list: Entry[]) {
  if ([...box.children].map(b => b.ariaLabel).join() !== list.map(x => x.name).join()) box.replaceChildren(...list.map(({ name, test }) => { const b = button(test ? name.slice(5) : name, () => go(all.list.find(x => x.name === name)!)); b.ariaLabel = name; return b; }));
  list.forEach((x, i) => box.children[i].setAttribute('aria-pressed', `${x === all.now}`));
}
function button(text: string, tap: () => void) { const b = document.createElement('button'); b.textContent = text; b.onclick = tap; return b; }
function go(x: Entry) { all.open(x); show(); font.paint(); }
function tell(q: string, text: string) { $(q).textContent = text; setTimeout(() => { if ($(q).textContent === text) $(q).textContent = ''; }, 5000); }

$('#drop').onclick = () => { all.drop(); go(all.now); };
for (const c of TEN) $('#ten').append(button(c, () => { all.mark(c); show(); }));

// ---- take it along ----
$('#copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('#line').textContent); tell('#copied', 'Copied.'); } catch {
    const r = document.createRange(), q = getSelection()!; r.selectNodeContents($('#line')); q.removeAllRanges(); q.addRange(r);
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* the words below say what to do */ }
    tell('#copied', ok ? 'Copied.' : 'Marked. Hold the text to copy it.');
  }
};
let saving = false;
$('#save').onclick = async () => {
  if (saving) return; saving = true; // a second tap makes no second file
  const { s: { deco, ...s }, name } = all.now, code = ([...Object.values({ ...s, g: gOf(s) }), ...[...(deco ? JSON.stringify(deco) : '')].map(c => c.charCodeAt(0))].reduce((h, v) => Math.imul(h, 31) + v | 0, 7) >>> 0).toString(36).slice(-3).toUpperCase(), family = `Letter ${name} ${code}`; // the code: another setting is another name, or a computer keeps the old font
  tell('#saved', 'Making the file.');
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await fontFile({ ...s, deco }, family)], { type: 'font/ttf' })); a.download = family.replace(/ /g, '-') + '.ttf';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); tell('#saved', `${a.download} is in your downloads.`);
  } catch (e) { console.error(e); $('#saved').textContent = 'The file was not made. Tap Save TTF again.'; }
  saving = false;
};

// ---- the memory of the tab: a reload keeps the work, nothing is sent ----
type Memory = Packed & { say: string; t: string[] };
function remember() {
  if (sliding) return; const m: Memory = { ...all.pack(), say: say.value, t: $$('.dark [data-t]').map(e => e.textContent) };
  try { history.replaceState(m, ''); } catch { /* too often for the browser: the next change tries again */ }
}
function write(t: string, text: string) { for (const e of $$(`[data-t="${t}"]`)) if (e.textContent !== text) e.textContent = text; }
function recall() { // an older page may have kept it in another shape: then the page starts new
  const m = history.state as Memory | null; if (!m?.store) return;
  try { const kept = new Settings(); kept.unpack(m); m.t.forEach((text, i) => write(`${i}`, text)); say.value = m.say; all = kept; } catch { /* start new */ }
}

say.addEventListener('input', font.paint);
for (const e of $$('[data-t]')) e.addEventListener('input', () => { write(e.dataset.t!, e.textContent); font.paint(); });
for (const e of $$('.dark [data-t]')) write(e.dataset.t!, e.textContent);
$('#version').textContent = `letters ${VERSION}`; 
recall(); addEventListener('resize', fit); show(); font.paint();

if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
console.log('release: page ready'); // the emulator smoke waits for this line: keep it where the first screen is drawn

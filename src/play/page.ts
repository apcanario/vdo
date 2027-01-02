// The page of Play. The picture has all of the place, and it is the instrument. The keys lie on its lower edge in slim rows, and go away when nobody
// touches them; a touch on the lower edge brings them back. What is set once in a set stands behind one sign: tempo, sound, output, and the way out.
// It knows nothing of the wrapper round it: that is a `House` (docs/play.md).
import { host, type Given, type Last } from '../mirrors/vdo/host.ts';
import { palettesOf, type Source, type St } from '../mirrors/vdo/types.ts';
import { LOOK } from '../look.ts';
import { face, names, place, sight } from '../shell/rows.ts';
import type { Shell } from '../shell/shell.ts';
import { W } from '../words.ts';
import { el } from '../shell/panel.ts';
import { THEMES } from '../themes/index.ts';
import { NAME } from '../words.ts';
import { banks, PADS, type Bank } from './banks.ts';
import { BAR } from './beat.ts';
import type { Palette } from '../engine/types.ts';
import { at as at_, Display, heard, seconds } from './display.ts';
import { PlayFilm, resize, type Act } from './film.ts';
import { HOLDS, type Hold } from './mix.ts';
import { fits, Output } from './output.ts';
import { loopSign, sign, whole, wide } from './whole.ts';
import { P } from './words.ts';

const KEYS = ['q', 'w', 'e', 'r'], BANKS = banks(THEMES);
type Key = HTMLButtonElement;
const key = (cls: string, name: string, does?: () => void): Key => { const b = el('button', cls, name); b.type = 'button'; if (does) b.addEventListener('click', does); return b; };
/** It answers when the finger comes down, not when it goes; a key of the keyboard and a screen reader give a click. The click that ends a touch is no second one, however long the finger stayed. */
const quick = (b: Key, does: () => void) => { let at = -1e9; b.addEventListener('pointerdown', e => { if (e.button) return; at = Infinity; does(); }); for (const end of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(end, () => { if (at === Infinity) at = performance.now(); }); b.addEventListener('click', () => { if (performance.now() - at > 800) does(); }); };
/** What Play needs of the page that it is mounted in. */
export interface House {
  /** Play is laid into it and fills it. */ box: HTMLElement; /** The film that it takes over. */ state(): St;
  /** It opens: the page round it gives way. */ open(): void; /** It is closed: the film as it stands now, and what a person saw last, when there was a picture. */ close(work: St['work'], last?: Last, /** The person had paused it. */ still?: boolean): void;
}
/** Milliseconds until the keys go away, and until an open panel does. */ const REST = 5000, OPEN = 12000;
/** px: less is a tap, more is a swipe. */ const TAP = 12, SWIPE = 28;
export class Play {
  root = el('div', LOOK.layout === 'rows' ? 'play places' : 'play strip-frame'); /** The named places of a theme (src/look.ts): the same keys, and none goes away. */ private rows = LOOK.layout === 'rows'; private tab = ''; private groups = place('groups'); private lines = new Map<string, HTMLElement>(); private main = key('main', ''); private halted = false; film: PlayFilm | null = null; private given: Given | null = null; readonly output = new Output(); readonly display = new Display(); /** What the hands did since the last step. */ private acts: Act[] = []; private steps = 0; private house: House; private picture = el('canvas'); private place = el('div', 'play-place'); private note = el('p', 'play-note'); private frame = 0; private last = 0; private clock = 0;
  private bank: Bank = BANKS[0]; private banks: Key[] = []; private pads: { b: Key; n: HTMLElement; name: HTMLElement; line: HTMLElement; key: string }[] = []; private holds = new Map<Hold, Key>(); private keep = key('', P.hold); private tempo = el('b'); private figure = el('b'); private pin = el('i', 'pin'); private signPin = el('i', 'pin'); private tapKey!: Key; private sources = new Map<'beat' | 'mic' | 'file', Key>(); private outKey!: Key; private said = ''; private stop: (() => void)[] = [];
  private hand = el('div', 'play-hand'); private wakeKey = key('play-wake square', ''); private fullKey = key('play-full', P.full, () => this.full()); private more = el('div', 'play-more'); private list = el('div', 'play-banks'); private themeKey = key('play-theme', ''); private sign = key('play-sign', ''); private caption = el('p', 'play-name'); /** The bar of the hand. */ private loopKey = key('play-loop', ''); private loopWord = el('span', '', P.loop); private loopLine = el('em'); private looped = ''; /** The colours: the key, and a key for each palette of the theme. */ private tintKey = key('play-tint', ''); private tintWord = el('span', '', P.colour); private tintLine = el('em'); private bands = el('i', 'bands'); private tints = el('div', 'play-colours'); private palettes: { p: Palette; b: Key; key: string }[] = []; private worn = ''; private touched = 0; private down = new Set<number>();
  constructor(house: House) { this.house = house; this.build(); }

  private build() {
    const group = (e: HTMLElement, name: string) => { e.setAttribute('role', 'group'); e.setAttribute('aria-label', name); return e; }; this.picture.setAttribute('role', 'img'); this.picture.setAttribute('aria-label', P.picture); this.note.setAttribute('role', 'status'); this.note.hidden = true; this.place.append(this.picture);
    // the banks: a column for each of four themes, as a phone has room for four words. One more stands under the shortest column
    const high = [0, 0, 0, 0]; group(this.list, P.bank); THEMES.forEach((t, i) => { const x = i < 4 ? i : high.indexOf(Math.min(...high)), from = high[x], own = BANKS.filter(b => b.theme === t.id); high[x] += own.length; own.forEach((b, n) => { const y = from + n; const k = key('', b.name); k.append(el('i', 'pin')); k.style.gridArea = `${y + 1} / ${x + 1}`; quick(k, () => { this.show_(b); this.panel(null); }); this.banks[BANKS.indexOf(b)] = k; this.list.append(k); }); });
    const p = group(el('div', 'play-pads'), P.scenes); for (let i = 0; i < PADS; i++) { const k = key('pad', ''), n = el('b', '', String(i + 1)), name = el('span'), line = el('em'); k.append(el('i', 'pin'), n, name, line); this.pads.push({ b: k, n, name, line, key: '' }); p.append(k); } this.swipes(p);
    const e = group(el('div', 'play-holds'), P.effects); for (const h of HOLDS) { const k = key('', P[h]); k.append(el('i', 'pin')); k.setAttribute('aria-pressed', 'false');
      // a finger that slides over to the next key takes the effect along; with Hold a tap leaves it on, and the next tap takes it away
      let now: Hold | null = null; const set = (x: Hold | null) => { if (x === now) return; if (now) this.press(now, false); now = x; if (x) this.press(x, true); };
      k.addEventListener('pointerdown', ev => { if (ev.button) return; if (this.film?.fingers.stay) { this.press(h, !this.film.held.has(h)); return; } k.setPointerCapture(ev.pointerId); set(h); }); k.addEventListener('pointermove', ev => { if (!now) return; const at = document.elementFromPoint(ev.clientX, ev.clientY); for (const [x, b] of this.holds) if (b.contains(at)) set(x); }); for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) k.addEventListener(end, () => set(null)); k.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); this.press(h, true); } }); k.addEventListener('keyup', () => { if (!this.film?.fingers.stay) this.press(h, false); }); this.holds.set(h, k); e.append(k); } quick(this.keep, () => this.stay(!this.film?.fingers.stay)); this.keep.append(el('i', 'pin')); this.keep.setAttribute('aria-pressed', 'false'); e.append(this.keep);
    quick(this.themeKey, () => this.panel(this.list)); this.sign.append(this.signPin, this.figure); quick(this.sign, () => this.panel(this.more)); const row = el('div', 'play-line'); row.append(this.themeKey, e, this.sign); this.hand.append(this.caption, row, p);
    // what is set once
    group(this.more, P.more); this.tapKey = key('play-tap', ''); const f = el('div', 'play-figure'); f.append(this.pin, this.tempo); this.tapKey.append(f, el('span', '', P.tap)); quick(this.tapKey, () => { this.act('tap'); this.paint(); }); this.outKey = key('play-out', P.output, () => this.out()); this.outKey.append(el('i', 'pin')); this.outKey.hidden = !fits() && !this.display.there; this.display.changed = () => { this.outKey.hidden = !fits() && !this.display.there; if (this.film) { this.layout(); this.paint(); } }; this.display.begin = () => this.begin(); const one = (cls: string, sign: string, name: string, by: number) => { const k = key(cls, sign); k.setAttribute('aria-label', name); quick(k, () => { this.act('pace', by); this.paint(); }); return k; }; this.more.append(one('play-slower', '\u2212', P.slower, -1), this.tapKey, one('play-faster', '+', P.faster, 1), this.fullKey, this.outKey, key('play-door', P.watch, () => this.close())); for (const s of ['beat', 'mic', 'file'] as const) { const k = key('', P[s], () => void this.listen(s)); k.append(el('i', 'pin')); this.sources.set(s, k); this.more.append(k); }
    this.wakeKey.setAttribute('aria-label', P.keys); this.wakeKey.append(sign('controls')); quick(this.wakeKey, () => this.wake()); this.more.hidden = this.list.hidden = true; this.loopKey.append(loopSign(), this.loopWord, this.loopLine); quick(this.loopKey, () => this.loop()); group(this.tints, P.coloursOf); this.tints.hidden = true; this.tintKey.append(this.bands, this.tintWord, this.tintLine); quick(this.tintKey, () => this.panel(this.tints)); this.root.append(this.place, this.note, this.wakeKey, this.list, this.more, this.hand, this.loopKey, this.tintKey, this.tints); this.fingers();
    p.dataset.hands = ''; if (this.rows) this.arrange(p, e);
    // a touch on any key keeps all of them there; a mouse brings them back when it comes near
    for (const part of [this.hand, this.more, this.list, this.tintKey, this.tints] as HTMLElement[]) { part.addEventListener('pointerdown', ev => { this.down.add(ev.pointerId); this.wake(); }); part.addEventListener('focusin', () => this.wake()); part.addEventListener('keydown', () => this.wake()); }
    // the click that ends the waking touch would hit the key that has just come under the finger; the same where the colours of the desk go and the scenes lie under them
    let woke = false; this.root.addEventListener('pointerdown', ev => { woke = this.wakeKey.contains(ev.target as Node) || (this.desk && this.tints.contains(ev.target as Node)); }, true); this.root.addEventListener('click', ev => { if (!woke || !ev.detail) return; woke = false; ev.stopPropagation(); ev.preventDefault(); }, true);
    for (const end of ['pointerup', 'pointercancel'] as const) this.root.addEventListener(end, ev => { if (this.down.delete(ev.pointerId)) this.wake(); }, true); this.root.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' && !ev.buttons && this.root.getBoundingClientRect().bottom - ev.clientY < 120) this.wake(); });
  }
  /** The keys of Play in the named places: five groups, and what the open one holds stands in the line. */
  private arrange(pads: HTMLElement, holds: HTMLElement) {
    const q = (c: string) => this.more.querySelector<HTMLElement>(c)!, box = (name: string, ...l: HTMLElement[]) => { const b = el('div', 'chips acts'); b.setAttribute('role', 'group'); b.setAttribute('aria-label', name); b.append(...l); return b; }, themes = P.rowThemes, tempo = P.rowTempo, sound = P.sound, out = P.output;
    for (const [name, b] of [[themes, this.list], [P.rowColours, this.tints], [tempo, box(tempo, q('.play-slower'), this.tapKey, q('.play-faster'))], [sound, box(sound, ...this.sources.values())], [out, box(out, this.fullKey, this.outKey, q('.play-door'))]] as [string, HTMLElement][]) { b.dataset.lane = ''; this.lines.set(name, b); }
    const own = place('own', holds), foot = place('foot', this.loopKey, this.main); this.place.dataset.slot = 'picture'; this.loopKey.dataset.slot = 'second'; this.main.dataset.slot = 'main'; for (const [h, b] of this.holds) this.dress(b, h, P[h]); this.dress(this.keep, 'hold', P.hold);
    this.main.addEventListener('click', () => { this.halt(!this.halted); }); this.hand.remove(); this.root.replaceChildren(this.place, this.note, this.wakeKey, own, place('line', ...this.lines.values()), place('tiles', pads), this.groups, foot); this.turn(themes);
  }
  /** The theme can put a sign beside the word; the pin stays. */
  private dress(b: HTMLElement, name: string, word: string) { const html = LOOK.face(name, word, false); if (html === null) return; const pin = b.querySelector('.pin'); b.innerHTML = html; b.setAttribute('aria-label', word); if (pin) b.append(pin); }
  private turn(name: string) { const left = this.groups.firstElementChild?.scrollLeft ?? 0; this.tab = name; this.groups.replaceChildren(names(P.more, [...this.lines.keys()].map(n => [n, n]), name, n => { this.turn(n); this.groups.querySelector<HTMLElement>(`[data-name="${n}"]`)?.focus({ preventScroll: true }); })); for (const [n, b] of this.lines) b.hidden = n !== name; for (const r of [this.groups.firstElementChild as HTMLElement, this.lines.get(name)!]) sight(r, r.parentElement === this.groups ? left : r.scrollLeft); LOOK.drawn(this.root); }
  /** The film and its sound stand, and go on from there. The TV takes the same steps of no length. */
  private halt(on: boolean) { const f = this.film; if (!f || on === this.halted) return; this.halted = on; if (on) host.sounds.stop(); else void host.sounds.start(f.s.work.source, f.beat); this.paint(); }
  // ---- one screen or two ----
  private desk = false;
  /** Two screens: the picture is on the other one, and this one is the desk: all keys, large, and they stay; a small picture in the shape of the other screen is the pad. One screen: the picture is the whole place. It changes by itself, and the film goes on. */
  private layout() {
    const on = this.display.on || this.output.on; if (on === this.desk) return; this.panel(null); this.desk = on; this.root.classList.toggle('desk', on); this.more.hidden = this.list.hidden = !on; if (this.rows) this.turn(this.tab); this.wake(); this.paint();
  }
  /** The shape of the other screen. */
  private other(): [number, number] | null { return this.output.on ? this.output.size() : this.display.on ? [this.display.now.w || 1920, this.display.now.h || 1080] : null; }
  // ---- the keys come and go ----
  /** They are there, and stay for some seconds. */
  wake() { this.touched = performance.now(); if (!this.root.classList.contains('away')) return; this.root.classList.remove('away'); this.hand.inert = false; }
  /** The picture alone, also without the bars of the browser; a second touch gives them back. */
  private full() { if (whole.on) { whole.leave(); return; } whole.enter(() => { this.fullKey.setAttribute('aria-pressed', 'false'); if (this.film) this.wake(); }); this.fullKey.setAttribute('aria-pressed', 'true'); this.rest(); this.wakeKey.focus({ preventScroll: true }); }
  private rest() { this.panel(null); this.root.classList.add('away'); this.hand.inert = true; }
  /** One panel at a time; the one that is open: none. */
  private panel(p: HTMLElement | null) { if (this.rows) { if (p === this.tints) this.turn(P.rowColours); return; } const on = p && p.hidden ? p : null; /* on the desk only the colours come and go: they lie over the scenes */ for (const q of this.desk ? [this.tints] : [this.more, this.list, this.tints]) q.hidden = q !== on; this.tintKey.setAttribute('aria-expanded', String(on === this.tints)); this.sign.setAttribute('aria-expanded', String(on === this.more)); this.themeKey.setAttribute('aria-expanded', String(on === this.list)); if (p) this.wake(); }
  /** A scene that waits, a finger on a key and a key that has the focus of the keyboard keep them there. */
  private idle(now: number) { if (this.desk || this.rows) return false; const wait = this.more.hidden && this.list.hidden && this.tints.hidden ? REST : OPEN; return now - this.touched > wait && !this.down.size && !this.film?.waiting && !this.film?.tint && !this.root.querySelector('.play-hand :focus-visible, .play-more :focus-visible, .play-banks :focus-visible, .play-loop:focus-visible, .play-tint:focus-visible, .play-colours :focus-visible'); }
  /** The pads: a tap calls a scene, a swipe goes to the next eight, also into the next theme. */
  private swipes(p: HTMLElement) {
    const from = new Map<number, { x: number; i: number }>(); let done = -1e9; const at = (e: Event) => this.pads.findIndex(q => q.b.contains(e.target as Node)), tap = (i: number) => { const q = this.bank.pads[i]; if (q) this.act('call', q.theme, q.scene); this.paint(); };
    p.addEventListener('pointerdown', e => { if (e.button) return; from.set(e.pointerId, { x: e.clientX, i: at(e) }); p.setPointerCapture(e.pointerId); }); p.addEventListener('pointercancel', e => { from.delete(e.pointerId); }); p.addEventListener('pointerup', e => { const s = from.get(e.pointerId); if (!s) return; from.delete(e.pointerId); done = performance.now(); const d = e.clientX - s.x; if (Math.abs(d) < TAP) tap(s.i); else if (Math.abs(d) > SWIPE) this.show_(BANKS[(BANKS.indexOf(this.bank) + (d < 0 ? 1 : BANKS.length - 1)) % BANKS.length]); });
    p.addEventListener('click', e => { if (performance.now() - done > 800) tap(at(e)); });
  }
  /** All that a hand does goes this way: into the film here, and with the next step to the film on the TV. */
  private act(...a: Act) { this.film?.act(a); if (this.display.live) this.acts.push(a); }
  private press(h: Hold, on: boolean) { this.act('hold', h, on); this.holds.get(h)!.setAttribute('aria-pressed', String(on)); }
  /** Hold: the hand and the effects stay when the finger goes. Off: all of it swings back. */
  private stay(on: boolean) { const f = this.film; this.keep.setAttribute('aria-pressed', String(on)); if (!f) return; if (on) this.act('stay'); else { this.act('release'); for (const h of [...f.held]) this.press(h, false); } }
  /** The bar of the hand: the one key starts it, and in every other state it ends it. While the keys are away it stands alone in the corner, and a touch on it does not bring them. */
  private loop() { this.act('loop'); if (!this.root.classList.contains('away')) this.wake(); this.paint(); }
  /** Other eight pads. */
  private show_(b: Bank) { this.bank = b; this.act('warm', b.theme); this.names(); this.paint(); }
  private names() {
    const b = this.bank, l = BANKS.filter(q => q.theme === b.theme), t = THEMES.find(q => q.id === b.theme)!; this.themeKey.replaceChildren(el('i', 'pin'), el('span', '', t.name), ...(l.length > 1 ? [el('small', '', `${l.indexOf(b) + 1}/${l.length}`)] : [])); this.themeKey.setAttribute('aria-label', P.themes(b.name)); this.banks.forEach((k, i) => k.setAttribute('aria-pressed', String(BANKS[i] === b)));
    this.pads.forEach((p, i) => { const q = b.pads[i]; p.b.disabled = !q; p.name.textContent = q?.name ?? ''; p.key = ''; });
  }
  /** The colours of this theme on this ground, a key for each: its ground, its form, its accent. On one screen they stay for the next touch; on the desk they lie over the scenes, so they go. */
  private wear(l: Palette[]) { const bands = (p: Palette) => { const i = el('i', 'bands'); i.append(...p.colours.map(c => { const s = el('i'); s.style.backgroundColor = c; return s; })); return i; }; this.palettes = l.map(p => { const b = key('', ''); b.append(bands(p)); b.title = p.name; b.style.backgroundColor = p.colours[0]; quick(b, () => { this.act('tint', p.id); if (this.desk) this.panel(null); else this.wake(); this.paint(); }); return { p, b, key: '' }; }); this.tints.style.setProperty('--n', String(Math.min(8, l.length))); this.tints.replaceChildren(...this.palettes.map(q => q.b)); }
  private colours(f: PlayFilm, hit: boolean) {
    const w = f.s.work, worn = `${w.theme} ${w.ground}`; if (this.worn !== worn) { this.worn = worn; this.wear(palettesOf(w)); this.tintKey.dataset.is = ''; } const c = f.tint, id = c?.palette ?? w.palette;
    for (const q of this.palettes) { const waits = c?.palette === q.p.id, on = w.palette === q.p.id, k = waits ? hit ? 'waits lit' : 'waits' : on ? 'on' : ''; if (q.key === k && q.b.hasAttribute('aria-label')) continue; q.key = k; q.b.className = k; q.b.setAttribute('aria-pressed', String(on)); q.b.setAttribute('aria-label', waits ? P.waits(q.p.name) : on ? P.on(q.p.name) : q.p.name); }
    const is = `${id}${c ? hit ? ' waits lit' : ' waits' : ''}`; if (this.tintKey.dataset.is !== is) { this.tintKey.dataset.is = is; const p = this.palettes.find(q => q.p.id === id)?.p; if (p) { this.bands.replaceChildren(...p.colours.map(v => { const s = el('i'); s.style.backgroundColor = v; return s; })); this.tintKey.setAttribute('aria-label', c ? P.coloursWait(p.name) : P.colours(p.name)); } this.tintKey.classList.toggle('waits', !!c); this.tintKey.classList.toggle('lit', !!c && hit); }
    if (c) this.tintLine.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - (c.at - f.beat) / BAR)).toFixed(3)})`;
  }
  /** What the keys show. It changes the page only where something is another one. */
  private paint() {
    const f = this.film; if (!f) return; if (this.rows) { face(this.main, 'pads-main', this.halted ? W.play : W.stop, !this.halted); this.main.toggleAttribute('data-on', !this.halted); } const on = f.on, c = f.waiting, beat = f.beat - Math.floor(f.beat), hit = beat < .18; if (this.pin.classList.contains('lit') !== hit) { this.pin.classList.toggle('lit', hit); this.signPin.classList.toggle('lit', hit); } const n = String(Math.round(60 / f.long)); if (this.tempo.textContent !== n) { this.tempo.textContent = this.figure.textContent = n; this.tapKey.setAttribute('aria-label', P.tempo(+n)); this.sign.setAttribute('aria-label', `${n}. ${P.more}`); }
    this.pads.forEach((p, i) => { const q = this.bank.pads[i], is = q && q.theme === on.theme && q.scene === on.scene, waits = q && c && q.theme === c.theme && q.scene === c.scene, k = waits ? hit ? 'waits lit' : 'waits' : is ? 'on' : 'off'; if (p.key !== k) { p.key = k; p.b.className = `pad ${k}`; p.b.setAttribute('aria-pressed', String(!!is)); if (q) p.b.setAttribute('aria-label', waits ? P.waits(q.name) : is ? P.on(q.name) : q.name); } if (waits) p.line.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - (c.at - f.beat) / BAR)).toFixed(3)})`; });
    this.colours(f, hit); const lit = (k: HTMLElement, v: boolean) => { const p = k.querySelector('.pin'); if (p && p.classList.contains('lit') !== v) p.classList.toggle('lit', v); }, live = this.bank.pads.some(q => q.theme === on.theme && q.scene === on.scene); lit(this.themeKey, live); BANKS.forEach((b, i) => lit(this.banks[i], b.pads.some(q => q.theme === on.theme && q.scene === on.scene)));
    const said = (theme: string, scene: string) => BANKS.flatMap(b => b.pads).find(q => q.theme === theme && q.scene === scene)?.name ?? '', line = said(on.theme, on.scene) + (c ? ` \u2192 ${said(c.theme, c.scene)}` : ''); if (this.caption.textContent !== line) this.caption.textContent = line;
    const q = f.loop, is = q.state; if (this.looped !== is) { if (this.looped === 'records' && is === 'off' && q.empty) this.say(P.loopNone); this.looped = this.loopKey.dataset.state = is; const word = this.loopWord.textContent = { off: P.loop, waits: P.loopWait, records: P.loopRec, repeats: P.loopStop }[is], html = this.rows ? LOOK.face('pads-second', word, is !== 'off') : null; if (html !== null) { this.loopWord.innerHTML = html; this.loopKey.dataset.dressed = ''; } this.loopKey.setAttribute('aria-label', { off: P.loopOff, waits: P.loopWaits, records: P.loopRecords, repeats: P.loopRepeats }[is]); } this.loopKey.classList.toggle('lit', is === 'waits' && hit); if (is !== 'off') this.loopLine.style.transform = `scaleX(${q.part(f.beat).toFixed(3)})`;
    const o = host.sounds.on; for (const [s, k] of this.sources) { const v = String(o === s); if (k.getAttribute('aria-pressed') !== v) k.setAttribute('aria-pressed', v); } const w = this.output.on || this.display.on; if (this.outKey.getAttribute('aria-pressed') !== String(w)) this.outKey.setAttribute('aria-pressed', String(w)); if (host.sounds.note && host.sounds.note !== this.said) this.say(this.said = host.sounds.note); else if (!host.sounds.note) this.said = '';
  }
  private say(t: string) { this.note.textContent = t; this.note.hidden = false; clearTimeout(this.clock); this.clock = window.setTimeout(() => { this.note.hidden = true; }, Math.max(2600, t.length * 60)); }
  private async listen(s: 'beat' | 'mic' | 'file') {
    const f = this.film; if (!f) return; /* in a pause no source is on: the touch chooses this one, and the film goes on */ if (host.sounds.on === s) { await this.source('none'); this.paint(); return; }
    if (s === 'file') { const got = await this.pick(); if (!got) return; try { await host.sounds.load(got); } catch (e) { this.say((e as Error).message); return; } } this.halted = false; if (this.film === f) await this.source(s); this.paint();
  }
  private async source(of: Source) { const f = this.film; if (!f) return; this.act('source', of); await host.sounds.start(of, f.beat); }
  private pick(): Promise<File | null> { return new Promise(ok => { const i = el('input'); i.type = 'file'; i.accept = 'audio/*,video/mp4'; i.hidden = true; const end = () => { i.remove(); ok(i.files?.[0] ?? null); }; i.addEventListener('change', end); i.addEventListener('cancel', end); this.root.append(i); i.click(); }); }
  /** The film begins anew from its own data, here and on the TV: from now on both take the same steps. */
  private begin() { const f = this.film; if (!f) return null; const q = JSON.parse(JSON.stringify(f.save())) as ReturnType<PlayFilm['save']>, n = this.film = new PlayFilm(host, q.s, JSON.parse(JSON.stringify(q))); n.seen = f.seen; n.calm = f.calm; n.show = f.show; n.stats = f.stats; this.acts = []; return q; }
  /** The key: the display on the cable, where there is one, or else a second window. */
  private out() { if (this.display.there) { this.display.toggle(); return; } if (this.output.on) this.output.close(); else if (this.output.open(NAME)) { /* at once: while the limit of the flashes holds pictures back, no next one fills it */ const c = this.picture; this.output.show(c, 1, ...(this.output.size() ?? [c.width, c.height] as const)); this.say(P.outputOn); } else this.say(P.noWindow); this.layout(); this.paint(); }

  private fingers() {
    // the picture is the pad: what the finger does there happens at the same place on the other screen. Beside it the nearest edge counts
    this.place.addEventListener('pointerdown', () => { if (!this.more.hidden || !this.list.hidden || !this.tints.hidden) this.panel(null); });
    const c = this.place, at = (e: MouseEvent): [number, number] => { const r = this.picture.getBoundingClientRect(), in_ = (v: number) => Math.max(0, Math.min(1, v)), [w, h] = this.film!.fingers.pad; return [at_((in_((e.clientX - r.x) / r.width) - .5) * 2 * w), at_((.5 - in_((e.clientY - r.y) / r.height)) * 2 * h)]; };
    c.addEventListener('pointerdown', e => { const f = this.film; if (!f || e.button) return; e.preventDefault(); c.setPointerCapture(e.pointerId); this.act('down', e.pointerId, ...at(e)); }); c.addEventListener('pointermove', e => { if (this.film) this.act('move', e.pointerId, ...at(e)); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) c.addEventListener(end, e => { this.act('up', e.pointerId); }); this.wheel(c, at); this.byKeys(); this.root.addEventListener('contextmenu', e => e.preventDefault());
  }
  /** A mouse is one finger. The wheel is two, on both sides of the pointer: up and down they go apart and together, sideways (Shift) they turn. A moment after the last step they let go. */
  private wheel(c: HTMLElement, at: (e: WheelEvent) => [number, number]) {
    const IDS = [-2, -3], START = .1; let apart = 0, turn = 0, end = 0; const lift = () => { if (!apart) return; apart = 0; for (const id of IDS) this.act('up', id); };
    c.addEventListener('wheel', e => {
      if (!this.film) return; e.preventDefault(); const [x, y] = at(e), by = e.deltaMode === 1 ? 33 : 1, /* with Shift some browsers give the way sideways, others do not */ side = e.shiftKey && !e.deltaX, dx = side ? e.deltaY : e.deltaX, dy = side ? 0 : e.deltaY, two = (what: 'down' | 'move') => IDS.forEach((id, i) => { const s = i ? apart : -apart; this.act(what, id, at_(x + Math.cos(turn) * s), at_(y + Math.sin(turn) * s)); });
      if (!apart) { apart = START; turn = 0; two('down'); } apart = Math.max(START / 4, Math.min(START * 4, apart * Math.exp(-dy * by / (e.ctrlKey ? 60 : 400)))); turn -= dx * by / 400; two('move'); clearTimeout(end); end = window.setTimeout(lift, 250);
    }, { passive: false });
  }
  /** The picture has the focus: the arrows move a mark, with Shift in long steps, and Enter is the finger, for as long as it is held. The same as in Watch. */
  private byKeys() {
    const c = this.picture, mark = el('i', 'mark'), KEY = -1; let x = .5, y = .5, held = false; c.tabIndex = 0; const go = (what: 'down' | 'move') => { const [w, h] = this.film!.fingers.pad; this.act(what, KEY, at_((x - .5) * 2 * w), at_((.5 - y) * 2 * h)); }, lift = () => { if (held) { held = false; this.act('up', KEY); } };
    const show = () => { if (!mark.parentNode) this.place.append(mark); const a = c.getBoundingClientRect(), b = this.place.getBoundingClientRect(); mark.style.transform = `translate(${a.x - b.x + x * a.width}px,${a.y - b.y + y * a.height}px)`; };
    c.addEventListener('keydown', e => {
      if (!this.film || e.ctrlKey || e.metaKey || e.altKey) return; const z = e.shiftKey ? .1 : .02, d = ({ ArrowLeft: [-z, 0], ArrowRight: [z, 0], ArrowUp: [0, -z], ArrowDown: [0, z] } as Record<string, number[]>)[e.key];
      if (d) { e.preventDefault(); x = Math.max(0, Math.min(1, x + d[0])); y = Math.max(0, Math.min(1, y + d[1])); show(); if (held) go('move'); } else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !held) { held = true; show(); go('down'); } }
    });
    c.addEventListener('keyup', e => { if (e.key === 'Enter') lift(); }); c.addEventListener('blur', () => { lift(); mark.remove(); }); /* a hand on the picture takes over: no frame round it */ this.place.addEventListener('pointerdown', () => c.blur());
  }
  /** On a keyboard: 1 to 8 the pads, Q W E R the effects, H Hold, L the bar of the hand, C the colours, the space bar the tempo, + and - one more and one less, Escape back. */
  private keys = (e: KeyboardEvent) => {
    const f = this.film; if (!f || e.ctrlKey || e.metaKey || e.altKey) return; const down = e.type === 'keydown', k = e.key.toLowerCase(), h = KEYS.indexOf(k); if (h >= 0) { if (!e.repeat) { if (!f.fingers.stay) this.press(HOLDS[h], down); else if (down) this.press(HOLDS[h], !f.held.has(HOLDS[h])); } return; } if (!down || e.repeat) return;
    if (k === 'escape') whole.on ? whole.leave() : this.close(); else if (k >= '1' && k <= '8' && k.length === 1) { const q = this.bank.pads[+k - 1]; if (q) this.act('call', q.theme, q.scene); this.paint(); } else if (k === 'h') this.stay(!f.fingers.stay); else if (k === 'l') this.loop(); else if (k === 'c') { this.panel(this.tints); this.wake(); } else if (k === '+' || k === '=' || k === '-') { this.act('pace', k === '-' ? -1 : 1); this.paint(); } else if (k === ' ' && !(e.target as Element).closest?.('button')) { e.preventDefault(); this.act('tap'); }
  };

  // ---- in and out ----
  open() {
    if (this.film) return; const from = this.given = host.give(), f = this.film = new PlayFilm(host, this.house.state()); f.seen = true; f.calm = from.calm; f.show = (p, much) => this.show(p, much); f.takes(); f.warm(f.s.work.theme);
    this.house.open(); this.house.box.append(this.root); this.display.look(); this.outKey.hidden = !fits() && !this.display.there; const on = f.on; this.bank = BANKS.find(b => b.pads.some(p => p.theme === on.theme && p.scene === on.scene)) ?? BANKS[0]; this.names(); this.last = 0; const c = this.picture, old = from.stands; if (old) { c.width = old.width; c.height = old.height; } const g = c.getContext('2d', { alpha: false })!; g.globalAlpha = 1; if (old) g.drawImage(old, 0, 0); else g.fillRect(0, 0, c.width, c.height);
    if (f.s.work.source !== host.sounds.on) void this.source(f.s.work.source === 'file' && !host.sounds.file ? 'none' : f.s.work.source); else host.sounds.again(f.beat);
    const back = () => { if (document.hidden) { this.act('none'); this.stay(false); } else { const of = this.halted ? null : this.film?.s.work.source; if (of && of !== host.sounds.on) void this.source(of); } }; document.addEventListener('visibilitychange', back); addEventListener('keydown', this.keys); addEventListener('keyup', this.keys); this.stop = [() => document.removeEventListener('visibilitychange', back), () => { removeEventListener('keydown', this.keys); removeEventListener('keyup', this.keys); }];
    this.panel(null); this.root.classList.add('away'); this.wake(); this.paint(); this.display.start(); /* a picture that is on its way can come before the first step */ this.size(); this.frame = requestAnimationFrame(this.tick); (this.rows ? this.main : this.sign).focus({ preventScroll: true });
  }
  close() {
    const f = this.film; if (!f) return; this.stay(false); const { work } = f.state; /* before the end: it stops the bar that repeats, and the film keeps it */ cancelAnimationFrame(this.frame); this.stop.forEach(s => s()); const still = this.halted; this.film = null; this.halted = false; whole.leave(); this.display.end(); f.end(); this.output.close(); this.layout(); this.root.remove(); this.down.clear(); this.house.close(work, f.stats.shown || this.given?.goes ? { picture: this.picture, calm: f.calm } : undefined, still);
  }
  private tick = (now: number) => {
    const f = this.film; if (!f) return; this.frame = requestAnimationFrame(this.tick); const dt = this.last && !f.waits && !this.halted ? Math.min(.1, (now - this.last) / 1000) : 0; this.last = now; this.layout(); const [w, h] = this.size(); if (w < 2 || h < 2) return; { const m = Math.min(w, h), pad: [number, number] = [w / m / 2, h / m / 2], d = seconds(dt), b = heard(host.sounds.hear()); if (f.fingers.pad[0] !== pad[0] || f.fingers.pad[1] !== pad[1]) this.act('size', ...pad); const a = this.acts; this.acts = []; host.sounds.tick(f.beat + d / f.long, f.long, f.s.work.seed); this.display.step(d, b, a); f.tick(d, b, w, h); if (this.steps++ % this.display.every === 0) f.draw(this.display.less); } this.paint(); if (!this.root.classList.contains('away') && this.idle(performance.now())) this.rest();
  };
  /** The px that are drawn. With another screen the picture has the shape of that one. A window gets its pictures from here, so they are as large as it; a TV draws its own. */
  private size(): [number, number] {
    { const w = this.root.clientWidth, on = w > this.root.clientHeight, l = this.root.classList; l.toggle('lies', on); l.toggle('tight', on && w < 752); } const o = this.other(), d = Math.min(3, devicePixelRatio || 1); if (o) { const v = String(+(o[0] / o[1]).toFixed(3)); if (this.root.style.getPropertyValue('--shape') !== v) this.root.style.setProperty('--shape', v); }
    const W = this.place.clientWidth, H = this.place.clientHeight, k = o ? Math.min(W / o[0], H / o[1]) : 1, a = o ? Math.round(o[0] * k) : W, b = o ? Math.round(o[1] * k) : H, s = this.picture.style, sw = `${a}px`, sh = `${b}px`; if (s.width !== sw) s.width = sw; if (s.height !== sh) s.height = sh; return o && this.output.on ? o : [Math.round(a * d), Math.round(b * d)];
  }
  private show(p: CanvasImageSource, much: number) {
    const c = this.picture, d = Math.min(3, devicePixelRatio || 1), w = Math.max(1, Math.round(parseFloat(c.style.width) * d)), h = Math.max(1, Math.round(parseFloat(c.style.height) * d)); resize(c, w, h); const g = c.getContext('2d', { alpha: false })!; g.globalAlpha = much; g.drawImage(p, 0, 0, w, h); const o = this.output.on ? this.output.size() : null; if (o) this.output.show(p, much, ...o);
  }
}
/** vdo mounts Play over its own wrapper, and the door stands in the top row of Watch. */
export function doors(shell: Shell) {
  if (shell.m.id !== 'vdo') return; wide(shell); if (LOOK.layout === 'rows') { inPlaces(shell); return; } const out = shell.root.querySelector('.sf-out'); if (!out) return;
  const play = new Play({ box: document.body, state: () => shell.run.s as St, open: () => { shell.root.hidden = true; }, close: (work, last) => { shell.root.hidden = false; shell.run.put(q => ({ ...q, work })); host.resume(last); shell.run.settle(); door.focus({ preventScroll: true }); } }), door = key('play-door', P.play, () => play.open()); out.before(door); shell.top.unshift(door); Object.assign(globalThis, { play }); /* for the tests */
}
/** In the named places: Play stands in the same frame, under the bar, and the key `play` in the bar opens and closes it. */
function inPlaces(shell: Shell) {
  const door = () => shell.root.querySelector<HTMLElement>('[data-slot=bar] [data-name=play]'), turn = (on: boolean) => { shell.over_ = on ? () => play.close() : null; shell.root.toggleAttribute('data-play', on); shell.f.refresh(); };
  const play: Play = new Play({ box: shell.root, state: () => shell.run.s as St, open: () => { if (whole.on) whole.leave(); turn(true); }, close: (work, last, still) => { turn(false); shell.run.put(q => ({ ...q, work })); host.resume(last); if (still) shell.m.sound?.stop(); shell.run.settle(); shell.f.refresh(); door()?.focus({ preventScroll: true }); } });
  shell.keys.set('play', () => ({ name: P.play, on: !!shell.over_, act: () => shell.over_ ? shell.over_() : play.open() })); shell.f.refresh(); Object.assign(globalThis, { play }); // for the tests
}

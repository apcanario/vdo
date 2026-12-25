// The page of Play: the picture on top, under it the banks, the pads, the effects and the tempo. It stands beside the wrapper and not in it: Watch is
// the app as it was. The door to Play is one button in the top row of Watch, and the door back has the same place.
import { host } from '../mirrors/vdo/host.ts';
import type { St } from '../mirrors/vdo/types.ts';
import type { Shell } from '../shell/shell.ts';
import { el } from '../shell/panel.ts';
import { THEMES } from '../themes/index.ts';
import { NAME } from '../words.ts';
import { banks, PADS, type Bank } from './banks.ts';
import { BAR } from './beat.ts';
import { PlayFilm } from './film.ts';
import { HOLDS, type Hold } from './mix.ts';
import { fits, Output } from './output.ts';
import { P } from './words.ts';

const KEYS = ['q', 'w', 'e', 'r'], BANKS = banks(THEMES);
type Key = HTMLButtonElement;
const key = (cls: string, name: string, does?: () => void): Key => { const b = el('button', cls, name); b.type = 'button'; if (does) b.addEventListener('click', does); return b; };
/** It answers when the finger comes down, not when it goes; a key of the keyboard and a screen reader give a click. */
const quick = (b: Key, does: () => void) => { let at = -1e9; b.addEventListener('pointerdown', e => { if (e.button) return; at = performance.now(); does(); }); b.addEventListener('click', () => { if (performance.now() - at > 800) does(); }); };
export class Play {
  root = el('div', 'play strip-frame'); film: PlayFilm | null = null; readonly output = new Output(); private shell: Shell; private picture = el('canvas'); private place = el('div', 'play-place'); private note = el('p', 'play-note'); private frame = 0; private last = 0; private clock = 0;
  private bank: Bank = BANKS[0]; private themes: Key[] = []; private pads: { b: Key; n: HTMLElement; name: HTMLElement; line: HTMLElement; key: string }[] = []; private holds = new Map<Hold, Key>(); private keep = key('', P.hold); private tempo = el('b'); private pin = el('i', 'pin'); private tapKey!: Key; private sources = new Map<'beat' | 'mic' | 'file', Key>(); private outKey!: Key; private said = ''; private stop: (() => void)[] = [];
  constructor(shell: Shell) { this.shell = shell; this.build(); }

  private build() {
    const top = el('div', 'play-top'), hand = el('div', 'play-hand'), row = (cls: string, name: string) => { const r = el('div', cls); r.setAttribute('role', 'group'); r.setAttribute('aria-label', name); hand.append(r); return r; };
    top.append(el('strong', '', NAME), key('play-door', P.watch, () => this.close()), this.outKey = key('play-out', P.output, () => this.out())); this.outKey.hidden = !fits(); this.picture.setAttribute('role', 'img'); this.picture.setAttribute('aria-label', P.picture); this.note.setAttribute('role', 'status'); this.note.hidden = true; this.place.append(this.picture, this.note);
    const b = row('play-banks', P.bank); for (const t of THEMES) { const k = key('', t.name); quick(k, () => this.turn(t.id)); this.themes.push(k); b.append(k); }
    const p = row('play-pads', P.scenes); for (let i = 0; i < PADS; i++) { const k = key('pad', ''), n = el('b', '', String(i + 1)), name = el('span'), line = el('em'); k.append(el('i', 'pin'), n, name, line); quick(k, () => { const q = this.bank.pads[i]; if (q) this.film?.call(q.theme, q.scene); this.paint(); }); this.pads.push({ b: k, n, name, line, key: '' }); p.append(k); }
    const e = row('play-holds', P.effects); for (const h of HOLDS) { const k = key('', P[h]); k.append(el('i', 'pin')); const on = (v: boolean) => { this.film?.hold(h, v); k.setAttribute('aria-pressed', String(v)); }; k.setAttribute('aria-pressed', 'false');
      // a finger that slides over to the next key takes the effect along; with Hold a tap leaves it on, and the next tap takes it away
      let now: Hold | null = null; const set = (x: Hold | null) => { if (x === now) return; if (now) this.press(now, false); now = x; if (x) this.press(x, true); };
      k.addEventListener('pointerdown', ev => { if (ev.button) return; if (this.film?.fingers.stay) { this.press(h, !this.film.held.has(h)); return; } k.setPointerCapture(ev.pointerId); set(h); }); k.addEventListener('pointermove', ev => { if (!now) return; const at = document.elementFromPoint(ev.clientX, ev.clientY); for (const [x, b] of this.holds) if (b.contains(at)) set(x); }); for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) k.addEventListener(end, () => set(null)); k.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); on(true); } }); k.addEventListener('keyup', () => on(false)); this.holds.set(h, k); e.append(k); } quick(this.keep, () => this.stay(!this.film?.fingers.stay)); this.keep.append(el('i', 'pin')); this.keep.setAttribute('aria-pressed', 'false'); e.append(this.keep);
    const t = row('play-tempo', P.sound); this.tapKey = key('play-tap', ''); const figure = el('div', 'play-figure'); figure.append(this.pin, this.tempo); this.tapKey.append(figure, el('span', '', P.tap)); quick(this.tapKey, () => { this.film?.tap(); this.paint(); }); t.append(this.tapKey); for (const s of ['beat', 'mic', 'file'] as const) { const k = key('', P[s], () => void this.listen(s)); k.append(el('i', 'pin')); this.sources.set(s, k); t.append(k); }
    this.root.append(top, this.place, hand); this.fingers();
  }
  private press(h: Hold, on: boolean) { this.film?.hold(h, on); this.holds.get(h)!.setAttribute('aria-pressed', String(on)); }
  /** Hold: the hand and the effects stay when the finger goes. Off: all of it swings back. */
  private stay(on: boolean) { const f = this.film; this.keep.setAttribute('aria-pressed', String(on)); if (!f) return; if (on) f.fingers.stay = true; else { f.fingers.release(f.t, f.beat); for (const h of [...f.held]) this.press(h, false); } }
  /** Eight pads of this theme. The theme that is shown already: its next eight. */
  private turn(theme: string) { const l = BANKS.filter(b => b.theme === theme), i = l.indexOf(this.bank); this.bank = l[(i + 1) % l.length]; this.film?.warm(theme); this.names(); this.paint(); }
  private names() {
    THEMES.forEach((t, i) => { const l = BANKS.filter(b => b.theme === t.id), at = l.indexOf(this.bank), k = this.themes[i]; k.textContent = t.name; k.append(el('i', 'pin')); if (l.length > 1) k.append(el('small', '', `${Math.max(0, at) + 1}/${l.length}`)); k.setAttribute('aria-pressed', String(at >= 0)); });
    this.pads.forEach((p, i) => { const q = this.bank.pads[i]; p.b.disabled = !q; p.name.textContent = q?.name ?? ''; p.key = ''; });
  }
  /** What the keys show. It changes the page only where something is another one. */
  private paint() {
    const f = this.film; if (!f) return; const on = f.on, c = f.waiting, beat = f.beat - Math.floor(f.beat), hit = beat < .18; if (this.pin.classList.contains('lit') !== hit) this.pin.classList.toggle('lit', hit); const n = String(Math.round(60 / f.long)); if (this.tempo.textContent !== n) { this.tempo.textContent = n; this.tapKey.setAttribute('aria-label', P.tempo(+n)); }
    this.pads.forEach((p, i) => { const q = this.bank.pads[i], is = q && q.theme === on.theme && q.scene === on.scene, waits = q && c && q.theme === c.theme && q.scene === c.scene, k = waits ? hit ? 'waits lit' : 'waits' : is ? 'on' : 'off'; if (p.key !== k) { p.key = k; p.b.className = `pad ${k}`; p.b.setAttribute('aria-pressed', String(!!is)); if (q) p.b.setAttribute('aria-label', waits ? P.waits(q.name) : is ? P.on(q.name) : q.name); } if (waits) p.line.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - (c.at - f.beat) / BAR)).toFixed(3)})`; });
    THEMES.forEach((t, i) => { const p = this.themes[i].querySelector('.pin'), v = t.id === on.theme; if (p && p.classList.contains('lit') !== v) p.classList.toggle('lit', v); });
    const o = host.sounds.on; for (const [s, k] of this.sources) { const v = String(o === s); if (k.getAttribute('aria-pressed') !== v) k.setAttribute('aria-pressed', v); } const w = this.output.on; if (this.outKey.getAttribute('aria-pressed') !== String(w)) this.outKey.setAttribute('aria-pressed', String(w)); if (host.sounds.note && host.sounds.note !== this.said) this.say(this.said = host.sounds.note); else if (!host.sounds.note) this.said = '';
  }
  private say(t: string) { this.note.textContent = t; this.note.hidden = false; clearTimeout(this.clock); this.clock = window.setTimeout(() => { this.note.hidden = true; }, Math.max(2600, t.length * 60)); }
  private async listen(s: 'beat' | 'mic' | 'file') {
    const f = this.film; if (!f) return; if (host.sounds.on === s) { await f.source('none'); this.paint(); return; }
    if (s === 'file') { const got = await this.pick(); if (!got) return; try { await host.sounds.load(got); } catch (e) { this.say((e as Error).message); return; } } if (this.film === f) await f.source(s); this.paint();
  }
  private pick(): Promise<File | null> { return new Promise(ok => { const i = el('input'); i.type = 'file'; i.accept = 'audio/*,video/mp4'; i.hidden = true; const end = () => { i.remove(); ok(i.files?.[0] ?? null); }; i.addEventListener('change', end); i.addEventListener('cancel', end); this.root.append(i); i.click(); }); }
  private out() { if (this.output.on) this.output.close(); else if (this.output.open(NAME)) this.say(P.outputOn); else this.say(P.noWindow); this.paint(); }

  private fingers() {
    // all of the place is the pad, also where the picture is a band because it has the shape of the other window
    const c = this.place, at = (e: PointerEvent): [number, number] => { const r = c.getBoundingClientRect(), f = this.film!.fingers; return [((e.clientX - r.x) / r.width - .5) * 2 * f.w, (.5 - (e.clientY - r.y) / r.height) * 2 * f.h]; };
    c.addEventListener('pointerdown', e => { const f = this.film; if (!f || e.button) return; e.preventDefault(); c.setPointerCapture(e.pointerId); f.fingers.down(e.pointerId, ...at(e), f.t, f.beat); }); c.addEventListener('pointermove', e => { const f = this.film; if (f) f.fingers.move(e.pointerId, ...at(e), f.t, f.long); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) c.addEventListener(end, e => { const f = this.film; if (f) f.fingers.up(e.pointerId, f.t, f.beat); }); this.root.addEventListener('contextmenu', e => e.preventDefault());
  }
  /** On a keyboard: 1 to 8 the pads, Q W E R the effects, the space bar the tempo, Escape back. */
  private keys = (e: KeyboardEvent) => {
    const f = this.film; if (!f || e.ctrlKey || e.metaKey || e.altKey) return; const down = e.type === 'keydown', k = e.key.toLowerCase(), h = KEYS.indexOf(k); if (h >= 0) { if (!e.repeat) { if (!f.fingers.stay) this.press(HOLDS[h], down); else if (down) this.press(HOLDS[h], !f.held.has(HOLDS[h])); } return; } if (!down || e.repeat) return;
    if (k === 'escape') this.close(); else if (k >= '1' && k <= '8' && k.length === 1) { const q = this.bank.pads[+k - 1]; if (q) f.call(q.theme, q.scene); this.paint(); } else if (k === 'h') this.stay(!f.fingers.stay); else if (k === ' ' && !(e.target as Element).closest?.('button')) { e.preventDefault(); f.tap(); }
  };

  // ---- in and out ----
  open() {
    if (this.film) return; const run = this.shell.run; host.on = false; this.film = new PlayFilm(host, run.s as St); const f = this.film; f.show = (p, much) => this.show(p, much); f.warm(f.s.work.theme);
    this.shell.root.hidden = true; document.body.append(this.root); const on = f.on; this.bank = BANKS.find(b => b.pads.some(p => p.theme === on.theme && p.scene === on.scene)) ?? BANKS[0]; this.names(); this.last = 0; const g = this.picture.getContext('2d', { alpha: false })!; g.globalAlpha = 1; g.fillRect(0, 0, this.picture.width, this.picture.height);
    if (f.s.work.source !== host.sounds.on) void f.source(f.s.work.source === 'file' && !host.sounds.file ? 'none' : f.s.work.source);
    const back = () => { if (document.hidden) { f.fingers.none(f.t, f.beat); this.stay(false); } else if (f.s.work.source !== host.sounds.on) void f.source(f.s.work.source); }; document.addEventListener('visibilitychange', back); addEventListener('keydown', this.keys); addEventListener('keyup', this.keys); this.stop = [() => document.removeEventListener('visibilitychange', back), () => { removeEventListener('keydown', this.keys); removeEventListener('keyup', this.keys); }];
    this.paint(); this.frame = requestAnimationFrame(this.tick); this.root.querySelector<Key>('.play-door')!.focus({ preventScroll: true });
  }
  close() {
    const f = this.film; if (!f) return; this.stay(false); cancelAnimationFrame(this.frame); this.stop.forEach(s => s()); this.film = null; f.end(); this.output.close(); this.root.remove(); this.shell.root.hidden = false; const s = f.state; this.shell.run.put(q => ({ ...q, work: s.work })); host.on = true; this.shell.run.settle(); this.shell.root.querySelector<Key>('.play-door')?.focus({ preventScroll: true });
  }
  private tick = (now: number) => {
    const f = this.film; if (!f) return; this.frame = requestAnimationFrame(this.tick); const dt = this.last && !f.waits ? Math.min(.1, (now - this.last) / 1000) : 0; this.last = now; const [w, h] = this.size(); if (w < 2 || h < 2) return; f.step(dt, w, h); this.paint();
  };
  /** The px that are drawn. While the picture has a window of its own, it has the shape of that one. */
  private size(): [number, number] {
    const d = Math.min(3, devicePixelRatio || 1), W = this.place.clientWidth, H = this.place.clientHeight, o = this.output.on ? this.output.size() : null, k = o ? Math.min(W / o[0], H / o[1]) : 1, a = o ? o[0] * k : W, b = o ? o[1] * k : H, s = this.picture.style, sw = `${a}px`, sh = `${b}px`; if (s.width !== sw) s.width = sw; if (s.height !== sh) s.height = sh; return o ?? [Math.round(a * d), Math.round(b * d)];
  }
  private show(p: CanvasImageSource, much: number) {
    const c = this.picture, d = Math.min(3, devicePixelRatio || 1), w = Math.max(1, Math.round(parseFloat(c.style.width) * d)), h = Math.max(1, Math.round(parseFloat(c.style.height) * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d', { alpha: false })!; g.globalAlpha = much; g.drawImage(p, 0, 0, w, h); const o = this.output.on ? this.output.size() : null; if (o) this.output.show(p, much, ...o);
  }
}
/** The door in the top row of Watch. */
export function doors(shell: Shell) { if (shell.m.id !== 'vdo') return; const out = shell.root.querySelector('.sf-out'), play = new Play(shell); if (!out) return; out.before(key('play-door', P.play, () => play.open())); Object.assign(globalThis, { play }); /* for the tests */ }

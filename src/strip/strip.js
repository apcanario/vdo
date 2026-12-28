// The strip: one huge slider under the thumb, the options that slide past its point, and the frame that holds
// them (Simple, Advanced, the panel). No app is in here. Plain ES module, no dependency.
//
//   import { Strip, frame, NUM, STEP } from './strip.js';
//
// An option (what the strip can set) is a plain object:
//   { k, name, min, max, get(), set(v), say(v),   needed: k, name, min, max, get, set
//     unit, sub, tk, every, step, fig,      how the scale runs; spread NUM or STEP to get them. fig: the steps are figures, so they are large
//     home,                                 the value it starts with: it has a longer tick once the value has left it
//     toggle(v), block(v) -> [word, on],    steps that are switched on and off (any mix): a full block is on, a frame is off; the middle only looks
//     lock,                                 a name; a small lock shows while strip.locked has it
//     pad: { down(u, c), move(u, c), up(), draw(g, strip, off) } }   the strip is a playing surface: u along it, c across, 0 to 1
// Values are whole numbers. An app that has 0 to 1, or a list, turns them in get and set.
import { noThrow } from '../../lib/strokes.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

/** Numbers: 8 px for 1, a figure at each 10. */
export const NUM = { unit: 8, sub: 1, tk: n => n % 10 === 0 ? 2 : n % 5 === 0 ? 1 : 0, every: 10, min: 0, max: 100, fig: true };
/** Steps: 78 px for 1, a figure or a word on each. */
export const STEP = { unit: 78, sub: 8, tk: n => n % 8 === 0 ? 2 : n % 4 === 0 ? 1 : 0, every: 1, step: true };

/** Both modes. strip.css has the same values as custom properties; the ones on the element win. */
export const COLOURS = {
  dark: { plane: '#2c2c31', shut: '#1a1a1d', mark: '#f2f2f0', soft: '#a9a9b0', ink: '#f2f2f0', accent: '#ff6b6b' },
  light: { plane: '#f6f5f1', shut: '#cfcec9', mark: '#1a1a1d', soft: '#5c5c63', ink: '#1a1a1d', accent: '#c9342f' },
};
const PROPS = { plane: '--strip-plane', shut: '--strip-shut', mark: '--strip-mark', soft: '--strip-soft', ink: '--strip-ink', accent: '--strip-accent' };

// ---- the numbers of the feel; SPEC.md names each ----
const BIG = 46, WORD = 28, WEIGHT = 400, POINT = 3.5; // the size of figures and of words, px; the point over the chosen one
const FAR = 4, TAP = 6, NEAR = 26, STALE = 80, RUN = { step: 130, num: 230 }, HOLD = 26, GO = { tap: 90, key: 60, follow: 80, words: 75 };

export class Strip {
  /** o: { upright, left, still, zoom(), before(option), after(option, moved), chosen(option), log(text), fingerWords } */
  constructor(o = {}) {
    this.o = o; this.words = []; this.pos = 0; this.cur = 0; this.swell = 0.3; this.push = 0; this.bump = 0; this.rects = []; this.locked = new Set(); this.col = COLOURS.dark;
    const b = this.box = document.createElement('div'); b.className = 'strip';
    this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true');
    this.line = document.createElement('div'); this.line.className = 'strip-words'; this.line.setAttribute('role', 'radiogroup'); this.line.setAttribute('aria-label', o.wordsLabel ?? 'What the strip sets'); this.line.dataset.t = 'options';
    this.rule = document.createElement('div'); this.rule.className = 'strip-ruler'; this.rule.tabIndex = 0; this.rule.dataset.t = 'strip';
    b.append(this.cv, this.line, this.rule); this.g = this.cv.getContext('2d');
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(b); this.bind();
  }
  get V() { return !!this.o.upright; }
  get word() { return this.words[this.cur]; }
  get busy() { return !!(this.held || this.h || this.spin || this.slide); }
  say(x) { this.o.log && this.o.log(x); }
  rng(w) { return { lo: w.min, hi: w.max, ...(w.range ? w.range() : {}) }; }
  destroy() { this.ro.disconnect(); cancelAnimationFrame(this.raf); this.box.remove(); }

  /** Reads the colours again: call it after the mode has changed. */
  paint() {
    const cs = getComputedStyle(this.box), c = {}; for (const k in PROPS) c[k] = cs.getPropertyValue(PROPS[k]).trim() || (this.o.colours ? this.o.colours()[k] : COLOURS[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'][k]); // out of the page, as in Advanced, no style reaches it
    this.col = c; this.kick();
  }
  size() {
    const b = this.box, w = b.clientWidth, h = b.clientHeight; if (!w || !h) return;
    this.W = w; this.H = h; this.dpr = Math.min(3, window.devicePixelRatio || 1); this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr);
    if (this.V) { this.R = Math.min(124, w * 0.46); this.O = w - this.R; this.L = h; } else { this.R = Math.min(108, h - 44); this.O = h - this.R; this.L = w; }
    const s = this.rule.style, l = this.line.style;
    if (this.V) { s.cssText = `${this.o.left ? 'left' : 'right'}:0;top:0;bottom:0;width:${this.R}px`; l.cssText = `${this.o.left ? 'right' : 'left'}:0;top:0;bottom:0;width:${this.O}px`; }
    else { s.cssText = `left:0;right:0;bottom:0;height:${this.R}px`; l.cssText = `left:0;right:0;top:0;height:${this.O}px`; }
    this.touch(); this.paint(); this.draw();
  }
  touch() { const w = this.word; this.box.toggleAttribute('data-up', !!this.V); this.rule.style.touchAction = w && w.pad ? 'none' : this.V ? 'pan-x' : 'pan-y'; this.line.style.touchAction = this.V ? 'pan-x' : 'pan-y'; this.rule.setAttribute('aria-orientation', this.V ? 'vertical' : 'horizontal'); }

  /** The options, and the one that is chosen. Call it again when the list changes. */
  set(words, k) {
    if (this.spin) this.end(); const inside = this.line.contains(document.activeElement);
    this.words = words; this.cur = Math.max(0, words.findIndex(w => w.k === k)); this.pos = this.cur; this.slide = this.jump = null;
    this.line.replaceChildren(...words.map((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', w.name); b.dataset.t = 'option ' + w.name; b.addEventListener('click', e => { if (e.detail === 0) this.choose(i); }); return b; }));
    this.touch(); this.aria(); if (inside) this.line.children[this.cur]?.focus({ preventScroll: true }); this.kick();
  }

  // ---- drawing ----
  // The strip is a scale: large figures, or short words for a choice, all of one size. The chosen one stands in the middle, white, with one small
  // point in the accent over it; the others are grey. No needle, no picture.
  at(v, p, u, off) { const c = this.L / 2 + (off || 0); return this.V ? c - (v - p) * u : c + (v - p) * u; }
  bar(a, c, wa, wc) { const g = this.g; if (this.V) g.fillRect(this.o.left ? this.R - c - wc : this.W - this.R + c, a, wc, wa); else g.fillRect(a, this.O + c, wa, wc); }
  /** The middle of the strip, across it. */
  get mid() { return this.V ? (this.o.left ? this.R / 2 : this.W - this.R / 2) : this.O + this.R / 2 + 4; }
  draw() {
    const g = this.g, C = this.col; if (!this.W || !this.words.length) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.W, this.H); g.fillStyle = C.plane; this.bar(0, 0, this.L, this.R);
    const n = this.words.length - 1, q = clamp(this.pos, 0, n), j = this.jump || { a: Math.floor(q), b: Math.ceil(q) }, u = j.a === j.b ? 0 : (this.pos - j.a) / (j.b - j.a), s = Math.sign(j.b - j.a);
    this.ruler(this.words[j.a], -u * s * (this.L + 24)); if (j.a !== j.b) this.ruler(this.words[j.b], (1 - u) * s * (this.L + 24));
    if (!this.word.pad) { const r = POINT + (calm() ? 0 : 1.2 * (this.swell - 0.3) + this.bump / 5), x = this.V ? (this.o.left ? this.R - 9 : this.O + 9) : this.L / 2, y = this.V ? this.L / 2 : this.O + 14; g.fillStyle = C.accent; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    this.V ? this.column() : this.row();
  }
  /** The lines of a text in a room, and the largest size at which it fits: one line, or two at a space. */
  lay(t, size, room) {
    const g = this.g, w = (s, z) => { g.font = `${WEIGHT} ${z}px ${FONT}`; return g.measureText(s).width; }, fit = (l, z) => Math.min(z, ...l.map(s => z * room / Math.max(1, w(s, z)))), one = [t], a = fit(one, size), words = t.split(' '); if (a >= size * 0.8 || words.length < 2) return { l: one, z: a };
    let two = one, best = 1e9; for (let i = 1; i < words.length; i++) { const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')], m = Math.max(...l.map(s => s.length)); if (m < best) { best = m; two = l; } }
    const b = fit(two, Math.min(size, 24)); return b > a ? { l: two, z: b } : { l: one, z: a };
  }
  /** One size for all steps of an option, so that no word is louder than the next. */
  sizeOf(w) { const r = this.rng(w), key = [r.lo, r.hi, w.unit, this.R, this.V, this.dpr, r.hi - r.lo < 60 ? w.say?.(r.lo) + w.say?.(r.hi) : ''].join(), had = w.lay; if (had?.key === key) return had.z; const room = this.V ? this.R - 34 : w.unit - 14; let z = w.step ? (w.fig ? BIG : WORD) : BIG; for (let v = r.lo; v <= r.hi && v < r.lo + 60; v += w.step ? 1 : w.every) z = Math.min(z, Math.max(19, this.lay(this.figure(w, v)[0], z, w.step ? room : 1e4).z)); w.lay = { key, z }; return z; }
  said(w, v) { return w.say ? w.say(v) : String(v); }
  /** On a scale of numbers only the figure is large. A unit after a space ("40 min") stands once, small, under the chosen one. */
  figure(w, v) { const t = this.said(w, v), k = w.step ? -1 : t.indexOf(' '); return k < 0 ? [t, ''] : [t.slice(0, k), t.slice(k + 1)]; }
  /** The room that a text of this size takes along the strip. */
  long(t, z) { if (this.V) return z * .8; const g = this.g; g.font = `${WEIGHT} ${z}px ${FONT}`; return g.measureText(t).width; }
  text(t, x, y, z, room) { const g = this.g, q = this.lay(t, z, room); g.font = `${WEIGHT} ${q.z}px ${FONT}`; g.textAlign = 'center'; q.l.forEach((s, i) => g.fillText(s, x, y + q.z * 0.355 + (i - (q.l.length - 1) / 2) * q.z * 1.16)); }
  ruler(w, off) {
    if (!w) return; const g = this.g, C = this.col, r = this.rng(w), p = w.p ?? w.get(), u = w.unit, X = v => this.at(v, p, u, off);
    if (w.pad) { g.fillStyle = C.plane; this.bar(off || 0, 0, this.L, this.R); g.fillStyle = g.strokeStyle = C.mark; w.pad.draw(g, this, off || 0); return; }
    const a = Math.max(0, off || 0), b = Math.min(this.L, this.L + (off || 0)); if (b <= a) return;
    g.save(); g.beginPath(); if (this.V) g.rect(this.o.left ? 0 : this.W - this.R, a, this.R, b - a); else g.rect(a, this.O, b - a, this.R); g.clip();
    const v1 = (this.L / 2 + Math.abs(off) + 90) / u, mid = this.L / 2 + (off || 0), now = Math.round(w.now ?? w.get()), z = this.sizeOf(w), cc = this.mid;
    // few and fine ticks, for numbers alone: they show that the scale moves between two figures. The start value has a longer one
    if (!w.step) for (let v = Math.ceil(Math.max(r.lo, p - v1) / (w.every / 2)) * w.every / 2; v <= Math.min(r.hi, p + v1); v += w.every / 2) { g.fillStyle = C.soft; this.bar(X(v) - 0.5, this.R - (v % w.every ? 7 : 12), 1, v % w.every ? 7 : 12); }
    if (w.home !== undefined && now !== w.home && w.home >= r.lo && w.home <= r.hi) { g.fillStyle = C.mark; this.bar(X(w.home) - 1, this.R - 16, 2, 16); }
    if (w.step) for (let v = Math.ceil(Math.max(r.lo, p - v1)); v <= Math.min(r.hi, p + v1); v++) {
      w.seen && w.seen(v); const x = X(v), on = now === v, px = this.V ? cc : x, py = this.V ? x : cc; g.fillStyle = g.strokeStyle = on ? C.mark : C.soft;
      if (w.block) { const [t, is] = w.block(v), W = Math.min(u - 10, this.V ? this.R - 34 : 1e3), H = Math.min(44, u - 10); if (is) { g.fillRect(px - W / 2, py - H / 2, W, H); g.fillStyle = C.plane; } else { g.lineWidth = on ? 2 : 1; g.strokeRect(px - W / 2 + 1, py - H / 2 + 1, W - 2, H - 2); } this.text(t, px, py, 18, W - 10); }
      else this.text(this.said(w, v), px, py, z, this.V ? this.R - 34 : u - 14);
    } else {
      // between two figures of the scale the value itself stands in the middle; a figure that comes near makes room for it
      const [top, unit] = this.figure(w, now), half = this.long(top, z) / 2;
      for (let v = Math.ceil(Math.max(r.lo, p - v1) / w.every) * w.every; v <= Math.min(r.hi, p + v1); v += w.every) { const x = X(v), d = Math.abs(x - mid), t = this.figure(w, v)[0], near = Math.max(z * (this.V ? 1.05 : 1.3), half + this.long(t, z) / 2 + 8 + (this.V && unit ? 16 : 0)); if (v === now && d < 1) continue; const k = clamp((d - near) / 14, 0, 1); if (!k) continue; g.globalAlpha = k; g.fillStyle = C.soft; this.text(t, this.V ? cc : x, this.V ? x : cc, z, 1e4); g.globalAlpha = 1; }
      g.fillStyle = C.mark; this.text(top, this.V ? cc : mid, this.V ? mid : cc, z, 1e4); if (unit) { g.fillStyle = C.soft; this.text(unit, this.V ? cc : mid, (this.V ? mid : cc) + z * .36 + 12, innerWidth < 900 ? 13 : 14, 1e4); }
    }
    g.restore();
  }
  val(w) { return this.said(w, Math.round(w.now ?? w.get())); }
  /** The words in a row: the chosen one in the middle, white; the others grey, all of one size. */
  row() {
    const g = this.g, C = this.col, base = this.O / 2 + 6; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `500 17px ${FONT}`; let x = 0;
    const it = this.words.map(w => { const lw = w.lock && this.locked.has(w.lock) ? 19 : 0, ww = g.measureText(w.name).width, q = { x, lw, ww, axis: x + lw + ww / 2 }; x += lw + ww + 26; return q; });
    const n = it.length - 1, q = clamp(this.pos, 0, n), a = Math.floor(q), b = Math.min(n, a + 1), off = this.W / 2 - lerp(it[a].axis, it[b].axis, q - a) - (this.pos - q) * 60;
    this.rects = it.map((t, i) => { const X = t.x + off, wd = t.lw + t.ww; if (X < this.W && X + wd > 0) { g.fillStyle = Math.round(q) === i ? C.ink : C.soft; if (t.lw) this.lockIcon(X, base, 14); g.fillText(this.words[i].name, X + t.lw, base); } return { a: X, b: X + wd }; }); this.buttons();
  }
  /** The words in a column beside the upright strip. */
  column() {
    const g = this.g, C = this.col, E = this.o.left ? this.R + 16 : this.O - 16, c = this.L / 2; g.textAlign = this.o.left ? 'left' : 'right'; g.textBaseline = 'alphabetic';
    this.rects = this.words.map((w, i) => { const y = c + (i - this.pos) * 48; if (y > 14 && y < this.L - 14) { g.fillStyle = Math.round(this.pos) === i ? C.ink : C.soft; g.font = `500 17px ${FONT}`; g.fillText(w.name, E, y + 6); if (w.lock && this.locked.has(w.lock)) { const m = g.measureText(w.name).width; this.lockIcon(this.o.left ? E + m + 7 : E - m - 21, y + 6, 14); } } return { a: y - 24, b: y + 24 }; }); this.buttons();
  }
  buttons() { [...this.line.children].forEach((b, i) => { const r = this.rects[i]; if (this.V) b.style.cssText = `left:0;right:0;top:${r.a}px;height:48px`; else { const w = Math.max(44, r.b - r.a); b.style.cssText = `left:${(r.a + r.b - w) / 2}px;width:${w}px;top:0;bottom:0`; } }); }
  lockIcon(x, y, s) { const g = this.g; g.save(); g.translate(x, y); g.scale(s / 16, s / 16); g.strokeStyle = g.fillStyle; g.lineWidth = 1.9; g.beginPath(); g.moveTo(4, -9); g.lineTo(4, -11.5); g.arc(8, -11.5, 4, Math.PI, 0); g.lineTo(12, -9); g.stroke(); g.fillRect(1.5, -9, 13, 9.5); g.restore(); }

  // ---- motion ----
  kick() { if (this.o.still) this.draw(); else if (!this.raf) this.raf = requestAnimationFrame(t => this.tick(t)); }
  tick(now) {
    this.raf = 0; if (!this.box.isConnected) return; const dt = Math.min(50, now - (this.last || now)); this.last = now; let more = false; const go = this.held ? 1 : 0.3;
    if (Math.abs(this.swell - go) > 0.01) { this.swell += (go - this.swell) * (1 - Math.exp(-dt / 70)); more = true; } else this.swell = go;
    if (this.bump > 0.2) { this.bump *= Math.exp(-dt / 60); more = true; } else this.bump = 0;
    if (this.spin) { const s = this.spin, w = s.w; w.p = s.to + (w.p - s.to) * (calm() ? 0 : Math.exp(-dt / s.tau)); if (Math.abs(w.p - s.to) * w.unit < 0.35) { w.p = s.to; this.spin = null; if (!s.quiet) this.put(w); this.settle(w); } else { if (!s.quiet) this.put(w); more = true; } }
    if (this.slide) { this.pos = this.slide.to + (this.pos - this.slide.to) * (calm() ? 0 : Math.exp(-dt / GO.words)); if (Math.abs(this.pos - this.slide.to) < 0.004) { this.pos = this.slide.to; this.slide = this.jump = null; this.arrive(); } else more = true; }
    this.draw(); if (more || this.held) this.kick(); else this.last = 0;
  }
  /** One value moves: the app hears each whole step, in the same frame. */
  put(w) { const r = this.rng(w), v = Math.round(clamp(w.p, r.lo, r.hi)); if (v === w.now) return; const old = w.now; w.now = v; if (old !== undefined && w.tk(v * w.sub) === 2) { this.bump = calm() ? 0 : 9; navigator.vibrate && navigator.vibrate(w.step ? 8 : 4); } w.set(v); this.aria(); }
  begin(w) { if (w.now === undefined) { w.now = w.from = Math.round(w.get()); w.p ??= w.now; this.o.before && this.o.before(w); } }
  settle(w) { const moved = w.now !== undefined && w.now !== w.from, v = w.now; w.now = w.p = undefined; if (moved) this.say('strip ' + w.name + ' = ' + (w.say ? w.say(v) : v)); this.o.after && this.o.after(w, moved); this.aria(); this.kick(); }
  /** Ends a run at once, where it was going. */
  end() { const s = this.spin; if (!s) return; this.spin = null; s.w.p = s.to; if (!s.quiet) this.put(s.w); this.settle(s.w); }
  glide(w, to, tau = 110, quiet) { const r = this.rng(w); w.p ??= w.get(); this.spin = { w, to: clamp(Math.round(to), r.lo, r.hi), tau, quiet }; if (this.o.still) this.end(); this.kick(); }
  arrive() { this.cur = Math.round(clamp(this.pos, 0, this.words.length - 1)); this.pos = this.cur; this.touch(); this.aria(); this.say('option ' + this.word.name); this.o.chosen && this.o.chosen(this.word); this.kick(); }
  /** Goes to an option, by its place or its key. */
  choose(i) { this.end(); if (typeof i === 'string') i = this.words.findIndex(w => w.k === i); if (i < 0 || i >= this.words.length) return; if (Math.abs(i - this.pos) > 1) this.jump = { a: Math.round(clamp(this.pos, 0, this.words.length - 1)), b: i }; this.cur = i; this.slide = { to: i }; this.kick(); }
  /** The app has changed the value by itself (shuffle, undo): the strip turns to it. old: the value before. */
  follow(old) { const w = this.word; if (w && old !== undefined && old !== w.get() && !w.pad) { w.p = old; this.glide(w, w.get(), GO.follow, true); } else this.kick(); }
  aria() {
    const w = this.word, r = this.rule; if (!w) return; [...this.line.children].forEach((b, i) => { b.setAttribute('aria-checked', i === this.cur); b.tabIndex = i === this.cur ? 0 : -1; });
    r.setAttribute('aria-label', w.name); if (w.pad) { r.setAttribute('role', 'group'); for (const a of ['valuemin', 'valuemax', 'valuenow', 'valuetext']) r.removeAttribute('aria-' + a); return; }
    const q = this.rng(w), v = w.now ?? Math.round(w.get()); r.setAttribute('role', 'slider'); r.setAttribute('aria-valuemin', q.lo); r.setAttribute('aria-valuemax', q.hi); r.setAttribute('aria-valuenow', v); r.setAttribute('aria-valuetext', w.say ? w.say(v) : String(v));
  }

  // ---- fingers and keys ----
  bind() {
    const z = () => this.o.zoom ? this.o.zoom() : 1, m = e => (this.V ? -e.clientY : e.clientX) / z(), rel = e => { const b = this.rule.getBoundingClientRect(); return [(this.V ? e.clientY - b.top : e.clientX - b.left) / z(), (this.V ? e.clientX - b.left : e.clientY - b.top) / z()]; }, R = this.rule, part = e => rel(e).map((v, i) => v / (i ? this.R : this.L)); let d = null;
    // a flick is a throw for the browser, which then takes the next tap on any button away
    noThrow(this.box, '.strip:not([data-up]) > *', true); noThrow(this.box, '.strip[data-up] > *', true);
    R.addEventListener('pointerdown', e => {
      if (d || e.button) return; R.setPointerCapture(e.pointerId); if (this.slide) { this.pos = this.slide.to; this.slide = this.jump = null; this.arrive(); } const w = this.word;
      if (w.pad) { this.held = true; d = { id: e.pointerId, w, pad: true }; w.pad.down(...part(e)); return this.kick(); }
      const run = this.spin && this.spin.w === w, at = w.p, goal = run && this.spin.tap ? this.spin.to : undefined; if (run) { this.spin = null; this.settle(w); w.p = at; } else this.end(); w.p ??= w.get(); d = { run, goal, id: e.pointerId, x: m(e), x0: m(e), w, p: w.p, v: 0, t: e.timeStamp, far: 0 }; this.held = true; this.kick();
    });
    R.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return; if (d.pad) { d.w.pad.move(...part(e)); return this.kick(); }
      const x = m(e), dx = x - d.x, dt = Math.max(1, e.timeStamp - d.t); d.far = Math.max(d.far, Math.abs(x - d.x0)); if (d.far < FAR && d.w.now === undefined) return; this.begin(d.w); d.x = x; d.t = e.timeStamp; d.v = lerp(d.v, -dx / dt, 1 - Math.exp(-dt / 40)); d.p -= dx / d.w.unit;
      const r = this.rng(d.w), q = clamp(d.p, r.lo, r.hi); this.push = (d.p - q) * d.w.unit; d.w.p = q + Math.sign(this.push) * HOLD * (1 - Math.exp(-Math.abs(this.push) / 80)) / d.w.unit; if (Math.abs(this.push) > 200) d.p = q + Math.sign(this.push) * 200 / d.w.unit; this.put(d.w); this.kick();
    });
    const up = e => {
      if (!d || e.pointerId !== d.id) return; const k = d; d = null; this.held = false; this.push = 0; if (k.pad) { k.w.pad.up(); this.say('play ' + k.w.name); return this.kick(); }
      const { w, far, v, run, goal } = k, stale = e.timeStamp - k.t > STALE, cancel = e.type === 'pointercancel', r = this.rng(w);
      // a tap that comes while the one before it still moves counts from where that one goes: five quick taps are five steps
      if (far < TAP && goal !== undefined && !cancel && !w.toggle) { const a = rel(e)[0] - this.L / 2; this.begin(w); this.glide(w, goal + Math.round((this.V ? -a : a) / w.unit), GO.tap); if (this.spin) this.spin.tap = true; return; }
      if (far < TAP && (run || cancel)) { this.begin(w); return this.glide(w, w.p, GO.key); }
      if (far < TAP) { // a tap goes to that place; between numbers it takes a long tick that is near
        const a = rel(e)[0] - this.L / 2; this.begin(w); let to = Math.round(w.get() + (this.V ? -a : a) / w.unit); if (!w.step && Math.abs(to - Math.round(to / w.every) * w.every) * w.unit < NEAR) to = Math.round(to / w.every) * w.every; to = clamp(to, r.lo, r.hi); this.say('tap strip ' + w.name); if (w.toggle) { w.toggle(to); this.say('toggle ' + w.name + ' ' + to); } this.glide(w, to, GO.tap); if (this.spin) this.spin.tap = true; return;
      }
      this.begin(w); const tau = w.step ? RUN.step : RUN.num, to = clamp(w.p + (stale || cancel ? 0 : v * tau / w.unit), r.lo, r.hi); this.glide(w, to, stale ? 80 : tau * (Math.abs(to - w.p) * w.unit < 20 ? 0.45 : 1));
    };
    R.addEventListener('pointerup', up); R.addEventListener('pointercancel', up);
    R.addEventListener('keydown', e => {
      const w = this.word; if (!w || w.pad) return; if ((e.key === ' ' || e.key === 'Enter') && w.toggle) { e.preventDefault(); this.begin(w); w.toggle(Math.round(w.get())); this.settle(w); return; }
      this.end(); const r = this.rng(w), v = w.get(), to = { ArrowRight: v + 1, ArrowUp: v + 1, ArrowLeft: v - 1, ArrowDown: v - 1, PageUp: v + w.every, PageDown: v - w.every, Home: r.lo, End: r.hi }[e.key]; if (to === undefined) return; e.preventDefault(); this.begin(w); this.glide(w, to, GO.key);
    });
    const L = this.line, lp = e => (this.V ? e.clientY : e.clientX) / z(); let h = null;
    L.addEventListener('pointerdown', e => { if (h || e.button) return; L.setPointerCapture(e.pointerId); this.end(); this.slide = this.jump = null; h = this.h = { id: e.pointerId, x: lp(e), x0: lp(e), v: 0, t: e.timeStamp, far: 0 }; });
    L.addEventListener('pointermove', e => { if (!h || e.pointerId !== h.id) return; const x = lp(e), dx = x - h.x, dt = Math.max(1, e.timeStamp - h.t); h.far = Math.max(h.far, Math.abs(x - h.x0)); if (h.far < TAP) return; h.v = lerp(h.v, -dx / dt, 0.5); h.x = x; h.t = e.timeStamp; this.pos = clamp(this.pos - dx / (this.V ? 56 : 130), -0.25, this.words.length - 0.75); this.cur = Math.round(clamp(this.pos, 0, this.words.length - 1)); this.kick(); });
    const lift = e => {
      if (!h || e.pointerId !== h.id) return; const { far, v } = h; h = this.h = null; if (e.type === 'pointercancel') { this.slide = { to: this.cur }; return this.kick(); } const b = L.getBoundingClientRect(), x = (this.V ? e.clientY - b.top : e.clientX - b.left) / z();
      if (far < TAP) { let i = this.cur, best = 1e9; this.rects.forEach((r, k) => { const q = x < r.a ? r.a - x : x > r.b ? x - r.b : 0; if (q < best) { best = q; i = k; } }); this.say('tap option ' + this.words[i].name); return this.choose(best < 16 ? i : this.cur); }
      const to = clamp(Math.round(this.pos + clamp(v * (this.V ? 3 : 1.1), -2, 2)), 0, this.words.length - 1); this.cur = to; this.slide = { to }; this.kick();
    };
    L.addEventListener('pointerup', lift); L.addEventListener('pointercancel', lift);
    // the strip goes away under a finger: its pointerup never comes, so what the finger held ends here, where it was
    this.letGo = () => { if (d) { const k = d; d = null; this.held = false; this.push = 0; if (k.pad) k.w.pad.up(); else if (k.w.now !== undefined) this.settle(k.w); else k.w.p = undefined; } if (h) { h = this.h = null; this.pos = this.cur; this.slide = this.jump = null; } };
    L.addEventListener('keydown', e => { const to = { ArrowRight: this.cur + 1, ArrowDown: this.cur + 1, ArrowLeft: this.cur - 1, ArrowUp: this.cur - 1, Home: 0, End: this.words.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const i = clamp(to, 0, this.words.length - 1); this.choose(i); this.aria(); L.children[i].focus({ preventScroll: true }); });
  }
}

/* ---- the frame ---- */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
/** A row of one choice: arrow keys move in it, one stop for Tab. */
function choice(cls, label, names, now, pick, role = 'radio') {
  const box = el('div', cls); box.setAttribute('role', role === 'tab' ? 'tablist' : 'radiogroup'); box.setAttribute('aria-label', label); const attr = role === 'tab' ? 'aria-selected' : 'aria-checked';
  names.forEach(n => { const b = el('button', '', n); b.setAttribute('role', role); b.setAttribute(attr, n === now); b.tabIndex = n === now ? 0 : -1; b.dataset.name = n; b.addEventListener('click', () => pick(n)); box.append(b); });
  if (!names.includes(now) && box.firstChild) box.firstChild.tabIndex = 0;
  box.addEventListener('keydown', e => { const i = [...box.children].indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: names.length - 1 }[e.key]; if (to === undefined || i < 0) return; e.preventDefault(); const n = names[(to + names.length) % names.length]; pick(n); box.isConnected ? [...box.children].find(b => b.dataset.name === n)?.focus() : document.querySelector(`.${cls.split(' ')[0]} [data-name="${CSS.escape(n)}"]`)?.focus(); });
  return box;
}
/**
 * The frame of an app: top line, the work, and below it (or at one side) the strip or the panel, and the acts.
 * app: { name, work: Element, options() -> [option], first: key, acts() -> [{ name, main, on, off, act() }], top: [Element],
 *        sections: [{ name, tabs: [{ name, fill(element) }] }], placeOf(option) -> { section, tab }, optionOf(section, tab) -> key,
 *        before, after, chosen, onMode(mode) }
 * Gives { strip, mode, setMode, setSide, setTheme, refresh, open, close }.
 */
export function frame(root, app, set = {}) {
  let mode = set.mode ?? 'simple', chosen = app.first, open = null, last, side = set.side ?? 'auto', left = !!set.left; const words = { simple: 'Simple', advanced: 'Advanced', close: 'Close', mode: 'Mode', sections: 'Sections', tabs: 'Groups', ...set.words };
  root.classList.add('strip-frame'); root.replaceChildren();
  const top = el('div', 'sf-top'), work = el('div', 'sf-work'), hand = el('div', 'sf-hand'), low = el('div', 'sf-low'), acts = el('div', 'sf-acts'); work.append(app.work);
  const strip = new Strip({ get upright() { return isSide(); }, get left() { return left; }, before: app.before, after: app.after, zoom: set.zoom, chosen: w => { chosen = w.k; app.chosen && app.chosen(w); drawActs(); } });
  hand.append(low, acts); root.append(top, work, hand);
  const isSide = () => side === 'auto' ? root.clientWidth > root.clientHeight && (root.clientWidth >= 900 || (root.clientHeight < 500 && root.clientWidth >= 640)) : !!side;
  function drawActs() { const f = document.activeElement?.closest?.('.sf-acts') && document.activeElement.dataset.name; acts.replaceChildren(...app.acts().map(a => { const b = el('button', a.main ? 'main' : '', a.name); b.dataset.name = a.key ?? a.name; if (a.on !== undefined) b.setAttribute('aria-pressed', !!a.on); b.disabled = !!a.off; b.addEventListener('click', () => { a.act(); drawActs(); }); return b; })); if (f) [...acts.children].find(b => b.dataset.name === f)?.focus(); }
  function drawTop() { const f = top.contains(document.activeElement) && document.activeElement.dataset.name; const n = el('strong', 'sf-name', app.name), sw = choice('sf-switch', words.mode, [words.simple, words.advanced], words[mode], v => setMode(v === words.simple ? 'simple' : 'advanced')); top.replaceChildren(...(app.lead ? [app.lead] : [n]), sw, ...(app.top ?? [])); if (f) [...sw.children].find(b => b.dataset.name === f)?.focus(); }
  function panel() {
    const sec = app.sections.find(s => s.name === open.section) ?? app.sections[0], tab = sec.tabs.find(t => t.name === open.tab) ?? sec.tabs[0]; open = { section: sec.name, tab: tab.name };
    const p = el('section', 'sf-panel'), h = el('div', 'sf-head'), side = isSide(), body = el('div', 'sf-body'); p.setAttribute('aria-label', sec.name);
    // a tablet has the room: the groups of a section stand under each other
    if (whole(sec)) { open.tab = undefined; body.setAttribute('role', 'group'); body.setAttribute('aria-label', sec.name); sec.all(body); p.append(body); return p; }
    // the groups and Close share one row: what the panel does not take, the work has
    if (sec.tabs.length < 2) h.append(el('h2', '', sec.name)); else h.append(choice('sf-tabs', words.tabs, sec.tabs.map(q => q.name), tab.name, n => { open.tab = n; drawLow(); low.querySelector('.sf-tabs [aria-selected=true]')?.focus({ preventScroll: true }); }, 'tab'));
    if (!side) { const x = el('button', 'sf-close', words.close); x.addEventListener('click', () => close(true)); h.append(x); } p.append(h);
    body.setAttribute('role', sec.tabs.length > 1 ? 'tabpanel' : 'group'); body.setAttribute('aria-label', tab.name); tab.fill(body); p.append(body); p.addEventListener('keydown', e => { if (e.key === 'Escape' && !side) { e.stopPropagation(); close(true); } }); return p;
  }
  const whole = sec => isSide() && root.clientHeight >= 700 && !!sec.all && sec.tabs.length > 1;
  function drawLow() {
    // at the side of the work a closed panel would only leave a hole: one is always open
    if (mode !== 'simple' && isSide() && !open) open = { section: last ?? app.sections[0].name };
    const to = open?.tab;
    root.dataset.mode = mode; root.dataset.side = isSide() ? (left ? 'left' : 'right') : 'no';
    if (mode === 'simple') { if (strip.box.parentNode !== low || low.children.length > 1) low.replaceChildren(strip.box); const L = app.options(); strip.set(L, L.some(w => w.k === chosen) ? chosen : L[0].k); chosen = strip.word.k; strip.size(); }
    else { const bar = el('div', 'sf-sections'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', words.sections); app.sections.forEach(s => { const on = open?.section === s.name, b = el('button', '', s.name); b.dataset.name = s.name; b.setAttribute('aria-expanded', on); b.addEventListener('click', () => { on ? close(true) : openAt(s.name); [...low.querySelectorAll('.sf-sections button')].find(q => q.dataset.name === s.name)?.focus({ preventScroll: true }); }); bar.append(b); }); low.replaceChildren(...(open ? [panel()] : []), bar); if (open) last = open.section; if (to && open && !open.tab) toGroup(to); }
    drawActs();
  }
  /** Only the panel moves: `scrollIntoView` would push the whole frame up, too. A heading for the ear alone has no place of its own, so its group counts. */
  function toGroup(name) { const b = low.querySelector('.sf-body'), h = low.querySelector(`[data-tab="${CSS.escape(name)}"]`), at = h?.classList.contains('sr') ? h.nextElementSibling : h; if (b && at) b.scrollTop += at.getBoundingClientRect().top - b.getBoundingClientRect().top; }
  function openAt(section, tab) { open = { section, tab }; drawLow(); app.opened && app.opened(open); }
  function close(focus) { const s = open?.section; open = null; drawLow(); if (focus) [...low.querySelectorAll('.sf-sections button')].find(q => q.dataset.name === s)?.focus({ preventScroll: true }); }
  /** The chosen option and its value stay: Advanced opens where that option is, Simple comes back to it. */
  function setMode(m) { if (m === mode) return; strip.letGo(); if (m === 'advanced') { strip.end(); open = (app.placeOf && app.placeOf(strip.word)) || { section: app.sections[0].name }; } else { const k = open && app.optionOf && app.optionOf(open.section, open.tab, chosen); if (k) chosen = k; } mode = m; drawTop(); drawLow(); app.onMode && app.onMode(m); }
  let was = null; const ro = new ResizeObserver(() => { const s = isSide() && (root.clientHeight >= 700 ? 2 : 1); if (s !== was) { was = s; drawLow(); } }); ro.observe(root);
  drawTop(); drawLow();
  return { strip, get mode() { return mode; }, get chosen() { return chosen; }, setMode, open: openAt, close: () => close(false), setSide(s, l) { side = s; if (l !== undefined) left = l; drawLow(); }, setTheme(t) { t ? root.dataset.theme = t : delete root.dataset.theme; strip.paint(); }, refresh() { mode === 'simple' ? (strip.kick(), strip.aria(), drawActs()) : drawLow(); }, options(k) { if (k) chosen = k; drawLow(); }, destroy() { ro.disconnect(); strip.destroy(); root.replaceChildren(); } };
}

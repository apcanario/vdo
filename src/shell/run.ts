// One app while it runs: its state, undo, Keep, and the drawing. The finger never waits: a change is in the state in the same frame, the
// picture comes when the bench has it, and of many only the last is drawn.
import { Bench, Gone } from '../bench/page.ts';
import type { Control, For, Gift, Group, Hand, Ink, Made, Mirror, Said, State } from '../contract.ts';
import { W } from '../words.ts';

export interface House {
  /** Something of the app changed. `work`: what a person makes; `heard`: a drawing said something new. */
  changed(why: 'work' | 'desk' | 'heard' | 'picture' | 'kept'): void;
  say(words: string): void;
  files(accept: string, many: boolean): Promise<File[]>;
  go(id: string): void;
  ink(): Ink;
  save(): void;
  /** Height in device px of a picture that is made ahead, or of a kept one. */ small(why: 'ahead' | 'kept'): number;
}
/** One step back: the work before it, the kept list before a deletion, or the place in the list before a Keep, which is the last one of it. */
export type Back = { work: unknown } | { kept: unknown[]; at: number } | { last: number };
export interface Stored { s: State; kept: unknown[]; undo?: Back[] }
const STEPS = 60, STORED = 20, KEPT = 500, AHEAD = 28, SMALL = 200;

/** A picture from the bench stands outside the memory that the browser cleans by itself: it is given back when nobody needs it any more. */
export const spend = (p: ImageBitmap | HTMLCanvasElement | null | undefined) => { if (typeof ImageBitmap !== 'undefined' && p instanceof ImageBitmap) p.close(); };

export class Run {
  m: Mirror; house: House; bench: Bench; s: State; n: unknown = null; undo: Back[] = []; kept: unknown[]; keptAt = 0;
  stage = document.createElement('canvas');
  private held: unknown; private moving = false; private as: string | null = null; private made = 0; private sharp = -1; private asked = 0; private pictures = { ahead: new Map<string, ImageBitmap | HTMLCanvasElement | null>(), kept: new Map<string, ImageBitmap | HTMLCanvasElement | null>() }; private jobs: Promise<unknown> = Promise.resolve(); private frame = 0; private loud = false;
  readonly by = new Map<string, Control>();
  readonly hand: Hand<State, unknown>;
  constructor(m: Mirror, house: House, was?: Partial<Stored>) {
    this.m = m; this.house = house; this.bench = new Bench(m); this.s = was?.s ? m.read(was.s) : m.start(); this.kept = (was?.kept ?? []).map(k => m.read({ work: k, desk: this.s.desk }).work); this.keptAt = Math.max(0, this.kept.length - 1);
    const whole = (w: unknown) => m.read({ work: w, desk: this.s.desk }).work; this.undo = (Array.isArray(was?.undo) ? was.undo : []).flatMap((u): Back[] => !u ? [] : 'work' in u ? [{ work: whole(u.work) }] : 'last' in u ? [{ last: Number(u.last) || 0 }] : Array.isArray(u.kept) ? [{ kept: u.kept.map(whole), at: Number(u.at) || 0 }] : []);
    for (const c of m.controls) { if (this.by.has(c.id)) throw new Error(`${m.id}: two controls ${c.id}`); this.by.set(c.id, c); }
    this.stage.setAttribute('role', 'img');
    const run = this;
    this.hand = {
      get s() { return run.s; }, get n() { return run.n; }, put: (f, as) => run.put(f, as), job: (name, arg) => run.job(name, arg), files: (a, many) => house.files(a, !!many), say: w => house.say(w), draw: () => run.draw(), go: id => house.go(id),
      copy: t => { const p = navigator.clipboard?.writeText(t); p ? p.then(() => house.say(W.copied), () => house.say(W.noCopy)) : house.say(W.noCopy); },
    };
  }
  control(id: string): Control | undefined { const c = this.by.get(id); if (c) return c; for (const g of this.m.controls) if (g.kind === 'group') { const q = (g as Group<State, unknown>).of(this.s, this.n).find(x => x.id === id); if (q) return q; } return undefined; }
  name(c: Control) { return typeof c.name === 'function' ? c.name(this.s, this.n) : c.name; }
  there(c: Control) { return c.there?.(this.s, this.n) ?? true; }

  // ---- changes ----
  /** A change is one step of undo. While a finger holds (`begin` to `end`) all changes together are one. */
  put(f: (s: State) => State, as?: string) {
    const was = this.s, s = f(was); if (s === was || (s.work === was.work && s.desk === was.desk)) return;
    this.s = s; const work = s.work !== was.work;
    if (work && !this.moving && !(as && as === this.as)) this.step({ work: was.work });
    if (work && !this.moving) this.as = as ?? null;
    this.m.sound?.follow(s); if (work || this.m.work.at === 'page' || this.look(was) !== this.look(s)) this.draw();
    this.house.changed(work ? 'work' : 'desk'); this.house.save();
  }
  /** What tells one picture from another: the work, and how it is looked at. A view is no work, but its picture is another one, and has other words. */
  private look(s: State) { return JSON.stringify([s.work, this.m.work.words(s), this.m.work.shape(s)]); }
  private step(b: Back) { this.undo.push(b); if (this.undo.length > STEPS) this.undo.shift(); }
  begin() { if (this.moving) return; this.moving = true; this.as = null; this.held = this.s.work; }
  end() { if (!this.moving) return; this.moving = false; if (this.held !== this.s.work && JSON.stringify(this.held) !== JSON.stringify(this.s.work)) this.step({ work: this.held }); this.held = undefined; this.draw(); this.house.changed('work'); this.house.save(); }
  back(): boolean {
    const b = this.undo.pop(); if (!b) return false; this.as = null; if (!('work' in b)) { if ('last' in b) this.kept.pop(); else this.kept = b.kept; this.keptAt = 'last' in b ? b.last : b.at; this.house.changed('kept'); this.house.save(); return true; }
    this.s = { ...this.s, work: b.work }; this.m.sound?.follow(this.s); this.draw(); this.house.changed('work'); this.house.save(); return true; }
  /** Undo can take it back. */
  fresh() { this.put(() => this.m.start()); }

  // ---- Keep ----
  keep(): 'kept' | 'already' | 'full' {
    const now = this.m.now?.(this.s) ?? this.s, t = JSON.stringify(now.work), at = this.kept.findIndex(k => JSON.stringify(k) === t);
    if (at >= 0) { this.keptAt = at; return 'already'; } if (this.kept.length >= KEPT) return 'full';
    this.step({ last: this.keptAt }); this.as = null; this.kept.push(now.work); this.keptAt = this.kept.length - 1; this.house.changed('kept'); this.house.save(); return 'kept';
  }
  /** The kept one at the point is the one on the screen. */
  get shows() { return JSON.stringify(this.kept[this.keptAt]) === JSON.stringify(this.s.work); }
  openKept(i: number) { const w = this.kept[i]; if (w === undefined) return; this.keptAt = i; this.put(s => ({ ...s, work: w })); }
  dropKept(i: number) { this.undo.push({ kept: [...this.kept], at: this.keptAt }); this.kept.splice(i, 1); this.keptAt = Math.max(0, Math.min(this.keptAt, this.kept.length - 1)); this.house.changed('kept'); this.house.save(); }

  // ---- the bench ----
  /** Jobs run one after the other, each on the state of that moment. */
  job(name: string, arg?: unknown): Promise<void> { return this.said(() => this.bench.ask({ do: 'job', name, s: this.s, arg }, 1), name); }
  take(gift: Gift): Promise<void> { return this.said(() => this.bench.ask({ do: 'take', s: this.s, gift }, 1), 'take'); }
  /** A gift that is in use already, in its new form and under its old name. The work stays as it is, so it is no step of undo; only the picture is made again. */
  renew(gift: Gift): Promise<void> { const p = this.jobs.then(async () => { await this.bench.ask({ do: 'take', s: this.s, gift }, 1); this.forget(); this.draw(); }); this.jobs = p.catch(() => {}); return p; }
  private said(ask: () => Promise<Said<State>>, name: string): Promise<void> {
    const go = async () => {
      const { work: from, desk } = this.s; let a: Said<State>;
      try { a = await ask(); } catch (e) { this.house.say(e instanceof Error && e.message ? e.message : W.wrong); return; }
      const steady = this.s.work === from && !this.moving;
      if (a.s && (steady || a.always)) { const s = a.s, same = JSON.stringify(s.work) === JSON.stringify(from); this.put(now => ({ work: same ? now.work : s.work, desk: now.desk === desk ? s.desk : now.desk })); }
      if (a.say) this.house.say(a.say); if (name !== 'near') this.draw();
    };
    const p = this.jobs.then(go); this.jobs = p; return p;
  }
  make(tell: (d: number, n: number) => void): Promise<Made[]> { return this.bench.ask({ do: 'make', s: this.s }, 2, undefined, tell); }
  /** `work`: of another work than the one of now. */
  give(kind: Gift['kind'], work?: unknown): Promise<Gift> { return this.bench.ask({ do: 'give', kind, s: work === undefined ? this.s : { ...this.s, work } }, 2); }

  // ---- the picture ----
  /** The size of the picture in its place: css px, and the px that it is drawn with. */
  fit(): { w: number; h: number; W: number; H: number } | null {
    const box = this.stage.parentElement; if (!box) return null; const shape = this.m.work.shape(this.s), d = Math.min(3, devicePixelRatio || 1), css = getComputedStyle(box), bw = box.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight), bh = box.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom); if (bw < 2 || bh < 2) return null;
    if (!shape) return { w: bw, h: bh, W: Math.round(bw * d), H: Math.round(bh * d) };
    const k = Math.min(bw / shape[0], bh / shape[1]), z = Math.min(1, k * d); return { w: shape[0] * k, h: shape[1] * k, W: Math.round(shape[0] * z), H: Math.round(shape[1] * z) };
  }
  /** The sharp picture of this very state stands on the screen. */
  get settled() { return this.sharp === this.made && !this.frame; }
  /** The picture of the page has another place: it stands there in the same frame, in its new size. */
  settle() { cancelAnimationFrame(this.frame); this.frame = 0; this.made++; void this.now(); }
  draw() { this.made++; if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; void this.now(); }); }
  private async now() {
    const f = this.fit(), at = this.made; if (!f) return; this.stage.setAttribute('aria-label', this.m.work.words(this.s)); this.stage.style.width = `${f.w}px`; this.stage.style.height = `${f.h}px`;
    if (this.m.work.at === 'page') { this.onPage(f.W, f.H); return; }
    // the small picture of this very thing is there: it stands at once, large, until the sharp one comes
    const key = this.look(this.s) + (this.m.work.shape(this.s) ? '' : `${f.W}x${f.H}`), s = this.pictures.ahead.get(key) ?? this.pictures.kept.get(key); if (s) this.show(s, f.W, f.H); if (s && this.moving) return;
    const why: For = this.moving ? 'moving' : 'work'; this.asked = at;
    try { const a = await this.bench.ask({ do: 'draw', s: this.s, w: f.W, h: f.H, for: why, ink: this.house.ink() }, 0, 'work'); if (at === this.asked) { this.show(a.picture, f.W, f.H); if (why === 'work') this.sharp = at; } spend(a.picture); if (a.n) { this.n = a.n; this.m.work.heard?.(a.n); this.house.changed('heard'); } this.house.changed('picture'); }
    catch (e) { if (!(e instanceof Gone)) this.house.say(e instanceof Error && e.message ? `${W.noPicture}: ${e.message}` : W.noPicture); }
  }
  private show(p: ImageBitmap | HTMLCanvasElement, w: number, h: number) { const c = this.stage; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, w, h); g.drawImage(p, 0, 0, w, h); c.dataset.drawn = String(+(c.dataset.drawn ?? 0) + 1); }
  /** An app that draws in the page: a frame now, and more of them while it sounds. */
  private onPage(w: number, h: number) {
    const c = this.stage; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d')!; g.clearRect(0, 0, w, h);
    const n = this.m.work.draw({ g, w, h, s: this.s, for: this.moving ? 'moving' : 'work', ink: this.house.ink(), t: performance.now() / 1000 }); if (n && !(n instanceof Promise)) { this.n = n; this.m.work.heard?.(n); }
    c.dataset.drawn = String(+(c.dataset.drawn ?? 0) + 1); this.sharp = this.made; this.house.changed('picture'); if ((this.m.sound?.playing() || this.m.out?.busy?.on(this.s)) && c.isConnected && !this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; void this.now(); });
    // the sound can end by itself, by a timer or by the phone: the button of Play follows
    const loud = !!this.m.sound?.playing(); if (loud !== this.loud) { this.loud = loud; this.house.changed('heard'); }
  }

  /** A picture of another state: there, or asked for. It stands on the screen at once when that state comes, until the sharp one is made. */
  thumb(s: State, why: 'ahead' | 'kept'): ImageBitmap | HTMLCanvasElement | null {
    // a work that fills its place has the shape of the place; among the kept ones it stands upright, and lies when it is drawn in the page
    const own = this.m.work.shape(s), here = this.m.work.at === 'page', f = own || here ? null : this.fit(); if (here && why !== 'kept') return null;
    const shape = own ?? (here ? [4, 3] : why === 'kept' || !f ? [900, 1200] : [f.W, f.H]), key = this.look(s) + (own ? '' : `${shape[0]}x${shape[1]}`), had = this.pictures[why], p = had.get(key); if (p !== undefined) return p;
    if (had.size > (why === 'kept' ? SMALL : AHEAD)) { const old = had.keys().next().value!; spend(had.get(old)); had.delete(old); }
    if (here) { const c = document.createElement('canvas'); c.height = Math.round(this.house.small(why)); c.width = Math.round(c.height * shape[0] / shape[1]); const q = this.m.work.draw({ g: c.getContext('2d')!, w: c.width, h: c.height, s, for: why, ink: this.house.ink(), t: 0 }); if (!(q instanceof Promise)) { had.set(key, c); return c; } had.set(key, null); q.then(() => { had.set(key, c); this.house.changed('picture'); }, () => { had.delete(key); }); return null; }
    had.set(key, null); const h = Math.min(shape[1], Math.round(this.house.small(why))), w = Math.round(h * shape[0] / shape[1]);
    this.bench.ask({ do: 'draw', s, w, h, for: why, ink: this.house.ink() }, why === 'kept' ? 6 : 5, `small ${why} ${key}`).then(r => { if (had.get(key) !== null) { spend(r.picture); return; } had.set(key, r.picture); this.house.changed('picture'); }, () => { had.delete(key); });
    return null;
  }
  /** Makes a state ready that the finger can reach next. */
  ahead(s: State) { this.thumb(s, 'ahead'); }
  /** Pictures that nobody waits for any more. */
  calm() { this.bench.drop('small'); }
  forget() { for (const l of [this.pictures.ahead, this.pictures.kept]) { l.forEach(spend); l.clear(); } this.calm(); }
  /** Another app is in front: the pictures beside the strip are made again when the person comes back. */
  rest() { this.calm(); this.pictures.ahead.forEach(spend); this.pictures.ahead.clear(); }
  stored(): Stored { return { s: this.s, kept: this.kept, undo: this.undo.slice(-STORED) }; }
}

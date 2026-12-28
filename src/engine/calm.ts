// At most two flashes in a second of a large area, whatever a hand does. It looks at each picture before it is shown, very small, and says how
// much of it may come over the one before. Most of the time that is all of it. Where the light would turn round once too often, the last picture
// stays, and the new one comes as soon as there is room for it. Nothing here knows why the light changes: a tap, an effect, a scene, a sound.

/** What is looked at: so many points across and up, or each px of a smaller picture. Single points and no means: the mean of black and white lines is not the light that they give. */ export const MOST = 192;
/** A change of light that counts, 0 to 1; how often it may turn round, two for each flash; in so many seconds. The tests measure the whole picture with .1 and 1 s; this looks at few points of it, so it has less room. */
const STEP = .07, TURNS = 4; export const SPAN = 1.1;
/** Small pictures of a film that is not held: so many side by side and one over the other, and at least so many seconds apart. Together they are longer than SPAN. */ const COLS = 12, ROWS = 7, APART = 1 / 75;
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
/** So much of the new picture, when not all of it can come. */ const PARTS = [.6, .3, .12];
type Area = { last: number; dir: number; /** The darkest and the lightest until it turns for the first time: before that nobody knows which way it goes, and up a little and down a little more is one way from the top to the bottom. */ way: [number, number]; turns: number[]; /** For each of them: the picture that brought it. */ of: number[]; /** When it turned round in the first moments: a film that closes comes to them again. */ begun: number[]; /** Its light when there was no room left before the join: there it stays. */ stays?: number; /** The darkest and the lightest since the beginning, until it has turned: in a film that closes nobody knows from which side its light comes. */ ends?: [number, number]; /** Until when the step over the join can go on: it counts as a turn there. */ join: number };
type Picture = OffscreenCanvas | HTMLCanvasElement | ImageBitmap;
/** A canvas that nobody sees. Some browsers have none for a worker: there the page itself draws, and looks at the light too. */ const sheet = (w: number, h: number): OffscreenCanvas => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c as unknown as OffscreenCanvas; };
/** What a person sees while the light is held: so much of each picture over the last one. */
export class Held {
  readonly canvas = document.createElement('canvas'); /** There is a picture on it. */ there = false;
  /** The next picture is the first one again, on the same canvas. */ anew(): this { this.there = false; return this; }
  put(p: CanvasImageSource, w: number, h: number, much: number) { const c = this.canvas; if (c.width !== w || c.height !== h) { const o = this.there ? document.createElement('canvas') : null; if (o) { o.width = c.width; o.height = c.height; o.getContext('2d')!.drawImage(c, 0, 0); } c.width = w; c.height = h; if (o) c.getContext('2d', { alpha: false })!.drawImage(o, 0, 0, w, h); } const g = c.getContext('2d', { alpha: false })!; g.globalAlpha = this.there ? much : 1; g.drawImage(p, 0, 0, w, h); this.there = true; }
}
export class Calm {
  /** What is on the screen, and its light. */ private now = new Float32Array(0); private across = 0; private was: number[] = []; private areas: Area[] = []; private small: OffscreenCanvas | null = null;
  /** The light of all of it and of its four quarters, when so much of the new one lies over the old one. */
  private light(px: ArrayLike<number>, w: number, h: number, k: number) {
    const s = [0, 0, 0, 0], a = w >> 1, b = h >> 1, n = this.now; for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const l = k === 1 ? .2126 * LIGHT[px[o]] + .7152 * LIGHT[px[o + 1]] + .0722 * LIGHT[px[o + 2]] : .2126 * LIGHT[n[o] + (px[o] - n[o]) * k + .5 | 0] + .7152 * LIGHT[n[o + 1] + (px[o + 1] - n[o + 1]) * k + .5 | 0] + .0722 * LIGHT[n[o + 2] + (px[o + 2] - n[o + 2]) * k + .5 | 0]; s[+(x >= a) + 2 * +(y >= b)] += l; }
    return [(s[0] + s[1] + s[2] + s[3]) / (w * h), s[0] / (a * b), s[1] / ((w - a) * b), s[2] / (a * (h - b)), s[3] / ((w - a) * (h - b))];
  }
  private from: number | null = null; private round = 0;
  /** Nothing has been seen. `from`: something else is on the screen until this second, and nobody has looked at it: the step from there counts as one turn. `round`: seconds of a film that closes: its end has room for the turns of its beginning, which follow it, and for the step over the join. */
  anew(from: number | null = null, round = 0): this { this.now = new Float32Array(0); this.from = from; this.round = round; return this; }
  private hold = 0;
  /** The pictures of a film whose light is held say which hold they belong to: a new one begins anew, one time, however many of its pictures are on their way. */
  begin(hold: number, t: number, /** What is on the screen: the first picture comes over it, and the step to it is seen. */ there?: Picture) { if (hold === this.hold) return; this.hold = hold; this.rest = 1; /* with `there` the film had stopped: when that is long ago nothing of it counts */ const l = there && this.seen.length && t - this.seen.at(-1)!.made > SPAN ? [] : this.seen.filter(q => q.t > t - SPAN); this.seen = [];
    /* the last hold ended less than a moment ago, and the film went on: its turns count still */ if (!(l.length && this.now.length && t - this.at < SPAN)) this.anew(l.length ? l[0].t : t); this.sure = true; if (l.length) { /* read one time: each reading waits for the graphics chip */ const r = this.reel!, all = r.getContext('2d')!.getImageData(0, 0, r.width, r.height).data; for (const q of l) { const px = new Uint8ClampedArray(q.w * q.h * 4); for (let y = 0; y < q.h; y++) { const o = ((q.y + y) * r.width + q.x) * 4; px.set(all.subarray(o, o + q.w * 4), y * q.w * 4); } this.let(px, q.w, q.h, q.t); } } if (there) { /* how it came to that nobody knows: one turn, also after pictures that are known */ if (l.length) for (const a of this.areas) { a.turns.push(t); a.of.push(0); } this.look(there, t); } this.sure = false; }
  /** What the film showed in the last second while nothing held it, small and in its order. */ private seen: { x: number; y: number; w: number; h: number; /** When it was shown, and when it was made. */ t: number; made: number }[] = []; private reel: OffscreenCanvas | null = null; private slot = 0; /** When a picture was looked at last. */ private at = -Infinity;
  /** This picture is shown and nothing holds it: it is kept small for as long as the limit looks back, and nothing of it is read before a hold begins. So a hold that begins inside a film knows what flashed just before it, and a film with none pays one small drawing. */
  saw(c: Picture, t: number) {
    const last = this.seen.at(-1); if (last && t - last.made < APART) return; const r = this.reel ??= sheet(COLS * MOST, ROWS * MOST), g = r.getContext('2d', { alpha: false })!, w = Math.min(MOST, c.width), h = Math.min(MOST, c.height), x = this.slot % COLS * MOST, y = Math.floor(this.slot / COLS) * MOST; this.slot = (this.slot + 1) % (COLS * ROWS);
    g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, c.width, c.height, x, y, w, h); this.seen.push({ x, y, w, h, t, made: t }); while (this.seen.length > COLS * ROWS || this.seen[0].t < t - SPAN) this.seen.shift();
  }
  private old = new Float32Array(0); private kept: Partial<Calm> | null = null;
  /** A picture is about to be looked at: from here `back` can take it away again. */
  mark() { const n = this.now; if (this.old.length !== n.length) this.old = new Float32Array(n.length); this.old.set(n); const { across, was, from, round, hold, rest, puts, pic, at, slot } = this; this.kept = { across, was: [...was], from, round, hold, rest, puts, pic, at, slot, areas: this.areas.map(a => ({ ...a, turns: [...a.turns], of: [...a.of], begun: [...a.begun], ...(a.ends ? { ends: [...a.ends] as [number, number] } : {}) })), seen: this.seen.map(q => ({ ...q })) } as unknown as Partial<Calm>; }
  /** The last picture was made and nobody has seen it: something else came on the screen before. Nothing of it counts. */
  back() { if (this.kept) { Object.assign(this, this.kept); this.now = this.old.slice(); } this.kept = null; }
  private rest = 1;
  /** An old picture goes out: `left` of it, 1 to 0, is to be there still when the next one is shown. Gives how much of that one covers it. It is asked for the pictures that are made, so one that was left out on a slow machine takes nothing away. More than the last time: another picture goes out. */
  share(left: number): number { if (left <= 0) { this.rest = 0; return 1; } const was = left > this.rest ? 1 : this.rest; this.rest = left; return 1 - left / was; }
  /** This hold goes on from pictures that were on the screen until now and are counted here already: nothing is forgotten, and nothing begins anew. When none has been looked at, something else was there (`anew`). */
  goOn(hold: number, t: number): this { this.hold = hold; return this.now.length ? this : this.anew(t); }
  /** How far its light has gone since it turned. */ private step(a: Area, l: number) { if (!a.ends && a.dir) return l - a.last; const [low, high] = a.ends ?? a.way, up = l - low, down = l - high; return up > -down ? up : down; }
  /** Near the end of a film that closes: is there still room for a turn at this moment (`turn`), or only for the last one to go on until now, before the turns of the beginning come again? */
  private free(a: Area, t: number, turn: boolean) { const R = this.round; if (!R || t <= R - SPAN || t >= R) return true; const l = [...(turn ? a.turns : a.turns.slice(0, -1)), t, R + a.join, ...a.begun.map(b => b + R)]; return l.every((_, i) => !(l[i + TURNS] - l[i] < SPAN)); }
  private puts = 0; /** The next picture is on the screen already. */ private sure = false;
  /** The page has put something on the screen at `t`, whole and at once, and nobody could hold it back: a picture, or black (null). From here on the next picture comes over that. `n`: which one it is, from 1 up; it is told with more than one picture, and counts one time. */
  put(n: number, t: number, p: Picture | null) {
    if (n <= this.puts) return; this.puts = n; if (!this.now.length) { if (p) this.look(p, t); else this.let(new Uint8Array(256), 8, 8, t); return; } this.forget(t); if (p) { this.sure = true; this.look(p, t); this.sure = false; return; } const l = this.was.map(() => 0); this.count(l, t); this.was = l; this.now.fill(0);
  }
  /** May the screen become black now, or is that one turn too many? */
  room(t: number) { this.forget(t); return this.may(this.was.map(() => 0), t); }
  /** So many more times may the light turn now, in the area with the least room. */ spare(t: number) { this.forget(t); return TURNS - Math.max(0, ...this.areas.map(a => a.turns.length)); }
  private pic = 0;
  /** The page asks for the next picture at `t`, so by now it has shown the last one, and a page that stood still only now: the turns of the last two count from here, and not from when they were made. After a pause in which nobody asked they count as new too: that is the safe side. */
  shown(t: number, /** No hold: only the small pictures. */ free = false) { for (const q of this.seen.slice(-2)) q.t = Math.max(q.t, t); if (!free) for (const a of this.areas) a.of.forEach((n, i) => { if (n && n >= this.pic - 1) a.turns[i] = Math.max(a.turns[i], t); }); }
  private forget(t: number) { for (const a of this.areas) while (a.turns.length && a.turns[0] < t - SPAN) { a.turns.shift(); a.of.shift(); } }
  /** Is this light no turn too many? */
  private may(l: number[], t: number) { return this.areas.every((a, i) => { if (a.stays !== undefined) return Math.abs(l[i] - a.stays) < STEP * .1; const s = this.step(a, l[i]); return Math.abs(s) < STEP || Math.sign(s) === a.dir || (a.turns.length < TURNS && this.free(a, t, true)); }); }
  /** px: w x h points of the new picture, four numbers for each. t: seconds. Gives how much of it may be shown, `most` at most. */
  let(px: ArrayLike<number>, w: number, h: number, t: number, most = 1): number {
    this.pic++; this.at = t;
    if (!this.now.length) { this.now = Float32Array.from(px); this.across = w; this.was = this.light(px, w, h, 1); this.areas = this.was.map(last => ({ last, dir: 0, way: [last, last], turns: this.from === null ? [] : [this.from], of: this.from === null ? [] : [0], begun: [], join: 0, ...(this.round ? { ends: [last, last] as [number, number] } : {}) })); return 1; }
    // a picture of another size is no new beginning: a film that gets more or less sharp would pass unseen. What is on the screen is looked at in the new size
    if (this.now.length !== px.length || this.across !== w) { const old = this.now, W = this.across, H = old.length / 4 / W, n = this.now = new Float32Array(px.length); for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const q = (Math.floor((y + .5) * H / h) * W + Math.floor((x + .5) * W / w)) * 4; n[o] = old[q]; n[o + 1] = old[q + 1]; n[o + 2] = old[q + 2]; n[o + 3] = old[q + 3]; } this.across = w; this.was = this.light(n, w, h, 1); }
    this.forget(t);
    this.areas.forEach((a, i) => { if (this.free(a, t, false)) delete a.stays; else a.stays ??= this.was[i]; });
    let k = most, l = this.light(px, w, h, k); if (!this.sure && !this.may(l, t)) { k = 0; for (const p of PARTS) { l = this.light(px, w, h, p * most); if (this.may(l, t)) { k = p * most; break; } } if (!k) l = this.was; }
    this.count(l, t); this.was = l; const n = this.now; if (k === 1) n.set(px); else if (k) for (let i = 0; i < n.length; i++) n[i] += (px[i] - n[i]) * k; return k;
  }
  /** This light is on the screen now. */
  private count(l: number[], t: number) {
    this.areas.forEach((a, i) => { if (a.stays !== undefined) return; const s = this.step(a, l[i]); if (!a.dir) a.way = [Math.min(a.way[0], l[i]), Math.max(a.way[1], l[i])]; if (a.ends && (l[i] < a.ends[0] || l[i] > a.ends[1])) { a.ends = [Math.min(a.ends[0], l[i]), Math.max(a.ends[1], l[i])]; if (Math.abs(s) < STEP) { a.turns = [a.join = t]; a.of = [this.pic]; } } if (Math.abs(s) >= STEP) { const d = Math.sign(s); if (d !== a.dir) { a.dir = d; delete a.ends; a.turns.push(t); a.of.push(this.pic); if (this.round && t < a.join + SPAN) a.begun.push(t); } a.last = l[i]; } else if (Math.sign(s) === a.dir) a.last = l[i]; else return;
      // a turn is as young as the end of its way: who measures with another step sees it somewhere between its beginning and its end
      // One that is so slow that its turn is forgotten meanwhile is there again: who measures may see it only now
      const last = Math.max(0, a.turns.length - 1); a.turns[last] = t; a.of[last] = this.pic; });
  }
  /** The same for a picture on a canvas. */
  look(c: Picture, t: number, most = 1): number {
    const w = Math.min(MOST, c.width), h = Math.min(MOST, c.height), s = this.small ??= sheet(w, h); if (s.width !== w || s.height !== h) { s.width = w; s.height = h; }
    const g = s.getContext('2d', { willReadFrequently: false, alpha: false })!; g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, w, h); return this.let(g.getImageData(0, 0, w, h).data, w, h, t, most);
  }
}

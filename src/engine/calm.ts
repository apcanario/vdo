// At most two flashes in a second of a large area, whatever a hand does. It looks at each picture before it is shown, very small, and says how
// much of it may come over the one before. Most of the time that is all of it. Where the light would turn round once too often, the last picture
// stays, and the new one comes as soon as there is room for it. Nothing here knows why the light changes: a tap, an effect, a scene, a sound.

/** What is looked at: so many points across and up, or each px of a smaller picture. Single points and no means: the mean of black and white lines is not the light that they give. */ const MOST = 192;
/** A change of light that counts, 0 to 1; how often it may turn round, two for each flash; in so many seconds. The tests measure the whole picture with .1 and 1 s; this looks at few points of it, so it has less room. */
const STEP = .07, TURNS = 4, SPAN = 1.1;
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
/** So much of the new picture, when not all of it can come. */ const PARTS = [.6, .3, .12];
type Area = { last: number; dir: number; turns: number[] };
export class Calm {
  /** What is on the screen, and its light. */ private now = new Float32Array(0); private across = 0; private was: number[] = []; private areas: Area[] = []; private small: OffscreenCanvas | null = null;
  /** The light of all of it and of its four quarters, when so much of the new one lies over the old one. */
  private light(px: ArrayLike<number>, w: number, h: number, k: number) {
    const s = [0, 0, 0, 0], a = w >> 1, b = h >> 1, n = this.now; for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const l = k === 1 ? .2126 * LIGHT[px[o]] + .7152 * LIGHT[px[o + 1]] + .0722 * LIGHT[px[o + 2]] : .2126 * LIGHT[n[o] + (px[o] - n[o]) * k + .5 | 0] + .7152 * LIGHT[n[o + 1] + (px[o + 1] - n[o + 1]) * k + .5 | 0] + .0722 * LIGHT[n[o + 2] + (px[o + 2] - n[o + 2]) * k + .5 | 0]; s[+(x >= a) + 2 * +(y >= b)] += l; }
    return [(s[0] + s[1] + s[2] + s[3]) / (w * h), s[0] / (a * b), s[1] / ((w - a) * b), s[2] / (a * (h - b)), s[3] / ((w - a) * (h - b))];
  }
  /** px: w x h points of the new picture, four numbers for each. t: seconds. Gives how much of it may be shown, `most` at most. */
  let(px: ArrayLike<number>, w: number, h: number, t: number, most = 1): number {
    if (!this.now.length) { this.now = Float32Array.from(px); this.across = w; this.was = this.light(px, w, h, 1); this.areas = this.was.map(last => ({ last, dir: 0, turns: [] })); return 1; }
    // a picture of another size is no new beginning: a film that gets more or less sharp would pass unseen. What is on the screen is looked at in the new size
    if (this.now.length !== px.length || this.across !== w) { const old = this.now, W = this.across, H = old.length / 4 / W, n = this.now = new Float32Array(px.length); for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const q = (Math.floor((y + .5) * H / h) * W + Math.floor((x + .5) * W / w)) * 4; n[o] = old[q]; n[o + 1] = old[q + 1]; n[o + 2] = old[q + 2]; n[o + 3] = old[q + 3]; } this.across = w; this.was = this.light(n, w, h, 1); }
    for (const a of this.areas) while (a.turns.length && a.turns[0] < t - SPAN) a.turns.shift();
    const may = (l: number[]) => this.areas.every((a, i) => { const s = l[i] - a.last; return Math.abs(s) < STEP || Math.sign(s) === a.dir || a.turns.length < TURNS; }); let k = most, l = this.light(px, w, h, k); if (!may(l)) { k = 0; for (const p of PARTS) { l = this.light(px, w, h, p * most); if (may(l)) { k = p * most; break; } } if (!k) l = this.was; }
    this.areas.forEach((a, i) => { const s = l[i] - a.last; if (Math.abs(s) >= STEP) { const d = Math.sign(s); if (d !== a.dir) { a.dir = d; a.turns.push(t); } a.last = l[i]; } else if (Math.sign(s) === a.dir) a.last = l[i]; else return;
      // a turn is as young as the end of its way: who measures with another step sees it somewhere between its beginning and its end
      if (a.turns.length) a.turns[a.turns.length - 1] = t; });
    this.was = l; const n = this.now; if (k === 1) n.set(px); else if (k) for (let i = 0; i < n.length; i++) n[i] += (px[i] - n[i]) * k; return k;
  }
  /** The same for a picture on a canvas. */
  look(c: OffscreenCanvas | HTMLCanvasElement, t: number, most = 1): number {
    const w = Math.min(MOST, c.width), h = Math.min(MOST, c.height), s = this.small ??= new OffscreenCanvas(w, h); if (s.width !== w || s.height !== h) { s.width = w; s.height = h; }
    const g = s.getContext('2d', { willReadFrequently: false, alpha: false })!; g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, w, h); return this.let(g.getImageData(0, 0, w, h).data, w, h, t, most);
  }
}

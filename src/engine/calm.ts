// At most two flashes in a second of a large area, whatever a hand does. It looks at each picture before it is shown, very small, and says how
// much of it may come over the one before. Most of the time that is all of it. Where the light would turn round once too often, the last picture
// stays, and the new one comes as soon as there is room for it. Nothing here knows why the light changes: a tap, an effect, a scene, a sound.

/** What is looked at: so many points. */ export const WIDE = 24, HIGH = 24;
/** A change of light that counts, 0 to 1; how often it may turn round, two for each flash; in so many seconds. The tests measure with .1 and 1 s: here is a little less room. */
const STEP = .09, TURNS = 4, SPAN = 1.1;
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const PARTS = [1, .8, .6, .45, .3, .2, .12, .06];
type Area = { last: number; dir: number; turns: number[] };
export class Calm {
  /** What is on the screen. */ private now: Float32Array | null = null; private areas: Area[] = []; private small: OffscreenCanvas | null = null; /** Pictures of which not all was shown. */ held = 0;
  /** The light of all of it and of its four quarters, when so much of the new one lies over the old one. */
  private light(px: ArrayLike<number>, k: number) { const s = [0, 0, 0, 0, 0], was = this.now; for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) { const o = (y * WIDE + x) * 4, at = (i: number) => LIGHT[Math.round(was ? was[o + i] + (px[o + i] - was[o + i]) * k : px[o + i])], l = .2126 * at(0) + .7152 * at(1) + .0722 * at(2); s[0] += l / 4; s[1 + +(x >= WIDE / 2) + 2 * +(y >= HIGH / 2)] += l; } return s.map(v => v / (WIDE * HIGH / 4)); }
  /** px: WIDE x HIGH points of the new picture, four numbers for each. t: seconds. Gives how much of it may be shown, `most` at most. */
  let(px: ArrayLike<number>, t: number, most = 1): number {
    if (!this.now) { this.areas = this.light(px, 1).map(last => ({ last, dir: 0, turns: [] })); this.now = Float32Array.from(px); return 1; }
    for (const a of this.areas) while (a.turns.length && a.turns[0] < t - SPAN) a.turns.shift();
    let k = 0, l: number[] = []; for (const p of [...PARTS, 0]) { k = p * most; l = this.light(px, k); if (this.areas.every((a, i) => { const s = l[i] - a.last; return Math.abs(s) < STEP || Math.sign(s) === a.dir || a.turns.length < TURNS; })) break; }
    this.areas.forEach((a, i) => { const s = l[i] - a.last; if (Math.abs(s) >= STEP) { const d = Math.sign(s); if (d !== a.dir) { a.dir = d; a.turns.push(t); } a.last = l[i]; } else if (Math.sign(s) === a.dir) a.last = l[i]; });
    if (k < most) this.held++; const n = this.now; for (let i = 0; i < n.length; i++) n[i] += (px[i] - n[i]) * k; return k;
  }
  /** The same for a picture on a canvas. */
  look(c: OffscreenCanvas | HTMLCanvasElement, t: number, most = 1): number { this.small ??= new OffscreenCanvas(WIDE, HIGH); const g = this.small.getContext('2d', { willReadFrequently: false, alpha: false })!; g.imageSmoothingQuality = 'medium'; g.drawImage(c, 0, 0, WIDE, HIGH); return this.let(g.getImageData(0, 0, WIDE, HIGH).data, t, most); }
}

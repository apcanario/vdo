// The half of fnt that runs on the bench: the letters on their sheet, and the font file. Every outline comes from `place` of the engine; here
// is only where a letter stands.
import { FAMILIES, fontFile, formed, FORMS, GLYPHS, missing, place, plan, START, values, type Contour, type Form, type Kept, type Setting } from '#fnt';
import type { Draw, Gift, Made } from '../../contract.ts';
import { decoOf, family } from './setting.ts';
import { SHEETS, type Seen, type St } from './types.ts';

type Pen = Draw<St>['g'];
/** Characters of a text, as the engine has them: some programs write a letter and its accent as two. */
const clean = (t: string) => t.normalize('NFC');
const kept: Kept = { key: '', unions: {} };

/** The letters of a text with one setting: how far each goes, and how to draw it. In units: 1000 are the em before the x-height changes it. */
interface Font { em: number; top: number; foot: number; cap: number; xh: number; asc: number; desc: number; wide(t: string): number; draw(g: Pen, t: string, x: number, y: number, k: number): void }
function fontOf(s: Setting, text: string, o: { fast?: boolean; kept?: Kept } = {}): Font {
  const t = [...text], only = [...new Set(t.slice(1).map((c, i) => t[i] + c))], p = place(s, { chars: [...new Set(t)].join(''), only, ...o }), kern = new Map(p.pairs.map(([a, b, k]) => [a + b, k])), paths = new Map<string, Path2D>(), { g } = p;
  const adv = (c: string) => p.M[c]?.adv ?? (/\s/.test(c) ? p.word : 530), step = (l: string[], i: number) => adv(l[i]) + (kern.get(l[i] + l[i + 1]) ?? 0);
  return {
    em: g.em, cap: g.cap, xh: g.xh, asc: g.asc, desc: g.desc, top: p.high, foot: p.low,
    wide: t => { const l = [...t]; let w = 0; for (let i = 0; i < l.length; i++) w += step(l, i); return w; },
    draw(pen, t, x, y, k) {
      const l = [...t], at = pen.getTransform();
      for (let i = 0; i < l.length; x += step(l, i++) * k) {
        const m = p.M[l[i]]; if (!m && /\s/.test(l[i])) continue;
        let q = paths.get(l[i]); if (!q) paths.set(l[i], q = m ? path(m.contours, m.lsb) : NONE());
        pen.setTransform(k, 0, 0, -k, x, y); pen.fill(q, m ? 'nonzero' : 'evenodd');
      }
      pen.setTransform(at);
    },
  };
}
export function path(contours: Contour[], dx: number): Path2D {
  const p = new Path2D(); for (const c of contours) { p.moveTo(c.x + dx, c.y); for (const s of c.segs) s[0] === 'L' ? p.lineTo(s[1] + dx, s[2]) : p.bezierCurveTo(s[1] + dx, s[2], s[3] + dx, s[4], s[5] + dx, s[6]); p.closePath(); } return p;
}
/** A character that the font does not have: a frame. */
const NONE = () => { const p = new Path2D(); p.rect(50, 0, 430, 700); p.rect(90, 40, 350, 620); return p; };

/** Lines of words, none wider than `max` where a space allows it. */
export function wrap(text: string, max: number, wide: (t: string) => number): string[] {
  return text.split('\n').flatMap(part => { const out: string[] = []; let line = ''; for (const w of part.split(' ').filter(Boolean)) { const next = line ? `${line} ${w}` : w; if (line && wide(next) > max) { out.push(line); line = w; } else line = next; } return line ? [...out, line] : out.length ? out : ['']; });
}
/** The lines that let a text stand as large as it can in a place of w x h, with `pitch` from line to line. */
export function largest(text: string, w: number, h: number, pitch: number, wide: (t: string) => number): { lines: string[]; k: number } {
  const n = text.split(' ').filter(Boolean).length, whole = wide(text) || 1, long = Math.max(1, ...text.split(' ').map(wide)); let best = { lines: [text], k: 0 };
  // a line is never narrower than the longest word: between that and the whole text, in as many steps as there are words
  for (let i = 0; i <= Math.min(60, n * 2); i++) { const lines = wrap(text, long + (whole - long) * (i / Math.max(1, Math.min(60, n * 2))) ** 2 + .01, wide), k = Math.min(w / Math.max(1, ...lines.map(wide)), h / (lines.length * pitch)); if (k > best.k * 1.0001) best = { lines, k }; }
  return best;
}

/** The letters of the start, for the places and the size: so the letters do not jump while a slider moves, and what Width does is seen. */
let ref: { of: string; f: Font } | null = null;
const refOf = (text: string) => { if (ref?.of !== text) ref = { of: text, f: fontOf(START, text) }; return ref.f; };

const ROOM = .86;
export function word(g: Pen, w: number, h: number, text: string, f: Font) {
  const pad = Math.min(w, h) * .07, W = w - pad * 2, H = h - pad * 2, a = refOf(text), tall = (q: Font) => Math.max(q.cap, q.asc) - q.desc, pitch = (q: Font) => tall(q) * 1.03, { lines, k } = largest(text, W, H, pitch(a), a.wide);
  // the size of the font stays; where the letters of now need more, all gets smaller
  const size = Math.min(k * a.em * ROOM, W / Math.max(1, ...lines.map(f.wide)) * f.em, H / (lines.length * pitch(f)) * f.em), z = size / f.em, all = ((lines.length - 1) * pitch(f) + tall(f)) * z, y0 = (h - all) / 2 + Math.max(f.cap, f.asc) * z;
  lines.forEach((l, i) => f.draw(g, l, pad, y0 + i * pitch(f) * z, z));
}
function letter(g: Pen, w: number, h: number, c: string, f: Font) {
  const pad = Math.min(w, h) * .08, W = w - pad * 2, H = h - pad * 2, a = refOf(c), tall = (q: Font) => Math.max(q.cap, q.asc) - q.desc, wide = f.wide(c);
  const size = Math.min(H / tall(a) * a.em * .94, H / tall(f) * f.em, W / wide * f.em), z = size / f.em, y = (h - tall(f) * z) / 2 + Math.max(f.cap, f.asc) * z;
  g.save(); g.globalAlpha = .28; const px = Math.max(1, Math.round(w / 400)); for (const q of [f.cap, f.xh, 0, f.desc]) g.fillRect(0, Math.round(y - q * z), w, px); g.restore(); // the lines that the sliders of Heights move
  f.draw(g, c, (w - wide * z) / 2, y, z);
}
/** A title and a text as on a page. Gives where the title ends. */
function sheet(g: Pen, w: number, h: number, title: string, para: string, f: Font): number {
  const pad = Math.min(w, h) * .07, W = w - pad * 2, H = h - pad * 2, a = refOf(`${title} ${para}`), BIG = 2.6;
  const set = (q: Font, p: number) => { const z = p / q.em / 1000, max = Math.min(W, p * 32), t = wrap(title, W / (z * BIG), q.wide), l = wrap(para, max / z, q.wide), lead = (q.top - q.foot) * z, one = Math.max(q.cap, q.asc) * z, b = Math.max(lead * 1.02, p * 1.36); return { t, l, z, lead, b, head: one * BIG + (t.length - 1) * lead * BIG * .92, one, fits: Math.max(...t.map(q.wide)) * z * BIG <= W + 1 && one * BIG + (t.length - 1) * lead * BIG * .92 + p * 1.5 + one + (l.length - 1) * b + .3 * p <= H }; };
  // as in the real app the text gets smaller until it fits; the size comes from the letters of the start
  const most = (q: Font, from: number) => { let lo = from / 12, hi = from; if (set(q, hi).fits) return hi; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (set(q, m).fits) lo = m; else hi = m; } return lo; };
  const p = most(f, most(a, Math.min(w, h * 1.1) * .075) * .94), q = set(f, p); let y = pad + q.one * BIG;
  for (const l of q.t) { f.draw(g, l, pad, y, q.z * BIG); y += q.lead * BIG * .92; }
  y = pad + q.head + p * 1.5 + q.one; const split = (pad + q.head + p * .75) / h; for (const l of q.l) { f.draw(g, l, pad, y, q.z); y += q.b; } return split;
}

/** Forms that do not work with a setting. The answer is kept: it hangs on the sliders alone, not on the words. */
let outs: { of: string; out: string[] } = { of: '', out: [] };
function outOf(s: Setting): string[] {
  if (s.serifs > 0) return []; const v = values(s), of = JSON.stringify({ ...v, round: 0, wear: 0, track: 0, trapT: 0 }); if (outs.of === of) return outs.out;
  const g = plan(v); outs = { of, out: Object.entries(FORMS).flatMap(([c, l]) => l.filter((f: Form) => !formed(c, f, g)).map(f => `${c} ${f}`)) }; return outs.out;
}
export const textOf = ({ work: w, desk: d }: St) => clean(d.view === 'letter' ? d.letter : d.view === 'word' ? w.text : `${w.title} ${w.para}`);
function noteOf(st: St, text: string): string {
  const { s } = st.work, no = missing(text), forms = Object.keys(decoOf(s).forms), base = text.normalize('NFD'); if (!text.trim()) return 'Tap the sheet to write'; if (no.length) return `Not drawn yet: ${no.join(' ')}`;
  if (st.desk.view === 'letter' || s.serifs > 0 || !forms.length || forms.some(c => base.includes(c))) return '';
  return `No changed letter is in your text. Type ${FAMILIES.some(f => [...f.of].some(c => forms.includes(c))) ? 'a capital ' : ''}${forms.slice(0, 6).join(' ')}`;
}

export function draw({ g, w, h, s: st, for: why }: Draw<St>): Seen | null {
  const { work } = st, { ground, ink } = SHEETS[work.sheet], text = textOf(st), f = fontOf(work.s, text, { fast: why === 'moving', kept }); let split = .4;
  g.fillStyle = ground; g.fillRect(0, 0, w, h); g.fillStyle = ink;
  if (st.desk.view === 'letter') letter(g, w, h, text, f); else if (st.desk.view === 'word') { if (text.trim()) word(g, w, h, text.trim(), f); } else split = sheet(g, w, h, clean(work.title), clean(work.para), f);
  return why === 'work' ? { note: noteOf(st, text), out: outOf(work.s), split } : null;
}

// ---- the file ----
export const fileName = (s: Setting) => `${family(s).replaceAll(' ', '-')}.ttf`;
export async function make({ work: { s } }: St): Promise<Made[]> { return [{ name: fileName(s), type: 'font/ttf', bytes: new Blob([await fontFile(s, family(s)) as BlobPart], { type: 'font/ttf' }) }]; }
/** The name under which another app has the font. It stays, so the font of now takes the place of the one before. */
export const GIFT = 'My letters';
export async function font({ work: { s } }: St): Promise<Extract<Gift, { kind: 'font' }>> {
  const b = await fontFile(s, GIFT) as unknown as ArrayBuffer | Uint8Array; return { kind: 'font', from: 'fnt', name: GIFT, files: [{ name: 'My-letters.ttf', bytes: new Uint8Array(b as ArrayBuffer).slice().buffer }] };
}
/** Every character that the font has, for the strip. */
export const EVERY = [...GLYPHS];

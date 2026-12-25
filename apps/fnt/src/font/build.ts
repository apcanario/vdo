// From a setting to a font. The only file of the engine that the page calls to get letters.
import { finish, type Unions } from '../engine/finish.ts';
import { GLYPHS } from '../engine/glyphs.ts';
import { letter } from '../engine/bends.ts';
import { look } from '../engine/deco.ts';
import { plan } from '../engine/letters.ts';
import { values } from '../engine/sliders.ts';
import { layout, trackOf } from '../engine/spacing.ts';
import type { Contour, Letter, Point, Seg, Setting } from '../engine/types.ts';
import type { Info } from '../engine/union.ts';
import { FINE, points, writeTTF, type Glyph, type Outline } from './ttf.ts';

// a box with a cross: this letter does not exist yet
const line = (...[[x, y], ...rest]: Point[]): Contour => ({ x, y, segs: rest.map(([a, b]): Seg => ['L', a, b]) });
const NONE = { adv: 530, contours: [line([50, 0], [480, 0], [480, 700], [50, 700], [50, 0]), line([82, 32], [82, 668], [448, 668], [448, 32], [82, 32]), line([90, 60], [132, 60], [440, 640], [398, 640], [90, 60]), line([398, 60], [440, 60], [132, 640], [90, 640], [398, 60])] };

/** The outlines without overlaps of the last geometry: Corners and Old print need no new ones. The page and each worker hold their own. */
export interface Kept { key: string; unions: Unions }

export interface BuildOptions {
  chars?: string;      // only these
  only?: string[];     // kerning for these pairs only: the ones of the text on the page
  missing?: string[];  // other characters, to show as the box with a cross
  fast?: boolean;      // quicker and a little coarser, while a finger moves a slider
  clean?: boolean;     // take the overlaps away, for a file
  outlines?: (contours: Contour[], dx: number) => Outline[]; // the last step: from a letter, dx to the right, to the points of the file
  name?: string;
  kept?: Kept;
}

// a mark that is wider than its narrow letter (í, î, ï) keeps a small white to its neighbours
function beside(c: string, { contours, width }: Letter, { lsb, adv }: { lsb: number; adv: number }) {
  if (!/[Ì-Ïì-ï]/.test(c)) return { lsb, adv }; let a = 0, b = width;
  for (const q of contours) for (const [x, y] of [[q.x, q.y], ...q.segs.map(s => s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]])]) if (y > 520) { a = Math.min(a, x); b = Math.max(b, x); }
  const left = Math.max(lsb, 28 - a); return { lsb: left, adv: left + width + Math.max(adv - lsb - width, 28 + b - width) };
}

/** The outlines of each letter with its place, and the kerning of each pair: [left, right, units]. */
export function place(s: Setting, o: BuildOptions = {}) {
  const v = values(s), g = plan(v), list = [...(o.chars ?? GLYPHS)].filter(c => GLYPHS.includes(c)), clean = o.clean || g.round > 0.3 || g.wear > 0.01 || g.trapT > 0.01, info: Info = { fast: o.fast };
  const kept = o.kept ?? { key: '', unions: {} }, key = JSON.stringify([{ ...v, round: 0, wear: 0, track: 0, trapT: 0 }, !!o.fast, s.deco]); if (key !== kept.key) { kept.key = key; kept.unions = {}; }
  const plain = (c: string) => letter(c, g), raw = Object.fromEntries(list.map(c => [c, s.deco ? look(c, g, s.deco) : { ...plain(c), as: c, own: false, changed: false }])), M: Record<string, { contours: Contour[]; lsb: number; adv: number }> = {};
  // a letter with another form gets another name for the spacing: n, l and H stay the plain ones, because the rule reads the stem and the white from them
  const name = Object.fromEntries(list.map((c, i) => [c, raw[c].own ? String.fromCharCode(0xE000 + i) : c])), slot = Object.fromEntries(list.map(c => [name[c], c]));
  const { glyphs, pairs, word: space } = layout({ n: plain('n').contours, l: plain('l').contours, H: plain('H').contours, ...Object.fromEntries(list.map(c => [name[c], raw[c].contours])) }, { xh: g.xh, cap: g.cap, ct: 1 - g.U / g.Vo, track: trackOf(g), wear: g.wear, tight: v.tight, tall: Math.max(v.h.a, v.h.c, -v.h.x) > 1, wide: -10 * v.trackW, as: c => slot[c] ? raw[slot[c]].as : c, least: (a, b) => slot[a] && raw[slot[a]].changed || slot[b] && raw[slot[b]].changed ? 0.062 * g.cap + 0.18 * g.V : 0 /* two bars side by side must not look like one line */, only: o.only?.map(([a, b]) => (name[a] ?? a) + (name[b] ?? b)) });
  const word = Math.max(space, v.tight ? 90 + 40 * v.tight : 0) + 0.4 * Math.max(0, g.so - 1) * g.sL; // long outer serifs reach into the white between two words
  for (const c of list) M[c] = { ...beside(raw[c].as, raw[c], glyphs[name[c]]), contours: clean ? finish(raw[c].contours, g, c.charCodeAt(0), info, kept.unions, o.fast ? 150 : 32) : raw[c].contours };
  if (v.tight) for (const c of list) M[c].adv = Math.max(M[c].adv, 14);
  // the line: a black comma, g or turned question mark goes lower than short descenders, and the ring or the two dots of a capital go higher than short ascenders
  let [high, low] = g.line; for (const c of 'g,¿ÅÄÖ') for (const y of (raw[c]?.own ? plain(c) : raw[c] ?? plain(c)).contours.flatMap(c => c.segs.map(s => s[0] === 'L' ? s[2] : s[6]))) { low = Math.min(low, y - (c === '¿' ? 4 : 24)); high = Math.max(high, y + 4); }
  return { g, list, clean, M, pairs: pairs.flatMap(([a, b, k]): [string, string, number][] => slot[a] && slot[b] ? [[slot[a], slot[b], k]] : []), word, high, low };
}

/** The bytes of a TTF file. */
export function build(s: Setting, o: BuildOptions = {}) {
  const { g, list, clean, M, pairs, word, high, low } = place(s, o), outline = o.outlines ?? points;
  const glyphs: Glyph[] = [{ adv: NONE.adv, q: outline(NONE.contours, 0), cps: (o.missing ?? []).map(c => c.codePointAt(0)!) }, { adv: word, q: [], cps: [32, 160] }], id: Record<string, number> = {};
  for (const c of list) { id[c] = glyphs.length; glyphs.push({ adv: M[c].adv, q: outline(M[c].contours, M[c].lsb), cps: [c.charCodeAt(0)] }); }
  return writeTTF({ family: o.name ?? 'Test', glyphs: glyphs.map(q => ({ ...q, adv: q.adv * FINE })), kern: pairs.map(([a, b, k]) => [id[a], id[b], Math.round(k * FINE)]), overlap: !clean || !!o.fast,
    upm: Math.round(1000 * g.em * FINE), asc: Math.round(high * FINE), desc: Math.round(low * FINE), cap: Math.round(g.cap * FINE), xh: g.xh * FINE });
}

/** The file that a person saves: no outline in it crosses another one or itself. */
export async function fontFile(s: Setting, name: string) {
  const { outlines } = await import('./join.ts'); return build(s, { clean: true, name, outlines });
}

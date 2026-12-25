// The made font on the page: a new one for each picture, under a new name in the CSS value --made.
import { GLYPHS } from '../engine/glyphs.ts';
import type { Setting } from '../engine/types.ts';
import { build, type Kept } from '../font/build.ts';

/** The characters of a text that the font does not have. */
export const missing = (text: string) => [...new Set(text.normalize('NFC'))].filter(c => !GLYPHS.includes(c) && !/\s/.test(c) && !/[\u200B-\u200D\uFE0F]/.test(c));

const pairs = (text: string) => { const t = [...text]; return [...new Set(t.slice(1).map((c, i) => t[i] + c))]; };

export function liveFont(now: () => { s: Setting; text: string }, painted: () => void) {
  const kept: Kept = { key: '', unions: {} }; let fast = false, busy = false, again = false, old: FontFace | null = null, count = 0;
  async function paint() {
    if (busy) { again = true; return; } busy = true;
    const { s, text: typed } = now(), text = typed.normalize('NFC'), /* some programs copy a letter and its accent as two characters: the browser joins them when the font has the letter */ name = `made${++count}`, face = new FontFace(name, build(s, { chars: [...new Set(text)].join(''), only: pairs(text), missing: missing(text), fast, kept }));
    try {
      await face.load(); document.fonts.add(face); document.documentElement.style.setProperty('--made', name);
      const gone = old; old = face; if (gone) requestAnimationFrame(() => requestAnimationFrame(() => document.fonts.delete(gone))); // two pictures later, or the text flickers
    } catch (e) { console.error(e); }
    painted(); busy = false; if (again) { again = false; requestAnimationFrame(paint); }
  }
  /** fast: quicker and a little coarser Corners and Old print, while a finger moves a slider. */
  return { paint, fast: (on: boolean) => { fast = on; } };
}

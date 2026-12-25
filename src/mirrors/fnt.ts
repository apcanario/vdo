// fnt in the suite: a typeface. The engine is apps/fnt/, pinned in apps/lock.json; this file says where it goes in the wrapper.
import { GLYPHS, START, TEN } from '#fnt';
import { mirror, type State } from '../contract.ts';
import { draw, fileName, font, make, textOf } from './fnt/bench.ts';
import { controls } from './fnt/controls.ts';
import { readSetting, shuffle } from './fnt/setting.ts';
import { SHEETS, VIEWS, type Desk, type Seen, type Work } from './fnt/types.ts';

const work = (): Work => ({ s: { ...START }, text: 'Rough Paper', title: 'Rivers and Paper', para: 'A page needs a voice of its own. This one speaks through its letters: how thick they are, how wide, and how much white they leave.', sheet: 0, marks: [] });
const desk = (): Desk => ({ view: 'word', letter: 'a', was: {} });
const words = (v: unknown, or: string) => typeof v === 'string' ? v.slice(0, 2000) : or;

export default mirror<Work, Desk, Seen>({
  id: 'fnt', name: 'fnt', does: 'Your own typeface', engine: 'fnt',
  start: () => ({ work: work(), desk: desk() }),
  read(raw) {
    const r = (raw ?? {}) as Partial<State<Work, Desk>>, w = work(), d = desk(), p = (r.work && typeof r.work === 'object' ? r.work : {}) as Partial<Work>, q = (r.desk && typeof r.desk === 'object' ? r.desk : {}) as Partial<Desk>;
    return {
      work: { s: readSetting(p.s), text: words(p.text, w.text), title: words(p.title, w.title), para: words(p.para, w.para), sheet: SHEETS[p.sheet as number] ? p.sheet! : 0, marks: Array.isArray(p.marks) ? TEN.filter(c => p.marks!.includes(c)) : [] },
      desk: { view: VIEWS.find(v => v === q.view) ?? d.view, letter: typeof q.letter === 'string' && [...q.letter].length === 1 && GLYPHS.includes(q.letter) ? q.letter : d.letter, was: q.was && typeof q.was === 'object' ? Object.fromEntries(Object.entries(q.was).filter(([, x]) => Array.isArray(x) && x.length === 2)) : {} },
    };
  },

  controls,
  // one letter alone has no spacing: in its place stands which letter it is
  strip: s => ['weight', 'width', 'contrast', 'serifs', 'shape', 'square', 'corners', s.desk.view === 'letter' ? 'letter' : 'spacing', 'view'],
  first: 'weight',
  sections: [
    { name: 'Strokes', tabs: [{ name: 'Strokes', controls: ['weight', 'width', 'contrast'] }, { name: 'Joins', controls: ['trap', 'point'] }] },
    { name: 'Serifs', tabs: [{ name: 'Serifs', controls: ['serifs', 'thick', 'curve'] }] },
    { name: 'Curves', tabs: [{ name: 'Curves', controls: ['shape', 'bends', 'corners', 'ap', 'cut'] }] },
    { name: 'Heights', tabs: [{ name: 'Heights', controls: ['xh', 'asc', 'desc', 'cap', 'capw'] }] },
    { name: 'Spacing', tabs: [{ name: 'Spacing', controls: ['spacing', 'print'] }] },
    { name: 'Letters', tabs: [{ name: 'a and g', controls: ['a', 'g'] }, { name: 'Decorative', controls: ['no-serifs', 'boxes'] }, { name: 'One letter', controls: ['no-serifs-here', 'which', 'form', 'all-plain'] }] },
  ],
  menu: ['from', 'sheet', 'text', 'title', 'para', 'letter', 'wrong', 'copy', 'drop'],
  views: 'view',
  main: { name: 'Shuffle', run: shuffle },
  second: { name: 'Your text', run(s, hand) { if (s.desk.view === 'page') return 'title'; if (s.desk.view === 'letter') hand.put(q => ({ ...q, desk: { ...q.desk, view: 'word' } })); return 'text'; } },
  keep: { name: 'Kept' }, undo: true,

  work: {
    at: 'bench', name: 'Letters', draw, shape: () => null,
    words: s => `${{ letter: 'Letter', word: 'Text', page: 'Page' }[s.desk.view]} in your typeface: ${textOf(s)}`,
    tap(x, y, hand) {
      const { s, n } = hand; if (s.desk.view === 'word') return 'text'; if (s.desk.view === 'page') return y < (n?.split ?? .4) ? 'title' : 'para';
      // one letter: the left side goes back, the right side goes on
      const l = [...GLYPHS], i = l.indexOf(s.desk.letter) + (x < .4 ? -1 : 1); hand.put(q => ({ ...q, desk: { ...q.desk, letter: l[(i + l.length) % l.length] } }));
    },
  },
  out: { controls: [], simple: [], make, line: s => fileName(s.work.s) },
  gives: { font },
});

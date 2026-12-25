// rstr in the suite: posters. The engine is apps/rstr/, pinned in apps/lock.json; this file says where it goes in the wrapper.
import { defaultSpec, FACETS, FORMATS, LEVELS, migrate, setOwnFaces, state } from '#rstr';
import { mirror, type State } from '../contract.ts';
import { draw, fileName, jobs, make, open, picture, pieces, sizeFor, takeFont } from './rstr/bench.ts';
import { controls } from './rstr/controls.ts';
import type { Desk, Seen } from './rstr/types.ts';

type Work = ReturnType<typeof defaultSpec>;
const desk = (): Desk => ({ locks: { layout: false, colour: false, graphic: false, type: false }, near: null, any: false, shelf: null, tune: 0, layer: null, add: 'body', slot: 0, from: 0, out: { formats: [], size: '1x', bleed: false, kind: 'jpeg' } });

export default mirror<Work, Desk, Seen>({
  id: 'rstr', name: 'rstr', does: 'Posters', engine: 'rstr',
  // the real app begins with Clean; here the first poster has a shape and a colour to play with
  start: () => ({ work: state.withMood(state.newDesign(), 'geometric'), desk: desk() }),
  read(raw) {
    const r = (raw ?? {}) as Partial<State<Work, Desk>>, d = desk(), q = (r.desk ?? {}) as Partial<Desk>;
    return { work: r.work ? migrate(r.work) : state.newDesign(), desk: {
      ...d, near: q.near && Array.isArray(q.near.seeds) && q.near.seeds.length === 7 ? q.near : null, any: q.any === true, shelf: typeof q.shelf === 'string' ? q.shelf : null, tune: Number(q.tune) || 0, layer: typeof q.layer === 'string' ? q.layer : null, slot: Number(q.slot) || 0, from: Number(q.from) || 0,
      add: LEVELS.includes(q.add!) ? q.add! : 'body', locks: { ...d.locks, ...Object.fromEntries(FACETS.map(f => [f, q.locks?.[f] === true])) },
      out: { formats: (Array.isArray(q.out?.formats) ? q.out.formats : []).filter(f => f in FORMATS), size: (['1x', '2x', '3x', 'print'] as const).find(z => z === q.out?.size) ?? '1x', bleed: q.out?.bleed === true, kind: (['jpeg', 'png', 'webp'] as const).find(k => k === q.out?.kind) ?? 'jpeg' },
    } };
  },

  controls,
  strip: () => ['format', 'mood', 'offer', 'near', 'pairing', 'energy', 'finish'],
  first: 'mood',
  sections: [
    { name: 'Style', tabs: [{ name: 'Mood', controls: ['mood', 'energy'] }, { name: 'Style', controls: ['style', 'dialect', 'tiles-graphic', 'tiles-photo', 'tiles-colour'] }, { name: 'Finish', controls: ['finish', 'strength', 'reroll', 'marks', 'marks-which'] }] },
    { name: 'Layout', tabs: [{ name: 'Layout', controls: ['layout', 'new-layout', 'title', 'turn', 'columns', 'margin', 'share'] }, { name: 'Edges', controls: ['crop', 'crop-by', 'axis', 'setting', 'horizon', 'bar', 'layout-more'] }, { name: 'Format', controls: ['format'] }] },
    { name: 'Graphic', tabs: [{ name: 'Graphic', controls: ['motif', 'new-graphic', 'second', 'cut', 'cut-as', 'pattern', 'floor', 'graphic-more'] }, { name: 'Tune', controls: ['tune', 'tunes'] }, { name: 'Elements', controls: ['elements', 'extras', 'sky'] }] },
    { name: 'Type', tabs: [{ name: 'Type', controls: ['pairing', 'new-type', 'weight', 'cap', 'track', 'case'] }, { name: 'Type details', controls: ['fill', 'underline', 'paper-edge', 'type-more', 'fonts'] }] },
    { name: 'Colour', tabs: [{ name: 'Palette', controls: ['palette', 'mode', 'new-palettes', 'any', 'shelf'] }, { name: 'Colours', controls: ['colour-ground', 'colour-ink', 'accents', 'colours-reset'] }] },
    { name: 'Text', tabs: [{ name: 'Words', controls: ['headline', 'subhead', 'data', 'caption', 'words-more'] }, { name: 'Layers', controls: ['layer', 'rank', 'place', 'layer-do'] }] },
    { name: 'Photo', tabs: [{ name: 'Photo', controls: ['photo', 'slot', 'role', 'photo-scale', 'photo-x', 'photo-y', 'focus-x', 'focus-y'] }, { name: 'Treatment', controls: ['treatment', 'duo', 'contrast', 'screen', 'screen-angle', 'level', 'levels'] }, { name: 'Logo', controls: ['logo', 'logo-colour', 'logo-from', 'logo-as', 'logo-place', 'logo-size'] }] },
  ],
  menu: ['seed'],
  locks: [{ id: 'layout', name: 'Layout' }, { id: 'colour', name: 'Colour' }, { id: 'graphic', name: 'Graphic' }, { id: 'type', name: 'Type' }],
  locked: s => FACETS.filter(f => s.desk.locks[f]),
  lock: (s, id, on) => ({ ...s, desk: { ...s.desk, locks: { ...s.desk.locks, [id]: on } } }),
  main: { name: 'Shuffle', job: 'shuffle' }, second: 'lock', keep: { name: 'Kept' }, undo: true,

  work: {
    at: 'bench', name: 'Poster', open, draw,
    shape: s => FORMATS[s.work.format],
    heard: n => setOwnFaces(n.own),
    words: s => `Poster: ${s.work.text.filter(l => l.on).map(state.layerText).filter(Boolean).join('. ') || 'no text'}`,
    // the upper part is the title in most designs, the foot the smaller lines
    tap: (_, y) => y > .82 ? 'subhead' : 'headline',
  },
  jobs,
  out: { controls: ['out-formats', 'out-size', 'out-bleed', 'out-kind'], simple: ['out-size', 'out-bleed', 'out-kind'], make,
    line: ({ work: w, desk: { out: o } }) => (o.formats.length ? o.formats : [w.format]).map(f => fileName(w, f, sizeFor(f, o.size), o.bleed, o.kind)).join(', ') },
  gives: { picture, parts: pieces },
  takes: { font: { job: takeFont, go: 'pairing' } },
});

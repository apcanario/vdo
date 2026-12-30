// vdo: moving pictures that are generated, with or without sound. What it is stands in docs/plan.md, how it is made in docs/vdo.md.
import { mirror } from '../contract.ts';
import { EFFECTS } from '../effects/index.ts';
import { controls } from './vdo/controls.ts';
import { host } from './vdo/host.ts';
import { ask, busy, line, make, plan, reel } from './vdo/out.ts';
import { lead, read, shapeOf, start, themeOf, type Desk, type Seen, type Work } from './vdo/types.ts';

export default mirror<Work, Desk, Seen>({
  id: 'vdo', name: 'vdo', does: 'Pictures that move', engine: 'src/engine', start, read, now: s => host.seen(s), controls,
  strip: s => ['theme', 'scene', 'evolve', 'effect', ...(lead(s.work) ? ['strength'] : []), 'speed', 'density', 'size', ...(themeOf(s.work).light ? ['trail'] : []), 'palette', 'ground', 'source'], first: 'evolve',
  sections: [
    { name: 'Film', tabs: [{ name: 'Theme', controls: ['theme'] }, { name: 'Scene', controls: ['scene', 'pool', 'walk'] }, { name: 'Evolve', controls: ['evolve', 'held'] }] },
    { name: 'Form', tabs: [{ name: 'Form', controls: ['speed', 'density', 'size', 'trail'] }, { name: 'Format', controls: ['format'] }] },
    { name: 'Colour', tabs: [{ name: 'Colour', controls: ['drift', 'palette', 'inks', 'wander'] }, { name: 'Ground', controls: ['ground'] }] },
    { name: 'Effects', tabs: [{ name: 'Single', controls: ['effect', 'strength', 'kick'] }, { name: 'Mix', controls: EFFECTS.map(e => `over-${e.id}`) }] },
    { name: 'Sound', tabs: [{ name: 'Source', controls: ['source', 'file'] }, { name: 'React', controls: ['react', 'bass', 'middle', 'high', 'hold'] }] },
  ],
  menu: [], second: { name: 'Next', run: s => host.onward(s) }, keep: { name: 'Kept' }, undo: true,
  meet: (_, hand) => { host.meet(hand); void ask(); },
  sound: { playing: () => host.playing(), play: s => host.play(s), stop: () => host.stop(), follow: s => host.follow(s), leave: () => host.leave() },
  work: {
    at: 'page', name: 'Film', shape: s => shapeOf(s.work), draw: d => host.draw(d),
    words: ({ work: w }) => `${themeOf(w).about ?? (themeOf(w).light ? 'Light that moves and becomes others' : 'Forms that move and become others')}, in the theme ${themeOf(w).name}. Enter holds the scene, and lets it go on`,
    tap: (_x, _y, hand) => {
      if (hand.s.work.source === 'file' && !host.sounds.file) { void host.choose(hand); return; }
      if (!host.playing()) { host.play(hand.s); hand.draw(); return; } hand.put(s => ({ ...s, desk: { ...s.desk, held: !s.desk.held } })); hand.say(hand.s.desk.held ? 'The scene stays' : 'The film goes on');
    },
  },
  out: { controls: ['closed', 'seconds', 'frames', 'with'], simple: ['closed', 'seconds', 'with'], make, line, busy },
});
Object.assign(globalThis, { film: Object.assign(host, { reel, plan }) }); // for the tests: no other code reads it

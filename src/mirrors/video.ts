// Video in the suite: a poster of rstr moves, and the sound of another app drives it. It has no engine of its own: the poster is drawn by the one
// of rstr, the sound comes from the app that plays. docs/video.md tells the rest.
import { FORMATS } from '#rstr';
import { mirror } from '../contract.ts';
import { controls, WAY } from './video/controls.ts';
import { host } from './video/host.ts';
import { busy, line, make } from './video/out.ts';
import { ORDERS, read, start, WAYS, type Desk, type Seen, type St, type Work } from './video/types.ts';

const any = (n: number) => Math.floor(Math.random() * n);
/** Another way to move, other places, another order. The poster, the sound and the length stay. */
const shuffle = (s: St): St => ({ ...s, work: { ...s.work, seed: any(1e9), way: WAYS[(WAYS.indexOf(s.work.way) + 1 + any(WAYS.length - 1)) % WAYS.length], order: ORDERS[any(ORDERS.length)], amount: 45 + 5 * any(10), pace: 3 + any(4) } });
const three = (r: string) => [`${r}-way`, `${r}-ear`, `${r}-amount`];

export default mirror<Work, Desk, Seen>({
  id: 'video', name: 'video', does: 'Posters that move', engine: 'rstr', start, read, controls,
  strip: () => ['way', 'amount', 'pace', 'pull', 'who', 'source', 'seconds'], first: 'way',
  sections: [
    { name: 'Motion', tabs: [{ name: 'Motion', controls: ['way', 'amount', 'pace'] }, { name: 'Order', controls: ['order', 'spread', 'snap'] }] },
    { name: 'Sound', tabs: [{ name: 'Sound', controls: ['source', 'pull', 'who', 'hold'] }] },
    { name: 'Parts', tabs: [{ name: 'Title', controls: three('title') }, { name: 'Small text', controls: three('small') }, { name: 'Shapes', controls: three('shape') }, { name: 'Planes', controls: three('plane') }] },
    { name: 'Loop', tabs: [{ name: 'Length', controls: ['seconds'] }, { name: 'Poster', controls: ['poster', 'follow'] }] },
  ],
  menu: [], second: { name: 'Shuffle', run: shuffle }, keep: { name: 'Kept' }, undo: true,
  meet: (others, hand) => host.meet(others, hand), hears: s => s.work.source === 'none' ? null : s.work.source,
  sound: { playing: () => host.playing(), play: s => host.play(s), stop: () => host.stop(), follow: s => host.follow(s), leave: () => host.leave() },
  work: {
    at: 'page', name: 'Film', shape: s => FORMATS[s.work.poster.format], draw: d => host.draw(d),
    words: ({ work: w }) => `A poster that moves: ${WAY[w.way]}, ${w.source === 'none' ? 'without sound' : `to the sound of ${w.source}`}. Enter plays and stops it`,
    tap: (_x, _y, hand) => { host.playing() ? host.stop() : host.play(hand.s); hand.draw(); },
  },
  out: { controls: ['out-frames', 'out-sound'], simple: ['out-frames', 'out-sound'], make, line, busy },
});
Object.assign(globalThis, { film: host }); // for the tests: no other code reads it

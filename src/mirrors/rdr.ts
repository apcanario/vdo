// rdr in the suite: rings that play. The engine is apps/rdr/, pinned in apps/lock.json; this file says where it goes in the wrapper.
import { B } from '#rdr';
import { mirror } from '../contract.ts';
import { controls, words } from './rdr/controls.ts';
import { draw, lineAt, padY, pointAt } from './rdr/draw.ts';
import { beat, down, follow, halt, hold, leave, listen, move, play, playing, slide, up } from './rdr/sound.ts';
import { KEYS, PROGS, choose, picked, read, start, type Desk, type St, type Work } from './rdr/state.ts';

const any = (n: number) => Math.floor(Math.random() * n), other = (n: number, not: number) => (Math.max(0, not) + 1 + any(n - 1)) % n;
/** Shuffle, which the real app calls Dice: other dots. The rings are silent on the pad and in Bloom, so on the pad it throws the scale and the chords, and
 *  in Bloom the progression: else nobody hears it. */
function dice(s: St): St {
  const t: St = { ...s, work: { ...s.work, P: { ...s.work.P, seed: 1 + any(9999) } } };
  if (s.desk.view === 'pad') return { ...t, work: { ...t.work, scale: KEYS[other(KEYS.length, KEYS.indexOf(s.work.scale))], prog: PROGS[other(PROGS.length, PROGS.indexOf(s.work.prog))] } };
  return s.desk.view === 'bloom' ? choose(t, other(B.PROGRESSIONS.length, s.work.own ? -1 : s.work.P.bProg)) : t;
}

export default mirror<Work, Desk, null>({
  id: 'rdr', name: 'rdr', does: 'Rings that play', engine: 'rdr', start, read,
  controls,
  strip: (s, upright) => s.desk.view === 'pad' ? ['view', ...(upright ? ['notes'] : []), 'key', 'scale', 'chords', 'space-strip', 'tone']
    : s.desk.view === 'bloom' ? ['view', 'bloom-chords', 'stage-laps', 'stagger-strip', 'speed', 'space-strip', 'tone']
      : ['view', ...(upright ? ['points'] : []), 'rings', 'spread', 'speed', 'chords', 'scale', 'space-strip', 'tone'],
  first: 'rings', views: 'view',
  sections: [
    { name: 'Melody', tabs: [{ name: 'Pattern', controls: ['rings', 'maxDots', 'spread', 'grid', 'drift', 'probability', 'points'] }, { name: 'Range', controls: ['centre', 'span', 'gap'] }] },
    { name: 'Harmony', tabs: [{ name: 'Key', controls: ['root', 'scale'] }, { name: 'Chords', controls: ['progression', 'chordLaps', 'glide'] }, { name: 'Chord range', controls: ['hCentre', 'hSpan', 'hGap'] }] },
    { name: 'Bloom', tabs: [{ name: 'Stages', controls: ['bloom-progression', 'stage', 'voice', 'step', 'fine', 'stage-do'] }, { name: 'Bloom', controls: ['stageLaps', 'bGlide', 'stagger', 'order'] }, { name: 'Voices', controls: ['unison', 'rOver'] }] },
    { name: 'Sound', tabs: [{ name: 'Speed', controls: ['speed', 'len'] }, { name: 'Levels', controls: ['pad', 'bass'] }] },
    { name: 'FX', tabs: [{ name: 'Tone', controls: ['tone', 'sweep', 'drive', 'saw'] }, { name: 'Movement', controls: ['chorus', 'phaser', 'wobble'] }, { name: 'Space', controls: ['space', 'echo'] }, { name: 'Noise', controls: ['noise', 'ncol', 'waves', 'wlen'] }] },
    { name: 'Drum', tabs: [{ name: 'Thump', controls: ['drum', 'dPunch', 'dLen', 'duck'] }, { name: 'Hits', controls: ['dHits', 'dRand', 'dSync', 'dBpm'] }, { name: 'Drum effects', controls: ['dOwn', 'dDrive', 'dTone', 'dRev'] }] },
  ],
  menu: ['mine', 'mine-delete'],
  second: { name: 'Shuffle', run: dice }, keep: { name: 'Kept' }, undo: true,

  sound: { playing, play, stop: halt, follow, leave, listen, beat },
  work: {
    at: 'page', name: 'Rings', shape: () => null, draw, words, small: ['view', 'points', 'notes'],
    // each view answers in the moment the finger comes down
    touch: {
      on: () => true,
      down(id, x, y, hand) {
        const s = hand.s; if (s.desk.view === 'pad') return down(id, x, padY(y), hand);
        if (s.desk.view === 'rings') { const i = pointAt(x, y); if (i >= 0) hand.put(s => ({ ...s, work: { ...s.work, P: { ...s.work.P, bars: s.work.P.bars.map((b, k) => k === i ? +!b : b) } } })); return; }
        // a line sounds while the finger holds it; the same place again picks nothing
        const q = lineAt(x, y, s), was = picked(s); if (!q) return; const same = was?.stage === q.stage && was.voice === q.voice;
        hand.put(s => ({ ...s, desk: { ...s.desk, sel: same ? null : { stage: q.stage, voice: q.voice } } })); if (q.voice >= 0) hold(id, q.note, hand);
      },
      move(id, x, y, hand) { if (hand.s.desk.view === 'pad') return move(id, x, padY(y)); if (hand.s.desk.view === 'bloom') { const q = lineAt(x, y, hand.s); if (q && q.voice >= 0) slide(id, q.note); } },
      up: id => up(id),
    },
  },
});

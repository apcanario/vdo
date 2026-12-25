// The controls of the film. Seven stand on the strip: those that change the movement the most. The rest is about one kind of parts, or about time.
import type { Act, Control, Range, Steps, Switch } from '../../contract.ts';
import { host } from './host.ts';
import { EARS, LENGTHS, ORDERS, SOURCES, WAYS, WHO, type Ear, type Own, type Role, type Seen, type St, type Way, type Work } from './types.ts';

type N = Seen | null;
const work = (s: St, w: Partial<Work>): St => ({ ...s, work: { ...s.work, ...w } }), own = (s: St, r: Role, o: Partial<Own>): St => work(s, { parts: { ...s.work.parts, [r]: { ...s.work.parts[r], ...o } } });
export const WAY: Record<Way, string> = { drift: 'Drift', swell: 'Swell', wave: 'Wave', stretch: 'Stretch', turn: 'Turn', build: 'Build', step: 'Step', slice: 'Slice' };
const EAR: Record<Ear, string> = { beat: 'Beat', bass: 'Bass', middle: 'Middle', high: 'High', all: 'All of it', none: 'Nothing' }, PART: Record<Role, string> = { title: 'Title', small: 'Small text', shape: 'Shapes', plane: 'Planes' };
const list = <T extends string | number>(l: readonly T[], name: (t: T) => string, short?: (t: T) => string | undefined) => l.map(t => ({ id: String(t), name: name(t), ...(short?.(t) ? { short: short(t) } : {}) }));
const range = (id: string, name: string, rows: string[], k: 'amount' | 'pull' | 'spread' | 'snap' | 'hold', home: number, hint?: string): Range<St, Seen> => ({ id, name, rows, kind: 'range', min: 0, max: 100, home, get: s => s.work[k], set: (s, v) => work(s, { [k]: v }), ...(hint ? { hint: () => hint } : {}) });

const part = (r: Role, ear: Ear): Control<St, Seen>[] => {
  const row = PART[r], ways = [null, 'still', ...WAYS] as const;
  return [
    { id: `${r}-way`, name: 'Moves', rows: [`${row}: moves`], kind: 'steps', steps: () => ways.map(w => ({ id: w ?? 'same', name: w === null ? 'As Motion' : w === 'still' ? 'Still' : WAY[w] })), get: s => ways.indexOf(s.work.parts[r].way), set: (s, i) => own(s, r, { way: ways[i] }) } satisfies Steps<St, Seen>,
    { id: `${r}-ear`, name: 'Hears', rows: [`${row}: hears`], kind: 'steps', steps: () => list(EARS, e => EAR[e]), get: s => EARS.indexOf(s.work.parts[r].ear), set: (s, i) => own(s, r, { ear: EARS[i] }), held: s => s.work.parts[r].ear !== ear, free: s => own(s, r, { ear }) } satisfies Steps<St, Seen>,
    { id: `${r}-amount`, name: 'How much', rows: [`${row}: how much`], kind: 'range', min: 0, max: 100, home: 100, get: s => s.work.parts[r].amount, set: (s, amount) => own(s, r, { amount }), hint: () => 'A share of Amount' } satisfies Range<St, Seen>,
  ];
};
const poster: Act<St, Seen> = { id: 'poster', name: 'Poster', rows: ['Poster'], kind: 'act', acts: s => [{ id: 'take', name: s.desk.follow ? 'Take it again' : 'Take the one in rstr' }], run: async (_, hand) => { if (await host.take()) hand.say('The poster of rstr is in the film'); }, hint: s => s.desk.follow ? 'A new poster in rstr comes in by itself' : 'The film keeps its poster' };

export const controls: Control<St, Seen>[] = [
  { id: 'way', name: 'Motion', rows: ['Motion'], kind: 'steps', steps: () => list(WAYS, w => WAY[w]), get: s => WAYS.indexOf(s.work.way), set: (s, i) => work(s, { way: WAYS[i] }) },
  range('amount', 'Amount', ['Amount'], 'amount', 60),
  { id: 'pace', name: 'Pace', rows: ['Pace'], kind: 'range', min: 1, max: 8, home: 5, get: s => s.work.pace, set: (s, pace) => work(s, { pace }), hint: () => 'Never more than two moves in a second' },
  range('pull', 'React', ['React'], 'pull', 60, 'How much the sound moves it'),
  { id: 'who', name: 'Who reacts', rows: ['Who reacts'], kind: 'steps', steps: () => list(WHO, w => w === 'every' ? 'All' : PART[w], w => w === 'small' ? 'Small' : undefined), get: s => WHO.indexOf(s.work.who), set: (s, i) => work(s, { who: WHO[i] }) },
  { id: 'source', name: 'Sound', rows: ['Sound'], kind: 'steps', steps: () => SOURCES.map(id => ({ id, name: id === 'none' ? 'None' : id, ...(host.can(id) ? {} : { off: true }) })), get: s => SOURCES.indexOf(s.work.source), set: (s, i) => work(s, { source: SOURCES[i] }) },
  { id: 'seconds', name: 'Length', rows: ['Length'], kind: 'steps', steps: () => list(LENGTHS, n => `${n} s`), get: s => LENGTHS.indexOf(s.work.seconds as 8), set: (s, i) => work(s, { seconds: LENGTHS[i] }), hint: (_, n: N) => n?.ready ? `${n.seconds} s now: whole bars of the music` : 'Whole bars of the music' },
  { id: 'order', name: 'Order', rows: ['Order'], kind: 'steps', steps: () => list(ORDERS, o => ({ across: 'Along the title', down: 'Line by line', out: 'From the middle', mixed: 'Mixed' })[o]), get: s => ORDERS.indexOf(s.work.order), set: (s, i) => work(s, { order: ORDERS[i] }) },
  range('spread', 'Apart', ['Apart'], 'spread', 50, 'How much later each part begins'), range('snap', 'Snap', ['Snap'], 'snap', 60, 'From soft to hard'), range('hold', 'Afterglow', ['Afterglow'], 'hold', 35, 'How long a sound is seen'),
  ...part('title', 'middle'), ...part('small', 'none'), ...part('shape', 'beat'), ...part('plane', 'bass'),
  poster, { id: 'follow', name: 'Follow rstr', rows: ['Follow rstr'], kind: 'switch', get: s => s.desk.follow, set: (s, follow) => ({ ...s, desk: { ...s.desk, follow } }) } satisfies Switch<St, Seen>,
  { id: 'out-frames', name: 'Frames', rows: ['Frames'], kind: 'steps', steps: () => [{ id: '30', name: '30' }, { id: '60', name: '60' }], get: s => +(s.desk.frames === 60), set: (s, i) => ({ ...s, desk: { ...s.desk, frames: i ? 60 : 30 } }) },
  { id: 'out-sound', name: 'With sound', rows: ['With sound'], kind: 'switch', get: s => s.desk.sound, set: (s, sound) => ({ ...s, desk: { ...s.desk, sound } }) },
];

// The scenes: each says what lies on the water at a moment, and what has been done to it. Nothing here has a light side; it is a map of a fluid.
import type { Ctx, Door, Scene } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { clamp, count, frame, into, mix, scale, soft, type Act, type Hill, type Tone, type Water } from './water.ts';

const TAU = Math.PI * 2, { sin, cos, floor, max, sqrt } = Math, mod = (a: number, n: number) => ((a % n) + n) % n;
const luck = (c: Ctx, ...at: number[]) => chance(1 + floor(c.v[1] * 900), ...at);
/** t: beats since the home, and less than 0 before it. All of it comes again after `beats`. */
interface Made { id: string; name: string; beats: number; states: Door[]; at(t: number, c: Ctx, beats: number): Water }
const make = (m: Made): Scene => ({
  id: m.id, name: m.name, beats: m.beats, loop: (u, c) => frame(c, m.at(u >= 1 ? 0 : u * m.beats, c, m.beats), 1),
  doors: Object.fromEntries((['cover', 'clear', ...m.states] as Door[]).map(d => [d, (e: number, c: Ctx) => { const w = m.at(c.flow, c, m.beats); return frame(c, { ...w, acts: [...w.acts, ...into(c, d, e)] }, 1 - soft(e)); }])),
});
/** Bass, as a fluid follows it: a blow swells and sinks, and never jumps. */
const push = (c: Ctx) => { const age = c.ears.age ?? 9; return .18 * c.ears.bass + (age < .42 ? .8 * (c.ears.beat ?? 0) * sin(Math.PI * age / .42) ** 2 : 0); };

// ---- Contour: the height round slow hills, as lines ----
const Contour = make({
  id: 'contour', name: 'Contour', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    const a = t / beats * TAU, hills: Hill[] = [0, 1, 2, 3].map(i => { const p = luck(c, i, 1) * TAU; return { x: (i % 2 ? .24 : -.24) * c.w + .13 * sin(a + p), y: (i / 3 - .5) * c.h * .74 + .1 * cos(a + p * 2), r: mix(.1, .17, luck(c, i, 2)) * (1 + .3 * push(c)), hue: i === floor(c.v[0] * 4) ? 1 : .1 }; });
    return { acts: [], hills, warp: .05, fine: 3, round: a, bands: 3.1 * 2 ** ((c.density - .5) * 1.5), at: t / beats * 2, inside: clamp(.3 * scale(c), .12, .7), outside: clamp(.17 * scale(c, 1.5), .07, .55) };
  },
});

// ---- Drops: ink and clear water fall in turn, and each pushes the rings before it aside ----
const Drops = make({
  id: 'drops', name: 'Drops', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    const n = count(c, 12, 6, 12), every = beats / n, live = 19, now = floor(t / every), acts: Act[] = [], feed = push(c), hands = 2 * Math.ceil(n / 8) + 1;
    for (let j = now - live + 1; j <= now; j++) {
      // so many drops fall on one place, then the hand moves on
      const k = mod(j, n), hand = floor(k / 4), age = (t / every - j) * every, old = clamp((live - (t / every - j)) / 5), pool = k % 4 === 3 && luck(c, hand, 9) < .4, clear = k % 2 === 1 && !pool, r = (clear || pool ? mix(.12, .2, luck(c, k, 3)) : mix(.042, .13, luck(c, k, 3) ** 2)) * scale(c, 1.2) * sqrt(every);
      const x = (hand % 2 ? 1 : -1) * (.06 + .36 * luck(c, hand, 2)) * c.w + .03 * (luck(c, k, 4) - .5), y = (((hand * 2 + 1) % hands + luck(c, hand, 1) * .5 + .25) / hands - .5) * c.h * .92 + .03 * (luck(c, k, 5) - .5); acts.push({ do: 'drop', x, y, r: r * sqrt(soft(age / 3.4)) * sqrt(soft(old)) * (1 + .35 * feed * clamp(1 - (t / every - j) / 5)), tone: clear ? 0 : hand === floor(c.v[0] * 4) ? 2 : 1 as Tone });
    }
    // the whole water turns a little, there and back
    const a = t / beats * TAU; acts.push({ do: 'eddy', x: .1, y: 0, ring: 0, wide: .5, turn: .5 * sin(a) }, { do: 'comb', way: 1.2 + c.v[2], at: 0, apart: 1.1, sharp: 2, far: .1 * sin(a + 1) }); return { acts };
  },
});

// ---- Comb: lines of ink, and a comb that is drawn through them, to and fro ----
const Comb = make({
  id: 'comb', name: 'Comb', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    // the ink lies in lines, and each comb goes across them: the lines become feathers, and never a tangle
    const n = 4, every = beats / n, live = 3, now = floor(t / every), acts: Act[] = [], way = (.5 + .35 * (c.v[2] - .5)) * Math.PI; for (let j = now - live + 1; j <= now; j++) {
      const k = mod(j, n), age = t / every - j, fine = k === 2; acts.push({ do: 'comb', way: way + .16 * (luck(c, k, 5) - .5), at: luck(c, k, 1), apart: (fine ? .22 : mix(.4, .8, luck(c, k, 2))) * scale(c, .8), sharp: fine ? 1.6 : mix(2, 5, luck(c, k, 3)), far: (fine ? .1 : mix(.22, .4, luck(c, k, 4))) * (k % 2 ? 1 : -1) * soft(age / 1.7) * soft(live - age) * (1 + .4 * push(c)), both: k % 2 === 0 });
    }
    return { acts, lines: { many: 11 * 2 ** ((c.density - .5) * 1.6), way, place: c.v[3] }, inside: .2, outside: .84, warp: .03, fine: 2.4, round: t / beats * TAU };
  },
});

// ---- Eddies: lines of a stream that go round a stone, and the eddies that let go behind it ----
const Eddies = make({
  id: 'eddies', name: 'Eddies', beats: 8, states: ['one', 'dots'],
  at(t, c, beats) {
    const n = 4, every = beats / n, now = t / every, acts: Act[] = [], up = c.h >= c.w, long = up ? c.h : c.w, side = c.v[0] < .5 ? 1 : -1, stone = .115 * scale(c, 1.2), S = -.3 * long, turn = 1 + .35 * push(c);
    // the eddy behind the stone grows, lets go on one side and then on the other, and drifts away
    for (let j = floor(now) - 6; j <= floor(now); j++) { const age = now - j, s = mod(j, 2) ? 1 : -1, along = S + stone * .9 + (.06 * soft(age) + .135 * max(0, age - .6)) * long, off = s * (stone * .75 + .012 * age), grown = soft(age / 1.6) * soft((7 - age) / 2); acts.push({ do: 'eddy', x: up ? off * side : along, y: up ? -along : off, ring: 0, wide: stone * (.62 + .1 * age), turn: s * side * (up ? 1 : -1) * 3.1 * grown * turn }); }
    acts.push({ do: 'drop', x: up ? 0 : S, y: up ? -S : 0, r: stone, tone: 2 });
    return { acts, lines: { many: 15 * 2 ** ((c.density - .5) * 1.6), way: up ? 0 : Math.PI / 2, place: c.v[3] }, inside: .3, outside: .72, warp: .012, fine: 3, round: t / beats * TAU };
  },
});
export const SCENES: Scene[] = [Contour, Drops, Comb, Eddies];

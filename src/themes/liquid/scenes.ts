// The scenes: each says what lies on the water at a moment, and what has been done to it. Nothing here has a light side; it is a map of a fluid.
import type { Ctx, Door, Scene } from '../../engine/types.ts';
import { chance } from '../../engine/chance.ts';
import { among, energy, tide, wave } from '../../engine/life.ts';
import { clamp, count, frame, into, mix, scale, soft, type Act, type Hill, type Tone, type Water } from './water.ts';

const TAU = Math.PI * 2, { sin, cos, floor, max, min, sqrt } = Math, mod = (a: number, n: number) => ((a % n) + n) % n;
export const luck = (c: Ctx, ...at: number[]) => chance(1 + floor(c.v[1] * 900), ...at);
/** t: beats since the home, and less than 0 before it. All of it comes again after `beats`. */
export interface Made { id: string; name: string; beats: number; states: Door[]; at(t: number, c: Ctx, beats: number): Water }
export const make = (m: Made): Scene => ({
  id: m.id, name: m.name, beats: m.beats, loop: (u, c) => frame(c, m.at(u >= 1 ? 0 : u * m.beats, c, m.beats), 1),
  doors: Object.fromEntries((['cover', 'clear', ...m.states] as Door[]).map(d => [d, (e: number, c: Ctx) => { const w = m.at(c.flow, c, m.beats); return frame(c, { ...w, acts: [...w.acts, ...into(c, d, e)] }, 1 - soft(e)); }])),
});
/** Bass, as a fluid follows it: a blow swells and sinks, and never jumps. */
export const push = (c: Ctx) => { const age = c.ears.age ?? 9; return .18 * c.ears.bass + (age < .42 ? .8 * (c.ears.beat ?? 0) * sin(Math.PI * age / .42) ** 2 : 0); };

/** The age of the scene in seconds. All that goes over minutes hangs on it: no two periods divide each other, so a scene does not come back as it was. */
const lifeOf = (c: Ctx) => c.life;

// ---- Contour: the height round slow hills, as lines ----
const Contour = make({
  id: 'contour', name: 'Contour lines', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    const a = t / beats * TAU, L = lifeOf(c), full = energy(L), far = .6 + full, hills: Hill[] = [0, 1, 2, 3].map(i => { const p = luck(c, i, 1) * TAU; return { x: (i % 2 ? .24 : -.24) * c.w + .13 * sin(a + p) + .17 * c.w * (wave(L, 67 + i * 14, p) - Math.sin(TAU * p)), y: (i / 3 - .5) * c.h * .74 + .1 * cos(a + p * 2) + .15 * c.h * (wave(L, 83 + i * 11, p * 2) - Math.sin(TAU * p * 2)), r: mix(.1, .17, luck(c, i, 2)) * (1 + .3 * push(c)) * (1 + .5 * (tide(L, 59 + i * 17, p) - tide(0, 1, p))), hue: i === floor(c.v[0] * 4) ? 1 : clamp(.1 + .9 * (tide(L, 140 + i * 31) - .5) * 2 * Math.min(1, L / 40)) }; });
    return { acts: [], hills, warp: .05 + .11 * Math.min(1, L / 60) * tide(L, 113, -.25) * far, fine: 3, round: a, bands: 3.1 * 2 ** ((c.density - .5) * 1.5) * 2 ** (.75 * wave(L, 97)), at: t / beats * 2, inside: clamp(.3 * scale(c) * 2 ** (1.1 * wave(L, 71)), .12, .85), outside: clamp(.17 * scale(c, 1.5) * 2 ** (1.3 * wave(L, 127)), min(.11, .17 * scale(c, 1.5)), .7) };
  },
});

// ---- Drops: ink and clear water fall in turn, and each pushes the rings before it aside ----
const Drops = make({
  id: 'drops', name: 'Ink drops', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    const n = count(c, 12, 6, 12), every = beats / n, live = 19, now = floor(t / every), acts: Act[] = [], feed = push(c), L = lifeOf(c), full = energy(L), ink = 2 ** (.9 * wave(L, 73)), water = 2 ** (.45 * wave(L, 101)), hands = 2;
    for (let j = now - live + 1; j <= now; j++) {
      // so many drops fall on one place, then the hand moves on
      const k = mod(j, n), hand = floor(k / 6), age = (t / every - j) * every, old = clamp((live - (t / every - j)) / 5), pool = k % 6 === 5 && luck(c, hand, 9) < .4, clear = k % 2 === 1 && !pool, r = min(.24, (clear || pool ? mix(.08, .15, luck(c, k, 3)) : mix(.07, .14, luck(c, k, 3))) * (clear ? water : ink) * scale(c, 1.2) * sqrt(every));
      const x = (hand % 2 ? 1 : -1) * (.06 + .2 * luck(c, hand, 2)) * c.w + .13 * c.w * wave(L, 61 + hand * 13) + .03 * (luck(c, k, 4) - .5), y = ((hand % hands + luck(c, hand, 1) * .5 + .25) / hands - .5) * c.h * .9 + .12 * c.h * wave(L, 89 + hand * 17) + .03 * (luck(c, k, 5) - .5); acts.push({ do: 'drop', x, y, r: r * sqrt(soft(age / 3.4)) * sqrt(soft(old)) * (1 + .35 * feed * clamp(1 - (t / every - j) / 5)), tone: clear ? 0 : hand === floor(c.v[0] * 4) ? 2 : 1 as Tone });
    }
    // the whole water turns a little, there and back
    const a = t / beats * TAU; acts.push({ do: 'eddy', x: .1, y: 0, ring: 0, wide: .5, turn: .5 * sin(a) + 2.2 * full * wave(L, 79) }, { do: 'comb', way: 1.2 + c.v[2] + L / 90, at: 0, apart: mix(1.1, .6, tide(L, 137, -.25)), sharp: 3, far: .1 * sin(a + 1) + .45 * full * wave(L, 53) }); return { acts };
  },
});

// ---- Comb: lines of ink, and a comb that is drawn through them, to and fro ----
const Comb = make({
  id: 'comb', name: 'Combed ink', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    // the ink lies in lines, and each comb goes across them: the lines become feathers, and never a tangle
    const n = 4, every = beats / n, live = 3, now = floor(t / every), acts: Act[] = [], L = lifeOf(c), full = energy(L), way = (.5 + .35 * (c.v[2] - .5)) * Math.PI + among(L, [0, .7, -.5, 1.3, .3], 47, 21); for (let j = now - live + 1; j <= now; j++) {
      const k = mod(j, n), age = t / every - j, fine = k === 2, pin = k % 2 === 0; acts.push({ do: 'comb', way: way + .16 * (luck(c, k, 5) - .5), at: luck(c, k, 1), apart: (fine ? .36 : mix(.45, .8, luck(c, k, 2))) * scale(c, .8) * among(L, [1, 1.5, .72, 1.2], 61, 25, 0, true), sharp: pin ? -2.6 : mix(2, 4, luck(c, k, 3)), far: (fine ? .16 : mix(.22, .4, luck(c, k, 4))) * (k % 2 ? 1 : -1) * soft(age / 1.7) * soft(live - age) * (1 + .4 * push(c)) * (.62 + 1.1 * full), both: k % 2 === 0 });
    }
    return { acts, lines: { many: 11 * 2 ** ((c.density - .5) * 1.6) * among(L, [1, .6, 1.5, .8], 71, 30, 0, true), way, place: c.v[3] + L / 37, gaps: true }, inside: clamp(.2 * 2 ** (1.4 * wave(L, 83)), .14), outside: clamp(.84 - .4 * tide(L, 119, -.25) * Math.min(1, L / 30)), warp: .012, fine: 2, round: t / beats * TAU };
  },
});

// ---- Eddies: lines of a stream that go round a stone, and the eddies that let go behind it ----
const Eddies = make({
  id: 'eddies', name: 'Stream', beats: 8, states: ['one', 'dots'],
  at(t, c, beats) {
    const n = 4, every = beats / n, now = t / every, acts: Act[] = [], up = c.h >= c.w, long = up ? c.h : c.w, side = c.v[0] < .5 ? 1 : -1, L = lifeOf(c), full = energy(L), stone = .115 * scale(c, 1.2) * 2 ** (.8 * wave(L, 97)), S = (-.3 + .07 * wave(L, 73)) * long, aside = .12 * (up ? c.w : c.h) * wave(L, 61), lean = among(L, [0, .5, -.35, .2, -.6], 67, 27) * .5, turn = (.5 + .8 * full) * (1 + .35 * push(c));
    /** The stream leans over minutes: all that lies in it turns with it. */ const at = (x: number, y: number) => ({ x: x * cos(lean) - y * sin(lean), y: x * sin(lean) + y * cos(lean) });
    // the eddy behind the stone grows, lets go on one side and then on the other, and drifts away
    for (let j = floor(now) - 6; j <= floor(now); j++) { const age = now - j, s = mod(j, 2) ? 1 : -1, along = S + stone * .9 + (.06 * soft(age) + .135 * max(0, age - .6)) * long, off = s * (stone * .75 + .012 * age), grown = soft(age / 1.6) * soft((7 - age) / 2); acts.push({ do: 'eddy', ...at(up ? off * side + aside : along, up ? -along : off + aside), ring: 0, wide: stone * (.62 + .1 * age), turn: s * side * (up ? 1 : -1) * (mod(j, n) === 1 ? 4.6 : 2.9) * grown * turn }); }
    acts.push({ do: 'drop', ...at(up ? aside : S, up ? -S : aside), r: stone, tone: 2 }, { do: 'drop', ...at(up ? aside : S, up ? -S : aside), r: stone * .9, tone: 0 });
    return { acts, lines: { many: 15 * 2 ** ((c.density - .5) * 1.6) * among(L, [1, 1.6, .65, 1.2], 79, 33, 0, true), way: (up ? 0 : Math.PI / 2) + lean, place: c.v[3] + L / 41, gaps: true }, inside: clamp(.3 * 2 ** wave(L, 89), .22), outside: clamp(.72 - .4 * tide(L, 131, -.25) * Math.min(1, L / 30)), warp: .012, fine: 3, round: t / beats * TAU };
  },
});
export const SCENES: Scene[] = [Contour, Drops, Comb, Eddies];

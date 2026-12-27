// The film while it runs, and a state that comes from outside: what begins again, and what only goes on.
import { expect, test } from 'vitest';
import type { Past } from '../../engine/past.ts';
import type { Walk } from '../../engine/walk.ts';
import { THEMES } from '../../themes/index.ts';
import { Host } from './host.ts';
import { beatOf, dress, start, type St } from './types.ts';

const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));
/** A film that plays (or stands), and time that goes on in it as a picture lets it. */
const film = (s: St, on = true) => { const h = new Host(), of = h as unknown as { walk: Walk; past: Past | null; time: number }; if (on) h.play(s); else h.follow(s); let now = s; void h.now;
  return { h, follow: (n: St) => { now = n; h.follow(n); }, go: (seconds: number) => { void h.now; const long = beatOf(now.work); of.time += seconds; if (of.past) of.past.go(of.walk, seconds, long); else of.walk.go(seconds / long); } }; };
const lively = (theme: typeof THEMES[number], more: Partial<St['work']> = {}): St => { const s = dress(start(), theme); return { ...s, work: { ...s.work, evolve: 100, ...more } }; };

for (const theme of THEMES) for (const seconds of [1.3, 26.1, 100.7]) test(`${theme.id}: a kept thing that is opened while a film plays stands at its moment, ${seconds} s in; and again when it is asked for`, () => {
  const mine = lively(theme, { seed: 5 }), a = film(mine); a.go(seconds); const kept = plain(a.h.seen(mine)), other = lively(theme, { seed: 41 }), b = film(other); b.go(17.4); expect(plain(b.h.moment)).not.toEqual(kept.work.from);
  const s: St = { ...other, work: kept.work }; b.follow(s); expect(b.h.on, 'it plays on').toBe(true); expect(plain(b.h.moment)).toEqual(kept.work.from); expect(b.h.stats.t).toBe(kept.work.from!.t);
  // from there it goes the way of the film that was kept, and nothing of the way before is left
  a.go(3.1); b.go(3.1); expect(b.h.now.scene).toBe(a.h.now.scene); expect(b.h.stats.u).toBeCloseTo(a.h.stats.u, 9); expect(b.h.stats.t).toBeCloseTo(a.h.stats.t, 9);
  b.h.again(); expect(b.h.on).toBe(true); expect(plain(b.h.moment)).toEqual(kept.work.from);
});
test('again: a film that has no moment of its own begins with its scene, one that stands goes on standing, and one that was on its way with Next stays', () => {
  const s = lively(THEMES[0]), a = film(s); a.go(40); a.h.again(); void a.h.now; expect(a.h.moment.time, 'the effects begin again too').toBe(0); expect(a.h.stats).toMatchObject({ kind: 'loop', scene: s.work.scene, u: 0, t: 0, step: 0 }); expect(a.h.on).toBe(true);
  const b = film(s, false); b.go(40); const kept: St = { ...s, work: plain(b.h.seen(s)).work }; b.go(9); b.h.again(); void b.h.now; expect(b.h.stats).toMatchObject({ scene: s.work.scene, t: 0 }); expect(b.h.on).toBe(false); b.follow(kept); expect(plain(b.h.moment)).toEqual(kept.work.from); expect(b.h.on).toBe(false);
  const c = film(kept); c.go(2); const n = c.h.onward(kept); c.follow(n); c.h.again(); expect(plain(c.h.moment)).toEqual(kept.work.from); c.go(1); expect(c.h.now.scene).toBe(kept.work.from!.row[0].visit.scene);
});
test('only a new moment begins again: no moment walks there, the same one in another object does not cut, and Undo after Next goes back to what was on the screen', () => {
  const s = lively(THEMES[0], { evolve: 0 }), a = film(s); a.go(9.4); const kept: St = { ...s, work: plain(a.h.seen(s)).work };
  // a scene without a moment, as it is picked: through a door
  const picked: St = { ...s, work: { ...s.work, scene: THEMES[0].scenes.find(q => q.id !== s.work.scene)!.id, call: 1 } }, b = film(s); b.go(9.4); const was = plain(b.h.moment); b.follow(picked); expect(plain(b.h.moment)).toEqual(was);
  // a new start reads each step of Undo by itself, so what is one moment is then two objects
  const c = film(kept); c.go(4.2); const at = plain(c.h.moment); c.follow({ ...kept, work: { ...plain(kept.work), density: 20 } }); expect(plain(c.h.moment)).toEqual(at); c.go(20); expect(c.h.stats, 'and it does not leave').toMatchObject({ step: at.step, kind: 'loop' });
  const d = film(kept); d.go(4.2); const on = plain(d.h.now), next = d.h.onward(kept); d.follow(next); expect(plain(d.h.now)).toEqual(on); d.follow({ ...next, work: plain(kept.work) }); d.go(20); expect(plain(d.h.now), 'it had not left, so it stays').toEqual(on);
  d.follow(d.h.onward(kept)); d.go(20); expect(plain(d.h.now)).not.toEqual(on); const away = plain(d.h.moment); d.follow({ ...next, work: plain(kept.work) }); expect(plain(d.h.moment), 'no cut').toEqual(away); d.go(20); expect(d.h.now).toMatchObject({ scene: on.scene, v: on.v });
});
test('the picture that goes out over a new beginning goes with the film: nothing lies over one that stands', () => {
  const s = lively(THEMES[0]), a = film(s); a.go(9); const kept: St = { ...s, work: plain(a.h.seen(s)).work }, old = (h: Host) => (h as unknown as { old: unknown }).old;
  for (const end of ['stop', 'leave', 'hush', 'again'] as const) { const b = film(s), of = b.h as unknown as { shot(): unknown }; b.go(3); of.shot = () => ({}); b.follow(kept); expect(old(b.h), 'it goes out').not.toBe(null); if (end === 'hush') b.h.hush(true); else if (end === 'again') { b.h.on = false; b.h.again(); } else b.h[end](); expect(old(b.h), end).toBe(null); }
});

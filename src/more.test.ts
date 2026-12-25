// The numbers rise when things get more or faster: to the right, and up on a strip that stands, is always more. In every app.
import { describe, expect, test } from 'vitest';
import type { Control, State } from './contract.ts';
import { MIRRORS } from './mirrors/index.ts';

const LESS = /^(off|low|one storey)$/i, all = (cs: Control[], s: State): Control[] => cs.flatMap(c => c.kind === 'group' ? all(c.of(s, null), s) : [c]);
describe.each(MIRRORS.map(m => [m.id, m] as const))('%s', (_, m) => {
  const s = m.start();
  test('a slider goes from less to more, and gives back what it was set to', () => {
    for (const c of all(m.controls, s)) if (c.kind === 'range') {
      const [a, b] = c.ends?.(s, null) ?? [c.min, c.max]; expect(a, c.id).toBeLessThan(b);
      const words = [a, b].map(v => { const t = c.say?.(v, s, null) ?? String(v), n = /^[+-]?[\d.]+( ms| s| %|%)?$/.test(t) ? parseFloat(t) : NaN; return / ms$/.test(t) ? n / 1000 : n; }); if (words.every(Number.isFinite)) expect(words[0], `${c.id}: the words of its ends`).toBeLessThan(words[1]);
      if (c.there && !c.there(s, null)) continue; let was = -Infinity; for (const v of [a, Math.round((a + b) / 2), b]) { const q = c.set(s, v, null); if (q === s) continue; const got = c.get(q, null); expect(got, c.id).toBeGreaterThan(was); was = got; }
    }
  });
  test('in a list that has an Off, a Low or a One, it stands first', () => {
    for (const c of all(m.controls, s)) if (c.kind === 'steps') { const l = c.steps(s, null).map(q => q.name), i = l.findIndex(n => LESS.test(n)); if (i > 0 && l.length > 1) expect(`${c.id}: ${l.join(', ')}`).toBe(`${c.id}: "${l[i]}" first`); }
  });
});

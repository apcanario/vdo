// Every palette on every ground reads: a form and an accent stand out from the ground, and from each other.
import { expect, test } from 'vitest';
import { ACCENT, between, FORM, inked, lightOf, on, OTHER, rgbOf, seenOn, unlike } from '../engine/paint.ts';
import { first, Walk, type Rules } from '../engine/walk.ts';
import { FIRST, GROUNDS, palettesOn, wear } from './grounds.ts';
import { THEMES } from './index.ts';

const OLD = { swiss: 'red black blue yellow green rose night sky', phosphor: 'ember tide moss dusk brass frost coral lamp' } as Record<string, string>;
test.each(THEMES.map(t => [t.id, t] as const))('%s: each palette on each ground reads', (_, t) => {
  expect(new Set(t.palettes.map(p => p.id)).size).toBe(t.palettes.length); const bad: string[] = [];
  for (const g of GROUNDS.filter(g => g.colour)) for (const p of palettesOn(t, g.id)) { const [G, F, A] = p.colours.map(rgbOf), [f, a] = [F, A].map(c => seenOn(c, G, !!t.light)), form = between(f, G), accent = between(a, G); expect(p.colours[0]).toBe(g.colour); if (form < FORM || accent < ACCENT || unlike(f, a) < OTHER) bad.push(`${p.id} on ${g.id}: ${form.toFixed(1)}, ${accent.toFixed(1)}, ${unlike(f, a).toFixed(2)}`); } expect(bad).toEqual([]);
  // and on its own
  for (const p of t.palettes) { const [G, F, A] = p.colours.map(rgbOf); expect(between(F, G), p.id).toBeGreaterThanOrEqual(FORM); expect(between(A, G), p.id).toBeGreaterThanOrEqual(1.2); expect(unlike(F, A), p.id).toBeGreaterThan(OTHER); }
});
test('a light on a ground is light or ink, and never something between', () => { for (const g of GROUNDS.filter(g => g.colour)) expect([0, 1], g.id).toContain(inked(rgbOf(g.colour))); for (const t of THEMES) if (t.light) for (const p of t.palettes) expect(inked(rgbOf(p.colours[0]))).toBe(0); expect(lightOf([1, 1, 1])).toBeCloseTo(1, 3); });
test('what was kept with the first palettes keeps them, in their places', () => { for (const t of THEMES) if (OLD[t.id]) { expect(t.palettes.slice(0, FIRST).map(p => p.id).join(' ')).toBe(OLD[t.id]); expect(wear(t, 'own', true).palettes).toEqual(t.palettes.slice(0, FIRST)); expect(wear(t, 'own', false)).toBe(t); } expect(on(THEMES[0].palettes[0], '#ffffff', false).colours).toEqual(['#ffffff', '#141414', '#e3301f']); });
test.each(THEMES.map(t => [t.id, t] as const))('%s: a ground that was picked stays the ground, also when it is picked in the middle of a film', (_, t) => {
  for (const seed of [1, 2, 3, 4]) { const own: Rules = { seed, evolve: 100, pool: t.scenes.map((_, i) => i), colours: 3, palette: seed, wander: true, long: .5 }; let r = own, theme = t; const w = new Walk(t, () => r, { scene: seed % t.scenes.length, inks: first(own), v: [.1, .2, .3, .4] }); w.go(97); theme = wear(t, 'blue', false); r = { ...own, firm: true }; w['theme'] = theme; w.settle(); for (let i = 0; i < 1500; i++) { expect(w.piece.visit.inks[0] % 3).toBe(0); w.go(1); } expect(w.step).toBeGreaterThan(20); }
});

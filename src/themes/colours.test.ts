// Every palette on every ground reads: a form and an accent stand out from the ground, and from each other.
import { expect, test } from 'vitest';
import { ACCENT, between, FORM, inked, lightOf, on, OTHER, rgbOf, seenOn, unlike } from '../engine/paint.ts';
import { tint } from '../engine/tint.ts';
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
// Most inks and papers of print become black and cream on a strong ground. These are the palettes that were one and the same there; what is still near to another one stands in backlog/09, point 2.
test('Swiss: on a strong ground the palettes of black and cream do not look alike', () => {
  const t = THEMES.find(t => t.id === 'swiss')!, bad: string[] = [], far = (a: string, b: string) => unlike(rgbOf(a), rgbOf(b)), PLAIN = ['red', 'black', 'yellow', 'night', 'carbon', 'tangerine', 'kraft', 'cinema'];
  for (const g of ['yellow', 'orange', 'pink', 'red', 'green', 'blue', 'violet']) { const l = palettesOn(t, g); expect(l[0].colours[0]).toBe(GROUNDS.find(q => q.id === g)!.colour); for (const a of l) for (const b of l) if (PLAIN.includes(a.id) && b !== a) { const d = Math.max(far(a.colours[1], b.colours[1]), far(a.colours[2], b.colours[2])); if (d < .055) bad.push(`${a.id} and ${b.id} on ${g}: ${d.toFixed(3)}`); } }
  expect(bad).toEqual([]);
});
test('a palette with colours of its own on a ground changes no other one there, also not in the drift of the colours', () => {
  const t = THEMES.find(t => t.id === 'swiss')!, before = { ...t, id: 'swiss before', palettes: t.palettes.map(({ on, ...p }) => p) }; let same = 0;
  for (const g of GROUNDS) { const a = wear(t, g.id, false), b = wear(before, g.id, false); t.palettes.forEach((p, i) => { if (p.on?.[g.id]) return; same++; for (let s = 0; s < 350; s += 17) for (const k of [0, 1, 2]) expect(tint(a, i, k, s, 1), `${p.id} on ${g.id} at ${s} s`).toEqual(tint(b, i, k, s, 1)); }); }
  expect(same).toBeGreaterThan(400);
});

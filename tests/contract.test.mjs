// The app is whole, and no control of SPEC.md is missing in it.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { faults, rowsOf } from '../src/faults.ts';
import { DOORS, MIRRORS, ORDER } from '../src/mirrors/index.ts';

const SPEC = readFileSync('docs/start/strip/SPEC.md', 'utf8');
describe.each(MIRRORS.map(m => [m.id, m]))('%s', (id, m) => {
  test('the contract holds, and each row of SPEC.md has its place', () => { const rows = rowsOf(SPEC, id); expect(rows.length).toBeGreaterThan(10); expect(faults(m, rows)).toEqual([]); });
  test('the names are short enough for a strip', () => { const s = m.start(); for (const c of m.strip(s, false).map(i => m.controls.find(c => c.id === i))) expect((typeof c.name === 'string' ? c.name : c.name(s, null)).length).toBeLessThan(13); });
});
test('the test sees a fault', () => {
  const m = MIRRORS[0], rows = rowsOf(SPEC, m.id);
  expect(faults({ ...m, controls: m.controls.filter(c => c.id !== 'speed') }, rows).join()).toMatch(/lost: "Speed"/);
  expect(faults({ ...m, sections: m.sections.slice(1) }, rows).join()).toMatch(/no tab "Film, Evolve"/);
});
test('each app has one place: a mirror or a door that says that it comes later', () => { for (const id of ORDER) expect(MIRRORS.some(m => m.id === id) || DOORS.some(d => d.id === id && /later/.test(d.later)), id).toBe(true); });

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { film, inkOf, picture } from '../../engine/film.ts';
import type { Rules, Visit } from '../../engine/walk.ts';
import { escape } from './index.ts';
import { NAMES } from './scenes/index.js';

const here = new URL('./', import.meta.url).pathname, quiet = { bass: 0, high: 0 }, LONG = .625, rules: Rules = { seed: 7, evolve: 50, pool: escape.scenes.map((_, i) => i), colours: 3, palette: 0, wander: false, long: LONG };
const look = { density: .5, size: .5, w: 390, h: 844, ears: quiet, long: LONG }, at = (scene: number): Visit => ({ scene, inks: [0, 1, 2], v: [.1, .6, .3, .8] });

test('the eleven drawings are a copy: each file is the one of the lock', () => {
  const lock = JSON.parse(readFileSync(`${here}lock.json`, 'utf8')); expect(lock.commit).toMatch(/^[0-9a-f]{40}$/); expect(readdirSync(`${here}scenes`).sort()).toEqual(Object.keys(lock.files).sort());
  for (const f of Object.keys(lock.files)) expect(createHash('sha256').update(readFileSync(`${here}scenes/${f}`)).digest('hex'), f).toBe(lock.files[f]);
});
test('all eleven are there, with the names that they have in escape', () => { expect(escape.scenes.map(s => s.id).sort()).toEqual(Object.keys(NAMES).sort()); expect(escape.scenes.map(s => s.name)).toEqual(['Tide', 'Rings', 'Light', 'Wind', 'Ink', 'Drift', 'Wave', 'Aurora', 'Sun', 'River', 'Whirl']); });
test('a film that closes: time goes only forward, it never jumps, and the moment after the last picture is the first one', () => {
  for (let scene = 0; scene < 11; scene++) {
    const f = film(escape, rules, at(scene), 16, true), w = f.start(), n = 300, draw = () => picture(escape, w.piece, w.u, { ...look, t: w.t, run: w.run }, inkOf(escape, 0)).drawn!, first = draw(); let was = first, joined = 0; const gone = new Set<number>();
    for (let i = 1; i <= n; i++) { w.go(f.beats / n); const d = draw(); if (i < n) { const step = d.t - was.t; expect(step).toBeGreaterThan(.02); expect(step).toBeLessThan(.06); expect((d.k ?? 0) - (was.k ?? 0)).toBeLessThan(.03); if (d.k) { joined++; gone.add(Math.round((d.t - d.t2!) * 1e2)); } } was = d; }
    expect(joined).toBeGreaterThan(30); expect(gone.size, 'what comes through is always one length of the film earlier').toBe(1); expect(was.k).toBe(1); expect(was.t2).toBeCloseTo(first.t, 5);
  }
});
test('a film that goes to other scenes and comes home is there at the moment that it began with', () => {
  const f = film(escape, { ...rules, evolve: 100 }, at(3), 240, true), w = f.start(), t0 = w.run!.t; let been = 0, was = t0, home = true;
  for (let i = 0; i < f.beats * 8; i++) { w.go(1 / 8); const now = w.piece.visit === w.home!.visit; if (!now) been++; else if (home && i && i < f.beats * 8 - 1) expect(Math.abs(w.run!.t - was)).toBeLessThan(.3); home = now; was = w.run!.t; }
  expect(been).toBeGreaterThan(100); const r = w.run!; expect(r.k === 1 ? r.t2 : r.t).toBeCloseTo(t0, 5);
});
test('in a loop that goes to other scenes, time goes forward in each of them', () => {
  for (const [evolve, beats] of [[100, 96], [70, 480], [100, 480]]) { const w = film(escape, { ...rules, evolve }, at(3), beats, true).start(), end = w.home!.whole!; let was = { visit: w.piece.visit, t: 0 }, others = 0, back = 0;
    for (let i = 0; i < end * 8 - 1; i++) { w.go(1 / 8); const visit = w.piece.visit, { t } = w.run!; if (was.visit === visit && visit !== w.home!.visit) { others++; if (t - was.t < .05 || t - was.t > .2) back++; } was = { visit, t }; } expect(others).toBeGreaterThan(100); expect(back, `Evolve ${evolve}, ${beats} beats`).toBe(0); }
});
test('a small picture and the saved film are the same drawing: the frame does not know how many px there are', () => { for (const s of escape.scenes) { const of = (w: number, h: number) => picture(escape, { kind: 'loop', visit: at(0), beats: 8 }, .3, { ...look, w, h, t: 12 }, inkOf(escape, 0)).drawn; expect(of(1080, 1920), s.id).toEqual(of(270, 480)); } });

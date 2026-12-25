// The parts of esc that need no page: the state, the places of the fields, the strip in each view, the layers and the scenes.
import { describe, expect, test } from 'vitest';
import { breath, colours, LAYERS, MOODS, RECORDINGS, SCENES } from '#esc';
import files from '../../apps/esc/audio/files.json';
import esc from './esc.ts';
import { bandAt, fieldAt, NAMED, noteName, onRing, pan } from './esc/picture.ts';
import { playing } from './esc/score.ts';
import type { S } from './esc/sound.ts';

const s = (work = {}, desk = {}): S => { const a = esc.start(); return { work: { ...a.work, ...work }, desk: { ...a.desk, ...desk } } as S; };
describe('esc', () => {
  test('a stored state is made whole, and what cannot be read takes its start value', () => {
    const q = esc.read({ work: { mood: 'happy', sounds: ['brown', 'thunder', 'rain'], volume: 200, pace: 12.4, colour: 'pink' }, desk: { view: 'breathe', stop: 11, see: 1 } });
    expect(q).toEqual(s({ mood: 'happy', sounds: ['rain', 'brown'], pace: 12 }, { view: 'breathe' }));
  });
  test('each view has its words on the strip, and a tablet has the fields', () => {
    expect(esc.strip(s(), false)).toEqual(['view', 'mood', 'sounds', 'volume', 'stop', 'colour', 'scene']); expect(esc.strip(s({}, { view: 'play' }), true).slice(0, 3)).toEqual(['view', 'fields', 'mood']);
    expect(esc.strip(s({}, { view: 'breathe' }), true).slice(0, 2)).toEqual(['view', 'breath']);
  });
  test('the numbers rise when things get more: the pace gives more steps in a breath', () => {
    for (const mood of Object.keys(MOODS)) { const n = [0, 30, 60, 100].map(pace => playing(s({ mood, pace }).work, 'settle').steps); expect(n).toEqual([...n].sort((a, b) => a - b)); expect(n[3]).toBeGreaterThan(n[0]); }
  });
  test('the pan: nine fields that do not touch, inside the pan, low at the foot; a finger a little beside a field takes it', () => {
    for (const [w, h] of [[340, 372], [370, 572], [796, 772], [340, 150]]) {
      const p = pan(w, h); expect(p.spots.map(q => q.n)).toEqual([-1, 0, 1, 2, 3, 4, 5, 6, 7]); for (const a of p.spots) { expect(fieldAt(a.x, a.y, w, h)).toBe(a.n); expect(Math.hypot(a.x - p.x, a.y - p.y) + a.r).toBeLessThan(p.r); for (const b of p.spots) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r); }
      expect(p.spots[1].y).toBeGreaterThan(p.spots[8].y); expect(fieldAt(2, 2, w, h)).toBeNull();
    }
    expect([bandAt(0), bandAt(.5), bandAt(.999), bandAt(1)]).toEqual([7, 3, -1, -1]); expect([onRing(50, 50, 100, 200), onRing(50, 100, 100, 200)]).toEqual([false, true]);
  });
  test('names of notes, for the eye and for a voice', () => { expect(['calm', 'sleep'].map(m => noteName(m, -1))).toEqual(['D3', 'F3']); expect([noteName('calm', 1), noteName('calm', 1, true)]).toEqual(['B♭3', 'B flat 3']); });
  test('all that the engine has is reached: scenes, breaths, and the recordings that its own list names', () => {
    expect(Object.keys(NAMED).sort()).toEqual([...breath.NEED_ORDER].sort()); for (const m of Object.values(MOODS)) { expect(SCENES[m.scene]).toBeTypeOf('function'); expect(colours('mood', 'calm').c.length).toBeGreaterThan(2); }
    expect(Object.keys(RECORDINGS).sort()).toEqual(Object.keys(files).sort()); expect(LAYERS.filter(n => !RECORDINGS[n])).toEqual(['brown']); for (const [n, f] of Object.entries(files)) expect(RECORDINGS[n]()).toMatch(new RegExp(`${f}$`));
  });
});

// grv beside its engine: the same calls that the page of the real app makes give the same song, the same notes and the same values.
import { describe, expect, test } from 'vitest';
import { drawVibe, Engine, INSTRUMENTS, STYLE_IDS, vibeStart, type Song } from '#grv';
import grv from '../grv.ts';
import type { St } from './types.ts';
import { canon } from './groove.ts';
import { taking, wavHead } from './take.ts';

const by = (id: string) => grv.controls.find(c => c.id === id) as any, from = (id: string, seed = 5): St => { const s = grv.start(); return { work: { song: canon(drawVibe(id, seed)!), base: seed }, desk: { ...s.desk, section: vibeStart(id) } }; };
/** Bars as the engine plays them: a sum of all notes and of all values that move, bar by bar. */
const bars = (song: Song, section: number, n = 8) => { const e = new Engine(song); e.loadSong(song, section); return (e as unknown as { morphDry(n: number): { trace: { sig: string; notes: number }[] } }).morphDry(n).trace; };
const set = (s: St, id: string, v: number | boolean): St => by(id).set(s, v, null);

// what the hand does here, and the call that the real page makes for it (src/ui/ of grv at the commit of the lock)
type Real = (e: Engine, i: number) => void;
const PAIRS: [string, number | boolean, Real][] = [
  ['tempo', 131, e => { e.bpm = 131; }], ['tone', 30, e => e.setMix('sweep', -.4)], ['pump', 100, e => e.setMix('pump', .95)], ['grit', 40, e => e.setMix('saturation', .4)], ['swing', 60, (e, i) => { e.setSwing(i, .3); }], ['tail', 100, e => e.setMix('reverbDecay', 20)],
  ['drums-beat', 5, (e, i) => { e.setDrumPreset(i, 'techno'); }], ['drums-m-punch', 80, (e, i) => { e.setMacro(i, 'drums', 'punch', .8); }], ['drums-kickDecay', 20, e => e.setParam('drums', 'kickDecay', .2)], ['drums-root', false, e => e.setParam('drums', 'kickRoot', 0)],
  ['bass-rhythm', 1, (e, i) => { e.setBassRhythm(i, 'rolling'); }], ['bass-cutoff', 77, e => e.setParam('bass', 'cutoff', .77)], ['bass-attack', 100, e => e.setParam('bass', 'attack', .1)], ['bass-fmRatio', 4, e => e.setParam('bass', 'fmRatio', 3 / 8)],
  ['synth-rhythm', 4, (e, i) => { e.setSynthRhythm(i, 'pluck'); }], ['synth-m-space', 90, (e, i) => { e.setMacro(i, 'synth', 'space', .9); }], ['synth-effect', 11, e => { e.setFx('synth', 0, { effect: 'echo' }); }], ['synth-slot-on', true, e => { e.setFx('synth', 0, { on: true }); }],
  ['layer1-mode', 1, (e, i) => { e.setLayerMode(i, 'layer1', 'arp'); }], ['layer1-mode', 0, (e, i) => { e.setLayerMode(i, 'layer1', 'generative'); }], ['layer1-m-busy', 100, (e, i) => { e.setMacro(i, 'layer1', 'busy', 1); }], ['layer2-mode', 3, (e, i) => { e.setLayerMode(i, 'layer2', 'drone'); }], ['layer1-on', false, (e, i) => { if (e.getSong().sections[i].on.layer1) e.toggleInstrument(i, 'layer1'); }],
  ['key', 7, e => e.setKeyMood('G', e.getSong().mood)], ['build', 0, e => { e.setDrop({ build: 2 }); }], ['morph', true, e => { e.setMorph({ on: true }); }],
];
describe('the same as the real app', () => {
  test.each(PAIRS)('%s to %s', (id, v, real) => {
    for (const vibe of ['deepHouse', 'drumAndBass']) { const s = from(vibe), k = s.desk.section, e = new Engine(drawVibe(vibe, 5)!); e.loadSong(drawVibe(vibe, 5)!, k); real(e, k); const mine = set(s, id, v).work.song; expect(mine).toEqual(e.getDocument()); expect(bars(mine, k)).toEqual(bars(e.getDocument(), k)); }
  });
  test('every vibe: the notes of eight bars', () => { for (const id of STYLE_IDS) { const real = bars(drawVibe(id, 9)!, vibeStart(id)), mine = bars(from(id, 9).work.song, vibeStart(id)); expect(mine, id).toEqual(real); expect(mine.reduce((a, b) => a + b.notes, 0), id).toBeGreaterThan(0); } });
  test('a jam that is stored and read again is the same jam', () => { for (const id of STYLE_IDS) { const s = from(id, 3), t = grv.read(JSON.parse(JSON.stringify(s))); expect(t.work, id).toEqual(s.work); } });
});
test('a finger that comes back over the vibes finds the jam that it had', () => { const s = grv.start(), v = by('vibe'), i = v.get(s, null), t = v.set(v.set(s, (i + 1) % 25, null), i, null); expect(t.work).toEqual(s.work); });
test('numbers rise when things get more or faster', () => { const s = from('deepHouse'), song = (t: St) => t.work.song; expect(song(set(s, 'tempo', 140)).bpm).toBeGreaterThan(song(set(s, 'tempo', 100)).bpm); expect(song(set(s, 'bass-lfoRate', 8)).patches.bass.lfoRate).toBeGreaterThan(song(set(s, 'bass-lfoRate', 1)).patches.bass.lfoRate); expect(by('bass-lfoRate').say(8)).toBe('1/16'); expect(by('bass-lfoRate').say(1)).toBe('4b'); expect(song(set(s, 'tail', 90)).mix!.reverbDecay).toBeGreaterThan(song(set(s, 'tail', 10)).mix!.reverbDecay!); });
test('the drums off and on again is the same work', () => { let s = from('deepHouse'); const was = s.work.song; for (const i of INSTRUMENTS) { s = set(set(s, `${i}-on`, false), `${i}-on`, was.sections[1].on[i]); } expect(s.work.song).toEqual(was); });
test('a take is a WAV file with the samples as they were', async () => {
  const port = { onmessage: null as ((e: unknown) => void) | null }; let done: any; taking(() => { const w = new (globalThis as any).Worker('x'); w.onmessage = (e: any) => { if (e.data.type === 'done') done = e.data; }; w.postMessage({ type: 'init', port, sampleRate: 44100, name: 'take-1.mp3' }); });
  port.onmessage!({ data: { type: 'chunk', l: Int16Array.of(1, 2, 3), r: Int16Array.of(-1, -2, -3) } }); port.onmessage!({ data: { type: 'end' } }); const b = new DataView(await done.file.arrayBuffer()); expect(done.file.name).toBe('take-1.wav'); expect(b.byteLength).toBe(56); expect(b.getUint32(24, true)).toBe(44100); expect(b.getUint32(40, true)).toBe(12); expect([44, 46, 48, 50].map(i => b.getInt16(i, true))).toEqual([1, -1, 2, -2]); expect(new DataView(wavHead(8, 48000)).getUint32(4, true)).toBe(44); expect(done.frames).toBe(3);
});

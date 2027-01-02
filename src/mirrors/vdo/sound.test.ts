// The sound Beat over a film that changes: which beat sounds next. The audio context here only takes what it is given.
import { beforeEach, expect, test, vi } from 'vitest';

const heard = vi.hoisted(() => [] as number[]);
vi.mock('./beat.ts', () => ({ beat: (_c: unknown, _o: unknown, _seed: number, n: number) => { heard.push(n + 0); } }));
const { Sounds } = await import('./sound.ts');

const LONG = .5, node = () => ({ gain: { value: 0, setTargetAtTime() {} }, connect() {}, disconnect() {} });
class Context { currentTime = 0; destination = {}; resume() { return Promise.resolve(); } createGain() { return node(); } createAnalyser() { return { ...node(), fftSize: 0, smoothingTimeConstant: 0 }; } }
/** The film goes on from `from` for some beats, 60 steps a second. */ const go = (s: InstanceType<typeof Sounds>, from: number, beats: number) => { for (let p = from; p < from + beats; p += 1 / 60 / LONG) s.tick(p, LONG, 1); };
beforeEach(() => { heard.length = 0; vi.stubGlobal('AudioContext', Context); });

test('Play opens over a film of 15 beats, and begins at 0: the next beat sounds within one beat', async () => { const s = new Sounds(); await s.start('beat', 0); go(s, 0, 15.3); heard.length = 0; s.again(0); go(s, 0, 3.1); expect(heard).toEqual([0, 1, 2, 3]); });
test('Watch comes back at beat 2.3 after 40 beats of Play: the same', async () => { const s = new Sounds(); await s.start('beat', 0); go(s, 0, 40); heard.length = 0; s.again(2.3); go(s, 2.3, 2); expect(heard).toEqual([3, 4]); });
test('a film that goes on sounds each beat one time', async () => { const s = new Sounds(); await s.start('beat', 0); go(s, 0, 8.1); expect(heard).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]); });
test('no other sound is touched', () => { const s = new Sounds(); s.again(5); go(s, 5, 2); expect(heard).toEqual([]); });

// A minute of esc as a sound file, for another app: the same notes, voices and made sounds as the live one, worked out faster than it plays.
import { Ambient, breath, makeBus } from '#esc';
import type { Gift } from '../../contract.ts';
import type { S } from './sound.ts';
import { playing, room, Score, sound } from './score.ts';

const SECONDS = 60, RATE = 44100, OUT = 3;
export async function piece(s: S, _: unknown, seconds = SECONDS, seed = Date.now()): Promise<Extract<Gift, { kind: 'sound' }>> {
  const ctx = new OfflineAudioContext(2, RATE * seconds, RATE), end = ctx.createGain(), bus = makeBus(ctx, end), pan = ctx.createGain(), amb = new Ambient(ctx, bus.master), pattern = s.desk.view === 'breathe' ? breath.NEEDS[s.work.breath].pattern : breath.DEFAULT, mood = () => playing(s.work, pattern);
  end.connect(ctx.destination); end.gain.setValueAtTime(1, seconds - OUT); end.gain.linearRampToValueAtTime(0, seconds); pan.connect(bus.input); room(bus, pan, mood(), 0, 0); amb.level(s.work.volume, 0); amb.set(s.work.sounds, 2);
  const score = new Score(seed, { mood, pace: () => s.work.pace / 100, quiet: () => false, now: () => 0, cycle: t0 => amb.breathe(t0, pattern), hit: (n, t, v, d) => sound(ctx, pan, mood(), n, t, v, d) }); score.start(0.15); score.fill(seconds - 1);
  const b = await ctx.startRendering(); amb.stop(); return { kind: 'sound', from: 'esc', name: mood().name, bytes: wav(b), seconds };
}
/** 16 bits, two channels. */
function wav(b: AudioBuffer): Blob {
  const l = b.getChannelData(0), r = b.getChannelData(1), v = new DataView(new ArrayBuffer(44 + l.length * 4)), word = (at: number, t: string) => { for (let i = 0; i < 4; i++) v.setUint8(at + i, t.charCodeAt(i)); };
  word(0, 'RIFF'); v.setUint32(4, 36 + l.length * 4, true); word(8, 'WAVE'); word(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, l.length * 4, true);
  for (let i = 0; i < l.length; i++) for (const [k, d] of [[0, l], [2, r]] as const) v.setInt16(44 + i * 4 + k, Math.round(Math.max(-1, Math.min(1, d[i])) * 32767), true);
  return new Blob([v.buffer], { type: 'audio/wav' });
}

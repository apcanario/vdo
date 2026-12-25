// An ear for esc: the page gets an audio that makes no sound and writes down every voice, and a clock that moves only when the test says so.
// The real app and the suite are heard with the same ear, so the two lists can be laid side by side.
import { createHash } from 'node:crypto';

export const ear = page => page.addInitScript(() => {
  const NOW = 1766620800000; let n = 1; Math.random = () => (n = n * 16807 % 2147483647) / 2147483647; Date.now = () => NOW;
  const E = globalThis.ear = { t: 0, voices: [], timers: new Map(), ids: 0 };
  // a value of the audio that hears its first ramp: the loudness of a voice
  const param = v => ({ value: v, peak: 0, setValueAtTime() { return this; }, linearRampToValueAtTime(x) { this.peak ||= x; return this; }, exponentialRampToValueAtTime() { return this; }, setTargetAtTime(x) { this.value = x; return this; }, cancelScheduledValues() { return this; } });
  const node = more => ({ to: null, connect(x) { this.to = x; return x; }, disconnect() {}, ...more }), buffer = (c, n) => ({ duration: n / 48000, numberOfChannels: c, getChannelData: () => new Float32Array(1) });
  class Ctx extends EventTarget {
    sampleRate = 48000; state = 'suspended'; destination = node(); get currentTime() { return E.t; }
    async resume() { this.state = 'running'; this.dispatchEvent(new Event('statechange')); } async suspend() { this.state = 'suspended'; this.dispatchEvent(new Event('statechange')); } async close() { this.state = 'closed'; }
    getOutputTimestamp() { return { contextTime: E.t, performanceTime: performance.now() }; } async decodeAudioData() { return buffer(2, 480000); } createBuffer(c, n) { return buffer(c, n); }
    createGain() { return node({ gain: param(1) }); } createBiquadFilter() { return node({ frequency: param(350), Q: param(1) }); } createStereoPanner() { return node({ pan: param(0) }); } createConvolver() { return node({ buffer: null }); }
    createDynamicsCompressor() { return node({ threshold: param(0), knee: param(0), ratio: param(0), attack: param(0), release: param(0) }); } createBufferSource() { return node({ buffer: null, start() {}, stop() {} }); }
    createOscillator() { return node({ frequency: param(440), start(t) { if (t === undefined) return; E.voices.push([+t.toFixed(5), +this.frequency.value.toFixed(3), +(this.to?.gain?.peak ?? 0).toFixed(5)]); }, stop() {} }); }
  }
  globalThis.AudioContext = Ctx;
  // the clock of the engine is a timer of 60 ms: here the test turns it
  const set = setInterval, clear = clearInterval; globalThis.setInterval = (f, ms, ...a) => { if (ms !== 60) return set(f, ms, ...a); const id = 1e9 + ++E.ids; E.timers.set(id, f); return id; }; globalThis.clearInterval = id => { if (!E.timers.delete(id)) clear(id); };
  /** Goes on by so many seconds, and gives the voices of that time: [when, Hz, loudness]. */
  E.go = sec => { const end = Math.round((E.t + sec) / 0.06); for (let i = Math.round(E.t / 0.06) + 1; i <= end; i++) { E.t = i * 0.06; for (const f of [...E.timers.values()]) f(); } return E.voices.splice(0); };
});
/** The cases: a mood, a pace, a breath or none, and a change after the first half. Together they pass every mood, every breath and the whole pace. */
export const CASES = [
  { mood: 'calm', pace: 30 }, { mood: 'relax', pace: 0 }, { mood: 'happy', pace: 100 }, { mood: 'energy', pace: 62 }, { mood: 'mystic', pace: 30 }, { mood: 'sleep', pace: 85 },
  { mood: 'calm', pace: 30, breath: 'panic' }, { mood: 'happy', pace: 45, breath: 'calm' }, { mood: 'relax', pace: 30, breath: 'unwind' }, { mood: 'sleep', pace: 30, breath: 'sleep' }, { mood: 'calm', pace: 100, then: { mood: 'energy', pace: 10 } },
];
export const SECONDS = 75;
/** A list as short sums, one for each five seconds: small enough for the repo, and a difference says when it begins. */
export const sums = voices => Array.from({ length: SECONDS / 5 }, (_, i) => { const l = voices.filter(v => Math.floor(v[0] / 5) === i); return `${l.length} ${createHash('sha256').update(JSON.stringify(l)).digest('hex').slice(0, 10)}`; });

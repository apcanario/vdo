// Tone, the library under the sound of grv, opens an audio context as soon as it is loaded: in the first view, also when another app is in front, and
// for nobody. It does so only where the window has an AudioContext of its own. While Tone loads, the window has it from its prototype: all can use
// it, and none is opened. The engine of grv makes its own at the first Play. `moving.ts` puts it back. Both are named in doors/grv.ts, round the engine.
import 'standardized-audio-context'; // it looks for the same thing in the same way, and has to find it
const w = globalThis as unknown as Record<string, unknown>, up = typeof window === 'undefined' ? null : Object.getPrototypeOf(window) as object, undo: (() => void)[] = [];
for (const name of ['AudioContext', 'webkitAudioContext']) {
  const own = Object.getOwnPropertyDescriptor(w, name); if (!up || !own?.configurable || !Reflect.defineProperty(up, name, { ...own, configurable: true })) continue;
  delete w[name]; undo.push(() => { Reflect.deleteProperty(up, name); Object.defineProperty(w, name, own); });
}
export const back = () => { for (const f of undo.splice(0)) f(); };

// Vibration patterns, SPEC §8. All calls go through buzz(): where the phone cannot vibrate (iPhone, desktop), nothing happens. Only the user's touch and the breath guide vibrate, never the engine's notes.
import { buzz as vibrate } from '../engines/haptics.js';
export const PATTERNS = {
  tap: 10,              // chip or button tap
  on: 12, off: 8,       // toggle on / off
  play: 20, pause: [10, 40, 10],
  state: 15,            // switch state (Listen, Play, Breathe)
  step: 5,              // slider: each 10 % crossed
  ding: 22,             // pad ding (centre)
  phase: 15,            // breath phase change
  open: 12, close: 8,   // sheet open / close
};
export const LEVELS = ['off', 'light', 'full'];

// Pad note by the user's own touch: 8 to 18 ms by velocity (0 to 1).
export const noteMs = v => Math.round(8 + 10 * Math.min(1, Math.max(0, v)));

// The pattern for an event at a level. Light halves the vibration lengths; the gaps of a pattern stay.
export function pattern(kind, level = 'full', v = 1) {
  if (level === 'off') return null;
  const p = kind === 'note' ? noteMs(v) : PATTERNS[kind];
  if (p === undefined) return null;
  if (level !== 'light') return p;
  const half = x => Math.max(1, Math.round(x / 2));
  return Array.isArray(p) ? p.map((x, i) => (i % 2 ? x : half(x))) : half(p);
}

let level = 'full'; // set from the Haptics setting (engine/store.js) at start and on each change
export const setLevel = l => { if (LEVELS.includes(l)) level = l; };
export function buzz(kind, v) {
  const p = pattern(kind, level, v); if (p) vibrate(p);
}

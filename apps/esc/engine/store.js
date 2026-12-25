// Settings (SPEC §5 and §11.2, and the Haptics setting of SPEC §8). The breath keys (breath, len, vibrate, words) left
// with SPEC §11.3: a saved value of them is ignored; the guide's vibration follows Haptics and its words always show.
// Saved in localStorage under one key, read and written inside
// try/catch. No account; nothing leaves the phone. Pure apart from the storage it is given: no audio, no DOM, no clock.
export const KEY = 'esc';
export const CHOICES = {
  start: ['sound', 'breathe', 'see'],    // what the play button starts: sound · sound + Breathe · sound + Breathe + See
  haptics: ['off', 'light', 'full'],
  end: [0, 10, 20, 30, 60],              // stop after N minutes, 0 = off, with a 20 s fade
  colour: ['mood', 'lagoon', 'sunset', 'reef', 'aurora', 'dusk', 'deep', 'forest', 'sand', 'night'], // follow mood, or one palette (SPEC §11.5, engine/theme.js ORDER)
  scene: ['mood', 'tide', 'rings', 'light', 'wind', 'ink', 'drift'], // Visuals: the scene follows the mood, or one fixed scene
  motion: ['normal', 'low'],             // Visuals: low halves the speeds and stops the bokeh drift
  autohide: [true, false],               // See: the controls hide again 5 s after a tap brings them back
  bg: Array.from({ length: 101 }, (_, i) => i), // Background: the level of all ambient layers together, 0 to 100 (SPEC §14)
};
export const DEFAULTS = { start: 'sound', haptics: 'full', end: 0, colour: 'mood',
  scene: 'mood', motion: 'normal', autohide: true, bg: 70 };

// Renamed values: a saved old name reads as the new one (SPEC §11.6: Ripples is now Rings, Dunes is now Wind).
export const RENAMED = { scene: { ripples: 'rings', dunes: 'wind' } };
// Keep only known keys with allowed values; anything else falls back to its default.
export function clean(raw) {
  const out = { ...DEFAULTS };
  if (raw && typeof raw === 'object') for (const k of Object.keys(DEFAULTS)) {
    const v = RENAMED[k]?.[raw[k]] ?? raw[k]; if (CHOICES[k].includes(v)) out[k] = v;
  }
  return out;
}
const store = s => s ?? globalThis.localStorage;
export function load(storage) {
  try { const s = store(storage)?.getItem(KEY); return clean(s ? JSON.parse(s) : null); } catch { return clean(null); }
}
export function save(settings, storage) {
  try { store(storage)?.setItem(KEY, JSON.stringify(clean(settings))); return true; } catch { return false; }
}

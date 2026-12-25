// What the suite uses of the engine of esc. The files are in apps/esc/, as they are in its repo.
// Not used: load and save of store.js. They write under the name of the real app.
export { MOODS } from '../apps/esc/engine/moods.js';
export { SCALES, NAMES, makeBus, strike, tap } from '../apps/esc/engine/pan.js';
export { Stream, speedFor } from '../apps/esc/engine/gen.js';
export { Ambient, LAYERS } from '../apps/esc/engine/ambient.js';
export * as breath from '../apps/esc/engine/breath.js';
export { buzz, setLevel } from '../apps/esc/engine/haptic.js';
export { CHOICES, DEFAULTS } from '../apps/esc/engine/store.js';
export { PALETTES, colours, slots } from '../apps/esc/engine/theme.js';
export { rgb, mix, lift, css } from '../apps/esc/engine/scenes/common.js';
export { clock } from '../apps/esc/engines/clock.js';
export { openSound } from '../apps/esc/engines/sound-start.js';
export { awake } from '../apps/esc/engines/wake-lock.js';

import { draw as bokeh } from '../apps/esc/engine/scenes/bokeh.js';
import { draw as tide } from '../apps/esc/engine/scenes/tide.js';
import { draw as rings } from '../apps/esc/engine/scenes/rings.js';
import { draw as light } from '../apps/esc/engine/scenes/light.js';
import { draw as wind } from '../apps/esc/engine/scenes/wind.js';
import { draw as ink } from '../apps/esc/engine/scenes/ink.js';
import { draw as drift } from '../apps/esc/engine/scenes/drift.js';
/** The scenes, and the soft lights that lie under each of them. */
export const SCENES = { tide, rings, light, wind, ink, drift }, under = bokeh;

/** The recordings, by the name of the sound: files of the real build. An address is asked for only when its sound is wanted. The build that is one file has none of them. */
export const RECORDINGS: Record<string, () => string> = {
  rain: () => new URL('../apps/esc/audio/rain.mp3', import.meta.url).href,
  leaves: () => new URL('../apps/esc/audio/leaves.mp3', import.meta.url).href,
  birds: () => new URL('../apps/esc/audio/birds.mp3', import.meta.url).href,
  river: () => new URL('../apps/esc/audio/river.mp3', import.meta.url).href,
  waves: () => new URL('../apps/esc/audio/waves.mp3', import.meta.url).href,
};

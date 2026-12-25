// What the suite uses of the engine of grv. The files are in apps/grv/, as they are in its repo.
import './still.ts'; // first: no sound is opened before Play
import './moving.ts';
export { Engine, chordAt, colourMoods, harmonyLanes, laneBands, laneIndexAt, macroPosition, scalePitchClasses, degreeChords } from '../apps/grv/src/engine/index.ts';
export { BASS_PRESETS, DRUM_PRESETS, DRUM_VOICES, SYNTH_PRESETS, SEQ_STEPS, eighthOn, BASS_NAMES, BEAT_NAMES, SYNTH_NAMES } from '../apps/grv/src/music/presets.ts';
export { INSTRUMENTS, LAYER_IDS, WAVES, LIMITS, MAX_SECTION_NAME, MAX_SONG_NAME, MAX_SWING, PATCH_KEYS, MIX_KEYS, MIX_RANGES, P7_PATCH_DEFAULTS, mixValue, sectionDrumGrid, sectionSwing, songFx, validateSong, migrateSong } from '../apps/grv/src/engine/song.ts';
export { ARP_DIRECTIONS } from '../apps/grv/src/music/arp.ts';
export { LEAD_SHAPES, LEAD_STYLES, PHRASE_BARS } from '../apps/grv/src/music/lead.ts';
export { leadKnobs } from '../apps/grv/src/music/leadKit.ts';
export { findMacro, macroKey, sectionScoped, targetValue } from '../apps/grv/src/music/macros.ts';
export { targetNow } from '../apps/grv/src/engine/macro.ts';
export { EFFECTS, EFFECT_DEFS } from '../apps/grv/src/music/effects.ts';
export { KICK_DEFAULTS, KICK_KEYS, kickSetting } from '../apps/grv/src/music/kick.ts';
export { FM_RATIOS, LFO_RATES, LFO_RATE_LABEL, driftPeriod, fmRatio, lfoRateIndex } from '../apps/grv/src/music/sound.ts';
export { MOODS, MOOD_TABLE, NOTE_NAMES } from '../apps/grv/src/music/scales.ts';
export { songColour } from '../apps/grv/src/music/colour.ts';
export { FEELS } from '../apps/grv/src/music/data.ts';
export { FEEL_LABEL, PROGRESSIONS, findProgression, openingFeel, progressionChords, progressionsFor } from '../apps/grv/src/music/progressions.ts';
export { PATCHES, STYLES, STYLE_IDS, TOP_IDS, drawVibe, patchFor, resolvePatch, vibeStart } from '../apps/grv/src/music/styles.ts';
export { MORPH_THINGS, VOICING_STEPS, resolveMorph, voicingShift } from '../apps/grv/src/music/morph.ts';
export { DROP_BUILDS, DROP_CLIFFS, DROP_WINDS, resolveDrop } from '../apps/grv/src/music/drop.ts';
export { PUNCH_PADS } from '../apps/grv/src/music/punch.ts';
export { createRng, deriveSeed } from '../apps/grv/src/music/random.ts';
export { awake } from '../apps/grv/src/engines/wake-lock.js';
export { getContext, getDestination } from 'tone';

// grv in the suite: the groovebox. The engine is apps/grv/, pinned in apps/lock.json; this file says where it goes in the wrapper.
import { createRng, DRUM_VOICES, INSTRUMENTS, migrateSong, STYLES, TOP_IDS, validateSong, vibeStart, type Inst, type Song } from '#grv';
import { mirror, type State } from '../contract.ts';
import { controls, jam, JAMS } from './grv/controls.ts';
import { draw, touch } from './grv/draw.ts';
import { canon, clock, groove } from './grv/groove.ts';
import type { Desk, Work } from './grv/types.ts';

const desk = (section = 1): Desk => ({ view: 'jam', section, tap: 0, apart: false, edit: 0, feel: null, chord: null, voice: 'kick', grid: '8', slot: Object.fromEntries(INSTRUMENTS.map(i => [i, 0])) as Desk['slot'], follow: { lead: true, arp: true, synth: true, pad: true }, latch: false, rec: false, asks: 0, audio: 'balanced', still: false });
/** A first jam has a beat: Ambient and Drone are there to choose, not to begin with. */
const FIRST = TOP_IDS.filter(id => STYLES[id].family !== 'slow');
const begin = (): State<Work, Desk> => { const base = 1 + Math.floor(Math.random() * JAMS), id = createRng(Math.floor(Math.random() * 0x7fffffff)).pick(FIRST); return { work: { song: canon(jam(id, base)), base }, desk: desk(vibeStart(id)) }; };
const one = <T>(v: unknown, l: readonly T[], d: T): T => l.includes(v as T) ? v as T : d, whole = (v: unknown, d: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : d;
const layers = (l: 'layer1' | 'layer2', n: string) => ({ name: n, tabs: [
  { name: 'Notes', controls: [`${l}-mode`, `${l}-notes`, `${l}-style`, `${l}-m-busy`, `${l}-m-evolve`, `${l}-level`, `${l}-on`] },
  ...([['Lead', 'generative', ['lock', 'shape', 'range', 'register', 'tension', 'noteLength', 'phrase']], ['Feel', 'generative', ['variation', 'repeats', 'slide', 'accent', 'hits', 'rotate', 'length']], ['Arp', 'arp', ['arp-direction', 'arp-rate', 'arp-octaves', 'arp-gate']], ['Pad', 'pad', ['voicing', 'pad-attack', 'pad-release', 'pad-brightness', 'pad-motion', 'pad-swoop']], ['Drone', 'drone', ['drone']]] as const).map(([name, mode, ids]) => ({ name, controls: ids.map(i => `${l}-${i}`), when: (s: State<Work, Desk>) => { const now = s.work.song.sections[groove.edits(s)][l].mode; return now === mode || (mode === 'pad' && now === 'drone'); } })),
  { name: 'Sound', controls: [`${l}-sound`, `${l}-m-bright`, `${l}-m-space`, `${l}-attack`, `${l}-decay`, `${l}-sustain`, `${l}-release`, `${l}-drive`] }, mod(l), effects(l), filter(l),
] });
const mod = (i: Inst) => ({ name: 'Mod', controls: ['wave', 'fmRatio', 'fmIndex', 'lfoRate', 'lfoDepth', 'drift', 'driftRate'].map(k => `${i}-${k}`) }), effects = (i: Inst) => ({ name: 'Effects', controls: ['slot', 'slot-on', 'effect', 'fx-0', 'fx-1', 'fx-2'].map(k => `${i}-${k}`) }), filter = (i: Inst) => ({ name: 'Filter', controls: ['cutoff', 'resonance', 'delay', 'reverb'].map(k => `${i}-${k}`) });

export default mirror<Work, Desk, null>({
  id: 'grv', name: 'grv', does: 'Beats and layers', engine: 'grv',
  start: begin,
  read(raw) {
    const r = (raw ?? {}) as Partial<State<Work, Desk>>, w = (r.work ?? {}) as Partial<Work>, q = (r.desk ?? {}) as Partial<Desk>; let song: Song | null = null;
    try { if (w.song && !validateSong(w.song).length) song = canon(migrateSong(w.song)); } catch { /* a song that cannot be read is a new one */ }
    const work = song ? { song, base: whole(w.base, 1) } : begin().work, d = desk(), n = work.song.sections.length;
    return { work, desk: { view: one(q.view, ['jam', 'song', 'harmony'] as const, d.view), section: Math.min(n - 1, whole(q.section, 1)), tap: whole(q.tap, 0), apart: false, edit: 0, feel: typeof q.feel === 'string' ? q.feel : null, chord: null, voice: one(q.voice, DRUM_VOICES, d.voice), grid: one(q.grid, ['8', '16a', '16b'] as const, d.grid), slot: Object.fromEntries(INSTRUMENTS.map(i => [i, q.slot?.[i] === 1 ? 1 : 0])) as Desk['slot'],
      follow: { lead: q.follow?.lead !== false, arp: q.follow?.arp !== false, synth: q.follow?.synth !== false, pad: q.follow?.pad !== false }, latch: q.latch === true, rec: false, asks: 0, audio: one(q.audio, ['interactive', 'balanced', 'playback'] as const, d.audio), still: q.still === true } };
  },

  controls,
  strip: (_, upright) => upright ? ['view', 'lanes', 'notes', 'vibe', 'jam', 'tempo', 'section', 'feel', 'tone', 'pump', 'grit'] : ['view', 'vibe', 'jam', 'tempo', 'section', 'feel', 'tone', 'pump', 'grit'],
  first: 'vibe',
  sections: [
    { name: 'Drums', tabs: [{ name: 'Beat', controls: ['drums-beat', 'drums-sound', 'drums-m-punch', 'drums-m-hats', 'drums-level', 'drums-on'] }, { name: 'Steps', controls: ['drums-voice', 'drums-steps', 'drums-view', 'drums-reset'] }, { name: 'Kick', controls: ['kick-pad', 'drums-kickLevel', 'drums-kickDecay', 'drums-pitch', 'drums-drive', 'drums-kickClick', 'drums-root'] }, { name: 'Hats', controls: ['clap', 'hat', 'open'].flatMap(k => [`drums-${k}Level`, `drums-${k}Decay`]) }, { name: 'Kit', controls: ['drums-percLevel', 'drums-percDecay', 'drums-percPitch', 'drums-shakerLevel', 'drums-shakerDecay'] }, effects('drums'), filter('drums')] },
    { name: 'Bass', tabs: [{ name: 'Rhythm', controls: ['bass-rhythm', 'bass-m-bright', 'bass-m-weight', 'bass-m-punch', 'bass-level', 'bass-on'] }, { name: 'Sound', controls: ['bass-sound', 'bass-envAmount', 'bass-attack', 'bass-decay', 'bass-drive', 'bass-sub', 'bass-glide'] }, mod('bass'), effects('bass'), filter('bass')] },
    { name: 'Synth', tabs: [{ name: 'Rhythm', controls: ['synth-rhythm', 'synth-sound', 'synth-m-bright', 'synth-m-space', 'synth-level', 'synth-on'] }, { name: 'Sound', controls: ['synth-m-punch', 'synth-detune', 'synth-attack', 'synth-decay', 'synth-release', 'synth-envAmount', 'synth-drive'] }, mod('synth'), effects('synth'), filter('synth')] },
    layers('layer1', 'Layer 1'), layers('layer2', 'Layer 2'),
    { name: 'Chords', tabs: [{ name: 'Library', controls: ['feel', 'progression', 'key-step'] }, { name: 'Steps', controls: ['chord-row', 'chord-add', 'chord-do'] }, { name: 'Key', controls: ['mood', 'key'] }, { name: 'Harmony pad', controls: ['colour', 'follow', 'latch'] }] },
    { name: 'Song', tabs: [{ name: 'Vibe', controls: ['vibe', 'jam', 'vibe-next'] }, { name: 'Tempo', controls: ['tempo', 'swing'] }, { name: 'Section', controls: ['section', 'section-do', 'section-name', 'apart', 'apart-which'] }] },
    { name: 'Mix', tabs: [{ name: 'Master', controls: ['tone', 'pump', 'grit'] }, { name: 'Levels', controls: INSTRUMENTS.map(i => `mix-${i}`) }, { name: 'Punch', controls: ['punch', 'punch-beat'] }, { name: 'Room', controls: ['tail', 'air', 'lofi'] }, { name: 'Drop', controls: ['build', 'cliff', 'wind', 'width'] }, { name: 'Morph', controls: ['morph', 'morph-moves', 'morph-speed', 'morph-depth'] }] },
  ],
  menu: ['song-name', 'jams', 'audio', 'motion'], views: 'view',
  second: { get name() { const d = groove.playing() ? groove.drop() : null; return !d ? 'Drop' : d.intent === 'on' || (d.phase === 'build' && d.intent !== 'cancel') ? 'Cancel' : d.phase === 'on' && d.intent !== 'off' ? 'End' : 'Drop'; }, run(s, hand) { if (!groove.live || !groove.pos.playing) hand.say('Press Play first'); else groove.live.drop(); return s; } },
  keep: { name: 'Kept' }, undo: true,

  work: {
    at: 'page', name: 'Groove', shape: () => null, draw, touch, small: ['view', 'lanes', 'notes'],
    words: s => { const q = groove.song(s), k = groove.section(s); return `${q.name}, ${q.bpm} beats a minute, section ${String.fromCharCode(65 + k)}. On: ${INSTRUMENTS.filter(i => q.sections[k].on[i]).join(', ') || 'nothing'}`; },
  },
  // `groove` is here for the tests; another mirror imports it (docs/grv.md)
  sound: Object.assign({ playing: () => groove.playing(), play: (s: State<Work, Desk>) => groove.play(s), stop: () => groove.stop(), follow: (s: State<Work, Desk>) => groove.follow(s), leave: () => groove.leave(), listen: (ear: Parameters<typeof groove.hear>[0]) => groove.hear(ear), beat: () => groove.tempo() }, { groove }),
  out: { controls: ['record'], simple: ['record'], busy: { on: () => groove.recording() !== 'off', stop: () => groove.record(false), name: 'Stop recording' }, line: () => groove.take ? `${groove.take.name} · ${clock(groove.take.seconds)}` : 'No take yet. Switch Record on and press Play. A take is a WAV file', make: async () => { const t = await groove.taken(); return [{ name: t.name, type: 'audio/wav', bytes: t.file }]; } },
  gives: { sound: async () => { const t = await groove.taken(); return { kind: 'sound', from: 'grv', name: t.name.replace(/\.wav$/, ''), bytes: t.file, seconds: t.seconds }; } },
});

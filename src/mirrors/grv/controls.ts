// The controls of grv: its places and its words. What each does is one call of the engine (groove.edit), the same that the real app makes.
import * as G from '#grv';
import type { Act, Control, Hand, Mix, Range, Step, Steps, Surface, Switch, Text } from '../../contract.ts';
import { groove, morphOf } from './groove.ts';
import type { Desk, St } from './types.ts';

type C = Control<St, null>; type E = G.Engine; type H = Hand<St, null>;
const song = (s: St) => groove.song(s), at = (s: St) => Math.min(groove.edits(s), song(s).sections.length - 1), here = (s: St) => song(s).sections[at(s)], desk = (s: St, d: Partial<Desk>): St => ({ ...s, desk: { ...s.desk, ...d } });
const pct = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 100), list = <T extends string>(l: readonly T[], name: (x: T) => string): Step[] => l.map(x => ({ id: x, name: name(x) }));
export const NAME: Record<G.Inst, string> = { drums: 'Drums', bass: 'Bass', synth: 'Synth', layer1: 'Layer 1', layer2: 'Layer 2' };
export const MODES: [G.Mode, string][] = [['generative', 'Lead'], ['arp', 'Arp'], ['pad', 'Pad'], ['drone', 'Drone']];
const STYLE: Record<string, string> = { hook: 'Hook', phrase: 'Phrase', roll: 'Roll', drift: 'Drift', pulse: 'Pulse' }, SHAPE: Record<string, string> = { rise: 'Rise', fall: 'Fall', arch: 'Arch', valley: 'Valley', zigzag: 'Zigzag', flat: 'Flat', free: 'Free' };
const WAVE: Record<string, string> = { sawtooth: 'Saw', square: 'Square', triangle: 'Triangle', sine: 'Sine', fm: 'FM', noise: 'Noise' }, VOICE: Record<G.Voice, string> = { kick: 'Kick', clap: 'Clap', hat: 'Hat', open: 'Open', perc: 'Perc', shaker: 'Shaker' };

// ---- the kinds ----
interface More { there?: (s: St) => boolean; why?: string; home?: number; say?: (v: number, s: St) => string; min?: number; max?: number; ruler?: Range<St, null>['ruler']; hint?: (s: St) => string }
const range = (id: string, name: string | ((s: St) => string), rows: string[], get: (s: St) => number, call: (e: E, section: number, v: number) => void, o: More = {}): Range<St, null> => ({ id, name, rows, kind: 'range', min: 0, max: 100, ...o, get: s => Math.round(get(s)), set: (s, v) => groove.edit(s, (e, i) => call(e, i, v)) });
const steps = (id: string, name: string, rows: string[], of: (s: St) => Step[], get: (s: St) => string | null, set: (s: St, id: string) => St, o: Partial<Steps<St, null>> = {}): Steps<St, null> => ({ id, name, rows, kind: 'steps', steps: of, get: s => of(s).findIndex(x => x.id === get(s)), set: (s, i) => { const q = of(s)[i]; return q ? set(s, q.id) : s; }, ...o });
const flag = (id: string, name: string, rows: string[], get: (s: St) => boolean, set: (s: St, on: boolean) => St, o: Partial<Switch<St, null>> = {}): Switch<St, null> => ({ id, name, rows, kind: 'switch', get, set, ...o });
const act = (id: string, name: string, rows: string[], acts: (s: St) => { id: string; name: string; off?: boolean }[], run: (id: string, h: H) => void, o: Partial<Act<St, null>> = {}): Act<St, null> => ({ id, name, rows, kind: 'act', acts, run, ...o });

/** Seconds on the curve of the real dial: 0 to 100 is from lo to hi in equal ratios. */
const pos = (v: number, [lo, hi]: [number, number]) => 100 * Math.log(Math.max(lo, Math.min(hi, v)) / lo) / Math.log(hi / lo), secs = (v: number, [lo, hi]: [number, number]) => lo * (hi / lo) ** (v / 100);
const time = (v: number) => v < 1 ? `${Math.round(v * 1000)} ms` : `${v < 10 ? v.toFixed(1) : Math.round(v)} s`;
const patch = (s: St, i: G.Inst) => song(s).patches[i];
/** One value of the sound of an instrument, 0 to 100, or a time. */
const knob = (i: G.Inst, key: string, name: string, row: string, o: More & { id?: string; span?: [number, number] } = {}): Range<St, null> => { const { id = `${i}-${key}`, span, ...more } = o, read = (s: St) => G.KICK_KEYS.includes(key) ? G.kickSetting(patch(s, i), key) : patch(s, i)[key] as number;
  return range(id, name, row ? [row] : [], s => span ? pos(read(s), span) : pct(read(s)), (e, _, v) => e.setParam(i, key, span ? secs(v, span) : v / 100), { ...(span ? { say: (v: number) => time(secs(v, span)) } : {}), ...more }); };
/** A dial that moves several values. It stands where it was left, as long as the first of its values is still there. */
const macro = (i: G.Inst, id: string, name: string, row: string): Range<St, null> => { const d = G.findMacro(i, id)!, t = d.targets[0]; return range(`${i}-m-${id}`, name, [row], s => { const q = song(s), k = at(s), left = (G.sectionScoped(d) ? q.sections[k].macros : q.macros)?.[G.macroKey(i, id)]; if (left !== undefined && Math.abs(G.targetValue(t, left) - G.targetNow(q, k, i, t)) < 1e-6) return 100 * left; const none = { ...q, macros: undefined, sections: q.sections.map(x => ({ ...x, macros: undefined })) }; return 100 * G.macroPosition(none, k, i, id); }, (e, k, v) => e.setMacro(k, i, id, v / 100)); };
const isOn = (e: E, k: number, i: G.Inst) => e.getSong().sections[k].on[i] !== e.pending().toggles.some(t => t.section === k && t.instrument === i);
/** On or off: at the next bar where it plays. */
export const lane = (s: St, i: G.Inst, on: boolean, k = at(s)): St => groove.edit(s, e => { if (isOn(e, k, i) !== on) e.toggleInstrument(k, i); }, k);
export const isLane = (s: St, i: G.Inst, k = at(s)) => song(s).sections[k].on[i];

// ---- the five parts have these in common ----
const fx = (s: St, i: G.Inst) => G.songFx(song(s))[i][s.desk.slot[i]];
function common(i: G.Inst): C[] {
  const n = NAME[i], put = (s: St, v: { effect?: string; on?: boolean; knobs?: number[] }) => { const k = s.desk.slot[i]; return groove.edit(s, e => { e.setFx(i, k, v); }); };
  const three = (k: number): Range<St, null> => ({ ...range(`${i}-fx-${k}`, s => G.EFFECT_DEFS[fx(s, i).effect].knobs[k].label, [`${n}: three knobs`], s => pct(fx(s, i).knobs[k]), () => {}, { say: (v, s) => G.EFFECT_DEFS[fx(s, i).effect].knobs[k].text(v / 100) }), set: (s, v) => put(s, { knobs: fx(s, i).knobs.map((x, j) => j === k ? v / 100 : x) }) });
  return [
    flag(`${i}-on`, 'On', [`${n} on or off`, ...(i === 'drums' ? ['Lane on or off'] : [])], s => isLane(s, i), (s, on) => lane(s, i, on)),
    steps(`${i}-slot`, 'Slot', [`${n}: two effect slots`], s => G.songFx(song(s))[i].map((q, k) => ({ id: String(k), name: `${k + 1} ${G.EFFECT_DEFS[q.effect].name}` })), s => String(s.desk.slot[i]), (s, id) => desk(s, { slot: { ...s.desk.slot, [i]: +id as 0 | 1 } })),
    flag(`${i}-slot-on`, 'Slot on', [`${n}: slot on`], s => fx(s, i).on, (s, on) => put(s, { on })),
    steps(`${i}-effect`, 'Effect', [`${n}: effect, twelve`], () => list(G.EFFECTS, x => G.EFFECT_DEFS[x].name), s => fx(s, i).effect, (s, effect) => put(s, { effect })),
    three(0), three(1), three(2),
    knob(i, 'cutoff', 'Cutoff', `${n}: cutoff`), knob(i, 'resonance', 'Resonance', `${n}: resonance`), knob(i, 'delay', 'Delay', `${n}: delay`), knob(i, 'reverb', 'Reverb', `${n}: reverb`),
    knob(i, 'level', `${n} level`, `${n} level`, { id: `mix-${i}` }),
    ...(i === 'drums' ? [] : [
      steps(`${i}-wave`, 'Wave', [`${n}: Wave`], () => list(G.WAVES, x => WAVE[x] ?? x), s => patch(s, i).wave, (s, wave) => groove.edit(s, e => e.setParam(i, 'wave', wave))),
      place(i, 'fmRatio', 'FM ratio', `${n}: FM ratio`, G.FM_RATIOS.map(String)), knob(i, 'fmIndex', 'FM depth', `${n}: FM depth`),
      place(i, 'lfoRate', 'LFO rate', `${n}: LFO rate`, G.LFO_RATE_LABEL), knob(i, 'lfoDepth', 'LFO', `${n}: LFO`), knob(i, 'drift', 'Drift', `${n}: Drift`),
      range(`${i}-driftRate`, 'Drift time', [`${n}: Drift s`], s => G.driftPeriod(patch(s, i).driftRate), (e, _, v) => e.setParam(i, 'driftRate', Math.log(v / LONG) / Math.log(SHORT / LONG)), { min: SHORT, max: LONG, say: v => `${v} s` }),
    ]),
  ];
}
const LONG = G.driftPeriod(0), SHORT = Math.round(G.driftPeriod(1));
/** A value that has a few places: the number is the place, its word is said. */
function place(i: G.Inst, key: string, name: string, row: string, words: string[]): Range<St, null> { const n = words.length - 1; return range(`${i}-${key}`, name, [row], s => 1 + Math.round(patch(s, i)[key] * n), (e, _, v) => e.setParam(i, key, (v - 1) / n), { min: 1, max: n + 1, say: v => words[v - 1] ?? '' }); }
const sound = (i: G.Inst, row: string): Steps<St, null> => { const ids = Object.keys(G.PATCHES).filter(id => G.PATCHES[id].instrument === G.patchFor(i)); return steps(`${i}-sound`, 'Sound', row ? [row] : [], () => list(sounds(i, ids), id => G.PATCHES[id].name), s => patchOf(i, patch(s, i), ids), (s, id) => groove.edit(s, e => { e.setPatch(i, id); })); };
const order = new Map<string, string[]>(), sounds = (i: G.Inst, ids: string[]) => { let l = order.get(i); if (!l) order.set(i, l = new G.Engine().patchIds(i)); return l.length ? l : ids; };
/** The sound that these values are, its level apart. */
export function patchOf(i: G.Inst, p: G.Patch, ids: string[]): string | null { return ids.find(id => { const want = G.resolvePatch(i, id); return Object.keys(want).every(k => k === 'level' || (typeof want[k] === 'number' ? Math.abs(p[k] - want[k]) < 1e-6 : p[k] === want[k])); }) ?? null; }

// ---- drums ----
const kickRoot = (s: St) => G.kickSetting(patch(s, 'drums'), 'kickRoot') >= .5, VIEWS = [['8', '8 steps'], ['16a', '16: 1 to 8'], ['16b', '16: 9 to 16']] as const;
const cells: Mix<St, null> = { id: 'drums-steps', name: 'Steps', rows: ['Steps: cells'], kind: 'mix', steps: s => Array.from({ length: 8 }, (_, k) => ({ id: String(k), name: String(k + 1 + (s.desk.grid === '16b' ? 8 : 0)) })),
  on: (s, k) => { const row = G.sectionDrumGrid(here(s))[s.desk.voice]; return s.desk.grid === '8' ? G.eighthOn(row, k) : row[k + (s.desk.grid === '16b' ? 8 : 0)] > 0; }, flip: (s, k) => { const { voice, grid } = s.desk; return groove.edit(s, (e, i) => { grid === '8' ? e.toggleDrumStep(i, voice, k) : e.toggleDrumStep(i, voice, k + (grid === '16b' ? 8 : 0), true); }); } };
/** A square to slide in: along it one value, across it another. */
const square = (id: string, name: string, rows: string[], words: [string, string], get: (s: St) => [number, number], set: (s: St, u: number, c: number) => St): Surface<St, null> => {
  const put = (u: number, c: number, h: H) => { const f = (v: number) => Math.max(0, Math.min(1, v)); h.put(s => set(s, f(u), f(c)), id); };
  return { id, name, rows, kind: 'surface', down: put, move: put, up() {}, draw({ g, w, h, ink, s }) { const [u, c] = get(s), x = u * w, y = (1 - c) * h; g.fillStyle = ink.plane; g.fillRect(0, 0, w, h); g.fillStyle = ink.soft; g.fillRect(x, 0, 1, h); g.fillRect(0, y, w, 1); g.font = '13px system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(words[0], w - 8, h - 9); g.textAlign = 'left'; g.fillText(words[1], 8, 18); g.fillStyle = '#ff7a5c'; g.beginPath(); g.arc(Math.max(11, Math.min(w - 11, x)), Math.max(11, Math.min(h - 11, y)), 11, 0, 7); g.fill(); } };
};
const drums: C[] = [
  steps('drums-beat', 'Beat', ['Beat'], () => list(G.DRUM_PRESETS, x => G.BEAT_NAMES[x].name), s => here(s).drums.grid ? null : here(s).drums.preset, (s, id) => groove.edit(s, (e, i) => { e.setDrumPreset(i, id); }), { hint: s => here(s).drums.grid ? `${G.BEAT_NAMES[here(s).drums.preset].name}, changed in Steps` : '' }),
  sound('drums', 'Drum sound'), macro('drums', 'punch', 'Punch', 'Punch (drums, simple)'), macro('drums', 'hats', 'Hats', 'Hats (simple)'), knob('drums', 'level', 'Level', 'Level (drums)'),
  steps('drums-voice', 'Voice', ['Steps: voice'], () => list(G.DRUM_VOICES, v => VOICE[v]), s => s.desk.voice, (s, v) => desk(s, { voice: v as G.Voice })),
  steps('drums-view', 'View', ['Steps: view'], () => VIEWS.map(([id, name]) => ({ id, name })), s => s.desk.grid, (s, v) => desk(s, { grid: v as Desk['grid'] })), cells,
  act('drums-reset', 'Reset beat', ['Steps: reset'], s => [{ id: 'reset', name: 'Reset beat', off: !here(s).drums.grid }], (_, h) => h.put(s => groove.edit(s, (e, i) => { e.revertDrums(i); }))),
  knob('drums', 'kickLevel', 'Kick', 'Kick'), knob('drums', 'kickDecay', 'Kick length', 'Length'), knob('drums', 'pitch', 'Tune', 'Tune', { there: s => !kickRoot(s), why: 'Root is on: the key tunes the kick' }), knob('drums', 'drive', 'Kick drive', 'K drive'), knob('drums', 'kickClick', 'Click', 'Click'),
  flag('drums-root', 'Root', ['Root'], kickRoot, (s, on) => groove.edit(s, e => e.setParam('drums', 'kickRoot', on ? 1 : 0)), { hint: s => kickRoot(s) ? 'The kick is tuned to the key' : '' }),
  square('kick-pad', 'Kick pad', ['Kick pad'], ['Longer', 'More punch'], s => [patch(s, 'drums').kickDecay, G.kickSetting(patch(s, 'drums'), 'kickPunch')], (s, u, c) => groove.edit(s, e => { e.setParams('drums', { kickDecay: u, kickPunch: c }); e.releaseMacros('drums', 'kickPunch'); })),
  knob('drums', 'clapLevel', 'Clap', 'Clap'), knob('drums', 'clapDecay', 'Clap decay', 'C decay'), knob('drums', 'hatLevel', 'Hat', 'Hat'), knob('drums', 'hatDecay', 'Hat decay', 'H decay'), knob('drums', 'openLevel', 'Open', 'Open'), knob('drums', 'openDecay', 'Open decay', 'O decay'),
  knob('drums', 'percLevel', 'Perc', 'Perc'), knob('drums', 'percDecay', 'Perc decay', 'P decay'), knob('drums', 'percPitch', 'Perc pitch', 'P pitch'), knob('drums', 'shakerLevel', 'Shaker', 'Shaker'), knob('drums', 'shakerDecay', 'Shaker decay', 'S decay'),
];
const bass: C[] = [
  steps('bass-rhythm', 'Rhythm', ['Bass rhythm'], () => list(G.BASS_PRESETS, x => G.BASS_NAMES[x].name), s => here(s).bass.rhythm, (s, id) => groove.edit(s, (e, i) => { e.setBassRhythm(i, id); })),
  macro('bass', 'bright', 'Bright', 'Bright (bass)'), macro('bass', 'weight', 'Weight', 'Weight'), macro('bass', 'punch', 'Punch', 'Punch (bass, simple)'), knob('bass', 'level', 'Level', 'Level (bass)'),
  sound('bass', 'Bass sound'), knob('bass', 'envAmount', 'Env amount', 'Env amt'), knob('bass', 'attack', 'Attack', 'Attack', { span: [.001, .1] }), knob('bass', 'decay', 'Decay', 'Decay', { span: [.03, 1.5] }), knob('bass', 'drive', 'Drive', 'Drive'), knob('bass', 'sub', 'Sub', 'Sub'), knob('bass', 'glide', 'Glide', 'Glide'),
];
const synth: C[] = [
  steps('synth-rhythm', 'Rhythm', ['Synth rhythm'], () => list(G.SYNTH_PRESETS, x => G.SYNTH_NAMES[x].name), s => here(s).synth.rhythm, (s, id) => groove.edit(s, (e, i) => { e.setSynthRhythm(i, id); })),
  sound('synth', 'Synth sound'), macro('synth', 'bright', 'Bright', 'Bright (synth)'), macro('synth', 'punch', 'Punch', 'Punch (synth, simple)'), macro('synth', 'space', 'Space', 'Space (synth)'), knob('synth', 'level', 'Level', 'Level (synth)'),
  knob('synth', 'detune', 'Detune', 'Detune'), knob('synth', 'attack', 'Attack', 'Attack s', { span: [.002, 20] }), knob('synth', 'decay', 'Decay', 'Decay (synth)', { span: [.02, 2] }), knob('synth', 'release', 'Release', 'Release s', { span: [.02, 20] }), knob('synth', 'envAmount', 'Filter env', 'Filt env'), knob('synth', 'drive', 'Drive', 'Drive (synth)'),
];

// ---- the two layers ----
function layer(l: G.LayerId): C[] {
  const n = NAME[l], of = (s: St) => here(s)[l], lead = (s: St) => of(s).mode === 'generative', gen = (s: St) => G.leadKnobs(of(s).gen), set = (f: (e: E, i: number) => void) => (s: St) => groove.edit(s, f);
  const inLead = { there: lead, why: 'Only in Lead' }, inPulse = { there: (s: St) => lead(s) && gen(s).style === 'pulse', why: 'Only in Lead with the style Pulse' }, inArp = { there: (s: St) => of(s).mode === 'arp', why: 'Only in Arp' }, held = (s: St) => of(s).mode === 'pad' || of(s).mode === 'drone', inPad = { there: held, why: 'Only in Pad and Drone' };
  const amount = (key: string, name: string, row = `${n} ${name}`): C => range(`${l}-${key}`, name, [row], s => pct(gen(s)[key]), (e, i, v) => { e.setGen(i, l, { [key]: v / 100 }); }, inLead), whole = (key: string, name: string, min: number, max: number): C => range(`${l}-${key}`, name, [`${n} ${name}`], s => gen(s)[key], (e, i, v) => { e.setGen(i, l, { [key]: v }); }, { min, max, ...inPulse });
  const pad = (key: string, name: string, span?: [number, number]): C => range(`${l}-pad-${key}`, name, [], s => { const v = (of(s).pad as unknown as Record<string, number | undefined>)[key] ?? 0; return span ? pos(v, span) : pct(v); }, (e, i, v) => { e.setPad(i, l, { [key]: span ? secs(v, span) : v / 100 }); }, { ...inPad, ...(span ? { say: (v: number) => time(secs(v, span)) } : {}) });
  const seeds = (s: St) => lead(s) || (of(s).mode === 'arp' && of(s).arp.direction === 'random');
  return [
    steps(`${l}-mode`, 'Mode', [`${n} mode`], () => MODES.map(([id, name]) => ({ id, name })), s => of(s).mode, (s, m) => set((e, i) => { e.setLayerMode(i, l, m as G.Mode); })(s)),
    act(`${l}-notes`, 'New notes', [`${n} new idea, back`], s => [{ id: 'new', name: 'New notes', off: !seeds(s) }, { id: 'back', name: 'Notes before', off: !seeds(s) || !of(s).seeds?.length }], (id, h) => h.put(set((e, i) => { id === 'new' ? e.newSeed(i, l) : e.prevSeed(i, l); })), { hint: s => seeds(s) ? '' : 'Only a Lead, or an Arp in random order, has notes of its own' }),
    steps(`${l}-style`, 'Lead style', [`${n} lead style`], () => list(G.LEAD_STYLES, x => STYLE[x] ?? x), s => gen(s).style, (s, style) => set((e, i) => { e.setGen(i, l, { style }); })(s), inLead),
    macro(l, 'busy', 'Busy', `${n} Busy`), macro(l, 'evolve', 'Evolve', `${n} Evolve`), knob(l, 'level', 'Level', `${n} Level`), macro(l, 'bright', 'Bright', `${n} Bright`), macro(l, 'space', 'Space', `${n} Space`), sound(l, ''),
    amount('lock', 'Lock'), range(`${l}-shape`, 'Shape', [`${n} Shape`], s => G.LEAD_SHAPES.indexOf(gen(s).shape), (e, i, v) => { e.setGen(i, l, { shape: G.LEAD_SHAPES[v] }); }, { max: G.LEAD_SHAPES.length - 1, say: v => SHAPE[G.LEAD_SHAPES[v]] ?? '', ...inLead }),
    amount('range', 'Range'), amount('register', 'Register'), amount('tension', 'Tension'), amount('noteLength', 'Note length'), range(`${l}-phrase`, 'Phrase', [`${n} Phrase`], s => 1 + G.PHRASE_BARS.indexOf(gen(s).phrase), (e, i, v) => { e.setGen(i, l, { phrase: G.PHRASE_BARS[v - 1] }); }, { min: 1, max: G.PHRASE_BARS.length, say: v => { const b = G.PHRASE_BARS[v - 1]; return b === 1 ? '1 bar' : `${b} bars`; }, ...inLead }),
    amount('variation', 'Variation'), amount('repeats', 'Repeats'), amount('slide', 'Slide'), amount('accent', 'Accent'), whole('hits', 'Pulse hits', 1, 16), whole('rotate', 'Rotate', 0, 15), whole('length', 'Pulse length', 2, 16),
    steps(`${l}-arp-direction`, 'Direction', [`${n} arp Direction`], () => list(G.ARP_DIRECTIONS, x => ({ up: 'Up', down: 'Down', updown: 'Up and down', random: 'Random' })[x] ?? x), s => of(s).arp.direction, (s, direction) => set((e, i) => { e.setArp(i, l, { direction }); })(s), inArp),
    steps(`${l}-arp-rate`, 'Rate', [`${n} arp Rate`], () => [['4', '1/4'], ['2', '1/8'], ['1', '1/16']].map(([id, name]) => ({ id, name })), s => String(of(s).arp.rate), (s, r) => set((e, i) => { e.setArp(i, l, { rate: +r }); })(s), inArp),
    steps(`${l}-arp-octaves`, 'Octaves', [`${n} arp Octaves`], () => ['1', '2', '3'].map(id => ({ id, name: id })), s => String(of(s).arp.octaves), (s, o) => set((e, i) => { e.setArp(i, l, { octaves: +o }); })(s), inArp),
    range(`${l}-arp-gate`, 'Gate', [`${n} arp Gate`], s => (of(s).arp.gate - .1) / .9 * 100, (e, i, v) => { e.setArp(i, l, { gate: .1 + .9 * v / 100 }); }, inArp),
    range(`${l}-voicing`, 'Voicing', [`${n} Voicing`], s => pct(of(s).pad.voicing ?? .5), (e, i, v) => { e.setPad(i, l, { voicing: v / 100 }); }, { ...inPad, home: 50, say: v => { const k = G.voicingShift(v / 100); return k > 0 ? `+${k}` : String(k); } }),
    pad('attack', 'Pad attack', [.005, 20]), pad('release', 'Pad release', [.05, 20]), pad('brightness', 'Pad bright'), pad('motion', 'Pad motion'), pad('swoop', 'Pad swoop'),
    steps(`${l}-drone`, 'Drone', [`${n} Drone`], () => [{ id: 'root', name: 'Root' }, { id: 'fifth', name: 'Root and fifth' }], s => of(s).drone?.fifth === false ? 'root' : 'fifth', (s, v) => set((e, i) => { e.setDrone(i, l, { fifth: v === 'fifth' }); })(s), { there: s => of(s).mode === 'drone', why: 'Only in Drone' }),
    knob(l, 'attack', 'Attack', `${n} Attack`, { span: [.002, 20] }), knob(l, 'decay', 'Decay', `${n} Decay`, { span: [.02, 2] }), knob(l, 'sustain', 'Sustain', `${n} Sustain`), knob(l, 'release', 'Release', `${n} Release`, { span: [.02, 20] }), knob(l, 'drive', 'Drive', `${n} Drive`),
  ];
}

// ---- the song ----
const VIBES = [...G.TOP_IDS, ...G.STYLE_IDS.filter(id => !G.TOP_IDS.includes(id))];
/** So many jams each vibe has on the strip. The number of a jam is `base`. */
export const JAMS = 99;
/** The jam of a vibe: the same one as long as `base` is, so a finger that comes back finds what it had. */
export const jam = (id: string, base: number): G.Song => G.drawVibe(id, G.deriveSeed(base, 1 + G.STYLE_IDS.indexOf(id)))!;
const vibe = (s: St, id: string, base = s.work.base): St => groove.load(s, jam(id, base), G.vibeStart(id), base);
const jamNo = (s: St) => (Math.max(1, s.work.base) - 1) % JAMS + 1;
const next = (s: St, d: number) => { const i = VIBES.indexOf(song(s).style ?? ''); return VIBES[(i + d + VIBES.length) % VIBES.length]; };
const dice = (s: St): St => { const r = G.createRng(G.deriveSeed(s.work.base, 77)), base = 1 + r.int(JAMS), l = G.TOP_IDS.filter(id => id !== s.work.song.style); return vibe(s, r.pick(l), base); };
const letter = (i: number) => String.fromCharCode(65 + i), sectionSteps = (s: St): Step[] => song(s).sections.map((q, i) => ({ id: String(i), name: `${letter(i)} ${q.name}`, short: letter(i) }));
const chooseSection = (s: St, i: number): St => desk(s, { section: i, tap: s.desk.tap + 1, chord: null });
export { chooseSection };
const structure = (id: string, h: H) => { const i = at(h.s); h.put(s => groove.edit(s, (e, k) => { id === 'copy' ? e.copySection(k) : id === 'add' ? e.addSection() : e.deleteSection(k); }, i)); const n = h.s.work.song.sections.length; if (id !== 'delete') h.put(s => s.desk.apart ? desk(s, { edit: id === 'copy' ? i + 1 : n - 1 }) : s); h.say(id === 'delete' ? 'Section deleted. Undo brings it back' : `Section ${letter(id === 'copy' ? i + 1 : n - 1)} is new`); };
const only = (s: St) => song(s).sections.length <= G.LIMITS.sections[0], full = (s: St) => song(s).sections.length >= G.LIMITS.sections[1], sounding = (s: St) => groove.playing() && at(s) === groove.section(s);
const songs: C[] = [
  steps('view', 'View', ['Song grid', 'Harmony pad'], () => [{ id: 'jam', name: 'Jam' }, { id: 'song', name: 'Song' }, { id: 'harmony', name: 'Harmony' }], s => s.desk.view, (s, v) => desk(s, { view: v as Desk['view'] })),
  steps('vibe', 'Vibe', ['Vibe and all vibes'], () => VIBES.map(id => ({ id, name: G.STYLES[id].name })), s => song(s).style ?? null, (s, id) => id === s.work.song.style ? s : vibe(s, id)),
  // Shuffle as a number: each one is another jam in the same vibe, and a finger that comes back finds it again
  { id: 'jam', name: 'Jam', rows: [], kind: 'range', min: 1, max: JAMS, ruler: { steps: true }, get: jamNo, set: (s, v) => v === jamNo(s) ? s : vibe(s, s.work.song.style ?? VIBES[0], v), hint: () => 'Each number is another jam in this vibe' } satisfies Range<St, null>,
  act('vibe-next', 'Next vibe', ['Dice, previous, next vibe'], () => [{ id: 'dice', name: 'Shuffle' }, { id: 'back', name: 'Previous' }, { id: 'next', name: 'Next' }], (id, h) => h.put(s => id === 'dice' ? dice(s) : vibe(s, next(s, id === 'next' ? 1 : -1)))),
  act('jams', 'New jam', ['New jam', 'Songs: open, rename, new, delete'], () => [{ id: 'new', name: 'New jam' }], (_, h) => { h.put(s => vibe(s, s.work.song.style ?? VIBES[0], 1 + (jamNo(s) + G.createRng(G.deriveSeed(s.work.base, 78)).int(JAMS - 1)) % JAMS)); h.say('A new jam in this vibe. Undo goes back'); }, { hint: () => 'Keep holds a jam. Kept jams are opened and deleted under Kept' }),
  { id: 'song-name', name: 'Name of the jam', rows: ['Songs: open, rename, new, delete'], kind: 'text', get: s => song(s).name, set: (s, t) => groove.edit(s, e => { e.renameSong(t.slice(0, G.MAX_SONG_NAME)); }) } satisfies Text<St, null>,
  range('tempo', 'Tempo', ['Tempo'], s => song(s).bpm, (e, _, v) => { e.bpm = v; }, { min: 60, max: 180, ruler: { every: 20 } }), range('swing', 'Swing', ['Swing'], s => G.sectionSwing(here(s)) / G.MAX_SWING * 100, (e, i, v) => { e.setSwing(i, v / 100 * G.MAX_SWING); }),
  { ...steps('section', 'Section', ['Section A to D'], sectionSteps, s => String(groove.asked(s)), (s, i) => chooseSection(s, +i)) },
  act('section-do', 'This section', ['Section: rename, copy, add, delete'], s => [{ id: 'copy', name: 'Copy', off: full(s) }, { id: 'add', name: 'Add', off: full(s) }, { id: 'delete', name: 'Delete', off: only(s) || sounding(s) }], structure, { hint: s => [full(s) && 'Four sections is the most: no copy, no new one.', sounding(s) && !only(s) && 'The one that plays cannot be deleted: play another one, or stop.'].filter(Boolean).join(' ') }),
  { id: 'section-name', name: s => `Name of ${letter(at(s))}`, rows: ['Section: rename, copy, add, delete'], kind: 'text', get: s => here(s).name, set: (s, t) => groove.edit(s, (e, i) => { e.renameSection(i, t.slice(0, G.MAX_SECTION_NAME)); }) } satisfies Text<St, null>,
  flag('apart', 'Edit without playing', ['Edit without playing'], s => s.desk.apart, (s, apart) => desk(s, { apart, edit: groove.section(s), chord: null }), { hint: s => s.desk.apart ? `Changes go to ${letter(at(s))}` : '' }),
  steps('apart-which', 'Change section', [], sectionSteps, s => String(at(s)), (s, i) => desk(s, { edit: +i, chord: null }), { there: s => s.desk.apart }),
];

// ---- chords ----
const sameChords = (a: G.ChordStep[], b: G.ChordStep[]) => JSON.stringify(a) === JSON.stringify(b), feelOf = (s: St) => { const q = song(s), c = here(s).chords, id = G.findProgression(q.mood, c), f = s.desk.feel; return f && (!id || G.PROGRESSIONS[id].feels.includes(f)) ? f : G.openingFeel(q.mood, c); };
const library = (s: St, f = feelOf(s)) => { const l = G.progressionsFor(song(s).style, f); return l.length ? l : G.progressionsFor(undefined, f); }, playing = (s: St) => G.findProgression(song(s).mood, here(s).chords);
const play = (s: St, id: string, d: Partial<Desk> = {}): St => { const p = G.PROGRESSIONS[id], c = G.progressionChords(p); return groove.edit(s, (e, i) => { const w = e.pending().chords; if (!(w && w.section === i && w.mood === p.mood && sameChords(w.chords, c))) e.setProgression(i, p.mood, c); }, groove.edits(s), { ...d, chord: null }); };
const row = (s: St, f: (c: G.ChordStep[]) => G.ChordStep[], d: Partial<Desk> = {}): St => { const c = f(here(s).chords.map(x => ({ ...x }))); return groove.edit(s, (e, i) => { groove.land(e, s.work.song); e.setChords(i, c); }, groove.edits(s), d); };
const bars = (b: number) => b === .5 ? '½' : String(b), LENGTHS = [1, 2, 4, 8, .5] as const, chosen = (s: St) => s.desk.chord !== null && s.desk.chord < here(s).chords.length ? s.desk.chord : null;
export const chordName = (root: number, label: string) => { const r = G.NOTE_NAMES[((root % 12) + 12) % 12]; return label.endsWith('°') ? `${r}dim` : label === label.toUpperCase() ? r : `${r}m`; };
const chordOf = (s: St, d: number) => { const c = G.degreeChords(song(s).key, song(s).mood)[d]; return chordName(c.bass, c.label); };
const FOLLOW = ['lead', 'arp', 'synth', 'pad'] as const;
const chords: C[] = [
  steps('feel', 'Feel', ['Feel of the chords'], () => list(G.FEELS, f => G.FEEL_LABEL[f]), feelOf, (s, f) => { const l = library(s, f), now = playing(s); return now && l.includes(now) ? desk(s, { feel: f }) : play(s, l[G.deriveSeed(s.work.base, 200 + G.FEELS.indexOf(f)) % l.length], { feel: f }); }),
  steps('progression', 'Progression', ['Progression'], s => list(library(s), id => G.PROGRESSIONS[id].name), playing, (s, id) => play(s, id, { feel: feelOf(s) }), { hint: () => 'It starts on the next bar' }),
  act('key-step', 'Key step', ['Lower, higher'], () => [{ id: '-1', name: 'Lower' }, { id: '1', name: 'Higher' }], (d, h) => h.put(s => { const q = song(s), k = G.NOTE_NAMES[(G.NOTE_NAMES.indexOf(q.key) + +d + 12) % 12]; return groove.key(s, k, null); })),
  act('chord-add', 'Add chord', ['Seven chords'], s => G.degreeChords(song(s).key, song(s).mood).map((_, d) => ({ id: String(d), name: chordOf(s, d), off: chosen(s) === null && here(s).chords.length >= G.LIMITS.chords[1] })), (d, h) => h.put(s => { const at = chosen(s); return row(s, c => at === null ? [...c, { degree: +d, bars: 1 }] : c.map((x, i) => i === at ? { ...x, degree: +d } : x)); }), { hint: s => chosen(s) !== null ? `It takes the place of chord ${chosen(s)! + 1}` : here(s).chords.length >= G.LIMITS.chords[1] ? 'The row is full: choose a chord to change it' : 'It comes at the end of the row' }),
  { id: 'chord-row', name: 'Selected', rows: ['Chord in the row'], kind: 'steps', steps: s => here(s).chords.map((c, i) => ({ id: String(i), name: `${chordOf(s, c.degree)} ${bars(c.bars)}` })), get: s => chosen(s) ?? -1, set: (s, i) => desk(s, { chord: chosen(s) === i ? null : i }), hint: () => 'The number is its length in bars' },
  act('chord-do', 'Change it', ['Left, right, length, remove'], s => { const i = chosen(s), n = here(s).chords.length; return [{ id: 'left', name: 'Left', off: i === null || i === 0 }, { id: 'right', name: 'Right', off: i === null || i === n - 1 }, { id: 'length', name: 'Length', off: i === null }, { id: 'remove', name: 'Remove', off: i === null || n <= 1 }]; }, (id, h) => h.put(s => { const i = chosen(s)!, j = i + (id === 'left' ? -1 : 1); return id === 'remove' ? row(s, c => c.filter((_, k) => k !== i), { chord: null }) : id === 'length' ? row(s, c => c.map((x, k) => k === i ? { ...x, bars: LENGTHS[(LENGTHS.indexOf(x.bars) + 1) % LENGTHS.length] } : x)) : row(s, c => { [c[i], c[j]] = [c[j], c[i]]; return c; }, { chord: j }); })),
  steps('mood', 'Mood', ['Mood of the key'], () => list(G.MOODS, m => G.MOOD_TABLE[m].label), s => song(s).mood, (s, m) => groove.key(s, null, m)), steps('key', 'Key', ['Key'], () => list(G.NOTE_NAMES, k => k), s => song(s).key, (s, k) => groove.key(s, k, null)),
  steps('colour', 'Colour', ['Colour of the harmony pad'], s => { const q = song(s); return G.colourMoods(G.songColour(q).home, q.style ? G.STYLES[q.style]?.colour : undefined).map((m, i) => ({ id: String(i - 2), name: m ? G.MOOD_TABLE[m].simple : '' })).filter(x => x.name); }, s => String(G.songColour(song(s)).stop), (s, c) => groove.edit(s, e => { groove.land(e, s.work.song); if (e.pending().colour !== +c) e.setColour(+c); }), { hint: () => 'From darker to brighter, on the next bar' }),
  { id: 'follow', name: 'Follow the pad', rows: ['Who follows'], kind: 'mix', steps: () => list(FOLLOW, f => ({ lead: 'Lead', arp: 'Arp', synth: 'Synth', pad: 'Pad' })[f]), on: (s, i) => s.desk.follow[FOLLOW[i]], flip: (s, i) => desk(s, { follow: { ...s.desk.follow, [FOLLOW[i]]: !s.desk.follow[FOLLOW[i]] } }), hint: () => 'The bass never follows' },
  flag('latch', 'Latch', ['Latch'], s => s.desk.latch, (s, latch) => { const d = desk(s, { latch }); return latch || !song(s).sections[groove.section(s)].harmony ? d : groove.edit(d, e => e.harmony(null, { latch: false }), groove.section(s), { latch }); }, { hint: s => s.desk.latch ? 'The place stays with the section' : '' }),
];

// ---- the mix ----
const mix = (s: St, k: string) => G.mixValue(song(s).mix!, k), TAIL = G.MIX_RANGES.reverbDecay, dropOf = (s: St) => { const q = song(s); return G.resolveDrop(q.style ? G.STYLES[q.style]?.drop : undefined, q.drop); };
const PUNCH: Record<string, string> = { cut: 'Cut', filter: 'Filter', stutter: 'Stutter', echo: 'Echo', wash: 'Wash', riser: 'Riser' }, PADS = ['#ff7a5c', '#f2b134', '#35b8a6', '#4f9de8', '#8b7cf6', '#e86fb0'], MOVES: Record<string, string> = { sound: 'Sound', leads: 'Leads', voicing: 'Voicing', instruments: 'Drop-outs', sections: 'Sections' };
let pad: string | null = null; const padAt = (u: number, c: number) => G.PUNCH_PADS[(c > .5 ? 0 : 3) + Math.max(0, Math.min(2, Math.floor(u * 3)))];
const mixing: C[] = [
  range('tone', 'Tone', ['Filter, Tone'], s => 50 + 50 * mix(s, 'sweep'), (e, _, v) => e.setMix('sweep', (v - 50) / 50), { home: 50, hint: () => '50 is open. Lower is darker, higher is thinner' }), range('pump', 'Pump', ['Pump'], s => mix(s, 'pump') / G.MIX_RANGES.pump[1] * 100, (e, _, v) => e.setMix('pump', v / 100 * G.MIX_RANGES.pump[1])), range('grit', 'Grit', ['Saturate, Grit'], s => 100 * mix(s, 'saturation'), (e, _, v) => e.setMix('saturation', v / 100)),
  { id: 'punch', name: 'Punch pads', rows: ['Six punch pads'], kind: 'surface', down(u, c, h) { if (!groove.playing()) { h.say('Press Play first'); return; } pad = padAt(u, c); groove.punch(pad, true); }, move() {}, up() { if (pad) groove.punch(pad, false); pad = null; }, hint: () => 'Hold one. Echo and Wash last a bar',
    draw({ g, w, h, ink }) { const now = groove.live?.ready ? groove.live.audioNow() : 0, l = groove.live?.punchState() ?? []; G.PUNCH_PADS.forEach((p, i) => { const x = (i % 3) * (w + 4) / 3, y = i > 2 ? h / 2 + 2 : 0, W = (w - 8) / 3, H = h / 2 - 2, q = l.find(z => z.pad === p), on = !!q && q.start !== null && (q.end === null || q.end > now), wait = on && q!.start! > now; g.fillStyle = on && !wait ? PADS[i] : ink.plane; g.fillRect(x, y, W, H); g.fillStyle = PADS[i]; g.fillRect(x, y + H - 3, W, 3); if (wait) { g.strokeStyle = PADS[i]; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, W - 2, H - 2); } g.fillStyle = on && !wait ? '#161618' : ink.ink; g.font = '600 15px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(PUNCH[p], x + W / 2, y + H / 2 + 5); }); } },
  act('punch-beat', 'For one beat', ['Six punch pads'], () => G.PUNCH_PADS.map(id => ({ id, name: PUNCH[id] })), (id, h) => { if (!groove.playing()) { h.say('Press Play first'); return; } groove.punch(id, true); setTimeout(() => groove.punch(id, false), 60000 / h.s.work.song.bpm); }),
  range('tail', 'Tail', ['Tail'], s => pos(mix(s, 'reverbDecay'), TAIL), (e, _, v) => e.setMix('reverbDecay', secs(v, TAIL)), { say: v => time(secs(v, TAIL)) }), range('air', 'Air', ['Air'], s => 100 * mix(s, 'air'), (e, _, v) => e.setMix('air', v / 100)), flag('lofi', 'Lo-fi', ['Lo-fi'], s => mix(s, 'lofi') > 0, (s, on) => groove.edit(s, e => e.setMix('lofi', on ? 1 : 0))),
  steps('build', 'Build', ['Build'], () => G.DROP_BUILDS.map(n => ({ id: String(n), name: `${n} bars` })), s => String(dropOf(s).build), (s, n) => groove.edit(s, e => { e.setDrop({ build: +n }); })), steps('cliff', 'Cliffhanger', ['Cliffhanger'], () => list(G.DROP_CLIFFS, c => ({ gap: 'Gap', hold: 'Hold', none: 'None' })[c] ?? c), s => dropOf(s).cliff, (s, cliff) => groove.edit(s, e => { e.setDrop({ cliff }); })), steps('wind', 'Wind-down', ['Wind-down'], () => G.DROP_WINDS.map(n => ({ id: String(n), name: `${n} bars` })), s => String(dropOf(s).wind), (s, n) => groove.edit(s, e => { e.setDrop({ wind: +n }); })),
  range('width', 'Drop width', ['Width'], s => 100 * dropOf(s).width, (e, _, v) => { e.setDrop({ width: v / 100 }); }),
  flag('morph', 'Morph', ['Morph'], s => morphOf(song(s)).on, (s, on) => groove.edit(s, e => { e.setMorph({ on }); }), { hint: s => morphOf(song(s)).on ? 'The jam changes by itself, slowly. What you move stays for 16 bars' : '' }),
  { id: 'morph-moves', name: 'Morph moves', rows: ['Morph moves'], kind: 'mix', steps: () => list(G.MORPH_THINGS, t => MOVES[t] ?? t), on: (s, i) => morphOf(song(s)).moves[G.MORPH_THINGS[i]], flip: (s, i) => { const t = G.MORPH_THINGS[i], on = !morphOf(song(s)).moves[t]; return groove.edit(s, e => { e.setMorph({ moves: { [t]: on } }); }); } },
  range('morph-speed', 'Morph speed', ['Morph speed'], s => 100 * morphOf(song(s)).speed, (e, _, v) => { e.setMorph({ speed: v / 100 }); }), range('morph-depth', 'Morph depth', ['Depth'], s => 100 * morphOf(song(s)).depth, (e, _, v) => { e.setMorph({ depth: v / 100 }); }),
  steps('audio', 'Audio', ['Audio'], () => [{ id: 'interactive', name: 'Fast' }, { id: 'balanced', name: 'Balanced' }, { id: 'playback', name: 'Safe' }], s => s.desk.audio, (s, a) => desk(s, { audio: a as Desk['audio'] }), { hint: () => 'If it crackles, take Safe. A change stops the sound' }), steps('motion', 'Motion', ['Motion'], () => [{ id: 'on', name: 'Moving' }, { id: 'off', name: 'Still' }], s => s.desk.still ? 'off' : 'on', (s, v) => desk(s, { still: v === 'off' })),
  flag('record', 'Record', ['Record'], s => groove.isRecording(s), (s, rec) => desk(s, { rec, asks: s.desk.asks + 1 })),
];

// ---- a tablet on its side: played on the strip ----
const lanes: Mix<St, null> = { id: 'lanes', name: 'Lanes', rows: ['Lane on or off'], kind: 'mix', steps: () => list(G.INSTRUMENTS, i => NAME[i]), on: (s, i) => isLane(s, G.INSTRUMENTS[i]), flip: (s, i) => lane(s, G.INSTRUMENTS[i], !isLane(s, G.INSTRUMENTS[i])) };
const notes: Surface<St, null> = { id: 'notes', name: 'Notes', rows: ['Harmony pad'], kind: 'surface', down: (u, c) => groove.press({ height: u, expression: c }), move: (u, c) => groove.press({ height: u, expression: c }), up: h => groove.lift(h),
  draw({ g, w, h, upright, ink, s }) { const { song: q, chord } = groove.chord(s), l = G.harmonyLanes(chord, G.scalePitchClasses(q.key, q.mood)), b = G.laneBands(l), f = groove.finger, L = upright ? h : w, R = upright ? w : h; l.forEach((n, i) => { const a = b[i].lo * L, z = (b[i].hi - b[i].lo) * L - 2, on = !!f && G.laneIndexAt(l, f.height) === i; g.fillStyle = on ? '#35b8a6' : n.wide ? ink.soft : ink.shut; g.globalAlpha = on ? 1 : n.wide ? .32 : 1; if (upright) g.fillRect(0, L - a - z, R, z); else g.fillRect(a, 0, z, R); g.globalAlpha = 1; if (n.wide) { g.fillStyle = on ? '#161618' : ink.ink; g.font = '17px system-ui,sans-serif'; g.textAlign = 'center'; const t = G.NOTE_NAMES[n.midi % 12]; if (upright) g.fillText(t, R / 2, L - a - z / 2 + 6); else g.fillText(t, a + z / 2, R / 2 + 6); } }); if (f) { const x = upright ? f.expression * R : f.height * L, y = upright ? (1 - f.height) * L : (1 - f.expression) * R; g.fillStyle = ink.mark; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); } } };

export const controls: C[] = [...songs, ...drums, ...bass, ...synth, ...layer('layer1'), ...layer('layer2'), ...G.INSTRUMENTS.flatMap(common), ...chords, ...mixing, lanes, notes];

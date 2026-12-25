// The controls of rstr. What a control can set comes from the engine (`advancedOf`), so a style that has a control shows it and a new one
// of the engine comes in by itself (the groups "more"). Here stand only its place, its word and its rows of SPEC.md.
import * as R from '#rstr';
import type { Act, Colour, Control, Group, Hand, Mix, Range, Step, Steps, Switch, Text } from '../../contract.ts';
import { layoutAt, nearKey, nearSeed } from './bench.ts';
import type { Desk, Seen, St } from './types.ts';

type Spec = R.Spec; type N = Seen | null; type C = Control<St, Seen>; type Tab = keyof R.Advanced['tabs'];
const work = (s: St, f: (x: Spec) => Spec): St => { const w = f(s.work); return w === s.work ? s : { ...s, work: w }; };
const desk = (s: St, d: Partial<Desk>): St => ({ ...s, desk: { ...s.desk, ...d } });
const S = R.state;

// ---- the engine's own lists, one reading for each design ----
let had: { s: Spec; d: Desk; n: N; a: R.Advanced } | null = null;
export function lists(s: St, n: N): R.Advanced | null {
  if (!n || n.scene.style !== s.work.style) return null;
  if (had?.s === s.work && had.d === s.desk && had.n === n) return had.a;
  const a = R.advancedOf(s.work, n.scene, undefined, { any: s.desk.any, shelf: shelfOf(s) });
  return (had = { s: s.work, d: s.desk, n, a }).a;
}
const shelves = (s: St) => R.shelvesIn(R.pickerList(s.work.style, s.desk.any));
const shelfOf = (s: St) => s.desk.shelf && shelves(s).includes(s.desk.shelf) ? s.desk.shelf : null;
type Find = (s: St, n: N) => R.Ctl | undefined;
const taken = new Set<string>();
const find = (tab: Tab, id: string): Find => { taken.add(id); return (s, n) => n?.dead.includes(id) ? undefined : lists(s, n)?.tabs[tab].find(c => c.id === id); };
const styles = (...l: R.StyleId[]) => `Only in ${l.map(x => R.STYLES[x].name).join(', ').replace(/, ([^,]*)$/, ' and $1')}`;

// ---- a control of the engine as one of the suite ----
interface More { id?: string; name?: string; why?: string | ((s: St, n: N) => string); lock?: string; ahead?: boolean; short?: (name: string) => string }
const base = (get: Find, id: string, rows: string[], o: More) => ({
  id: o.id ?? id, rows, lock: o.lock, name: (s: St, n: N) => o.name ?? word(get(s, n)?.label ?? id),
  there: (s: St, n: N) => !!get(s, n), why: o.why ?? 'This design has no use for it',
  held: (s: St, n: N) => { const c = get(s, n); return !!c && R.read(s.work, c.where) !== null; },
  free: (s: St, n: N) => { const c = get(s, n); return c ? work(s, x => R.apply(x, c, null)) : s; },
});
/** Words that say more than those of the engine. */
const WORDS: Record<string, string> = { Tracking: 'Letter spacing', Title: 'Title size', Cols: 'Columns', Prim: 'Shape', Sx: 'Split across', Sy: 'Split down' };
const word = (t: string) => WORDS[t] ?? t;

function one(get: Find, id: string, rows: string[], o: More = {}): Steps<St, Seen> {
  const real = (s: St, n: N) => { const c = get(s, n); return c?.kind === 'choice' ? c : null; };
  const list = (s: St, n: N) => real(s, n)?.options.filter(x => x.v !== null) ?? [];
  return { ...base(get, id, rows, o), kind: 'steps', ahead: o.ahead,
    steps: (s, n) => list(s, n).map(x => ({ id: String(x.v), name: x.label, ...(o.short ? { short: o.short(x.label) } : {}) })),
    get: (s, n) => { const c = real(s, n); if (!c) return -1; const v = R.read(s.work, c.where) ?? c.drawn; return list(s, n).findIndex(x => x.v === v); },
    set: (s, i, n) => { const c = real(s, n), v = list(s, n)[i]; return c && v ? work(s, x => R.apply(x, c, v.v)) : s; } };
}
/** A number of the engine. Whole ones as they are; a part of a whole as 0 to 100, in equal ratios where the engine asks for it. */
function ranged(get: Find, id: string, rows: string[], o: More = {}): Range<St, Seen> {
  const real = (s: St, n: N) => { const c = get(s, n); return c?.kind === 'range' ? c : null; };
  const whole = (c: R.Ranged) => c.step >= 1, at = (c: R.Ranged, v: number) => whole(c) ? Math.round(v) : Math.round((c.log && c.min > 0 ? Math.log(v / c.min) / Math.log(c.max / c.min) : (v - c.min) / (c.max - c.min)) * 100);
  const back = (c: R.Ranged, v: number) => whole(c) ? v : Number((c.log && c.min > 0 ? c.min * (c.max / c.min) ** (v / 100) : c.min + (c.max - c.min) * v / 100).toPrecision(4));
  return { ...base(get, id, rows, o), kind: 'range', min: 0, max: 100, ahead: o.ahead,
    ends: (s, n) => { const c = real(s, n); return c && whole(c) ? [c.min, c.max] : [0, 100]; },
    get: (s, n) => { const c = real(s, n); if (!c) return 0; const v = R.read(s.work, c.where); return Math.max(0, at(c, typeof v === 'number' ? v : c.shown ?? c.min)); },
    set: (s, v, n) => { const c = real(s, n); return c ? work(s, x => R.apply(x, c, back(c, v))) : s; },
    say: (v, s, n) => { const c = real(s, n); return c?.names?.[v - c.min] ?? String(v); } };
}
function toggled(get: Find, id: string, rows: string[], o: More = {}): Switch<St, Seen> {
  return { ...base(get, id, rows, o), held: undefined, free: undefined, kind: 'switch',
    get: (s, n) => { const c = get(s, n); return !!c && R.read(s.work, c.where) === null; },
    set: (s, on, n) => { const c = get(s, n); return c?.kind === 'switch' ? work(s, x => R.apply(x, c, on ? null : c.off)) : s; } };
}
const as = (c: R.Ctl, tab: Tab, rows: string[]): C => { const get: Find = (s, n) => lists(s, n)?.tabs[tab].find(x => x.id === c.id) ?? c; return c.kind === 'choice' ? one(get, c.id, rows) : c.kind === 'range' ? ranged(get, c.id, rows) : toggled(get, c.id, rows); };
/** Switches of the engine as one mix. */
const mixed = (id: string, name: string, rows: string[], tab: Tab, mine: (c: R.Ctl) => boolean, why: string, lock?: string): Mix<St, Seen> => {
  const list = (s: St, n: N) => lists(s, n)?.tabs[tab].filter((c): c is R.Toggle => c.kind === 'switch' && mine(c)) ?? [];
  return { id, name, rows, kind: 'mix', lock, there: (s, n) => list(s, n).length > 0, why, steps: (s, n) => list(s, n).map(c => ({ id: c.id, name: c.label })), on: (s, i, n) => { const c = list(s, n)[i]; return !!c && R.read(s.work, c.where) === null; },
    flip: (s, i, n) => { const c = list(s, n)[i]; return c ? work(s, x => R.apply(x, c, R.read(x, c.where) === null ? c.off : null)) : s; } };
};
/** What the engine has in a tab and nothing above has named. */
const more = (id: string, tab: Tab, not: (c: R.Ctl) => boolean = () => false): Group<St, Seen> => ({ id, name: 'More', rows: [], kind: 'group', of: (s, n) => (lists(s, n)?.tabs[tab] ?? []).filter(c => !taken.has(c.id) && !not(c) && !n?.dead.includes(c.id)).map(c => as(c, tab, [])) });
const pick = <T extends string>(id: string, name: string, rows: string[], list: readonly (readonly [T, string])[], get: (s: Spec) => T | null, set: (s: Spec, v: T) => Spec, o: Partial<Steps<St, Seen>> = {}): Steps<St, Seen> =>
  ({ id, name, rows, kind: 'steps', steps: () => list.map(([a, b]) => ({ id: a, name: b })), get: s => list.findIndex(x => x[0] === get(s.work)), set: (s, i) => work(s, x => set(x, list[i][0])), ...o });

// ---- Simple's own ----
const FORMATS = R.FORMAT_LIST.map(f => [f, f === 'A' ? 'A4' : f] as const);
const format = pick('format', 'Format', ['Format'], FORMATS, s => s.format, (s, format) => ({ ...s, format }), { });
const MOODS: R.Mood[] = ['textonly', 'clean', 'geometric', 'raw', 'quirky', 'dreamy'];
const mood = pick('mood', 'Mood', ['Mood'], MOODS.map(m => [m, R.RECIPES.find(r => r.id === m)!.name] as const), s => s.pick.mood, S.withMood, { ahead: true, hint: s => s.work.pick.mood ? '' : 'You chose a style by hand. A mood takes it back' });
const energy = pick('energy', 'Energy', ['Energy'], R.ENERGY_LIST.map(e => [e.id, e.name] as const), s => s.pick.mood ? s.pick.energy ?? 'bold' : null, S.withEnergy, { ahead: true, there: s => !!s.work.pick.mood, why: 'Energy belongs to a mood. Choose a mood first' });
const FINISH = [['clean', 'None'], ['grain', 'Grain'], ['grunge', 'Grunge'], ['vhs', 'VHS'], ['glitch', 'Glitch']] as const;
const finish = pick('finish', 'Look', ['Finish'], FINISH, s => s.finish, (s, finish) => ({ ...s, finish }), { ahead: true });
/** Seven palettes that the colour seed offers, the one of now in the middle. */
const offers = (s: Spec) => { const id = s.pick.palette, l = R.offersFor(s, 7), at = id ? l.findIndex(o => o.id === id) : 0, all = at < 0 ? R.chipsFor(s, 7) : l, first = all[0]; if (!first) return all; const rest = all.slice(1); return [...rest.slice(0, 3), first, ...rest.slice(3)]; };
const colour: Steps<St, Seen> = { id: 'offer', name: 'Colour', rows: ['Palette'], kind: 'steps', lock: 'colour', ahead: true,
  steps: s => offers(s.work).map(o => ({ id: o.id, name: R.plainName(o.id, s.work.style) })),
  get: s => { const l = offers(s.work), id = s.work.pick.palette; return id ? l.findIndex(o => o.id === id) : Math.min(3, l.length - 1); },
  set: (s, i) => { const o = offers(s.work)[i]; return o ? work(s, x => ({ ...x, pick: { ...x.pick, palette: o.id, colours: null } })) : s; } };
const seeds = (s: St) => { const q = s.desk.near; return q && q.of === nearKey(s.work) && q.seeds.includes(s.work.seeds.layout) ? q.seeds : [0, 1, 2, 3, 4, 5, 6].map(i => nearSeed(s.work.seeds.layout, i)); };
const layouts: Steps<St, Seen> = { id: 'near', name: 'Layout', rows: ['Layout'], kind: 'steps', lock: 'layout', ahead: true, steps: () => [1, 2, 3, 4, 5, 6, 7].map(i => ({ id: String(i), name: String(i) })),
  get: s => s.work.pick.layout ? 3 : seeds(s).indexOf(s.work.seeds.layout), set: (s, i) => { const l = seeds(s); return { work: layoutAt(s.work, l[i]), desk: { ...s.desk, near: { of: nearKey(s.work), seeds: l } } }; },
  prepare: { job: 'near', ready: s => s.desk.near?.of === nearKey(s.work) && s.desk.near.seeds.includes(s.work.seeds.layout) } };

// ---- acts ----
const reroll = (id: string, f: R.Facet, name: string, rows: string[]): Act<St, Seen> => ({ id, name: 'New', rows, kind: 'act', acts: () => [{ id: f, name }], run: (_, h) => h.put(s => work(s, x => S.reroll(x, f))) });
const parts: Act<St, Seen> = { id: 'reroll', name: 'New part', rows: ['New layout, graphic, type'], kind: 'act', acts: () => [{ id: 'layout', name: 'Layout' }, { id: 'graphic', name: 'Graphic' }, { id: 'type', name: 'Type' }], run: (f, h) => h.put(s => work(s, x => S.reroll(x, f as R.Facet))) };
const MARKS = [['off', 'Off'], ['light', 'Light'], ['full', 'Full']] as const;

// ---- text ----
const lead = (s: Spec, l: R.Level) => R.leadsOf(s.text)[R.LEVEL_SLOT[l]];
const NAMES: Record<R.Level, string> = { headline: 'Headline', subhead: 'Subhead', body: 'Body', label: 'Label', caption: 'Caption', data: 'Data' };
const textOf = (id: string, l: R.Level, rows: string[]): Text<St, Seen> => ({ id, name: NAMES[l], rows, kind: 'text', hint: () => l === 'data' ? 'At most three, as Where: Lisboa · When: 23 Nov' : '',
  get: s => { const q = lead(s.work, l); return q ? S.layerText(q) : ''; },
  set: (s, t) => work(s, x => { let y = x, q = lead(y, l); if (!q) { y = S.addLayer(y, l); q = lead(y, l); } if (!q) return x; const on = q.on ? y : S.toggleLayer(y, q.id); return S.setLayerText(on, q.id, l === 'data' ? S.threePairs(t) : t); }) });
const rest = (s: Spec) => { const top = (['headline', 'subhead', 'data', 'caption'] as const).map(l => lead(s, l)?.id); return s.text.filter(l => !top.includes(l.id)); };
const others: Group<St, Seen> = { id: 'words-more', name: 'More layers', rows: [], kind: 'group', of: s => rest(s.work).map((l): Text<St, Seen> => ({ id: `text-${l.id}`, name: NAMES[l.level], rows: [], kind: 'text', get: q => { const m = q.work.text.find(x => x.id === l.id); return m ? S.layerText(m) : ''; }, set: (q, t) => work(q, x => S.setLayerText(x, l.id, l.level === 'data' ? S.threePairs(t) : t)) })) };
const layerNow = (s: St) => s.work.text.find(l => l.id === s.desk.layer) ?? s.work.text[0];
const layerName = (s: Spec, l: R.TextLayer) => { const t = S.layerText(l); return `${NAMES[l.level]}${t ? `: ${t.length > 14 ? t.slice(0, 13).trim() + '…' : t}` : ''}${l.on ? '' : ' (off)'}`; };
const layer: Steps<St, Seen> = { id: 'layer', name: 'Layer', rows: ['Which layer'], kind: 'steps', there: s => s.work.text.length > 0, why: 'There is no text. Add a layer', steps: s => s.work.text.map(l => ({ id: l.id, name: layerName(s.work, l) })), get: s => s.work.text.indexOf(layerNow(s)), set: (s, i) => desk(s, { layer: s.work.text[i]?.id ?? null }),
  hint: (s, n) => n?.scene.flagged?.includes(layerNow(s)?.id) ? 'This layer does not fit' : '' };
const rank: Steps<St, Seen> = { id: 'rank', name: 'Rank', rows: ['Rank of a layer'], kind: 'steps', there: s => s.work.text.length > 0, steps: () => R.LEVELS.map(l => ({ id: l, name: NAMES[l] })), get: s => R.LEVELS.indexOf(layerNow(s)?.level), set: (s, i) => { const l = layerNow(s); return l ? work(s, x => S.setLevel(x, l.id, R.LEVELS[i])) : s; } };
const placeOf: Find = (s, n) => { const a = lists(s, n), l = layerNow(s); if (!a || !l) return undefined; const slot = R.LEVEL_SLOT[l.level]; return R.leadsOf(s.work.text)[slot]?.id === l.id && l.level !== 'body' && l.level !== 'label' ? a.positions[slot] : a.layerPlaces[l.id]; };
const place = one(placeOf, 'place', ['Place of a layer'], { name: 'Place', why: 'In this design the layer has one place' });
const thisLayer: Act<St, Seen> = { id: 'layer-do', name: 'This layer', rows: ['Layer: up, down, on, remove, add'], kind: 'act',
  acts: s => { const l = layerNow(s), i = s.work.text.indexOf(l); return [{ id: 'up', name: 'Up', off: i < 1 }, { id: 'down', name: 'Down', off: i < 0 || i === s.work.text.length - 1 }, { id: 'on', name: l && !l.on ? 'Turn on' : 'Turn off', off: !l }, { id: 'remove', name: 'Remove', off: !l }, { id: 'add', name: 'Add a layer', off: s.work.text.length >= R.MAX_LAYERS }]; },
  run: (id, h) => { const l = layerNow(h.s); if (id === 'add') { let made = ''; h.put(s => { const w = S.addLayer(s.work, 'body'); made = w.text.at(-1)!.id; return { work: S.setLayerText(w, made, 'More words'), desk: { ...s.desk, layer: made } }; }); return; }
    if (l) h.put(s => ({ work: id === 'up' ? S.moveLayer(s.work, l.id, -1) : id === 'down' ? S.moveLayer(s.work, l.id, 1) : id === 'on' ? S.toggleLayer(s.work, l.id) : S.removeLayer(s.work, l.id), desk: { ...s.desk, layer: id === 'remove' ? null : l.id } })); } };

// ---- graphic ----
const tuned = (s: St, n: N) => { const l = (lists(s, n)?.tabs.graphic ?? []).filter((c): c is R.Ranged => c.kind === 'range' && c.id.startsWith('g.')); return { l, names: [...new Set(l.map(c => c.id.split('.')[1]))] }; };
const tune: Steps<St, Seen> = { id: 'tune', name: 'Tune which', rows: ['Tune: which'], kind: 'steps', there: (s, n) => tuned(s, n).names.length > 0, why: 'This design has no graphic to tune', steps: (s, n) => tuned(s, n).names.map(x => ({ id: x, name: R.human(x) })), get: (s, n) => s.desk.tune % Math.max(1, tuned(s, n).names.length), set: (s, tune) => desk(s, { tune }) };
const tunes: Group<St, Seen> = { id: 'tunes', name: 'Tune', rows: ['Tune: the sliders of that graphic'], kind: 'group', of: (s, n) => { const { l, names } = tuned(s, n), at = names[s.desk.tune % Math.max(1, names.length)]; return l.filter(c => c.id.split('.')[1] === at).map(c => as(c, 'graphic', [])); } };

// ---- colour ----
/** The palettes of the shelf; the one of now stands first when it is of another shelf. */
const palettes = (s: St, n: N): Step[] => { const l = R.pickerList(s.work.style, s.desk.any, shelfOf(s)).map(p => ({ id: p.id, name: p.name })), now = s.work.pick.palette ?? n?.scene.palette; return now && !l.some(p => p.id === now) ? [{ id: now, name: R.plainName(now, s.work.style) || now }, ...l] : l; };
taken.add('pick.palette');
const palette: Steps<St, Seen> = { id: 'palette', name: 'Palette', rows: ['Palette'], kind: 'steps', lock: 'colour', ahead: true, steps: palettes, get: (s, n) => { const now = s.work.pick.palette ?? n?.scene.palette; return palettes(s, n).findIndex(p => p.id === now); },
  set: (s, i, n) => { const p = palettes(s, n)[i]; return p ? work(s, x => ({ ...x, pick: { ...x.pick, palette: p.id, colours: null } })) : s; }, held: s => s.work.pick.palette !== null, free: s => work(s, x => ({ ...x, pick: { ...x.pick, palette: null, colours: null } })) };
const mode = pick('mode', 'Ground', ['Light, Dark'], [['light', 'Light'], ['dark', 'Dark']], s => s.mode, (s, mode) => ({ ...s, mode }), { lock: 'colour' });
const anyStyle: Switch<St, Seen> = { id: 'any', name: 'Any style', rows: ['Any style'], kind: 'switch', get: s => s.desk.any, set: (s, any) => desk(s, { any }), words: ['All palettes', 'Of this style'] };
const shelf: Steps<St, Seen> = { id: 'shelf', name: 'Shelf', rows: ['Shelf'], kind: 'steps', steps: s => [{ id: 'all', name: 'All' }, ...shelves(s).map(x => ({ id: x, name: R.SHELF_LABEL[x] }))], get: s => { const q = shelfOf(s); return q ? shelves(s).indexOf(q) + 1 : 0; }, set: (s, i) => desk(s, { shelf: shelves(s)[i - 1] ?? null }) };
const swatch = (id: string, name: string, rows: string[], mine: (c: R.DesignColour) => boolean): Colour<St, Seen> => { const get = (s: St, n: N) => lists(s, n)?.colours.find(mine); return { id, name, rows, kind: 'colour', there: (s, n) => !!get(s, n), get: (s, n) => get(s, n)?.now ?? '#000000', set: (s, hex, n) => { const c = get(s, n); return c ? work(s, x => R.setColour(x, c.roles, hex)) : s; } }; };
const HUES: Record<string, string> = { accent: 'Accent', accent2: 'Accent 2', accent3: 'Accent 3', paper: 'Paper', toner: 'Toner', spot: 'Spot', window: 'Window', windowInk: 'Window ink', chrome: 'Chrome' };
const accents: Group<St, Seen> = { id: 'accents', name: 'Accent colour', rows: ['Accents'], kind: 'group', of: (s, n) => (lists(s, n)?.colours ?? []).filter(c => !['ground', 'ink'].some(r => c.roles[0] === r)).map(c => swatch(`colour-${c.roles[0]}`, HUES[c.roles[0]] ?? c.label, [], x => x.roles[0] === c.roles[0])) };
const resetColours: Act<St, Seen> = { id: 'colours-reset', name: 'Colours of the palette', rows: ['Reset colours'], kind: 'act', acts: s => [{ id: 'reset', name: 'Reset colours', off: !s.work.pick.colours?.[s.work.mode] }], hint: (_, n) => n?.scene.colourWarn?.length ? 'Low contrast: the text stands on a plate' : '',
  run: (_, h) => h.put(s => work(s, x => { const all = { ...x.pick.colours }; delete all[x.mode]; return { ...x, pick: { ...x.pick, colours: Object.keys(all).length ? all : null } }; })) };

// ---- fonts, photo, logo ----
const files = async (h: Hand<St, Seen>, accept: string, many: boolean, f: (l: File[]) => Promise<void>) => { const l = await h.files(accept, many); if (l.length) await f(l); };
const fonts: Act<St, Seen> = { id: 'fonts', name: 'My fonts', rows: ['Add font'], kind: 'act', hint: () => 'TTF, OTF, WOFF or WOFF2. They stay on this phone',
  acts: () => [{ id: 'add', name: 'Add a font' }, ...R.ownFamilies().map(f => ({ id: `drop ${f.name}`, name: `Remove ${f.name}` }))],
  run: (id, h) => id === 'add' ? files(h, '', true, l => h.job('fonts', l)) : h.job('dropFont', id.slice(5)) };
const tiles = (s: St) => s.work.style === 'tiles', slots = (s: St, n: N) => Math.min(R.PHOTO_MAX, Math.max(R.photosOf(s.work).length + 1, n?.scene.modules?.photo ?? 1));
const slotNow = (s: St, n: N) => tiles(s) ? Math.min(s.desk.slot, slots(s, n) - 1) : 0, photoNow = (s: St, n: N) => R.photosOf(s.work)[slotNow(s, n)];
const slot: Steps<St, Seen> = { id: 'slot', name: 'Which photo', rows: ['Photo: add, remove, new crop'], kind: 'steps', there: (s, n) => tiles(s) && slots(s, n) > 1, steps: (s, n) => Array.from({ length: slots(s, n) }, (_, i) => ({ id: String(i), name: `${i + 1}${R.photosOf(s.work)[i] ? '' : ', empty'}` })), get: slotNow, set: (s, slot) => desk(s, { slot }) };
const photo: Act<St, Seen> = { id: 'photo', name: 'Photo', rows: ['Photo: add, remove, new crop'], kind: 'act',
  hint: (s, n) => { const p = photoNow(s, n), q = p && n?.photos[p.id]; return !p ? 'It stays on this phone' : q ? `${q[0]} × ${q[1]} px` : n ? 'The photo is not on this phone' : ''; },
  acts: (s, n) => { const has = !!photoNow(s, n); return [{ id: 'add', name: has ? 'Change photo' : 'Add a photo' }, { id: 'remove', name: 'Remove', off: !has }, ...(tiles(s) ? [] : [{ id: 'crop', name: 'New crop', off: !has }])]; },
  run: (id, h) => { const k = slotNow(h.s, h.n); if (id === 'add') return files(h, 'image/*', false, ([file]) => h.job('photo', { file, slot: k })); h.put(s => work(s, x => id === 'crop' ? S.newCrop(x) : tiles(s) ? S.removePhotoSlot(x, k) : S.withPhoto(x, null))); } };
const noPhoto = 'Add a photo first', noPlace = (s: St, n: N) => tiles(s) && photoNow(s, n) ? 'Tiles puts the photo in its place by itself' : noPhoto;
const itemOf = (s: St, n: N) => { const p = photoNow(s, n); return p && n?.scene.items.find(i => i.kind === 'graphic' && i.name === 'photo' && i.params.id === p.id); };
const treatment: Steps<St, Seen> = { id: 'treatment', name: 'Treatment', rows: ['Treatment'], kind: 'steps', there: (s, n) => !!photoNow(s, n), why: noPhoto,
  steps: s => { const form = R.choosePalette(s.work); return R.treatmentsFor(s.work.style).map(t => ({ id: t, name: R.TREATMENT_LABEL[t], off: !R.treatOffered(t, form) })); },
  get: (s, n) => R.treatmentsFor(s.work.style).indexOf(photoNow(s, n)?.treatment ?? String(itemOf(s, n)?.params.treat)), set: (s, i, n) => work(s, x => S.setPhotoOf(x, slotNow(s, n), { treatment: R.treatmentsFor(x.style)[i] })),
  held: (s, n) => !!photoNow(s, n)?.treatment, free: (s, n) => work(s, x => S.setPhotoOf(x, slotNow(s, n), { treatment: null })) };
/** The settings of a treatment, of the photo that is in the panel. */
const treat = (...ids: string[]): Find => { ids.forEach(i => taken.add(i)); return (s, n) => { const g = itemOf(s, n); return g ? R.treatControls(g, R.choosePalette(s.work)).find(c => ids.includes(c.id) && !(tiles(s) && c.id === 'photo.duo')) : undefined; }; };
const noTreat = (s: St, n: N) => photoNow(s, n) ? 'Another treatment has it' : noPhoto;
const focus = (axis: 'x' | 'y', name: string): Range<St, Seen> => ({ id: `focus-${axis}`, name, rows: ['Focus'], kind: 'range', min: 0, max: 100, home: 50, there: (s, n) => tiles(s) && !!photoNow(s, n), why: styles('tiles'), get: (s, n) => Math.round((photoNow(s, n)?.focus?.[axis] ?? .5) * 100), set: (s, v, n) => work(s, x => S.setPhotoOf(x, slotNow(s, n), { focus: { x: .5, y: .5, ...photoNow(s, n)?.focus, [axis]: v / 100 } })) });
const hasLogo = (s: St) => !!s.work.logo, noLogo = 'Add a logo first';
const logo: Act<St, Seen> = { id: 'logo', name: 'Logo', rows: ['Logo: add, replace, remove'], kind: 'act', acts: s => [{ id: 'add', name: hasLogo(s) ? 'Replace logo' : 'Add a logo' }, { id: 'remove', name: 'Remove', off: !hasLogo(s) }],
  hint: (s, n) => { const l = n?.logo; return !hasLogo(s) ? 'PNG or SVG. It stays on this phone' : !l ? (n ? 'The logo is not on this phone' : '') : l.undrawn.length ? `Not drawn: ${l.undrawn.join(', ')}` : n?.scene.logo?.note ?? (l.kind === 'svg' ? 'SVG, drawn as lines' : `PNG ${l.w} × ${l.h} px`); },
  run: (id, h) => id === 'add' ? files(h, 'image/png,image/svg+xml,.png,.svg', false, ([f]) => h.job('logo', f)) : h.put(s => work(s, x => S.withLogo(x, null))) };
const TARGETS: Step[] = [{ id: 'ink', name: 'Ink' }, { id: 'accent', name: 'Accent' }, { id: R.WHITE_ID, name: 'White' }, { id: R.BLACK_ID, name: 'Black' }];
const way = (s: St, n: N) => { const c = s.work.logo?.colour; return !c || c === 'original' ? 0 : 'one' in c ? 1 : n?.logo?.map ? 2 : 0; };
const mapped = (s: St, n: N): Record<string, string> => { const c = s.work.logo?.colour; return c && c !== 'original' && 'map' in c ? c.map : n?.logo?.first ?? {}; };
const logoColour: Steps<St, Seen> = { id: 'logo-colour', name: 'Logo colour', rows: ['Logo colour'], kind: 'steps', there: hasLogo, why: noLogo, steps: (_, n) => [{ id: 'original', name: 'Original' }, { id: 'one', name: 'One colour' }, { id: 'map', name: 'Each colour', off: !n?.logo?.map }], get: way, set: (s, i, n) => work(s, x => S.setLogo(x, { colour: i === 0 ? null : i === 1 ? { one: 'ink' } : { map: mapped(s, n) } })) };
const from = (s: St, n: N) => n?.logo?.colours[s.desk.from % Math.max(1, n.logo.colours.length)];
const logoFrom: Steps<St, Seen> = { id: 'logo-from', name: 'Which colour', rows: ['Drawn as'], kind: 'steps', there: (s, n) => hasLogo(s) && way(s, n) === 2, steps: (_, n) => (n?.logo?.colours ?? []).map(c => ({ id: c, name: c, colours: [c] })), get: (s, n) => n?.logo?.colours.indexOf(from(s, n) ?? '') ?? -1, set: (s, v) => desk(s, { from: v }) };
const drawnAs: Steps<St, Seen> = { id: 'logo-as', name: 'Drawn as', rows: ['Drawn as'], kind: 'steps', there: (s, n) => hasLogo(s) && way(s, n) > 0, why: 'For a logo in one colour or in each colour', steps: () => TARGETS, get: (s, n) => { const c = s.work.logo?.colour, t = c && c !== 'original' && 'one' in c ? c.one : mapped(s, n)[from(s, n) ?? '']; return TARGETS.findIndex(x => x.id === t); },
  set: (s, i, n) => { const t = TARGETS[i].id, f = from(s, n); return work(s, x => S.setLogo(x, { colour: way(s, n) === 2 && f ? { map: { ...mapped(s, n), [f]: t } } : { one: t } })); } };
const logoPlace: Steps<St, Seen> = { id: 'logo-place', name: 'Logo place', rows: ['Logo place'], kind: 'steps', there: hasLogo, why: noLogo, steps: () => [{ id: 'auto', name: 'Auto' }, { id: 'corner', name: 'Corner' }, { id: 'footer', name: 'Foot' }], get: s => [null, 'corner', 'footer'].indexOf(s.work.logo?.place ?? null), set: (s, i) => work(s, x => S.setLogo(x, { place: ([null, 'corner', 'footer'] as const)[i] })) };
const logoSize: Steps<St, Seen> = { id: 'logo-size', name: 'Logo size', rows: ['Logo size'], kind: 'steps', there: hasLogo, why: noLogo, steps: () => ['S', 'M', 'L'].map(x => ({ id: x, name: x })), get: s => ['s', 'm', 'l'].indexOf(s.work.logo?.size ?? 'm'), set: (s, i) => work(s, x => S.setLogo(x, { size: (['s', 'm', 'l'] as const)[i] })) };

// ---- export ----
const put = (s: St, o: Partial<Desk['out']>) => desk(s, { out: { ...s.desk.out, ...o } });
const asked = (s: St) => s.desk.out.formats.length ? s.desk.out.formats : [s.work.format], paper = (s: St) => asked(s).includes('A');
const KINDS: R.FileKind[] = ['jpeg', 'png', 'webp'], SIZES: R.Size[] = ['1x', '2x', '3x', 'print'];
const outFormats: Mix<St, Seen> = { id: 'out-formats', name: 'Formats', rows: ['Export: formats'], kind: 'mix', steps: () => FORMATS.map(([id, name]) => ({ id, name })), on: (s, i) => asked(s).includes(R.FORMAT_LIST[i]), flip: (s, i) => { const f = R.FORMAT_LIST[i], l = asked(s), next = l.includes(f) ? l.filter(x => x !== f) : [...l, f]; return put(s, { formats: next.length ? next : l }); } };
const outSize: Steps<St, Seen> = { id: 'out-size', name: 'Size', rows: ['Export: size'], kind: 'steps', steps: s => { const ok = asked(s).map(f => R.workingSizes(f, s.desk.out.kind, R.sizesOf(f), false)); return SIZES.map(z => ({ id: z, name: R.SIZE_LABEL[z], off: z === 'print' ? !paper(s) : ok.some(l => !l.includes(z)) })); }, get: s => SIZES.indexOf(s.desk.out.size), set: (s, i) => put(s, { size: SIZES[i] }), hint: s => paper(s) ? 'Print is A3 at 300 dpi' : 'Print is for A4' };
const outBleed: Switch<St, Seen> = { id: 'out-bleed', name: 'Bleed', rows: ['Bleed'], kind: 'switch', there: s => s.desk.out.size === 'print' && paper(s), why: 'Bleed is for Print', get: s => s.desk.out.bleed, set: (s, bleed) => put(s, { bleed }), words: ['3 mm', 'None'] };
const outKind: Steps<St, Seen> = { id: 'out-kind', name: 'File type', rows: ['File'], kind: 'steps', steps: () => KINDS.map(k => ({ id: k, name: R.KIND_LABEL[k] })), get: s => KINDS.indexOf(s.desk.out.kind), set: (s, i) => put(s, { kind: KINDS[i] }) };

const copySeed: Act<St, Seen> = { id: 'seed', name: 'Seed', rows: ['Copy seed'], kind: 'act', acts: s => [{ id: 'copy', name: `Copy the seed ${R.seedCode(s.work.seeds)}` }], run: (_, h) => h.copy(R.seedCode(h.s.work.seeds)) };
const style = pick('style', 'Style', ['Style'], R.STYLE_ORDER.map(x => [x, R.STYLES[x].name] as const), s => s.style, S.withStyle, { ahead: true, hint: s => R.STYLES[s.work.style].blurb });
taken.add('pick.pairing');
/** The fonts of the style. They need no drawing, so Type keeps its place on the strip while a new design is on its way. */
const fontsOf: Find = (s, n) => ({ ...R.pairingPicker(s.work), drawn: n?.scene.style === s.work.style ? n.scene.pairing : R.choosePairing(s.work).id });
const g = (id: string, rows: string[], o: More = {}) => one(find('graphic', id), id, rows, { lock: 'graphic', ...o });
const l1 = (id: string, rows: string[], o: More = {}) => one(find('layout', id), id, rows, { lock: 'layout', ...o }), l2 = (id: string, rows: string[], o: More = {}) => ranged(find('layout', id), id, rows, { lock: 'layout', ...o });
const strength: Find = (s, n) => lists(s, n)?.tabs.style.find(c => c.kind === 'range'); taken.add('type.pairing');

export const controls: C[] = [
  format, mood, colour, layouts, energy, finish,
  one(fontsOf, 'pick.pairing', ['Pairing'], { id: 'pairing', name: 'Type', lock: 'type', ahead: true, short: t => t.split(/ [+/] /)[0] }),
  style, l1('pick.dialect', ['Dialect'], { id: 'dialect', name: 'Dialect', why: styles('swiss', 'brutal', 'pomo', 'bauhaus') }),
  l1('modules.graphic', ['Modules: graphic'], { id: 'tiles-graphic', name: 'Graphic tiles', why: styles('tiles') }), l1('modules.photo', ['Modules: photo'], { id: 'tiles-photo', name: 'Photo tiles', why: styles('tiles') }), l1('modules.colour', ['Modules: colour'], { id: 'tiles-colour', name: 'Colour tiles', why: styles('tiles') }),
  ranged(strength, 'strength', ['Strength'], { name: 'Strength', why: 'Choose a look first' }), parts,
  pick('marks', 'Marks', ['Off, Full'], MARKS, s => s.marks, (s, marks) => ({ ...s, marks })),
  mixed('marks-which', 'Which marks', ['Marks'], 'style', () => true, 'Turn marks on first'),
  l1('pick.layout', ['Layout'], { id: 'layout', name: 'Layout', ahead: true }), l1('layout.size', ['Title'], { id: 'title', name: 'Title size', why: 'Here the title already has all its room' }), l1('layout.transform', ['Turn'], { id: 'turn', name: 'Turn', why: styles('swiss', 'brutal', 'pomo', 'vapor') }),
  l1('layout.cols', ['Columns'], { id: 'columns', name: 'Columns', why: 'This layout has no columns' }), l2('layout.margin', ['Margin'], { id: 'margin', name: 'Margin', why: styles('swiss', 'brutal', 'bauhaus') }), l2('layout.share', ['Graphic share'], { id: 'share', name: 'Graphic share', why: 'Only in Swiss layouts with a graphic beside the text' }), reroll('new-layout', 'layout', 'New layout', []),
  l1('layout.crop', ['Crop'], { id: 'crop', name: 'Crop', why: 'Only in Brutalist, on a cropped title' }), l2('layout.cropBy', ['Crop by'], { id: 'crop-by', name: 'Crop by', why: 'Only in Brutalist, on a cropped title' }), l1('layout.axis', ['Axis'], { id: 'axis', name: 'Axis', why: 'Only in some Swiss layouts' }),
  l1('layout.vertical', ['Setting'], { id: 'setting', name: 'Setting', why: 'For a title in Japanese' }), l2('layout.horizon', ['Horizon'], { id: 'horizon', name: 'Horizon', why: styles('vapor') }), l2('layout.bar', ['Bar'], { id: 'bar', name: 'Bar', why: styles('bauhaus') }), more('layout-more', 'layout'),
  g('pick.motif', ['First graphic'], { id: 'motif', name: 'First', ahead: true, why: 'This layout draws no graphic of the list' }), g('graphics.second', ['Second'], { id: 'second', name: 'Second' }), g('graphics.cut', ['Cut in'], { id: 'cut', name: 'Cut in' }), g('graphics.cutShape', ['Cut as'], { id: 'cut-as', name: 'Cut as' }), g('g.pattern.kind', ['Pattern'], { id: 'pattern', name: 'Pattern', why: 'Only in Postmodern with a pattern' }), reroll('new-graphic', 'graphic', 'New graphic', []),
  tune, tunes, mixed('elements', 'Shuffle may use', ['Elements'], 'graphic', c => c.where.at === 'element', 'This style has no list', 'graphic'), g('vapor.extras', ['Extras'], { id: 'extras', name: 'Extras', why: styles('vapor') }), g('vapor.first', ['Sky'], { id: 'sky', name: 'Sky', why: styles('vapor') }), g('vapor.second', [], { id: 'floor', name: 'Floor', why: styles('vapor') }),
  more('graphic-more', 'graphic', c => c.id.startsWith('g.') || c.where.at === 'element'),
  one(find('type', 'type.weight'), 'type.weight', ['Weight'], { id: 'weight', name: 'Weight', lock: 'type', why: 'Only in Swiss, and for a font of yours' }), ranged(find('type', 'type.cap'), 'type.cap', ['Size cap'], { id: 'cap', name: 'Size cap', lock: 'type', why: 'Here the title already has all its room' }), ranged(find('type', 'type.track'), 'type.track', ['Tracking'], { id: 'track', name: 'Letter spacing', lock: 'type' }), one(find('type', 'type.case'), 'type.case', ['Case'], { id: 'case', name: 'Case', lock: 'type' }), reroll('new-type', 'type', 'New type', []),
  one(find('type', 'type.fill'), 'type.fill', ['Fill'], { id: 'fill', name: 'Fill', lock: 'type', why: 'Only in Brutalist, Heavy' }), one(find('type', 'type.underline'), 'type.underline', ['Underline'], { id: 'underline', name: 'Underline', lock: 'type', why: 'Only in Brutalist, Raw' }), toggled(find('type', 'pomo.paperEdge'), 'pomo.paperEdge', ['Paper edge'], { id: 'paper-edge', name: 'Paper edge', lock: 'type', why: 'Only in Postmodern, Photocopy' }), more('type-more', 'type'), fonts,
  palette, mode, reroll('new-palettes', 'colour', 'New palettes', ['New palettes']), anyStyle, shelf,
  swatch('colour-ground', 'Ground colour', ['Ground'], c => c.roles[0] === 'ground'), swatch('colour-ink', 'Ink colour', ['Ink'], c => c.roles[0] === 'ink'), accents, resetColours,
  textOf('headline', 'headline', ['Headline']), textOf('subhead', 'subhead', ['Subhead']), textOf('data', 'data', ['Data']), textOf('caption', 'caption', ['Caption']), others, layer, rank, place, thisLayer,
  slot, photo, one(find('photo', 'photo.role'), 'photo.role', ['Role'], { id: 'role', name: 'Role', why: noPlace }), ranged(find('photo', 'photo.scale'), 'photo.scale', ['Scale'], { id: 'photo-scale', name: 'Scale', why: noPlace }), ranged(find('photo', 'photo.x'), 'photo.x', ['Across'], { id: 'photo-x', name: 'Across', why: noPlace }), ranged(find('photo', 'photo.y'), 'photo.y', ['Down'], { id: 'photo-y', name: 'Down', why: noPlace }), focus('x', 'Focus across'), focus('y', 'Focus down'),
  treatment, one(treat('photo.duo'), 'photo.duo', ['Colours of the treatment'], { id: 'duo', name: 'Two colours', why: noTreat }), ranged(treat('photo.contrast'), 'photo.contrast', ['Contrast'], { id: 'contrast', name: 'Contrast', why: noTreat }), ranged(treat('photo.screen', 'photo.dot'), 'photo.screen', ['Screen, Pixel'], { id: 'screen', name: 'Screen', why: noTreat }), ranged(treat('photo.angle'), 'photo.angle', ['Angle'], { id: 'screen-angle', name: 'Screen angle', why: noTreat }), ranged(treat('photo.level'), 'photo.level', ['Level, Colours'], { id: 'level', name: 'Level', why: noTreat }), one(treat('photo.levels'), 'photo.levels', ['Level, Colours'], { id: 'levels', name: 'Colours', why: noTreat }),
  logo, logoColour, logoFrom, drawnAs, logoPlace, logoSize,
  outFormats, outSize, outBleed, outKind, copySeed,
];

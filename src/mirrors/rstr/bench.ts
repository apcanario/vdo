// The half of rstr that runs on the bench: fonts, the drawing, the jobs, the files. All the drawing is the engine's.
import * as R from '#rstr';
import type { Draw, Gift, Kit, Job, Made } from '../../contract.ts';
import { doors } from './doors.ts';
import { parts } from './parts.ts';
import type { Desk, Seen, St } from './types.ts';

type Spec = R.Spec;

export async function open(kit: Kit) {
  R.setFontBase(doors(kit));
  await Promise.all([R.loadCoreFonts(), R.syncOwnFonts()]);
}

/** The font of a design, as the real app chooses it: the one asked for; where it is not there, the default of the style, and a line that says so. */
async function fontOf(s: Spec): Promise<{ use: { pairing: string }; note: string }> {
  const want = R.choosePairing(s), def = R.defaultPairing(s.style), ok = R.available(want) || await R.ensure(want);
  const latin = !ok && R.facesOf(want).every(R.isLoaded), own = R.ownName(s.pick.pairing), gone = !!own && (want.id !== R.ownId(R.ownFamily(own)?.name ?? '') || (!ok && !latin)), out: string[] = [];
  if (gone) out.push(`${R.shortName(own!)} is not on this phone: ${(ok || latin ? want : def).name} in its place`);
  if (latin) out.push('No Japanese font in the suite: the phone draws those letters');
  else if (!ok && !gone) out.push(`${want.name} is not in the suite: ${def.name} in its place`);
  return { use: { pairing: ok || latin ? want.id : def.id }, note: out.join('. ') };
}
const pictures = (s: Spec) => Promise.all([...R.drawnPhotoIdsOf(s).map(R.ensurePhoto), R.ensureLogo(s.logo?.id)]);

let full: OffscreenCanvas | HTMLCanvasElement | null = null;
const canvas = (w: number, h: number) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
/** The last scene that stood on the screen, with its design: Shuffle with Layout locked reads the place of the photo from it. */
let last: { s: Spec; sc: R.Scene } | null = null;
let working: string[] = [], logo: string | undefined;

async function paint(g: Draw<St>['g'], w: number, h: number, s: Spec) {
  const [{ use, note }] = await Promise.all([fontOf(s), pictures(s)]), sc = R.render(full ??= canvas(8, 8), s, null, use);
  g.imageSmoothingQuality = 'high'; g.drawImage(full, 0, 0, w, h);
  return { sc, use, note };
}

export async function draw({ g, w, h, s: { work: s }, for: why }: Draw<St>): Promise<Seen | null> {
  const { sc, use, note } = await paint(g, w, h, s);
  if (why === 'work' || why === 'moving') { working = R.drawnPhotoIdsOf(s); logo = s.logo?.id; last = { s, sc }; }
  R.releasePhotos(working); R.releaseLogos([logo]);
  if (why !== 'work') return null;
  const at = (x: Spec) => R.scene(x, undefined, { pairing: sc.pairing }), own = R.ownName(use.pairing), sig = R.designSig(at(s));
  const dead = Object.values(R.advancedOf(s, sc).tabs).flat().filter(c => R.TRIED.includes(c.id) && !R.changes(s, sig, c, at)).map(c => c.id);
  const unfit = own && sc.pairing !== use.pairing ? `${R.shortName(own)} does not fit here: ${R.defaultPairing(s.style).name} in its place` : '';
  const missing = R.missingOf(sc, s.text.map(R.state.layerText).join(' ')).map(R.missingWords), d = R.logoOf(s.logo?.id);
  return {
    scene: sc, dead, note: [note, unfit, ...missing].filter(Boolean).join('. '), own: R.ownFamilies().flatMap(f => f.files.map(x => ({ ...x, family: f.name }))),
    photos: Object.fromEntries(R.photosOf(s).map(p => { const q = R.photoOf(p.id); return [p.id, q ? [q.w, q.h] as [number, number] : null]; })),
    logo: d ? { kind: d.kind, w: d.w, h: d.h, colours: d.colours, map: !!d.map, undrawn: d.undrawn ?? [], first: R.firstMap(d) } : null,
  };
}

// ---- jobs ----
/** A scene for a question about its form. A face that is not loaded must never be named here: a worker remembers the face that stood in for it,
 *  and draws with that one also when the right one has come. So the default of the style, which is always there, stands in by its own name. */
const form = (x: Spec) => { const want = R.choosePairing(x); return R.scene(x, undefined, { pairing: R.available(want) ? want.id : R.defaultPairing(x.style).id }); };
let recent: string[] = [];
const set = (s: St, work: Spec): St => ({ ...s, work });
const shuffle: Job<St> = async s => {
  const locks = s.desk.locks, spec = s.work, key = (x: Spec) => `${x.style}|${x.format}|${R.varietyKey(form(x))}`;
  await pictures(spec);
  const held = locks.layout && spec.photo ? R.state.holdPhoto(spec, last?.s === spec ? last.sc : form(spec)) : spec;
  const r = R.state.shuffleFresh(held, locks, recent, key, undefined, x => !!x.logo && !!R.logoOf(x.logo.id) && !form(x).logo?.drawn);
  recent = r.recent; if (locks.type) return { s: set(s, r.spec) };
  // a font of the person stays until the person takes another one, and Shuffle never puts one in by itself
  const own = R.ownName(spec.pick.pairing), drawn = !!R.ownName(r.spec.pick.pairing);
  return { s: set(s, own ? R.withOwnFont(r.spec, own) : drawn ? { ...r.spec, pick: { ...r.spec.pick, pairing: null } } : r.spec) };
};

/** Seven layouts: the one of now in the middle, and for each side one that looks different from its neighbour (8 % of a small picture), out of at most four. */
const near: Job<St> = async s => {
  const spec = s.work, now = spec.seeds.layout, seeds: number[] = [], look = new Map<number, Uint8ClampedArray>();
  const small = async (seed: number) => {
    let p = look.get(seed);
    if (!p) { const c = canvas(48, 64), g = c.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D; await paint(g, 48, 64, layoutAt(spec, seed)); look.set(seed, p = g.getImageData(0, 0, 48, 64).data); }
    return p;
  };
  const differ = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n / 3072; };
  seeds[3] = now;
  for (const i of [4, 2, 5, 1, 6, 0]) {
    const beside = await small(seeds[i > 3 ? i - 1 : i + 1]); let best = [0, -1];
    for (let a = 0; a < 4; a++) { const seed = nearSeed(now, i, a), d = differ(beside, await small(seed)); if (d > best[1]) best = [seed, d]; if (d > .08) break; }
    seeds[i] = best[0];
  }
  return { s: { ...s, desk: { ...s.desk, near: { of: nearKey(spec), seeds } } } };
};
export const nearSeed = (seed: number, i: number, a = 0) => i === 3 ? seed : (Math.imul(seed ^ ((i + 1 + a * 50) * 0x9e3779b1), 2654435761) ^ (seed >>> 7)) >>> 0;
/** All that decides how the seven look, but for the layout seed: when it changes, they are looked for again. */
export const nearKey = (s: Spec): string => JSON.stringify([s.style, s.format, s.mode, s.pick.mood, s.pick.dialect, s.seeds.graphic, s.seeds.type]);
export const layoutAt = (s: Spec, seed: number): Spec => ({ ...s, seeds: { ...s.seeds, layout: seed }, pick: { ...s.pick, layout: null } });

const why: Record<string, string> = { notfont: 'It is not a font that rstr can read', damaged: 'The font file is damaged', large: 'The font file is too large', offline: 'This font needs the network' };
async function takeFonts(s: St, files: File[]) {
  const r = await R.addFonts(files), no = r.refused[0], one = r.added[0];
  return { ...(one ? { s: set(s, R.withOwnFont(s.work, one.family)) } : {}), say: no ? `${why[no.why] ?? 'Not added'}: ${no.file}` : r.kept ? `${one.family} is in use` : `${one.family} is here until you close the suite`, always: true };
}
const logoWhy: Record<string, string> = { large: 'The logo is too large', deep: 'The logo is nested too deep' };

export const jobs: Record<string, Job<St>> = {
  shuffle, near,
  fonts: (s, files: File[]) => takeFonts(s, files),
  dropFont: async (s, name: string) => { const ok = await R.removeFont(name); return ok ? { s: { ...s, work: R.ownName(s.work.pick.pairing) === name ? { ...s.work, pick: { ...s.work.pick, pairing: null } } : s.work }, say: `${name} is gone`, always: true } : { say: `The phone did not remove ${name}` }; },
  photo: async (s, { file, slot }: { file: File; slot: number }) => {
    let id; try { id = await R.addPhoto(file); } catch { return { say: 'The suite cannot read that photo' }; }
    const n = R.photosOf(s.work).length, tiles = s.work.style === 'tiles';
    return { s: set(s, tiles && slot >= n ? R.state.addPhotoSlot(s.work, id, last?.sc.modules ?? null) : slot ? R.state.setPhotoAt(s.work, slot, id) : R.state.withPhoto(s.work, id)), always: true };
  },
  logo: async (s, file: File) => { try { const id = await R.addLogo(file); return { s: set(s, R.state.withLogo(s.work, id)), always: true }; } catch (e) { return { say: logoWhy[(e as { why?: string }).why ?? ''] ?? 'It is not a PNG or SVG that rstr can read' }; } },
};
export const takeFont: Job<St> = (s, gift: Extract<Gift, { kind: 'font' }>) => takeFonts(s, gift.files.map(f => new File([f.bytes], f.name)));

// ---- files ----
export const fileName = (s: Spec, f: R.Format, z: R.Size, bleed: boolean, k: R.FileKind) => R.exportName(R.seedCode(s.seeds), f, R.exportDims(f, z, bleed && z === 'print').w, k);
export const sizeFor = (f: R.Format, z: R.Size): R.Size => z === 'print' && f !== 'A' ? '3x' : z;
export async function make({ work, desk: { out } }: { work: Spec; desk: Desk }, tell: (i: number, n: number) => void): Promise<Made[]> {
  const list = out.formats.length ? R.FORMAT_LIST.filter(f => out.formats.includes(f)) : [work.format], made: Made[] = [];
  for (const [i, f] of list.entries()) {
    const s = { ...work, format: f }, z = sizeFor(f, out.size), bleed = out.bleed && z === 'print', { use } = await fontOf(s);
    await pictures(s);
    const m = await R.makeExport(s, use, z, bleed, out.kind, {}, undefined, (a, b) => tell(i + a / b, list.length));
    made.push({ name: fileName(s, f, z, bleed, out.kind), type: m.blob.type, bytes: m.blob });
    tell(i + 1, list.length);
  }
  return made;
}
export async function picture({ work: s }: St): Promise<Extract<Gift, { kind: 'picture' }>> {
  const { use } = await fontOf(s); await pictures(s);
  const m = await R.makeExport(s, use, '1x', false, 'png');
  return { kind: 'picture', from: 'rstr', name: R.seedCode(s.seeds), bytes: m.blob, w: m.w, h: m.h, words: s.text.filter(l => l.on).map(R.state.layerText) };
}
/** The poster of now, or the one of an earlier gift, as its parts. A finish and a copier are layers over all of it: they are not in it. */
export async function pieces({ work: s }: St): Promise<Extract<Gift, { kind: 'parts' }>> {
  const { use } = await fontOf(s); await pictures(s);
  return { ...parts(R.scene(s, undefined, use), s.text.filter(l => l.on).map(R.state.layerText)), from: 'rstr', name: R.seedCode(s.seeds), work: s };
}

// The engine of rstr asks the network for its fonts, and keeps photos and fonts in databases of its own. On the bench of the suite these two
// doors stand before it, so the engine is not changed: a font comes out of the pack, no other host is ever asked, and the databases have a
// name of the suite's, so the ones of the real app are not touched when both stand at one address.
import type { Kit } from '../../contract.ts';

const BASE = 'https://pack.invalid/', PACK = 'packs/rstr.bin', MORE = 'packs/rstr-more.bin';
type Files = Map<string, Uint8Array>;
function unpack(b: Uint8Array): Files {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))) as [string, number][], out: Files = new Map();
  let at = 4 + n; for (const [path, size] of list) { out.set(path, b.subarray(at, at + size)); at += size; }
  return out;
}

export function doors(kit: Kit): string {
  let first: Promise<Files> | null = null, more: Promise<Files> | null = null;
  const find = async (url: string): Promise<Uint8Array | undefined> => {
    let path = url.slice(BASE.length); first ??= kit.file(PACK).then(unpack);
    if (path === 'fonts/gf/manifest.json' && !kit.small) path = 'fonts/gf/all.json';
    const one = (await first).get(path); if (one || kit.small) return one;
    return (await (more ??= kit.file(MORE).then(unpack))).get(path);
  };
  const g = globalThis as unknown as { fetch: typeof fetch; FontFace: typeof FontFace; indexedDB?: IDBFactory }, ask = g.fetch.bind(globalThis), Face = g.FontFace;
  g.fetch = async (what, how) => {
    const url = String(what instanceof Request ? what.url : what);
    if (url.startsWith(BASE)) { const b = await find(url); return b ? new Response(b as Uint8Array<ArrayBuffer>) : new Response(null, { status: 404 }); }
    if (/^https?:/.test(url) && new URL(url).origin !== globalThis.location?.origin) throw new TypeError('The suite asks no other host');
    return ask(what, how);
  };
  // a face that is asked for by its address: it waits for the pack, then it is made of bytes
  g.FontFace = new Proxy(Face, { construct(F, [family, src, d]: [string, string | BufferSource, FontFaceDescriptors?]) {
    const url = typeof src === 'string' && /^url\(([^)]+)\)/.exec(src)?.[1];
    if (!url || !url.startsWith(BASE)) return new F(family, src, d);
    return new Late(F, family, url, d);
  } });
  const set = (globalThis.document?.fonts ?? (globalThis as unknown as { fonts: FontFaceSet }).fonts), add = set.add.bind(set), drop = set.delete.bind(set);
  class Late {
    F: typeof FontFace; family: string; url: string; d?: FontFaceDescriptors; face: FontFace | null = null; in = false;
    constructor(F: typeof FontFace, family: string, url: string, d?: FontFaceDescriptors) { this.F = F; this.family = family; this.url = url; this.d = d; }
    async load() { const b = await find(this.url); if (!b) throw new Error(`not in the pack: ${this.url}`); this.face = await new this.F(this.family, b as Uint8Array<ArrayBuffer>, this.d).load(); if (this.in) add(this.face); return this; }
  }
  set.add = (f: FontFace) => { if (f as unknown instanceof Late) { const l = f as unknown as Late; l.in = true; if (l.face) add(l.face); return set; } return add(f); };
  set.delete = (f: FontFace) => f as unknown instanceof Late ? !!(f as unknown as Late).face && drop((f as unknown as Late).face!) : drop(f);
  const db = g.indexedDB; if (db) { const open = db.open.bind(db); db.open = (name, v) => open(name.startsWith('suite.') ? name : `suite.${name}`, v); }
  return BASE;
}

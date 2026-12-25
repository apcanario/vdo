// The page's side of a bench: it hires the worker and asks one question after the other, the most urgent first. A question that is not asked
// yet can be taken back, so of ten pictures in a row only the last is made.
import type { Kit, Mirror } from '../contract.ts';
import { bench } from './serve.ts';
import type { Answer, Ask, FromBench, ToBench } from './wire.ts';

// this file is loaded in the worker too, where no document is
const here = typeof document !== 'undefined', BASE = here ? new URL('./', document.baseURI).href : '';
/** The build that is one file has the bundle and the packs in the page itself. */
const own = here ? document.getElementById('vdo-code') : null, packs = here ? [...document.querySelectorAll<HTMLElement>('script[data-pack]')] : [];
const bytes = (t: string): ArrayBuffer => { const s = atob(t.trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
const packOf = (app: string) => Object.fromEntries(packs.filter(p => p.dataset.app === app).map(p => [p.dataset.pack!, bytes(p.textContent!)]));
let code: string | null = null;
/** Where the bundle stands: a worker runs the same file. */
export const address = () => own ? code ??= URL.createObjectURL(new Blob([own.textContent!], { type: 'text/javascript' })) : import.meta.url;

interface Wait { ask: Ask; rank: number; key?: string; ok: (a: any) => void; no: (e: Error) => void; tell?: (done: number, of: number) => void }
export class Gone extends Error {}
export class Bench {
  private m: Mirror; private wait: Wait[] = []; private now: (Wait & { id: number }) | null = null; private ids = 0; private worker: Worker | null = null; private here: ReturnType<typeof bench> | null = null;
  /** Where the work is done: 'worker' or 'page'. For the tests. */ get at() { return this.worker ? 'worker' : this.here ? 'page' : ''; }
  /** The finger is on the strip: small pictures wait. */ hold = false;
  /** Nothing is asked and nothing waits. */ get idle() { return !this.now && !this.wait.length; }
  constructor(m: Mirror) { this.m = m; }
  /** rank: 0 first. key: a question with the same key that still waits is taken back. */
  ask<A extends Ask>(ask: A, rank: number, key?: string, tell?: Wait['tell']): Promise<Answer<A>> {
    if (key) this.drop(key);
    return new Promise((ok, no) => { this.wait.push({ ask, rank, key, ok, no, tell }); this.go(); });
  }
  drop(key: string) { this.wait = this.wait.filter(w => { if (w.key !== key && !w.key?.startsWith(key + ' ')) return true; w.no(new Gone()); return false; }); }
  go() {
    if (this.now || !this.wait.length) return;
    const l = this.wait.filter(w => !this.hold || w.rank < 5); if (!l.length) return;
    const next = l.reduce((a, b) => b.rank < a.rank ? b : a); this.wait.splice(this.wait.indexOf(next), 1);
    const one = this.now = { ...next, id: ++this.ids }; this.start();
    if (this.here) { setTimeout(() => this.here!.serve(one.ask, (d, n) => one.tell?.(d, n)).then(a => this.end(one.id, () => one.ok(a)), e => this.end(one.id, () => one.no(e))), 0); return; }
    this.worker!.postMessage({ id: one.id, ask: one.ask } satisfies ToBench);
  }
  private end(id: number, f: () => void) { if (this.now?.id !== id) return; this.now = null; f(); this.go(); }
  private start() {
    if (this.worker || this.here) return;
    if (this.m.work.at === 'bench' && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') try {
      const w = this.worker = new Worker(address(), { type: 'module' });
      w.onmessage = (e: MessageEvent<FromBench>) => { const a = e.data; if ('ready' in a) return; const one = this.now; if (!one || a.id !== one.id) return; if ('done' in a) one.tell?.(a.done, a.of); else if ('wrong' in a) this.end(a.id, () => one.no(new Error(a.wrong))); else this.end(a.id, () => one.ok(a.answer)); };
      // no worker starts here: the page does the work itself
      w.onerror = e => { e.preventDefault(); this.worker = null; w.terminate(); this.inPage(); const one = this.now; if (one) { this.now = null; this.wait.unshift(one); this.go(); } };
      const p = packOf(this.m.id); w.postMessage({ start: this.m.id, base: BASE, packs: p, small: !!own } satisfies ToBench, Object.values(p)); return;
    } catch { this.worker = null; }
    this.inPage();
  }
  private inPage() {
    const p = packOf(this.m.id), ask = fetch.bind(window), kit: Kit = { small: !!own, file: async path => { if (p[path]) return new Uint8Array(p[path]); const r = await ask(BASE + path); if (!r.ok) throw new Error(`${path}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); } };
    this.here = bench(this.m, kit);
  }
}

// The film from a worker. The page says what to draw (a few numbers) and shows what has come; the shader works beside it, so the finger never
// waits for a picture, however slow the phone is. Where a browser has no such worker, `ready` stays false and the page draws itself.
import { Glass } from './glass.ts';
import { Light } from './light.ts';
import type { Frame, Theme } from './types.ts';

interface Ask { glass: string; f: Frame; w: number; h: number }
type Come = { picture: ImageBitmap } | { none: true };
export class Stream {
  private worker: Worker | null = null; private busy = false; private next: Ask | null = null; private now: ImageBitmap | null = null; private failed = false; private asked = 0; /** Pictures that have come. */ count = 0;
  constructor(address: string) {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { this.failed = true; return; }
    try { this.worker = new Worker(address, { type: 'module' }); } catch { this.failed = true; return; }
    this.worker.onmessage = (e: MessageEvent<Come>) => { if ('none' in e.data) { this.end(); return; } this.now?.close(); this.now = e.data.picture; this.busy = false; this.count++; const n = this.next; this.next = null; if (n) this.send(n); }; this.worker.onerror = e => { e.preventDefault(); this.end(); };
  }
  private end() { this.failed = true; this.worker?.terminate(); this.worker = null; this.now?.close(); this.now = null; }
  /** False: the page has to draw. */ get ready() { return !this.failed && !(this.asked && !this.now && performance.now() - this.asked > 4000); }
  private send(a: Ask) { this.busy = true; this.asked ||= performance.now(); this.worker!.postMessage(a); }
  /** Shows the newest picture that is there, and asks for this one. */
  flow(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, w: number, h: number, f: Frame, theme: string) { if (this.now) g.drawImage(this.now, 0, 0, w, h); const a: Ask = { glass: theme, f, w, h }; if (this.busy) this.next = a; else this.send(a); }
}
/** The pipe that a theme needs. */
export const glassFor = (t: Theme): Glass | Light => t.light ? new Light(t) : new Glass(t);
/** The worker's side: `themes` are those that it can draw. */
export function serve(themes: Theme[]) {
  const all = new Map<string, Glass | Light>(); let c: OffscreenCanvas | null = null; addEventListener('message', (e: MessageEvent<Ask>) => {
    const q = e.data; if (!q.glass) return; const say = (m: Come, t: Transferable[] = []) => (postMessage as (m: unknown, t: Transferable[]) => void)(m, t);
    try { let glass = all.get(q.glass); if (!glass) all.set(q.glass, glass = glassFor(themes.find(t => t.id === q.glass)!)); c ??= new OffscreenCanvas(q.w, q.h); if (c.width !== q.w || c.height !== q.h) { c.width = q.w; c.height = q.h; } if (!glass.copy(c.getContext('2d')!, q.w, q.h, q.f)) { say({ none: true }); return; } const picture = c.transferToImageBitmap(); say({ picture }, [picture]); } catch { say({ none: true }); }
  });
}

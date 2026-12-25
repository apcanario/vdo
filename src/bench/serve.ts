// The bench itself: it answers one question of the page with the mirror of its app. It runs in a worker; where a phone has none that can
// draw, in the page.
import type { Kit, Mirror } from '../contract.ts';
import type { Answers, Ask } from './wire.ts';

const canvas = (w: number, h: number) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
export function bench(m: Mirror, kit: Kit) {
  const open = m.work.open?.(kit) ?? Promise.resolve();
  return {
    open,
    async serve(a: Ask, tell: (done: number, of: number) => void): Promise<Answers[keyof Answers]> {
      await open;
      if (a.do === 'draw') {
        const c = canvas(a.w, a.h), g = c.getContext('2d') as OffscreenCanvasRenderingContext2D, n = await m.work.draw({ g, w: a.w, h: a.h, s: a.s, for: a.for, ink: a.ink, t: 0 });
        return { picture: 'transferToImageBitmap' in c ? c.transferToImageBitmap() : c, n };
      }
      if (a.do === 'job') { const job = m.jobs?.[a.name]; if (!job) throw new Error(`${m.id} has no job ${a.name}`); return job(a.s, a.arg, kit); }
      if (a.do === 'take') { const t = m.takes?.[a.gift.kind]; if (!t) throw new Error(`${m.name} takes no ${a.gift.kind}`); return t.job(a.s, a.gift, kit); }
      if (a.do === 'give') { const g = m.gives?.[a.kind]; if (!g) throw new Error(`${m.name} gives no ${a.kind}`); return g(a.s, kit); }
      if (!m.out) throw new Error(`${m.name} makes no file`);
      return m.out.make(a.s, tell);
    },
  };
}

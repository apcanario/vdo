// Escape in a browser: a film of ten seconds with each of the eleven pictures is saved, and it is the film that was seen.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { same, some } from './hand.mjs';

const ALL = ['tide', 'rings', 'light', 'wind', 'ink', 'drift', 'wave', 'aurora', 'mountain', 'river', 'whirl'];
/** Seconds of a film. The check of a pull request makes a short one, for a machine with no graphics chip draws each picture slowly; the full run makes ten. */ const LONG = some(10, 3), WORD = some('ten', 'three'), /** Three seconds are one round of a loop only at the fastest Speed. */ PACE = some({}, { speed: 100 });
test.describe('escape', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  const open = async (browser, scene, desk, work = {}) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', acceptDownloads: true }), page = await c.newPage(), bad = []; page.on('pageerror', e => bad.push(e.message)); await same(page); await page.goto(site.origin); await page.waitForFunction(() => film.on ? film.stats.pictures > 0 : vdo.run.settled, null, { timeout: 60000 });
    await page.evaluate(([scene, desk, work]) => { film.stop(); const set = (id, at) => { const c = vdo.run.control(id); vdo.run.put(s => c.set(s, c.steps(s).findIndex(t => t.id === at), null)); }; set('theme', 'escape'); set('scene', scene); vdo.run.put(s => ({ work: { ...s.work, ...work }, desk: { ...s.desk, ...desk } })); }, [scene, desk, work]);
    return { page, end: async () => { expect(bad).toEqual([]); await c.close(); } };
  };
  for (const [scene, closed] of some(ALL.flatMap(s => [[s, true], [s, false]]), [['wave', true], ['river', false]])) test(`${scene}, ${WORD} seconds, ${closed ? 'a loop' : 'open'}: the saved film is the film that is seen, picture by picture, and no join is seen`, async ({ browser }) => {
    test.setTimeout(120000); const { page, end } = await open(browser, scene, { seconds: LONG, frames: 30, closed, sound: false }, { format: '9:16', ...PACE });
    const r = await page.evaluate(async closed => {
      const s = vdo.run.s, q = await film.reel(s), p = film.plan(s), step = p.beats / q.n * film.parts.rules(s).long, W = 270, H = 480, of = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); }, a = of(), b = of(), px = g => g.getImageData(0, 0, W, H).data, far = (x, y) => { let n = 0; for (let i = 0; i < x.length; i++) n += Math.abs(x[i] - y[i]); return n / x.length; };
      // what is seen: the film of the page, drawn from its own walk in its own steps. What is saved: the picture that the encoder gets. Both small, the second from its full size
      const at = i => { q.paint(i); b.drawImage(q.paint.canvas, 0, 0, W, H); return px(b); }, first = at(0), o = { n: q.n, seconds: q.seconds, w: q.w, h: q.h, worst: 0, steps: [], looked: 0 }; let was = first;
      const big = document.createElement('canvas'); big.width = q.w; big.height = q.h; const g = big.getContext('2d'), roll = film.roll(q.w, q.h, p.start(), { trail: s.work.trail / 100 }, () => ({ bass: 0, high: 0 }));
      for (let i = 0; i < q.n; i++) { const now = i ? at(i) : first; if (i % 12 === 0 || i >= q.n - 4) { roll(g, 0); a.drawImage(big, 0, 0, W, H); const d = far(px(a), now); o.worst = Math.max(o.worst, d); o.looked++; } roll.next(step); if (i) o.steps.push(far(now, was)); was = now; }
      if (closed) { o.join = far(at(q.n - 1), first); o.exact = far(at(q.n), first); } q.end(); return o;
    }, closed);
    const l = [...r.steps].sort((a, b) => a - b); console.log(`${scene}, ${closed ? 'a loop' : 'open'}: ${r.n} pictures, ${r.seconds.toFixed(2)} s; saved and seen differ by ${r.worst.toFixed(3)} of 255 at most in ${r.looked} of them; a step is ${l[l.length >> 1].toFixed(2)}, the largest ${l.at(-1).toFixed(2)}${closed ? `, the join ${r.join.toFixed(2)}` : ''}`);
    expect([r.w, r.h, Math.round(r.seconds), r.n]).toEqual([1080, 1920, LONG, LONG * 30]); expect(r.worst, 'saved and seen').toBeLessThan(.01); expect(l[0], 'it never stands').toBeGreaterThan(0); expect(l.at(-1), 'nothing jumps').toBeLessThan(l[l.length >> 1] * 3); if (closed) { expect(r.exact, 'the picture after the last one is the first').toBeLessThan(.01); expect(r.join, 'the join is a step as any other').toBeLessThan(l.at(-1) * 1.2); } await end();
  });
  for (const scene of some(ALL, ['drift'])) test(`${scene}: the file of ${WORD} seconds plays, and each picture in it is the one that was made @alone`, async ({ browser }) => {
    test.setTimeout(240000); const { page, end } = await open(browser, scene, { seconds: LONG, frames: 30, closed: true, sound: false }, { format: '9:16', ...PACE }); const come = page.waitForEvent('download', { timeout: 200000 }), t0 = Date.now();
    await page.evaluate(async () => { const [f] = await vdo.m.out.make(vdo.run.s, () => {}), a = document.createElement('a'); a.href = URL.createObjectURL(f.bytes); a.download = f.name; a.click(); }); const file = await (await come).path(), took = (Date.now() - t0) / 1000, data = readFileSync(file).toString('base64');
    const r = await page.evaluate(async data => {
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'video/mp4' })); await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error(v.error.message)); }); const W = 270, H = 480, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), px = () => g.getImageData(0, 0, W, H).data, q = await film.reel(vdo.run.s); let worst = 0;
      for (let i = 0; i < q.n; i += 12) { v.currentTime = (i + .5) / 30; await new Promise(k => { v.onseeked = k; }); g.drawImage(v, 0, 0, W, H); const a = px(); q.paint(i); g.drawImage(q.paint.canvas, 0, 0, W, H); const b = px(); let n = 0; for (let k = 0; k < a.length; k++) n += Math.abs(a[k] - b[k]); worst = Math.max(worst, n / a.length); } q.end(); return { worst, long: v.duration, w: v.videoWidth, h: v.videoHeight };
    }, data); console.log(`${scene}: ${WORD} seconds of 1080 x 1920 saved in ${took.toFixed(0)} s, ${(data.length * .75 / 1e6).toFixed(1)} MB; the file differs from what was made by ${r.worst.toFixed(1)} of 255`); expect([r.w, r.h]).toEqual([1080, 1920]); expect(Math.abs(r.long - LONG)).toBeLessThan(.1); expect(r.worst).toBeLessThan(6); await end();
  });
});

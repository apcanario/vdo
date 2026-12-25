// What is drawn on the strip can be read: no figure or word of it touches the next one, at any value of any option, at rest and on the way.
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { hand, same, some } from './hand.mjs';

test.describe('the strip', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  for (const [width, height] of some([[360, 740], [390, 844], [412, 915], [1180, 820]], [[360, 740], [1180, 820]])) for (const mode of some(['simple', 'advanced'], [width < 900 ? 'simple' : 'advanced'])) test(`${width}, ${mode}: no label touches its neighbour, at each value of every option of every theme`, async ({ browser }) => {
    test.setTimeout(60000); const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await c.newPage(); await same(page); await page.goto(site.origin); await page.waitForFunction(() => vdo.run.settled); await hand(page);
    const r = await page.evaluate(mode => {
      film.stop(); vdo.f.setMode(mode); const bad = [], seen = new Set(); let values = 0, labels = 0, close = 1e9, where = ''; const themes = vdo.run.control('theme').steps(vdo.run.s).map(t => t.id);
      for (const theme of themes) {
        const c = vdo.run.control('theme'); vdo.run.put(s => { const n = c.set(s, c.steps(s).findIndex(t => t.id === theme), null); return { ...n, work: { ...n.work, source: 'beat', effect: 'grain', over: { ...n.work.over, grain: 50 } } }; }); vdo.f.refresh(); const s = vdo.f.strip; s.size(); s.paint(); if (!s.W) continue;
        // each label is one call of `text`; what it draws is measured where it is drawn
        let list = null, now = null; const text = s.text.bind(s), g = s.g, fill = g.fillText.bind(g); g.fillText = (t, x, y) => { if (now) { const m = g.measureText(t); now.push([x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent]); } fill(t, x, y); };
        s.text = (t, ...a) => { now = []; text(t, ...a); const b = now; now = null; if (b.length) list?.push({ t, a: Math.min(...b.map(q => q[0])), b: Math.min(...b.map(q => q[1])), c: Math.max(...b.map(q => q[2])), d: Math.max(...b.map(q => q[3])) }); };
        for (const w of s.words) { if (w.pad) continue; seen.add(w.k); const { lo, hi } = w.range?.() ?? { lo: w.min, hi: w.max }; for (let q = lo * 4; q <= hi * 4; q++) { const v = q / 4; if (!w.step && q % 4 === 1) continue; list = []; const had = [w.p, w.now]; w.p = v; w.now = Math.round(v); g.save(); s.ruler(w, 0); g.restore(); [w.p, w.now] = had; values++; labels += list.length;
          for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const A = list[i], B = list[j], gap = Math.max(B.a - A.c, A.a - B.c, B.b - A.d, A.b - B.d); if (gap < close) { close = gap; where = `${w.k} at ${v}: "${A.t}" and "${B.t}"`; } if (gap < 4 && bad.length < 40) bad.push(`${theme}, ${w.k} at ${v}: "${A.t}" and "${B.t}" are ${gap.toFixed(0)} px apart`); } } }
        list = null; g.fillText = fill; s.text = text;
      }
      return { bad, values, labels, close, where, seen: [...seen] }; }, mode);
    console.log(`the strip at ${width}, ${mode}: ${r.values} places of ${r.seen.length} options, ${r.labels} labels, the nearest two ${r.close.toFixed(1)} px apart (${r.where})`); expect(r.seen.length, 'it has looked').toBeGreaterThan(9); expect(r.bad).toEqual([]); await c.close();
  });
});

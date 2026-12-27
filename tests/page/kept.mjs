// A film that was kept with a recorded bar of Loop: it repeats in Watch, after a new start and in the exported film; a film with none is what it was; the light stays within its limit.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { hand, same, some } from './hand.mjs';

const THEMES = ['swiss', 'phosphor', 'brutalist', 'liquid'];
test.describe('Loop, kept', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  /** `at`: a film stands at this moment with this bar, a loop of 3 s. `shots`: pictures of the reel, small. `flashes`: how many in a second at most, over the pictures that `each` draws. */
  const open = async (browser, theme, more = {}) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', acceptDownloads: true, ...more }), page = await c.newPage(), bad = []; page.setDefaultTimeout(15000); page.on('pageerror', e => bad.push(e.message)); await same(page); await page.goto(site.origin); await page.waitForFunction(() => film.on ? film.stats.pictures > 0 : vdo.run.settled);
    await page.evaluate(theme => {
      const k = vdo.run.control('theme'); vdo.run.put(s => k.set(s, k.steps(s).findIndex(t => t.id === theme), null));
      /** A drag from beat 1 to beat 3. */ globalThis.DRAG = { at: .5, moves: [[0], [1, -.7, .3, 0, 3], [2, .1, -.4, 1, 0], [2.95, .7, .4, 1.95, 0], [3]] };
      /** Taps as fast as they go, at far places, and two fingers that go in and out. */ globalThis.WILD = { at: .5, moves: [...Array.from({ length: 24 }, (_, i) => [[i / 8, i % 2 ? .9 : -.9, i % 4 < 2 ? .9 : -.9, 0, 3], [i / 8 + .06]]).flat(), ...Array.from({ length: 9 }, (_, i) => [3 + i / 9, .1, .1, i / 9, i ? 0 : 3, 0, 0, i % 2 ? .8 : -.8, i % 2 ? 2.5 : .5])] };
      globalThis.stand = (bar, w = {}, d = {}) => { film.stop(); vdo.run.put(s => { const { bar: _, ...work } = s.work; return { work: { ...work, evolve: 0, speed: 100, format: '1:1', call: work.call + 1, from: { row: [{ kind: 'loop', visit: { scene: 0, inks: [0, 1, 2], v: [.1, .62, .3, .8] }, beats: 8 }], at: 2, step: 0, round: 0, t: 20, time: 5 }, ...w, ...(bar ? { bar } : {}) }, desk: { ...s.desk, seconds: 3, frames: 15, closed: true, ...d } }; }); };
      const lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
      globalThis.meter = fps => { const cv = document.createElement('canvas'), w = cv.width = 60, h = cv.height = 60, g = cv.getContext('2d', { willReadFrequently: true }), areas = [0, 1, 2, 3, 4].map(() => ({ last: null, dir: 0, turns: [] })); g.imageSmoothingEnabled = false; let top = 0; return (c, i) => { g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, sum = [0, 0, 0, 0, 0], m = [0, 0, 0, 0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, v = .2126 * lin[d[o]] + .7152 * lin[d[o + 1]] + .0722 * lin[d[o + 2]], q = 1 + +(x >= w / 2) + 2 * +(y >= h / 2); sum[0] += v; m[0]++; sum[q] += v; m[q]++; }
        areas.forEach((a, k) => { const v = sum[k] / m[k]; a.last ??= v; const s = v - a.last; if (Math.abs(s) >= .1) { const dir = Math.sign(s); if (dir !== a.dir) { a.dir = dir; a.turns.push(i / fps); } a.last = v; } else if (Math.sign(s) === a.dir) a.last = v; while (a.turns.length && a.turns[0] < i / fps - 1) a.turns.shift(); top = Math.max(top, a.turns.length / 2); }); return top; }; };
      globalThis.px = (c, w = 180) => { const s = document.createElement('canvas'); s.width = s.height = w; const g = s.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, w, w); return g.getImageData(0, 0, w, w).data; };
      /** The share of the points that are another one. */ globalThis.other = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) n++; return n / (a.length / 4); };
    }, theme);
    return { page, h: await hand(page), end: async () => { expect(bad).toEqual([]); await c.close(); } };
  };

  test('recorded in Play with a real finger, kept in Watch, opened after a new start: the same picture with the hand in it, and it repeats', async ({ browser }) => {
    test.setTimeout(90000); const { page, h, end } = await open(browser, 'swiss'); await page.locator('#app .play-door').tap(); await page.waitForFunction(() => play.film.stats.shown > 1); await page.evaluate(() => { play.idle = () => false; }); await page.locator('.play-loop').tap(); await page.waitForFunction(() => play.film.loop.state === 'records'); await h.t('touchStart', 100, 300); for (let i = 1; i <= 12; i++) { await h.t('touchMove', 100 + i * 15, 300 - i * 6); await h.wait(60); } await h.t('touchEnd'); await page.waitForFunction(() => play.film.loop.state === 'repeats');
    await page.locator('.play-sign').tap(); await page.locator('.play-more').getByRole('button', { name: 'Watch' }).tap(); await expect(page.locator('.play')).toHaveCount(0);
    // Watch: the finger comes in each bar
    const live = () => page.evaluate(() => { const b = film.repeat(vdo.run.s), l = film.handOf(b, 390, 560, 1); return !!l.touch && l.fingers.on; }); for (let i = 0; i < 2; i++) { await expect.poll(live, 'a finger is there').toBe(true); await expect.poll(live, 'and has let go').toBe(false); } await expect.poll(live).toBe(true);
    await page.getByRole('button', { name: /^Keep/ }).tap(); await expect(page.locator('.toast')).toHaveText('Kept'); const kept = await page.evaluate(() => vdo.run.kept.at(-1)); expect(kept.bar.moves.length).toBeGreaterThan(3); expect(JSON.stringify(kept.bar).length).toBeLessThan(8000);
    await page.evaluate(() => { const c = vdo.run.control('scene'); vdo.run.put(s => { const { bar: _, ...work } = c.set(s, 3, null).work; return { ...s, work }; }); }); expect(await page.evaluate(() => film.repeat(vdo.run.s))).toBe(null); await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => film.stats.pictures > 0, null, { timeout: 30000 });
    const r = await page.evaluate(() => { film.stop(); vdo.run.openKept(vdo.run.kept.length - 1); const s = vdo.run.s, b = film.repeat(s); return { at: b.beat, touch: !!film.handOf(b, 390, 560, 1).touch, bar: s.work.bar }; }); expect(r.bar).toEqual(kept.bar); expect(r.at).toBe(kept.bar.at); expect(r.touch).toBe(true);
    await page.evaluate(() => film.play(vdo.run.s)); await page.waitForFunction(at => film.repeat(vdo.run.s).beat > at + 5, r.at, { timeout: 30000 }); await end();
  });

  for (const theme of some(THEMES, ['swiss', 'liquid'])) test(`${theme}: the exported film has the hand in each bar, and its end is its beginning @alone`, async ({ browser }) => {
    test.setTimeout(120000); const { page, end } = await open(browser, theme); const r = await page.evaluate(async () => {
      // 3 s at 160: two bars of 22.5 pictures. The bar stands at .5, so the finger is there from picture 3 to picture 14, and again from 26 on
      const take = async bar => { stand(bar); const q = await film.reel(vdo.run.s), o = []; for (const i of [0, 2, 8, 31, q.n]) { q.paint(i); o.push(px(q.paint.canvas)); } const n = q.n; q.end(); return { o, n }; }, w = await take(DRAG), p = await take(null), again = await take(DRAG);
      let on = 0; for (let i = 0; i < w.o[0].length; i++) on = Math.max(on, Math.abs(w.o[0][i] - w.o[4][i])); return { n: w.n, with: w.o.map((q, i) => other(q, p.o[i])), on, again: Math.max(...w.o.map((q, i) => other(q, again.o[i]))) }; });
    console.log(`${theme}, a recorded bar in the film: another picture at ${r.with.map(v => `${(v * 100).toFixed(1)} %`).join(', ')} of its points`); expect(r.n).toBe(45); expect(r.with[2], 'the finger, first bar').toBeGreaterThan(.02); expect(r.with[3], 'the finger, second bar').toBeGreaterThan(.02); expect(r.on, 'of 255: the picture after the last is the first').toBeLessThanOrEqual(2); expect(r.again, 'the same film twice').toBe(0); await end();
  });

  // three tests, each with its own time: as one they did not come to their end on the slower machines of GitHub (backlog/30)
  for (const theme of some(THEMES, ['swiss'])) for (const [name, closed] of [['loop', true], ['open', false]]) test(`${theme}, flashes: a wild bar makes at most two in a second in the exported film, ${closed ? 'a loop, over its join too' : 'an open one'} @alone`, async ({ browser }) => {
    test.setTimeout(150000); const { page, end } = await open(browser, theme); const r = await page.evaluate(async ([name, closed]) => {
      const o = {}, w = { palette: 'black', density: 80, size: 90 }; stand(WILD, w, { frames: 30, closed }); const q = await film.reel(vdo.run.s), m = meter(30); for (let i = 0; i < q.n * (closed ? 2 : 1); i++) { if (closed && i % q.n === 0 && i) { /* the player begins again: the same pictures once more */ for (const [k, c] of o.first.entries()) o[name] = m(c, i + k); break; } q.paint(i); o[name] = m(q.paint.canvas, i); if (closed && i < 36) { const c = document.createElement('canvas'); c.width = c.height = 60; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(q.paint.canvas, 0, 0, 60, 60); (o.first ??= []).push(c); } if (i % 4 === 0) await new Promise(r => setTimeout(r)); } q.end(); return o[name]; }, [name, closed]);
    console.log(`${theme}, a wild bar: at most ${r} flashes in a second in ${closed ? 'a loop' : 'an open film'}`); expect(r).toBeLessThanOrEqual(2); await end();
  });
  // Brutalist in the short run too: it is the one that goes red when the picture before is not counted
  for (const theme of some(THEMES, ['swiss', 'brutalist'])) test(`${theme}, flashes: a wild bar makes at most two in a second in Watch, from the first moment in the place of another film @alone`, async ({ browser }) => {
    test.setTimeout(150000); const { page, end } = await open(browser, theme);
    // Watch, as it is seen: each picture that stands on the stage, in the time of a person. The first one that counts is the one of the film before, which stands, or plays on until the new one comes
    for (const plays of [false, true]) {
      const seen = await page.evaluate(async plays => { const w = { palette: 'black', density: 80, size: 90 }; stand(null, { palette: 'black', density: 20, size: 30 }); if (plays) film.play(vdo.run.s); await new Promise(r => setTimeout(r, 1500)); const from = performance.now(), m = meter(1000); let top = m(vdo.run.stage, 0), n = 0; const stop = film.stop; if (plays) film.stop = () => {}; stand(WILD, w); film.stop = stop; film.play(vdo.run.s); while (performance.now() - from < 6000) { await new Promise(r => requestAnimationFrame(r)); top = m(vdo.run.stage, performance.now() - from); n++; } return { top, n, bar: film.repeat(vdo.run.s).beat }; }, plays);
      console.log(`${theme}, a wild bar: at most ${seen.top} flashes in a second in Watch (${seen.n} pictures), where another film ${plays ? 'played' : 'stood'}`); expect(seen.bar).toBeGreaterThan(4); expect(seen.top).toBeLessThanOrEqual(2);
    }
    // without the limit the same bar makes more. This comes last: it draws on a canvas of its own, and the film would take that one for the screen
    const raw = await page.evaluate(() => { stand(WILD, { palette: 'black', density: 80, size: 90 }); const s = vdo.run.s, b = film.repeat(s), m = meter(30), c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d'); let top = 0; for (let i = 0; i < 90; i++) { film.draw({ g, w: 120, h: 120, s, for: 'work' }); top = m(c, i); film.now; b.go(1 / 30 / .375); } return top; });
    console.log(`${theme}, a wild bar: ${raw} without the limit`); await end();
  });

  test('the file: a film with a bar goes into it, and a player opens it @alone', async ({ browser }) => {
    test.setTimeout(120000); const { page, end } = await open(browser, 'swiss'); await page.evaluate(() => stand(DRAG, { source: 'beat' })); await page.locator('.sf-out').tap(); const come = page.waitForEvent('download', { timeout: 90000 }); await page.locator('.sf-acts .main').tap(); const data = readFileSync(await (await come).path()).toString('base64');
    const v = await page.evaluate(async data => { const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'video/mp4' })); await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error(v.error.message)); }); const shot = async i => { v.currentTime = (i + .5) / 15; await new Promise(r => { v.onseeked = r; }); return px(v); }, a = await shot(8), b = await shot(31); stand(null); const q = await film.reel(vdo.run.s), plain = i => { q.paint(i); return px(q.paint.canvas); }, o = { long: v.duration, w: v.videoWidth, first: other(a, plain(8)), second: other(b, plain(31)) }; q.end(); return o; }, data);
    expect(v.w).toBe(1080); expect(Math.abs(v.long - 3)).toBeLessThan(.05); console.log(`the file: ${(v.first * 100).toFixed(1)} % and ${(v.second * 100).toFixed(1)} % of the points are the hand's`); expect(v.first).toBeGreaterThan(.02); expect(v.second).toBeGreaterThan(.02); await end();
  });
  for (const theme of some(THEMES, ['phosphor'])) test(`${theme} with a bar at 390: the page works less than 8 ms for a picture @alone`, async ({ browser }) => {
    test.setTimeout(60000); const { page, end } = await open(browser, theme); const r = await page.evaluate(async () => { stand(WILD, { format: 'screen' }); film.play(vdo.run.s); await new Promise(r => setTimeout(r, 3000)); const l = [], of = film.draw.bind(film); film.draw = d => { const t = performance.now(), n = of(d); l.push(performance.now() - t); return n; }; await new Promise(r => setTimeout(r, 4000)); film.draw = of; l.sort((a, b) => a - b); return { n: l.length, mid: l[l.length >> 1], high: l[Math.floor(l.length * .95)] }; });
    console.log(`${theme}, a bar in Watch: ${r.mid.toFixed(1)} ms in the middle, ${r.high.toFixed(1)} ms at 95 %, ${r.n} pictures`); expect(r.n).toBeGreaterThan(20); expect(r.mid).toBeLessThan(8); await end();
  });
});

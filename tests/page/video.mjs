// The video app: a poster of rstr moves with the sound of another app, and goes out as a film.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { hand, same } from './hand.mjs';

test.describe('video', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  const open = async (browser, [width, height] = [390, 844], more = {}) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', acceptDownloads: true, ...more }), page = await c.newPage(), bad = []; page.setDefaultTimeout(9000); page.on('pageerror', e => bad.push(e.message)); await same(page); await page.goto(site.origin); await page.waitForFunction(() => suite.run.settled);
    const h = await hand(page), here = () => page.waitForFunction(() => suite.run.m.id === 'video' && suite.run.n?.ready); await page.evaluate(() => { suite.go('video'); suite.run.put(s => ({ ...s, work: { ...s.work, source: 'rdr' } })); suite.run.undo.length = 0; }); await here(); return { page, h, here, main: page.locator('.sf-acts .main'), end: async () => { expect(bad).toEqual([]); await c.close(); } };
  };
  /** The picture as a few numbers. */
  const look = page => page.evaluate(() => { const c = suite.run.stage, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4 * 211) h = Math.imul(h ^ d[i] ^ d[i + 1] << 8 ^ d[i + 2] << 16, 16777619); return h; });

  test('it opens with the poster of rstr; Play starts the film and the sound; the sound plays on only while it is heard', async ({ browser }) => {
    const { page, h, here, main, end } = await open(browser); expect(await page.evaluate(() => JSON.stringify(suite.run.s.work.poster) === JSON.stringify(suite.runs.get('rstr').s.work)), 'the present poster').toBe(true);
    await expect(main).toHaveText('Play'); const still = await look(page); await main.tap(); await expect(main).toHaveText('Stop'); await page.waitForFunction(() => film.stats.hears && film.stats.known && film.stats.ears.all > .1); await h.wait(700); const a = await look(page); await h.wait(900); expect(a).not.toBe(still); expect(await look(page), 'it moves').not.toBe(a);
    const loud = id => page.evaluate(id => suite.runs.get(id)?.m.sound.playing() ?? false, id); expect(await loud('rdr')).toBe(true);
    // to rdr and back: the sound does not stop, and the film goes on with it
    await page.evaluate(() => suite.go('rdr')); await h.wait(300); expect(await loud('rdr'), 'rdr in front').toBe(true); await page.evaluate(() => suite.go('video')); await here(); expect(await loud('rdr')).toBe(true); await expect(main).toHaveText('Stop');
    await page.evaluate(() => suite.go('fnt')); await h.wait(300); expect(await loud('rdr'), 'nobody hears it').toBe(false); await page.evaluate(() => suite.go('video')); await here(); await expect(main).toHaveText('Play'); await main.tap(); expect(await loud('rdr')).toBe(true);
    // another sound: the old one stops, the new one starts when the strip rests
    for (const id of ['grv', 'esc']) { await page.evaluate(id => suite.run.put(s => ({ ...s, work: { ...s.work, source: id } })), id); await expect.poll(() => loud(id)).toBe(true); await page.waitForFunction(() => film.stats.hears && film.stats.ears.all > .05); } expect(await loud('rdr')).toBe(false); expect(await loud('grv')).toBe(false);
    await main.tap(); expect(await loud('esc')).toBe(false); await expect(main).toHaveText('Play'); await end();
  });

  test('a new poster in rstr comes in, Undo brings the old one back; Kept shows posters of other films', async ({ browser }) => {
    const { page, h, here, end } = await open(browser), poster = () => page.evaluate(() => JSON.stringify(suite.run.s.work.poster)), was = await poster(); await page.getByRole('button', { name: 'Keep' }).tap();
    await page.evaluate(() => suite.go('rstr')); await page.waitForFunction(() => suite.run.settled); await page.locator('.sf-acts .main').tap(); await page.waitForFunction(() => suite.run.undo.length && suite.run.settled); await page.evaluate(() => suite.go('video')); await expect.poll(poster).not.toBe(was); await here();
    await page.getByRole('button', { name: 'Undo' }).tap(); expect(await poster()).toBe(was); await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.views button', { hasText: 'Kept' }).tap(); await page.waitForFunction(() => document.querySelector('.kept canvas')?.dataset.on); expect(await page.evaluate(() => { const c = document.querySelector('.kept canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 404) s.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return s.size; })).toBeGreaterThan(1);
    // stored, and there again
    await h.wait(500); await page.reload(); await here(); expect(await poster()).toBe(was); await end();
  });

  test('the export: a film with its sound that a player opens, in the size of the poster; it can be stopped', async ({ browser }) => {
    test.setTimeout(60000); const { page, main, end } = await open(browser); await page.evaluate(() => suite.run.put(s => ({ ...s, work: { ...s.work, seconds: 4 } }))); await main.tap(); await page.waitForFunction(() => film.stats.hears); const out = page.locator('.sf-out');
    await out.tap(); await main.tap(); await expect(out).toHaveText('Cancel'); await expect(page.locator('.toast')).toHaveText(/Making \d+ %, \d+ s to go/); await out.tap(); await expect(page.locator('.toast')).toHaveText('Stopped: no file was made'); await expect(out).toHaveText('Export');
    await out.tap(); const come = page.waitForEvent('download', { timeout: 40000 }); await main.tap(); const file = await (await come).path(), data = readFileSync(file).toString('base64'), size = await page.evaluate(() => suite.run.m.work.shape(suite.run.s));
    const got = await page.evaluate(async data => { const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'video/mp4' })), v = document.createElement('video'); v.muted = true; v.src = u; await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error(v.error.message)); }); const s = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await (await fetch(u)).arrayBuffer()); let top = 0; for (const x of s.getChannelData(0)) top = Math.max(top, Math.abs(x)); v.currentTime = v.duration - .05; await new Promise(r => { v.onseeked = r; }); return { w: v.videoWidth, h: v.videoHeight, long: v.duration, sound: s.duration, top }; }, data);
    expect([got.w, got.h]).toEqual(size.map(n => Math.floor(n / 2) * 2)); expect(got.long).toBeGreaterThan(3.5); expect(got.long).toBeLessThan(9); expect(Math.abs(got.sound - got.long)).toBeLessThan(.25); expect(got.top).toBeGreaterThan(.02); await end();
  });

  test('less motion: a still picture, and the film only on Play', async ({ browser }) => {
    const { page, h, main, end } = await open(browser, [390, 844], { reducedMotion: 'reduce' }), a = await look(page); await h.choose('amount'); await h.swipe(120); await h.still(); await h.wait(500); expect(await look(page)).toBe(a); await main.tap(); await page.waitForFunction(() => film.stats.hears); await h.wait(1500); expect(await look(page)).not.toBe(a); await end();
  });

  for (const size of [[360, 640], [390, 844], [1024, 768], [1180, 820]]) test(`${size.join(' x ')}: every button is 44 px and on the screen, the film has its room, in all panels`, async ({ browser }) => {
    const { page, end } = await open(browser, size), bad = [], look = async where => { bad.push(...(await page.evaluate(() => { const c = suite.run.stage.getBoundingClientRect(), o = [...document.querySelectorAll('#app button, #app input')].filter(e => !e.closest('.strip-words') && e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.sf-body')).map(e => [e.textContent || e.type, e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5 || r.left < -1 || r.right > innerWidth + 1).map(([n, r]) => `${n} ${Math.round(r.width)} x ${Math.round(r.height)}`); if (c.height < 90) o.push(`the film is ${Math.round(c.height)} high`); return o; })).map(t => `${where}: ${t}`)); };
    await look('simple'); await page.locator('.sf-out').tap(); await look('export'); await page.getByRole('button', { name: 'Back' }).tap(); await page.getByRole('radio', { name: 'Advanced' }).tap();
    for (const [s, tabs] of await page.evaluate(() => suite.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await page.evaluate(([s, t]) => suite.f.open(s, t), [s, t]); await page.waitForTimeout(60); await look(`${s}, ${t}`); const low = await page.evaluate(() => [...document.querySelectorAll('.sf-body button, .sf-body input')].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent || e.type, e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5 || r.right > innerWidth + 1).map(([n]) => n)); bad.push(...low.map(n => `${s}, ${t}: ${n}`)); }
    expect(bad).toEqual([]); await end();
  });

  for (const size of [[390, 844], [1180, 820]]) test(`${size[0]}: the finger comes first while the film and its sound run; keys play it too`, async ({ browser }) => {
    const { page, h, main, end } = await open(browser, size); await page.locator('.stage canvas').focus(); await page.keyboard.press('Enter'); await expect(main).toHaveText('Stop'); await page.waitForFunction(() => film.stats.hears); await h.choose('amount');
    await page.evaluate(() => { const l = globalThis.frames = []; let was = performance.now(); const go = t => { l.push(t - was); was = t; requestAnimationFrame(go); }; requestAnimationFrame(go); const d = suite.run.m.work.draw, k = globalThis.cost = []; suite.run.m.work.draw = q => { const t = performance.now(), r = d(q); k.push(performance.now() - t); return r; }; });
    for (let i = 0; i < 4; i++) { await h.swipe(i % 2 ? -160 : 160); await h.still(); } const r = await page.evaluate(() => { const at = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)]; return { n: frames.length, frame: at(frames, .5), late: at(frames, .95), draw: at(cost, .5), slow: at(cost, .95) }; });
    console.log(`video at ${size[0]}: a frame ${r.frame.toFixed(1)} ms, 95 % under ${r.late.toFixed(1)}; the drawing ${r.draw.toFixed(1)} ms, 95 % under ${r.slow.toFixed(1)}`); expect(r.slow, 'the drawing').toBeLessThan(8); expect(r.frame).toBeLessThan(18); await end();
  });
});

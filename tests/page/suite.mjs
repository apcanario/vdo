// The suite as one app: what holds in every app, and what goes from one to another. A new mirror is in these tests by its line in the list.
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { hand, same } from './hand.mjs';

const SIZES = { small: [360, 640], phone: [390, 844], flat: [844, 390], side: [1024, 768], wide: [1180, 820] };
test.describe('one app', () => { test.describe.configure({ mode: 'parallel' });
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site.close());
  const open = async (browser, [width, height] = SIZES.phone, first = () => {}) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block' }), page = await c.newPage(), bad = []; page.setDefaultTimeout(8000); page.on('pageerror', e => bad.push(e.message)); page.on('request', r => { if (!r.url().startsWith(site.origin) && !r.url().startsWith('blob:')) bad.push(`asks ${r.url()}`); });
    await same(page); await page.addInitScript(first); await page.goto(site.origin); await page.waitForFunction(() => suite.run.settled); const h = await hand(page);
    return { page, h, c, go: async id => { await page.evaluate(id => suite.go(id), id); await page.waitForFunction(() => suite.run.settled); }, end: async () => { expect(bad).toEqual([]); await c.close(); } };
  };
  /** Every app that is there: by a tap on it in the menu of Advanced. */
  const apps = page => page.evaluate(() => { suite.f.setMode('advanced'); suite.leadEl.click(); const l = [...document.querySelectorAll('.apps button')].filter(b => !/Later/.test(b.textContent)).map(b => b.querySelector('canvas').dataset.sign); suite.shut(); suite.f.setMode('simple'); return l; });

  test('a font from fnt stays in the poster through Shuffle, until the person takes another one; then Shuffle never puts it back', async ({ browser }) => {
    const { page, h, go, end } = await open(browser), main = page.locator('.sf-acts .main'), type = () => page.evaluate(() => suite.run.s.work.pick.pairing), shuffle = async () => { const n = await page.evaluate(() => JSON.stringify(suite.run.s.work.seeds)); await main.tap(); await page.waitForFunction(n => JSON.stringify(suite.run.s.work.seeds) !== n, n); };
    await go('fnt'); await page.evaluate(() => suite.setExtra('export')); await page.locator('.strip-ruler').focus(); await page.keyboard.press('End'); await h.still(); await page.getByRole('button', { name: 'Use in rstr' }).tap(); await page.waitForFunction(() => suite.m.id === 'rstr' && suite.run.s.work.pick.pairing === 'own:My letters' && suite.run.settled);
    for (let i = 0; i < 8; i++) { await shuffle(); expect(await type()).toBe('own:My letters'); } await h.drawn(); expect((await h.word()).said).toContain('My letters');
    await h.choose('mood'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('ArrowRight'); await h.drawn(); expect(await type(), 'a new mood').toBe('own:My letters');
    await h.choose('pairing'); await page.locator('.strip-ruler').focus(); const v = (await h.word()).v; await page.keyboard.press(v ? 'ArrowLeft' : 'ArrowRight'); await h.drawn(); expect(await type()).not.toBe('own:My letters'); for (let i = 0; i < 12; i++) { await shuffle(); expect(await type()).toBeNull(); } await end();
  });

  test('in every app: a kept one that was changed comes back by a tap on its own number', async ({ browser }) => {
    const { page, h, go, end } = await open(browser), work = () => page.evaluate(() => JSON.stringify(suite.run.s.work)), tap = async () => { const r = await page.locator('.strip-ruler').boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
    for (const id of await apps(page)) {
      await go(id); if (!await page.evaluate(() => !!suite.m.keep)) continue; const was = await work(); await page.locator('.sf-acts [data-name=keep]').tap(); await h.choose('suite:kept');
      // another work, while the number stays: as after Shuffle
      await page.evaluate(() => { const r = suite.run; for (const c of suite.m.strip(r.s, false).map(k => r.control(k))) { if (c.kind !== 'range' && c.kind !== 'steps') continue; const s = c.set(r.s, c.get(r.s, r.n) ? 0 : 1, r.n); if (JSON.stringify(s.work) !== JSON.stringify(r.s.work)) return r.put(() => s); } }); await page.waitForFunction(() => suite.run.settled); expect(await work(), id).not.toBe(was);
      await tap(); await h.still(); expect(await work(), id).toBe(was); await expect(page.locator('.toast')).toHaveText('Kept one opened. Undo goes back'); await tap(); await h.still(); expect(await work(), `${id}: a second tap changes nothing`).toBe(was);
    } await end();
  });

  for (const [name, size] of Object.entries(SIZES)) test(`${name}: the work has its room in Advanced, and a panel beside it is never an empty hole`, async ({ browser }) => {
    const { page, go, end } = await open(browser, size), bad = [], side = size[0] > size[1];
    for (const id of await apps(page)) {
      await go(id); await page.evaluate(() => suite.f.setMode('advanced')); const all = await page.evaluate(() => suite.m.sections.map(s => [s.name, s.tabs.filter(t => t.when?.(suite.run.s) ?? true).map(t => t.name)]));
      for (const [s, tabs] of all) for (const t of tabs) {
        await page.evaluate(([s, t]) => suite.f.open(s, t), [s, t]); const q = await page.evaluate(() => ({ stage: document.querySelector('.stage').clientHeight / innerHeight, rows: document.querySelectorAll('.sf-panel .ctl').length, close: !!document.querySelector('.sf-close'), high: document.querySelector('.sf-head')?.offsetHeight ?? 0, tabs: document.querySelectorAll('.sf-tabs button').length, heads: [...document.querySelectorAll('.sf-body [data-tab]')].map(h => h.dataset.tab), wide: document.querySelector('.sf-body').scrollWidth - document.querySelector('.sf-body').clientWidth }));
        if (q.stage < .36) bad.push(`${id} ${s}, ${t}: the work has ${Math.round(q.stage * 100)} % of the height`); if (!q.rows) bad.push(`${id} ${s}, ${t}: nothing in the panel`); if (q.wide > 0) bad.push(`${id} ${s}, ${t}: ${q.wide} px too wide`); if (q.close === side) bad.push(`${id} ${s}: Close`); if (!side && q.high > 60) bad.push(`${id} ${s}: two rows of groups`);
        if (size[1] >= 700 && side && tabs.length > 1 && (q.tabs || q.heads.join() !== tabs.join())) bad.push(`${id} ${s}: the groups do not stand under each other`);
      }
      if (side) { await page.keyboard.press('Escape'); if (!await page.locator('.sf-panel').count()) bad.push(`${id}: a hole after Escape`); }
    } expect(bad).toEqual([]); await end();
  });

  test('one sound at a time: another app stops the one before it, soon and without a click, and only what was started sounds', { tag: '@alone' }, async ({ browser }) => {
    // an ear on every audio context that the page opens
    const { page, go, end } = await open(browser, SIZES.phone, () => { globalThis.ears = []; const A = AudioContext, on = AudioNode.prototype.connect; globalThis.AudioContext = class extends A { constructor(o) { super(o); const e = this.createAnalyser(); e.fftSize = 2048; ears.push({ ctx: this, e }); on.call(e, super.destination); this.ear = e; } }; AudioNode.prototype.connect = function (to, ...r) { const e = this.context.ear; return on.call(this, e && to === this.context.destination && this !== e ? e : to, ...r); };
      globalThis.level = i => { const { ctx, e } = ears[i], d = new Float32Array(e.fftSize); if (ctx.state !== 'running') return 0; e.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); }; });
    const main = page.locator('.sf-acts .main'), loud = () => page.evaluate(() => ears.map((_, i) => level(i))), sounds = (await apps(page)).filter(id => ['rdr', 'esc', 'grv'].includes(id)); expect(sounds.length).toBeGreaterThan(1);
    for (const [k, id] of [...sounds, sounds[0]].entries()) {
      const n = await page.evaluate(() => ears.length); await go(id); await expect(main, `${id} is silent until Play`).toHaveText('Play'); await main.tap(); await expect(main).toHaveText('Stop'); await expect.poll(async () => Math.max(...await loud()), { message: `${id} sounds`, timeout: 6000 }).toBeGreaterThan(.004); if (!k) expect(n).toBe(0);
      const steps = await page.evaluate(async next => { suite.go(next); const jumps = [], t = performance.now(); while (performance.now() - t < 500) { for (const { ctx, e } of ears) if (ctx.state === 'running') { const d = new Float32Array(e.fftSize); e.getFloatTimeDomainData(d); for (let i = 1; i < d.length; i++) jumps.push(Math.abs(d[i] - d[i - 1])); } await new Promise(r => setTimeout(r, 30)); } return jumps.reduce((a, b) => Math.max(a, b), 0); }, k % 2 ? 'rstr' : 'fnt'); expect(steps, `${id}: no click`).toBeLessThan(.2);
      await expect.poll(async () => Math.max(...await loud()), { message: `${id} is silent`, timeout: 3000 }).toBeLessThan(.0005); await expect(page.locator('.toast'), 'and it is said').toHaveText(`${id} has stopped`); expect(await page.evaluate(() => suite.runs.get(suite.m.id) && [...suite.runs.values()].filter(r => r.m.sound?.playing()).length)).toBe(0);
    } expect(await page.evaluate(() => ears.filter(q => q.ctx.state === 'running').length), 'contexts that work for nobody').toBeLessThanOrEqual(1); await end();
  });

  for (const pause of [60, 150, 300, 700]) test(`quick taps on the strip: five taps are five steps, ${pause} ms apart`, async ({ browser }) => {
    const { page, h, go, end } = await open(browser); await go('grv'); await h.choose('jam'); await page.evaluate(() => suite.run.put(s => suite.run.control('jam').set(s, 10, null))); await h.still(); const r = await page.locator('.strip-ruler').boundingBox();
    for (let i = 0; i < 5; i++) { await page.touchscreen.tap(r.x + r.width / 2 + 78, r.y + r.height / 2); await h.wait(pause); } await h.still(); expect((await h.word()).v).toBe(15); await end();
  });

  test('each app stands where it was left: its value, its place on the strip, its panel; also when it was Advanced here and Simple there', async ({ browser }) => {
    const { page, h, go, end } = await open(browser), l = await apps(page), at = () => page.evaluate(() => [suite.f.mode, suite.f.mode === 'simple' ? suite.f.strip.word.k : document.querySelector('.sf-sections [aria-expanded=true]')?.textContent + ' ' + document.querySelector('.sf-tabs [aria-selected=true]')?.textContent, JSON.stringify(suite.run.s)]), left = {};
    for (const [i, id] of l.entries()) { await go(id); if (i % 2) { await page.evaluate(() => { const s = suite.m.sections.findLast(s => s.tabs.length > 1); suite.f.setMode('advanced'); suite.f.open(s.name, s.tabs[1].name); }); } else { await page.evaluate(() => suite.f.setMode('simple')); await h.choose(await page.evaluate(() => suite.f.strip.words[2].k)); } await page.waitForFunction(() => suite.run.settled); left[id] = await at(); }
    for (const id of [...l].reverse()) { await go(id); expect(await at(), id).toEqual(left[id]); } await end();
  });

  test('one storage with names of the suite, and nothing under the name of a real app', async ({ browser }) => {
    const { page, go, end } = await open(browser); for (const id of await apps(page)) { await go(id); await page.evaluate(() => { const c = suite.run.control(suite.m.first); suite.run.put(s => c.set(s, c.get(s, suite.run.n) + 1, suite.run.n)); }); }
    await page.evaluate(() => dispatchEvent(new Event('pagehide'))); const names = await page.evaluate(async () => [...Object.keys(localStorage), ...Object.keys(sessionStorage), ...(await indexedDB.databases()).map(d => d.name)]); expect(names.filter(n => !n.startsWith('suite.'))).toEqual([]); expect(names.length).toBeGreaterThan(4); await end();
  });

  test('in every app: one word for Full, in one place, and one way back to where it was', async ({ browser }) => {
    const { page, go, end } = await open(browser);
    for (const id of await apps(page)) {
      await go(id); await page.evaluate(() => suite.f.setMode('advanced')); await expect(page.getByRole('button', { name: 'Full', exact: true }), id).toHaveCount(1); await page.locator('.views button', { hasText: 'Full' }).tap(); await expect(page.locator('.full'), id).toHaveCount(1); await page.keyboard.press('Escape'); await expect(page.locator('.full'), id).toHaveCount(0); await expect(page.locator('.stage canvas')).toBeVisible();
      await page.locator('.views button', { hasText: 'Full' }).tap(); await expect(page.locator('.full'), `${id}, again`).toHaveCount(1); await page.keyboard.press('Escape');
    } await end();
  });
});

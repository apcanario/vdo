// The export in the Android app: a stand-in for the plugin Out that is as strict as OutPlugin.java. The film itself is a stand-in too; vdo.mjs looks at real ones.
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { same } from './hand.mjs';

/** `how`: new, old (before Android 10) or full (nothing can be written). */
const app = how => {
  const files = new Map(), log = globalThis.log = [], all = l => l.files.map(f => `${f.name} ${f.type} ${files.get(f.name)?.length === f.bytes && f.bytes}`).join();
  globalThis.Capacitor = { PluginHeaders: [{ name: 'Out' }], nativePromise: async (plugin, method, o) => {
    if (plugin !== 'Out' || how === 'full') throw new Error('no room');
    if (method === 'begin') files.clear(); else if (method === 'write') { const was = files.get(o.name) ?? ''; if (was.length !== o.offset) throw new Error('not the next piece'); files.set(o.name, was + atob(o.data)); } else { log.push(`${method} ${all(o)}`); if (method === 'save') return { saved: how !== 'old' }; }
  } };
};
test.describe('the export in the Android app', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  const open = async (browser, how) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block' }), page = await c.newPage(), bad = [], loads = []; page.setDefaultTimeout(6000); page.on('pageerror', e => bad.push(e.message)); page.on('download', d => loads.push(d.suggestedFilename()));
    await same(page); await page.addInitScript(app, how); await page.goto(site.origin); await page.waitForFunction(() => vdo.run.settled || film.on); await page.evaluate(() => { vdo.run.make = async () => [{ name: 'film.mp4', type: 'video/mp4', bytes: new Uint8Array(900001) }]; }); await page.waitForFunction(() => film.on); await page.locator('.sf-out').tap(); await page.waitForFunction(() => !film.on);
    return { page, log: () => page.evaluate(() => log), end: async () => { expect(bad).toEqual([]); expect(loads, 'no download: a web view has none').toEqual([]); await c.close(); } };
  };
  const main = page => page.locator('.sf-acts .main'), to = (page, act) => page.evaluate(act => { vdo.to = vdo.targets().findIndex(t => t.act === act); vdo.f.refresh(); }, act), film = 'film.mp4 video/mp4 900001';

  /** It stood while the export was open. */ const goes = page => expect.poll(() => page.evaluate(() => film.on), 'the film goes on').toBe(true);

  test('Save: the whole film goes to Downloads, and the app says so', async ({ browser }) => { const { page, log, end } = await open(browser, 'new'); await main(page).tap(); await expect(page.getByText('Saved: film.mp4')).toBeVisible(); expect(await log()).toEqual([`save ${film}`]); await expect(main(page), 'the export is closed').not.toHaveText('Save'); await goes(page); await end(); });
  test('Save before Android 10: the share sheet, and nobody says that it is saved', async ({ browser }) => { const { page, log, end } = await open(browser, 'old'); await main(page).tap(); await expect.poll(log).toEqual([`save ${film}`, `share ${film}`]); await expect(main(page)).not.toHaveText('Save'); await expect(page.getByText('Saved: film.mp4')).toHaveCount(0); await end(); });
  test('Share: the share sheet', async ({ browser }) => { const { page, log, end } = await open(browser, 'new'); await to(page, 'Share'); await expect(main(page)).toHaveText('Share'); await main(page).tap(); await expect.poll(log).toEqual([`share ${film}`]); await goes(page); await end(); });
  test('a phone with no room: the page says that it did not work, and the export stays', async ({ browser }) => { const { page, log, end } = await open(browser, 'full'); await main(page).tap(); await expect(page.getByText('That did not work')).toBeVisible(); expect(await log()).toEqual([]); await expect(main(page)).toHaveText('Save'); await expect(main(page)).toBeEnabled(); await end(); });
});

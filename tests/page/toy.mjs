// The wrapper with a toy in the place of the apps: sound, views, a picture that is played, the second picture under the thumb.
import { join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { build } from 'vite';
import { serve } from '../real/serve.mjs';
import { hand } from './hand.mjs';

test.describe('the wrapper with a toy', () => {
  let site; test.beforeAll(async ({}, info) => { const outDir = resolve(`.real/toy-${info.parallelIndex}`); // each worker builds its own
    await build({ logLevel: 'error', build: { outDir, emptyOutDir: true }, plugins: [{ name: 'toy', enforce: 'pre', resolveId(id) { return id.endsWith('mirrors/index.ts') ? join(process.cwd(), 'tests/toy/mirrors.ts') : null; } }] }); site = await serve(outDir); }); test.afterAll(() => site?.close());
  const open = async (browser, width, height) => { const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block' }), page = await c.newPage(), bad = []; page.setDefaultTimeout(6000); page.on('pageerror', e => bad.push(e.message)); await page.goto(site.origin); await page.waitForFunction(() => suite.run.settled); return { page, h: await hand(page), log: () => page.evaluate(() => toyLog.splice(0)), end: async () => { expect(bad).toEqual([]); await c.close(); } }; };

  test('phone: play, views, dice, a tap and a pad on the picture, another app', async ({ browser }) => {
    const { page, h, log, end } = await open(browser, 390, 844), main = page.locator('.sf-acts .main'); await log();
    await expect(main).toHaveText('Play'); await main.tap(); await expect(main).toHaveText('Stop'); const n = await page.evaluate(() => +suite.run.stage.dataset.drawn); await h.wait(400); expect(await page.evaluate(() => +suite.run.stage.dataset.drawn) - n, 'it is drawn again and again while it sounds').toBeGreaterThan(8);
    const u = 78; await h.swipe(u * 2); await h.still(); expect((await h.word()).v).toBe(5); expect((await log()).some(l => l === 'follow 5 50'), 'the engine follows').toBe(true); await expect(main).toHaveText('Stop');
    await page.getByRole('button', { name: 'Dice' }).tap(); await h.still(); expect((await h.word()).v).toBe(6); await page.getByRole('button', { name: 'Undo' }).tap(); await page.getByRole('button', { name: 'Undo' }).tap(); await h.still(); expect((await h.word()).v).toBe(3);
    await page.locator('.stage canvas').tap(); expect((await log()).join()).toMatch(/tap 0\.50 0\.50/);
    // another view: other words, and no step of undo
    const steps = await page.evaluate(() => suite.run.undo.length); await h.choose('view'); await h.swipe(await page.evaluate(() => suite.f.strip.word.unit)); await h.still(); expect(await page.evaluate(() => suite.f.strip.words.map(w => w.k))).toEqual(['view', 'tone']); expect((await h.word()).k).toBe('view'); expect(await page.evaluate(() => suite.run.undo.length)).toBe(steps);
    await log(); await page.locator('.stage canvas').tap(); expect((await log()).filter(l => !l.startsWith('follow'))).toEqual(['finger 0.50 0.50', 'lift']);
    await page.getByRole('radio', { name: 'Advanced' }).tap(); await expect(page.locator('.views button')).toHaveText(['Rings', 'Pad', 'Kept', 'Full']); await page.locator('.views button', { hasText: 'Rings' }).tap(); expect((await h.state()).desk.view).toBe(0); await expect(page.locator('.views button').first()).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => suite.f.open('Melody', 'Play')); await log(); await page.locator('canvas.surface').tap(); expect((await log()).filter(l => !l.startsWith('follow'))).toEqual(['down 0.50 0.50', 'up']);
    await page.getByRole('radio', { name: 'Simple' }).tap(); await page.locator('.sf-name').tap(); await page.locator('.strip-ruler').focus(); await page.keyboard.press('ArrowRight'); await h.still(); await log(); await page.getByRole('button', { name: 'Open other' }).tap(); expect(await log()).toContain('leave'); await expect(page.locator('.sf-name')).toHaveText('other'); await expect(main).toHaveText('Next'); await main.tap(); await end();
  });

  test('a picture that lives: Full takes its own canvas, it moves on and is played there; a sound that ends by itself turns the button', async ({ browser }) => {
    const { page, h, log, end } = await open(browser, 390, 844), main = page.locator('.sf-acts .main'), count = () => page.evaluate(() => +suite.run.stage.dataset.drawn); await page.getByRole('radio', { name: 'Advanced' }).tap(); await main.tap(); await page.locator('.views button', { hasText: 'Full' }).tap();
    const box = await page.locator('.full canvas').boundingBox(); const shut = await page.locator('.full button').boundingBox(); expect([box.width, box.height], 'the whole screen but for the row of Close').toEqual([390, 784]); expect(shut.y, 'Close covers nothing that is played').toBeGreaterThanOrEqual(box.y + box.height); const n = await count(); await h.wait(300); expect(await count() - n).toBeGreaterThan(5); await log(); await page.touchscreen.tap(195, 300); expect((await log()).join()).toMatch(/tap 0\.50 0\.3/);
    await page.locator('.full button').tap(); await expect(page.locator('.stage canvas')).toBeVisible(); expect(await page.evaluate(() => document.activeElement.textContent)).toBe('Full'); await page.locator('.views button', { hasText: 'Full' }).tap(); await page.keyboard.press('Escape'); await expect(page.locator('.stage canvas')).toBeVisible();
    await expect(main).toHaveText('Stop'); await page.evaluate(() => toyEnd()); await expect(main).toHaveText('Play'); await h.wait(100); const a = await count(); await h.wait(200); expect(await count(), 'silent, it stands still').toBe(a); await end();
  });

  test('a picture alone on the screen: a tap and Escape always bring the wrapper back, and so does another app', async ({ browser }) => {
    const { page, h, end } = await open(browser, 390, 844), alone = on => page.evaluate(on => suite.run.put(s => ({ ...s, desk: { ...s.desk, alone: on } })), on), bare = page.locator('.full.bare'), dice = page.getByRole('button', { name: 'Dice' }); await dice.focus();
    // this toy never says "false" by itself: the wrapper comes back all the same
    for (const way of ['tap', 'Escape', 'Enter', 'false']) {
      await alone(true); await expect(bare).toBeVisible(); await expect(page.locator('.toast')).toHaveText('Tap the picture to come back'); expect(await page.evaluate(() => [document.activeElement === suite.run.stage, document.querySelector('.bare').getAttribute('role')])).toEqual([true, 'dialog']);
      if (way === 'tap') await page.touchscreen.tap(200, 400); else if (way === 'false') await alone(false); else await page.keyboard.press(way); await expect(bare, way).toHaveCount(0); await expect(page.locator('.stage canvas')).toBeVisible(); expect(await page.evaluate(() => document.activeElement.textContent), way).toBe('Dice'); await alone(false);
    }
    await alone(true); await page.evaluate(() => suite.go('other')); await expect(bare).toHaveCount(0); await page.evaluate(() => suite.go('toy')); await h.still(); await expect(bare).toHaveCount(0); await end();
  });

  test('the tablet on its side: the strip is played, and the picture stands a second time under the thumb', async ({ browser }) => {
    const { page, h, log, end } = await open(browser, 1180, 820); expect(await page.evaluate(() => suite.f.strip.words.map(w => w.k))).toEqual(['view', 'dots', 'rings', 'tone']); await expect(page.locator('.small')).toHaveCount(0);
    await h.choose('dots'); await expect(page.locator('.small canvas')).toBeVisible(); const s = await page.locator('.small canvas').boundingBox(), r = await page.locator('.strip-ruler').boundingBox(); expect(s.x + s.width).toBeLessThanOrEqual(r.x); await page.locator('.strip-ruler').tap(); await h.still(); expect((await h.state()).work.dots[0]).toBe(false); await log(); await page.locator('.small canvas').tap(); expect((await log()).join()).toMatch(/tap 0\.5/);
    await h.choose('view'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('ArrowUp'); await h.still(); await h.choose('notes'); await log(); const y = r.y + r.height * .25, x = r.x + r.width * .75; await h.t('touchStart', x, y); await h.t('touchMove', x, y - 40); await h.t('touchEnd'); const l = (await log()).filter(q => !q.startsWith('follow')); expect(l[0]).toMatch(/^down 0\.7[456] 0\.7[456]$/); expect(l.at(-1)).toBe('up'); await expect(page.locator('.small canvas')).toBeVisible();
    await page.evaluate(() => suite.f.setSide('auto', true)); expect((await page.locator('.sf-hand').boundingBox()).x).toBe(0); await end();
  });
});

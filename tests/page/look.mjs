// The same app with another theme, from another folder: the named places of src/shell/rows.ts. The theme is tests/look/.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';

test.describe('another theme', () => {
  let site, dir; test.beforeAll(async () => { dir = mkdtempSync(join(tmpdir(), 'vdo-look-')); execFileSync(process.execPath, ['tools/themed.mjs', '--theme', 'tests/look', '--out', join(dir, 'out'), '--name', 'other'], { stdio: ['ignore', 'ignore', 'inherit'] }); site = await serve(join(dir, 'out')); }); test.afterAll(() => { site?.close(); if (dir) rmSync(dir, { recursive: true, force: true }); });
  const SAVED = { app: 'vdo', theme: 'light', left: false, ties: {} };
  async function open(browser, [width, height], saved = null) {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark' }), page = await c.newPage(), bad = []; page.setDefaultTimeout(9000); page.on('pageerror', e => bad.push(e.message)); page.on('response', r => { if (r.status() > 399) bad.push(`${r.url()}: ${r.status()}`); }); page.on('request', r => { if (!r.url().startsWith(site.origin) && !/^(blob|data):/.test(r.url())) bad.push(r.url()); });
    if (saved) await page.addInitScript(s => { if (!localStorage.getItem('vdo.v1')) for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }, saved);
    await page.goto(site.origin); await page.waitForFunction(() => vdo.run.settled);
    const key = k => page.locator(`[data-slot] > [data-name="${k}"]:visible`).first(), group = n => page.locator('[data-slot=groups]:visible [data-name]', { hasText: n });
    return { page, key, group, end: async () => { expect(bad).toEqual([]); await c.close(); }, small: () => page.evaluate(() => [...document.querySelectorAll('#app button, #app input')].filter(e => e.offsetParent).map(e => [e.dataset.name ?? e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([n, r]) => `${n}: ${r.width} x ${r.height}`)) };
  }

  test('a phone: each place has its keys, the film waits for Play, the groups show what they hold', async ({ browser }) => {
    const { page, key, group, small, end } = await open(browser, [390, 844]);
    expect(await page.title()).toBe('other'); await expect(page.locator('.sf-name')).toHaveText('other'); expect(await page.locator('.strip').count()).toBe(0); expect(await page.evaluate(() => [film.on, vdo.root.dataset.home, document.documentElement.dataset.theme])).toEqual([false, 'narrow', 'dark']);
    const tops = await page.evaluate(() => ['bar', 'picture', 'own', 'line', 'tiles', 'groups', 'foot'].map(n => document.querySelector(`#app > [data-slot=${n}]`).getBoundingClientRect().top)); expect([...tops].sort((a, b) => a - b), 'one under the other').toEqual(tops); await expect(page.locator('[data-slot=bar-start] a')).toHaveAttribute('href', '/create/'); await expect(page.locator('[data-slot=bar-end]')).toBeHidden();
    // Play is Pause while it goes, with the sign of the theme, and the focus stays on it
    await expect(key('main')).toHaveAccessibleName('Play'); await key('main').focus(); await page.keyboard.press('Enter'); await expect(key('main')).toHaveAccessibleName('Pause'); await expect(key('main')).toBeFocused(); await expect(page.locator('[data-of="main-on"]')).toHaveCount(1); await page.waitForFunction(() => film.on); await key('main').tap(); await page.waitForFunction(() => !film.on);
    // a group with two lists, one with names, and a control that comes with the theme of the film
    await expect(page.locator('[data-slot=tiles] [role=radio]')).toHaveText(['Swiss', 'Phosphor', 'Brutalist', 'Liquid', 'Escape']); await page.locator('[data-slot=line] [role=radio]', { hasText: 'Triangles' }).click(); expect(await page.evaluate(() => vdo.run.s.work.scene)).toBe(await page.evaluate(() => film.parts.themeOf(vdo.run.s.work).scenes.find(s => s.name === 'Triangles').id));
    await group('Form').tap(); await expect(page.locator('[data-slot=tiles] button')).toHaveText(['Density', 'Size', 'Format']); await page.locator('[data-slot=tiles] button', { hasText: 'Size' }).tap(); const size = await page.evaluate(() => vdo.run.s.work.size); await page.locator('[data-slot=line] input').fill('80'); expect(await page.evaluate(() => vdo.run.s.work.size)).toBe(80); await key('undo').tap(); expect(await page.evaluate(() => vdo.run.s.work.size)).toBe(size); await expect(page.locator('[data-slot=line] input')).toHaveValue(String(size));
    await group('Scene').tap(); await page.locator('[data-slot=tiles] [role=radio]', { hasText: 'Phosphor' }).tap(); await group('Form').tap(); await expect(page.locator('[data-slot=tiles] button')).toHaveText(['Density', 'Size', 'Echo', 'Format']);
    for (const g of ['Scene', 'Film', 'Form', 'Colour', 'Effects', 'Sound']) { await group(g).tap(); expect(await small(), g).toEqual([]); } await key('held').tap(); await expect(key('held')).toHaveAttribute('aria-pressed', 'true'); expect(await page.evaluate(() => vdo.run.s.desk.held)).toBe(true); await end();
  });

  test('the settings, the kept films and the export are doors, and the picture alone comes and goes', async ({ browser }) => {
    const { page, key, end } = await open(browser, [390, 844]), sheet = page.locator('.sheet');
    await key('keep').tap(); await key('menu').tap(); await expect(sheet).toBeVisible(); await page.getByRole('button', { name: /^Kept: 1/ }).tap(); await expect(page.locator('.sheet .pic')).toHaveCount(1); await page.locator('.sheet .pic').tap(); await expect(sheet).toHaveCount(0); await key('menu').tap(); await page.getByRole('button', { name: /^Kept: 1/ }).tap(); await page.locator('.drop').tap(); await expect(page.locator('.sheet .pic')).toHaveCount(0); await page.keyboard.press('Escape'); await expect(sheet).toHaveCount(0); await expect(key('menu')).toBeFocused(); await key('undo').tap(); expect(await page.evaluate(() => vdo.run.kept.length)).toBe(1);
    await key('out').tap(); await expect(page.locator('.sheet[data-is=export]')).toBeVisible(); await expect(key('main')).toHaveAccessibleName('Save'); await page.locator('.sheet .sf-head button').tap(); await expect(key('main')).toHaveAccessibleName('Play');
    await key('see').tap(); await expect(page.locator('[data-slot=foot]')).toBeHidden(); await expect.poll(async () => (await page.locator('.stage canvas').boundingBox()).height, "less one px, the line of the theme").toBe(843); const held = await page.evaluate(() => vdo.run.s.desk.held); await page.locator('.stage canvas').tap(); await expect(page.locator('[data-slot=foot]')).toBeVisible(); expect(await page.evaluate(() => [vdo.run.s.desk.held, film.on]), 'the touch only brings the rows').toEqual([held, false]); await end();
  });

  test('the pads stand in the same places: five groups, Loop, a pause that holds the film', async ({ browser }) => {
    const { page, key, group, small, end } = await open(browser, [390, 844]), pads = page.locator('.play'), beat = () => page.evaluate(() => play.film.beat);
    await key('play').tap(); await page.waitForFunction(() => play.film.stats.shown > 1); await expect(key('play')).toHaveAttribute('aria-pressed', 'true'); await expect(key('keep')).toBeDisabled(); await expect(page.locator('#app > [data-slot=foot]')).toBeHidden(); await expect(pads.locator('.pad')).toHaveCount(8);
    for (const [n, what] of [['Themes', '.play-banks'], ['Colours', '.play-colours'], ['Tempo', '.play-tap'], ['Output', '.play-full'], ['Sound', '[aria-label=Sound]']]) { await group(n).tap(); await expect(pads.locator(what)).toBeVisible(); expect(await pads.locator('[data-slot=line] > *:visible').count(), n).toBe(1); expect(await small(), n).toEqual([]); }
    await expect(pads.locator('[data-of=glitch]')).toHaveCount(1); const main = pads.locator('[data-slot=main]'); await expect(main).toHaveAccessibleName('Pause'); await main.tap(); await expect(main).toHaveAccessibleName('Play'); await page.waitForTimeout(80); const at = await beat(); await page.waitForTimeout(300); expect(await beat()).toBe(at); await main.tap(); await page.waitForFunction(at => play.film.beat > at, at);
    await group('Output').tap(); await pads.locator('.play-full').tap(); await expect(pads.locator('[data-slot=foot]')).toBeHidden(); await pads.locator('.play-wake').tap(); await expect(pads.locator('[data-slot=foot]')).toBeVisible(); await key('play').tap(); await expect(pads).toHaveCount(0); await expect(key('main')).toBeVisible(); await expect(key('play')).toBeFocused(); await end();
  });

  test('a large screen: three columns, all controls of the group open', async ({ browser }) => {
    const { page, group, small, end } = await open(browser, [1280, 800]); const x = await page.evaluate(() => ['groups', 'picture', 'tiles'].map(n => document.querySelector(`#app > [data-slot=${n}]`).getBoundingClientRect().left)); expect(x[0] < x[1] && x[1] < x[2]).toBe(true); await group('Colour').click(); await expect(page.locator('[data-slot=tiles] .ctl')).toHaveCount(5); expect(await small()).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 }); await expect(page.locator('[data-slot=tiles] [data-name]')).toHaveCount(5); await expect(group('Colour')).toHaveAttribute('aria-pressed', 'true'); await end();
  });

  test('a phone on its side: the picture stands beside the rows, and all of them are in sight, with the pads too', async ({ browser }) => {
    const { page, key, small, end } = await open(browser, [780, 360]), box = q => page.locator(q).boundingBox(), whole = async (root, slots) => { for (const n of slots) { const b = await box(`${root} > [data-slot=${n}]`); expect(b.x, n).toBeGreaterThanOrEqual(389); expect(b.y + b.height, n).toBeLessThanOrEqual(360); } expect((await box(`${root} > [data-slot=picture]`)).height).toBeGreaterThan(300); };
    await whole('#app', ['own', 'line', 'tiles', 'groups', 'foot']); expect(await small()).toEqual([]); await key('out').tap(); const b = await box('.sheet'); expect(b.height).toBeGreaterThan(200); expect(b.y + b.height).toBeLessThanOrEqual(301); await page.locator('.sheet .sf-head button').tap(); await key('play').tap(); await page.waitForFunction(() => play.film.stats.shown > 0); await whole('.play', ['own', 'line', 'tiles', 'groups', 'foot']); await end();
  });

  test('a second finger calls a pad one time, and a pause in the pads stays when they close', async ({ browser }) => {
    const { page, key, group, end } = await open(browser, [390, 844]), cdp = await page.context().newCDPSession(page), t = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), mid = async l => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }, main = page.locator('.play [data-slot=main]'), beat = page.locator('.play [data-slot=line] button', { hasText: 'Beat' }), on = () => page.evaluate(() => film.sounds.on);
    await key('play').tap(); await page.waitForFunction(() => play.film.stats.shown > 1); await page.evaluate(() => { globalThis.calls = []; const f = play.act.bind(play); play.act = (...a) => { if (a[0] === 'call') calls.push(a.join()); f(...a); }; });
    const [x, y] = await mid(page.locator('.play-place')), [u, v] = await mid(page.locator('.pad').nth(6)); await t('touchStart', [{ x, y, id: 1 }]); await t('touchStart', [{ x, y, id: 1 }, { x: u, y: v, id: 2 }]); await t('touchEnd', [{ x, y, id: 1 }]); await t('touchEnd', []); expect(await page.evaluate(() => calls.length)).toBe(1);
    // the keys that hear a click take it too
    const second = async l => { const [u, v] = await mid(l); await t('touchStart', [{ x, y, id: 1 }]); await t('touchStart', [{ x, y, id: 1 }, { x: u, y: v, id: 2 }]); await t('touchEnd', [{ x, y, id: 1 }]); await t('touchEnd', []); }; await second(group('Tempo')); await expect(page.locator('.play-tap')).toBeVisible(); await second(main); await expect(main).toHaveAccessibleName('Play'); await main.tap();
    // Beat, a pause, Beat again: it sounds on, and is not turned off
    await group('Sound').tap(); await beat.tap(); await expect.poll(on).toBe('beat'); await main.tap(); await expect.poll(on).toBe('none'); await beat.tap(); await expect.poll(on).toBe('beat'); await expect(main).toHaveAccessibleName('Pause'); await main.tap(); await key('play').tap(); await expect(key('main')).toHaveAccessibleName('Play'); expect(await page.evaluate(() => [film.on, film.sounds.on])).toEqual([false, 'none']); await end();
  });

  test('the focus and the place of a row stay when the rows are made again', async ({ browser }) => {
    const { page, key, group, end } = await open(browser, [360, 640]); await page.addStyleTag({ content: '.names button { padding: 0 34px !important; }' }); const seen = l => l.evaluate(e => { const a = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1; });
    await group('Effects').evaluate(e => e.click()); await expect.poll(() => seen(group('Effects'))).toBe(true); await page.locator('[data-slot=tiles] [role=radio]', { hasText: 'None' }).focus(); await page.keyboard.press('ArrowRight'); await expect(page.locator('[data-slot=line] input')).toHaveCount(1); await page.keyboard.press('ArrowRight'); await expect(page.locator('[data-slot=tiles] [aria-checked=true]')).toBeFocused(); expect(await page.evaluate(() => vdo.run.control('effect').get(vdo.run.s))).toBe(2);
    await group('Sound').evaluate(e => e.click()); await page.locator('[data-slot=line] [role=radio]', { hasText: 'None' }).focus(); await page.keyboard.press('ArrowRight'); await expect(page.locator('[data-slot=line] [aria-checked=true]')).toBeFocused();
    const last = page.locator('[data-slot=tiles] [data-name=kick]'); await last.evaluate(e => e.click()); await expect.poll(() => seen(last)).toBe(true);
    // the picture alone by keys: Enter brings the rows back and holds nothing
    await key('see').focus(); await page.keyboard.press('Enter'); await expect(page.locator('[data-slot=foot]')).toBeHidden(); await page.keyboard.press('Enter'); await expect(page.locator('[data-slot=foot]')).toBeVisible(); expect(await page.evaluate(() => vdo.run.s.desk.held)).toBe(false); await expect(key('see')).toBeFocused();
    await key('keep').tap(); await key('menu').tap(); await page.getByRole('button', { name: /^Kept: 1/ }).tap(); await page.locator('.drop').focus(); await page.keyboard.press('Enter'); await expect(page.locator('.sheet .sf-head button')).toBeFocused(); await end();
  });

  test('while a file is made the main key says so, and the settings can be closed', async ({ browser }) => {
    const { page, key, end } = await open(browser, [390, 844]); await page.evaluate(() => { vdo.run.make = tell => { tell(1, 4); return new Promise((_, no) => { globalThis.enough = () => no(new Error('enough')); }); }; });
    await key('out').tap(); await key('main').tap(); await expect(key('main')).toHaveAccessibleName('Making'); await expect(key('main')).toBeDisabled(); expect(await page.evaluate(() => [vdo.root.hasAttribute('data-making'), vdo.root.style.getPropertyValue('--made')])).toEqual([true, '0.25']); await page.locator('.sheet .sf-head button').tap(); await expect(page.locator('.sheet')).toHaveCount(0); await key('menu').tap(); await page.locator('.sheet .sf-head button').tap(); await expect(page.locator('.sheet')).toHaveCount(0);
    await page.evaluate(() => enough()); await expect(page.locator('#app')).not.toHaveAttribute('data-making'); await expect(key('main')).toHaveAccessibleName('Play'); await end();
  });

  test('a film that is made can be cancelled with the export open', async ({ browser }) => {
    // a scene that is quick to draw, in the smallest shape: with no graphics chip a picture of the whole height keeps the page busy, and this asks if Cancel is there. It has the 40 s of five.mjs for it: on the EPYC 7763 of GitHub, as the first test of its part, 9 were too few
    test.setTimeout(60000); const { page, key, end } = await open(browser, [390, 844]); await page.evaluate(() => vdo.run.put(s => ({ ...s, work: { ...s.work, format: '1:1', scene: 'stripes', from: null, call: s.work.call + 1 } }))); await key('out').tap(); await key('main').tap(); await expect(key('main')).toHaveAccessibleName('Making'); await page.waitForFunction(() => vdo.m.out.busy.on(vdo.run.s)); await page.locator('.sheet').getByRole('button', { name: 'Cancel' }).tap({ timeout: 40000 }); await expect(key('main')).toHaveAccessibleName('Save'); await expect(page.locator('#app')).not.toHaveAttribute('data-making'); await expect(page.locator('.sheet').getByRole('button', { name: 'Cancel' })).toHaveCount(0); await end();
  });

  test('its own place in the storage: it begins with what vdo has, one time, and never writes there', async ({ browser }) => {
    const first = await open(browser, [390, 844]), work = await first.page.evaluate(() => { vdo.run.put(s => ({ ...s, work: { ...s.work, size: 71 } })); return vdo.run.s.work; }); await first.end();
    const { page, end } = await open(browser, [390, 844], { 'vdo.v1': SAVED, 'vdo.v1.vdo': { s: { work, desk: {} }, kept: [work] } }), box = () => page.evaluate(() => [localStorage.getItem('vdo.v1'), localStorage.getItem('vdo.v1.vdo')]), was = await box(); expect(await page.evaluate(() => [vdo.run.s.work.size, vdo.run.kept.length])).toEqual([71, 1]);
    await page.evaluate(() => { vdo.run.put(s => ({ ...s, work: { ...s.work, size: 12 } })); dispatchEvent(new Event('pagehide')); }); await page.reload(); await page.waitForFunction(() => vdo.run.settled); expect(await page.evaluate(() => vdo.run.s.work.size)).toBe(12); expect(await box()).toEqual(was); expect(await page.evaluate(() => document.documentElement.dataset.theme), 'the mode is of the device').toBe('dark'); await end();
  });
});

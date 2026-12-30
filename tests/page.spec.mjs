// The built page in Chromium: what a person does, with real touches, at the sizes of a phone and of a tablet on its side.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { RULE_NAMES, serve, verifySite } from 'toolkit/verify';
import { hand, same } from './page/hand.mjs';
import './page/toy.mjs';
import './page/vdo.mjs';
import './page/effects.mjs';
import './page/life.mjs';
import './page/strip.mjs';
import './page/play.mjs';
import './page/loop.mjs';
import './page/kept.mjs';
import './page/bar.mjs';
import './page/display.mjs';
import './page/native.mjs';
import './page/five.mjs';
import './page/desktop.mjs';
import './page/look.mjs';
import './page/escape.mjs';

// The rule pack of the toolkit, in both modes. `allowEmpty`: rules that find nothing to read here. dist/vdo.html has a test of its own.
// Not in it: `motion`, as in the wrapper before. The test "less motion" below and the one in page/vdo.mjs ask the same.
verifySite({ base: 'dist', rules: RULE_NAMES.filter(r => r !== 'motion'), pages: ['/index.html'], widths: [360, 390, 1024, 1180], allowEmpty: ['images', 'diagram', 'shots', 'cover', 'measure', 'words', 'collide', 'rhythm'] });

let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site.close());
export const SIZES = { small: [360, 640], phone: [390, 844], side: [1024, 768], wide: [1180, 820] };
const open = async (browser, [width, height], more = {}) => { const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', ...more }), page = await c.newPage(), bad = []; page.setDefaultTimeout(6000); page.on('pageerror', e => bad.push(e.message)); page.on('request', r => { if (!r.url().startsWith(site.origin) && !r.url().startsWith('blob:')) bad.push(`asks ${r.url()}`); }); await same(page); await page.goto(site.origin); await page.waitForFunction(() => vdo.run.settled || film.on); const h = await hand(page); return { page, h, bad, end: async () => { expect(bad).toEqual([]); await c.close(); } }; };

for (const colorScheme of ['light', 'dark']) test(`${colorScheme}: each file is in the build, and a start with no network gives the same page`, async ({ browser }) => {
  const own = await serve('dist'), context = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme }), page = await context.newPage(), bad = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(`${r.url()}: ${r.status()}`); }); page.on('pageerror', e => bad.push(e.message));
  await page.goto(own.origin, { waitUntil: 'networkidle' }); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => vdo.run.settled || film.on); await page.evaluate(() => vdo.say(''));
  const words = await page.locator('.sf-top').innerText(); expect(bad).toEqual([]); own.close(); await context.setOffline(true); await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => vdo.run.settled || film.on); expect(await page.locator('.sf-top').innerText()).toBe(words); expect(bad, 'with no network').toEqual([]); await context.close();
});

for (const [name, size] of Object.entries(SIZES)) test(`${name}: the numbers of the strip, touch and keys`, async ({ browser }) => {
  const { page, h, end } = await open(browser, size), side = size[0] >= 900;
  expect(await h.upright(), 'upright on its side').toBe(side);
  // sizes of SPEC.md, section 2
  const box = await page.evaluate(() => { const s = vdo.f.strip, q = e => { const r = document.querySelector(e).getBoundingClientRect(); return [r.width, r.height]; }; return { strip: s.R, all: q('.strip'), hand: q('.sf-hand'), main: q('.sf-acts .main') }; });
  if (side) { expect(box.hand[0]).toBe(336); expect(box.strip).toBe(124); expect(box.main[1]).toBe(74); } else { expect(box.all[1]).toBe(size[1] <= 700 ? 140 : 152); expect(box.strip).toBe(size[1] <= 700 ? 96 : 108); expect(box.main[1]).toBe(56); }
  // the finger: 1 to 1 on steps, rests on a step, one touch is one step of undo
  await page.evaluate(() => { vdo.run.put(s => ({ ...s, work: { ...s.work, palette: 'green' } })); vdo.run.undo.length = 0; }); await h.choose('palette'); const m0 = await h.word(), u = await page.evaluate(() => vdo.f.strip.word.unit); const at = await h.swipe(u * -1.2); expect(Math.abs(at - (m0.v - 1.2))).toBeLessThan(.15); await h.still(); expect((await h.word()).v).toBe(m0.v - 1);
  expect(await page.evaluate(() => vdo.run.undo.length)).toBe(1); await page.getByRole('button', { name: 'Undo' }).tap(); await h.still(); expect((await h.word()).v).toBe(m0.v); await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  // an end gives way at most 26 px and comes back; a touch that changes nothing is no step
  await h.choose('scene'); const f0 = await h.word(), u2 = await page.evaluate(() => vdo.f.strip.word.unit); await h.swipe(-(f0.v + 2) * u2); await h.still(); expect((await h.word()).v).toBe(0);
  await page.evaluate(() => { vdo.run.undo.length = 0; }); await h.swipe(-300); await h.still(); expect(await page.evaluate(() => vdo.run.undo.length)).toBe(0);
  // a tap goes to that place
  const r = await page.locator('.strip-ruler').boundingBox(); await page.touchscreen.tap(r.x + r.width / 2 + (side ? 0 : u2), r.y + r.height / 2 - (side ? u2 : 0)); await h.still(); expect((await h.word()).v).toBe(1);
  // keys, and what a screen reader hears
  const rule = page.locator('.strip-ruler'); await rule.focus(); await page.keyboard.press('ArrowRight'); await h.still(); expect((await h.word()).v).toBe(2); expect(await rule.getAttribute('aria-valuetext')).toBe('Tiles'); await page.keyboard.press('End'); await h.still(); expect((await h.word()).v).toBe(16); await page.keyboard.press('Home'); await h.still(); expect((await h.word()).v).toBe(0);
  await page.locator('.strip-words [aria-checked=true]').focus(); await page.keyboard.press('ArrowRight'); await h.still(); expect((await h.word()).k).toBe('evolve');
  await end();
});

for (const [name, size] of Object.entries(SIZES)) test(`${name}: every button is 44 px, whole and on the screen, in all panels`, async ({ browser }) => {
  const { page, h, end } = await open(browser, size), bad = [];
  const look = async where => bad.push(...(await page.evaluate(() => [...document.querySelectorAll('#app button, #app input, #app summary')].filter(e => !e.closest('.strip-words') && e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent || e.getAttribute('aria-labelledby') || e.type, e.getBoundingClientRect(), e.tagName === 'BUTTON' ? e.scrollWidth - e.clientWidth : 0]).filter(([, q, o]) => q.width < 43.9 || q.height < 43.9 || q.left < -.5 || q.right > innerWidth + .5 || o > 1).map(([t, q, o]) => `${t} ${Math.round(q.width)}x${Math.round(q.height)}${o > 1 ? ' cut' : ''}`))).map(x => `${where}: ${x}`));
  await look('simple'); await page.locator('.sf-out').tap(); await h.still(); await look('export, simple'); await page.getByRole('button', { name: 'Back' }).tap(); await page.locator('.sf-name').tap(); await h.still(); await look('menu, simple'); await page.locator('.sheet .sf-head button').tap();
  await page.getByRole('radio', { name: 'Advanced' }).tap();
  for (const [s, tabs] of await page.evaluate(() => vdo.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await page.evaluate(([s, t]) => vdo.f.open(s, t), [s, t]); await page.evaluate(() => document.querySelectorAll('.rest').forEach(d => { d.open = true; })); await look(`${s}, ${t}`); const stage = await page.locator('.stage canvas').boundingBox(); if (stage.height < 60) bad.push(`${s}, ${t}: the work is ${Math.round(stage.height)} px high`); }
  await page.locator('.sf-name').tap(); await look('menu'); await page.locator('.sheet .sf-head button').tap(); await page.locator('.sf-out').tap(); await look('export'); expect(bad).toEqual([]); await end();
});

test('a phone on its side: the strip stands beside the work, which has the height', async ({ browser }) => {
  const { page, h, end } = await open(browser, [844, 390]); expect(await h.upright()).toBe(true); const s = await page.locator('.stage canvas').boundingBox(); expect(s.height).toBeGreaterThan(330); const r = await page.locator('.strip-ruler').boundingBox(); expect(r.height).toBeGreaterThan(180); expect(await page.evaluate(() => [...document.querySelectorAll('.sf-acts button, .sf-top button')].every(b => { const q = b.getBoundingClientRect(); return q.height >= 44 && q.bottom <= innerHeight; }))).toBe(true); await end();
});

test('the strip goes to the left side by hand, at once', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.wide), x = async () => (await page.locator('.sf-hand').boundingBox()).x; expect(await x()).toBe(844); await page.locator('.sf-name').tap(); await page.getByRole('button', { name: 'Left' }).tap(); await page.waitForFunction(() => document.querySelector('.sf-hand').getBoundingClientRect().x === 0); await page.locator('.sheet .sf-head button').tap(); expect(await x()).toBe(0); await end();
});

test('one app: its name opens the settings, in Simple too, and nothing offers another app', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone); await page.locator('.sf-name').tap(); await expect(page.locator('.sheet')).toBeVisible(); await expect(page.locator('.sheet .apps')).toHaveCount(0); await page.getByRole('button', { name: 'Start again' }).tap(); await expect(page.locator('.sheet')).toHaveCount(0); expect((await h.word()).k).toBe('evolve'); await end();
});

test('Privacy policy: one link, in the settings alone, by keyboard too; none on the picture, on the whole screen, in Play or on the second screen', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone), link = page.getByRole('link', { name: 'Privacy policy', exact: true }), none = where => expect(page.locator('a'), where).toHaveCount(0), to = 'https://apcanario.github.io/vdo/privacy.html';
  await none('beside the picture'); await page.locator('.sf-name').focus(); await page.keyboard.press('Enter'); await expect(link).toHaveCount(1); await expect(link).toHaveAttribute('href', to);
  for (let i = 0; i < 20 && !await link.evaluate(e => e === document.activeElement); i++) await page.keyboard.press('Tab'); await expect(link).toBeFocused(); expect(await link.evaluate(e => getComputedStyle(e).outlineStyle), 'the focus is seen').toBe('solid'); const b = await link.boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44); expect(b.y + b.height).toBeLessThanOrEqual(SIZES.phone[1]);
  // the page itself is not asked for here: a test needs no network
  await page.context().route(to, r => r.fulfill({ contentType: 'text/html', body: 'the page' })); const [other] = await Promise.all([page.context().waitForEvent('page'), page.keyboard.press('Enter')]); await other.waitForURL(to); await other.close();
  await page.keyboard.press('Escape'); await none('after the settings'); await page.getByRole('button', { name: 'The whole screen' }).tap(); await none('on the whole screen'); await page.keyboard.press('Escape'); await page.locator('#app .play-door').tap(); await page.waitForFunction(() => play.film.stats.shown > 1); await none('in Play');
  const tv = await page.context().newPage(); await tv.goto(`${site.origin}/index.html#output`); await tv.waitForFunction(() => globalThis.screen_); await expect(tv.locator('a'), 'on the second screen').toHaveCount(0); await end();
});

test('the built pages reserve the rights: the mark one time in the head of each, and the words of the owner on the privacy page', async ({ page }) => {
  const read = file => page.evaluate(html => { const d = new DOMParser().parseFromString(html, 'text/html'); return { marks: [...d.querySelectorAll('meta[name="tdm-reservation"]')].map(m => [m.parentElement.localName, m.content]), parts: [...d.querySelectorAll('h2')].map(h => [h.textContent, h.nextElementSibling.textContent]) }; }, readFileSync(`dist/${file}`, 'utf8'));
  for (const file of ['index.html', 'privacy.html', 'vdo.html']) expect((await read(file)).marks, file).toEqual([['head', '1']]);
  const { parts } = await read('privacy.html'); expect(parts.map(p => p[0]).slice(-3)).toEqual(['Changes', 'Copyright', 'Contact']);
  expect(parts.at(-2)[1]).toBe('All rights reserved. You may not use my work, or any part of it, to train, test or improve AI or machine learning models, and you may not mine it for text and data. This reserves my rights under Article 4(3) of Directive (EU) 2019/790. Parts that come with their own licence keep it.');
});

test('Simple and Advanced: the option and its value stay, and the focus comes back', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone), sw = n => page.getByRole('radio', { name: n, exact: true }).tap(), tab = () => page.locator('.sf-tabs [aria-selected=true]').textContent();
  await h.choose('source'); await sw('Advanced'); await page.keyboard.press('Escape'); await expect(page.locator('.sf-panel')).toHaveCount(0); await page.evaluate(() => vdo.f.open('Sound', 'Source')); expect(await tab()).toBe('Source'); await sw('Simple'); expect((await h.word()).k).toBe('source'); await h.choose('density'); await sw('Advanced'); expect(await tab()).toBe('Form'); await page.locator('.sf-close').tap(); expect(await page.evaluate(() => document.activeElement.textContent)).toBe('Form');
  await page.getByRole('button', { name: 'Colour', exact: true }).tap(); await sw('Simple'); expect((await h.word()).k).toBe('palette'); await end();
});

test('Keep, open, delete, and all of it after a new start', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone, { reducedMotion: 'reduce' }), keep = page.getByRole('button', { name: /^Keep/ }), other = palette => page.evaluate(palette => vdo.run.put(s => ({ ...s, work: { ...s.work, palette } })), palette);
  await keep.tap(); const first = await page.evaluate(() => vdo.run.kept[0]); await keep.tap(); await expect(page.locator('.toast')).toHaveText('It is kept already'); /* a Keep is a step of undo too, one that kept nothing is none */ await other('blue'); await page.waitForFunction(() => vdo.run.undo.length === 2); await h.still(); await keep.tap(); expect(await page.evaluate(() => vdo.run.kept.length)).toBe(2);
  await h.still(); await other('rose'); await page.waitForFunction(() => vdo.run.undo.length === 4); await h.choose('vdo:kept'); await h.still(); expect(await page.evaluate(() => JSON.stringify(vdo.run.kept[1]) === JSON.stringify(vdo.run.s.work)), 'the kept one at the point is on the screen').toBe(true); await page.locator('.strip-ruler').focus(); await page.keyboard.press('Home'); await h.still(); expect((await h.state()).work).toEqual(first);
  await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => vdo.run.settled || film.on); expect((await h.state()).work).toEqual(first); expect(await page.evaluate(() => vdo.run.kept.length)).toBe(2); await expect(page.getByRole('button', { name: 'Undo' }), 'the steps back are there too').toBeEnabled();
  await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.views button', { hasText: 'Kept' }).tap(); await page.locator('.drop').first().tap(); expect(await page.evaluate(() => vdo.run.kept.length)).toBe(1); await page.getByRole('button', { name: 'Undo' }).tap(); await expect(page.locator('.pic')).toHaveCount(2); await page.locator('.drop').first().tap(); await page.locator('.pic').first().tap(); await expect(page.locator('.over')).toBeHidden(); await end();
});

test('Undo takes a Keep back, and only the Keep: the work stays, and the steps before it are still there', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone, { reducedMotion: 'reduce' }), keep = page.getByRole('button', { name: /^Keep/ }), undo = page.getByRole('button', { name: 'Undo' }), kept = () => page.evaluate(() => vdo.run.kept.map(k => k.palette)), other = palette => page.evaluate(palette => vdo.run.put(s => ({ ...s, work: { ...s.work, palette } }), 'one hand'), palette), of = async () => (await h.state()).work.palette, start = await of();
  await page.evaluate(() => { vdo.run.undo.length = 0; }); await keep.tap(); await expect(keep).toHaveText('Keep 1'); await expect(undo).toBeEnabled(); await undo.tap(); expect(await kept()).toEqual([]); await expect(keep).toHaveText('Keep'); await expect(undo).toBeDisabled();
  // a change, a Keep, and more of the same change: three steps, and each comes back by itself
  await other('blue'); await keep.tap(); await other('rose'); await keep.tap(); expect(await kept()).toEqual(['blue', 'rose']); await undo.tap(); expect([await kept(), await of()]).toEqual([['blue'], 'rose']); await undo.tap(); expect([await kept(), await of()]).toEqual([['blue'], 'blue']);
  // after a new start too, and with the strip on the kept ones, where the last one goes away under the finger
  await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => vdo.run.settled || film.on); await h.choose('vdo:kept'); expect((await h.word()).k).toBe('vdo:kept'); /* to go there opens the kept film, which is a step of its own */ expect(await page.evaluate(() => vdo.run.undo.length)).toBe(3); await undo.tap(); await h.still(); expect(await kept()).toEqual(['blue']); await undo.tap(); await h.still(); expect([await kept(), await of()]).toEqual([[], 'blue']); expect(await page.evaluate(() => vdo.f.strip.words.some(w => w.k === 'vdo:kept'))).toBe(false); expect((await h.word()).k).not.toBe('vdo:kept'); await undo.tap(); expect(await of()).toBe(start); await expect(undo).toBeDisabled();
  // in Advanced, in the view Kept: a Keep that is deleted, brought back, and taken back
  await keep.tap(); await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.views button', { hasText: 'Kept' }).tap(); await expect(page.locator('.pic')).toHaveCount(1); await page.locator('.drop').first().tap(); await expect(page.locator('.pic')).toHaveCount(0); await undo.tap(); await expect(page.locator('.pic')).toHaveCount(1); await undo.tap(); await expect(page.locator('.pic')).toHaveCount(0); expect(await kept()).toEqual([]); await end();
});

test('less motion: nothing moves by itself, and the value is there at once', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone, { reducedMotion: 'reduce' }); await page.waitForFunction(() => vdo.run.bench.idle && !vdo.f.strip.busy); await page.waitForTimeout(500);
  const a = await page.screenshot(); await page.waitForTimeout(600); expect(a.equals(await page.screenshot()), 'two pictures of the screen, 600 ms apart').toBe(true); expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await h.choose('palette'); await page.locator('.strip-ruler').focus(); const v = (await h.word()).v; await page.keyboard.press(v ? 'ArrowLeft' : 'ArrowRight'); await page.waitForTimeout(60); expect(await page.evaluate(() => [vdo.f.strip.word.get(), vdo.f.strip.busy])).toEqual([v ? v - 1 : 1, false]); await end();
});

test('the look: dark grey is the start on every device, light is a choice that stays; the colours of SPEC.md with enough contrast', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone, { colorScheme: 'light' }), read = () => page.evaluate(() => { const g = e => getComputedStyle(vdo.root).getPropertyValue(`--strip-${e}`).trim(), L = h => { const q = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * q[0] + .7152 * q[1] + .0722 * q[2]; }, R = (a, b) => { const [x, y] = [L(g(a)), L(g(b))].sort((p, q) => q - p); return (x + .05) / (y + .05); }; return { col: [g('page'), g('plane'), g('accent'), vdo.f.strip.col.plane], words: Math.min(R('ink', 'page'), R('ink', 'hand'), R('ink', 'key'), R('on-main', 'main'), R('mark', 'plane'), R('soft', 'plane'), R('soft', 'page'), R('soft', 'hand'), R('soft', 'key')), marks: Math.min(R('accent', 'plane'), R('accent', 'page'), R('accent', 'hand'), R('accent', 'key')) }; });
  const dark = await read(); expect(dark.col).toEqual(['#161618', '#2c2c31', '#ff6b6b', '#2c2c31']); await page.locator('.sf-name').tap(); await page.getByRole('button', { name: 'Light' }).tap(); const light = await read(); expect(light.col).toEqual(['#e4e3df', '#f6f5f1', '#c9342f', '#f6f5f1']);
  for (const m of [dark, light]) { expect(m.words).toBeGreaterThanOrEqual(4.5); expect(m.marks).toBeGreaterThanOrEqual(3); } await page.reload(); await page.waitForFunction(() => vdo.run.settled || film.on); expect((await read()).col).toEqual(light.col); await h.still(); await end();
});

test('the look: every corner is square, nothing has a shadow, and the only colour on the strip is one point', async ({ browser }) => {
  // the density of a phone: at 1 a desktop gives the edges of letters a colour
  const { page, h, end } = await open(browser, SIZES.phone, { deviceScaleFactor: 2 }), bad = [];
  const look = async where => bad.push(...(await page.evaluate(() => [...document.querySelectorAll('#app, #app *')].flatMap(e => [null, '::before', '::after'].map(p => [e, getComputedStyle(e, p), p])).filter(([, c]) => ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].some(k => parseFloat(c[k])) || c.boxShadow !== 'none' || c.textShadow !== 'none' || c.filter !== 'none').map(([e, , p]) => `${e.tagName}.${e.className}${p ?? ''}`))).map(x => `${where}: ${x}`));
  const colour = () => page.evaluate(() => { const c = document.querySelector('.sf-low .strip canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, x1 = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 40) { const x = i / 4 % c.width; x0 = Math.min(x0, x); x1 = Math.max(x1, x); n++; } return { n, wide: x1 - x0, mid: Math.abs((x0 + x1) / 2 - c.width / 2) }; });
  for (const k of ['evolve', 'palette', 'scene', 'source']) { await h.choose(k); await h.wait(300); const c = await colour(); if (c.n < 10 || c.wide > 24 || c.mid > 2) bad.push(`${k}: colour on the strip ${JSON.stringify(c)}`); }
  await look('simple'); await page.locator('.stage canvas').tap(); await look('words'); await page.getByRole('button', { name: 'Keep' }).tap(); await page.getByRole('radio', { name: 'Advanced' }).tap();
  for (const [s, tabs] of await page.evaluate(() => vdo.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await page.evaluate(([s, t]) => vdo.f.open(s, t), [s, t]); await look(`${s}, ${t}`); }
  await page.locator('.views button', { hasText: 'Kept' }).tap(); await look('kept'); await page.locator('.sf-name').tap(); await look('menu'); await page.locator('.sheet .sf-head button').tap(); await page.locator('.sf-out').tap(); await look('export'); expect([...new Set(bad)]).toEqual([]); await end();
});

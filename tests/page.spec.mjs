// The built suite in Chromium: what a person does, with real touches, at the sizes of a phone and of a tablet on its side.
import { expect, test } from '@playwright/test';
import { RULE_NAMES, serve, verifySite } from 'toolkit/verify';
import { hand, same } from './page/hand.mjs';
import './page/fnt.mjs';
import './page/esc.mjs';
import './page/rdr.mjs';
import './page/grv.mjs';
import './page/rstr.mjs';
import './page/toy.mjs';
import './page/suite.mjs';
import './page/video.mjs';

// The rule pack of the toolkit, in both modes. `allowEmpty`: rules that find nothing to read here. dist/suite.html has a test of its own.
// Not in it: `motion`. It takes two pictures of the screen right after the start, and then the posters still come from the bench. The test
// "less motion" below asks the same when they are there.
verifySite({ base: 'dist', rules: RULE_NAMES.filter(r => r !== 'motion'), pages: ['/index.html'], widths: [360, 390, 1024, 1180], allowEmpty: ['images', 'diagram', 'shots', 'cover', 'measure', 'words', 'collide', 'rhythm'] });

let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site.close());
export const SIZES = { small: [360, 640], phone: [390, 844], side: [1024, 768], wide: [1180, 820] };
const open = async (browser, [width, height], more = {}) => { const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', ...more }), page = await c.newPage(), bad = []; page.setDefaultTimeout(6000); page.on('pageerror', e => bad.push(e.message)); page.on('request', r => { if (!r.url().startsWith(site.origin) && !r.url().startsWith('blob:')) bad.push(`asks ${r.url()}`); }); await same(page); await page.goto(site.origin); await page.waitForFunction(() => suite.run.settled); const h = await hand(page); return { page, h, bad, end: async () => { expect(bad).toEqual([]); await c.close(); } }; };

for (const colorScheme of ['light', 'dark']) test(`${colorScheme}: each file is in the build, and a start with no network gives the same page`, async ({ browser }) => {
  const own = await serve('dist'), context = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme }), page = await context.newPage(), bad = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(`${r.url()}: ${r.status()}`); }); page.on('pageerror', e => bad.push(e.message));
  await page.goto(own.origin, { waitUntil: 'networkidle' }); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => suite.run.settled); await page.evaluate(() => suite.say(''));
  const words = await page.locator('.sf-top').innerText(); expect(bad).toEqual([]); own.close(); await context.setOffline(true); await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => suite.run.settled); expect(await page.locator('.sf-top').innerText()).toBe(words); expect(bad, 'with no network').toEqual([]); await context.close();
});

for (const [name, size] of Object.entries(SIZES)) test(`${name}: the numbers of the strip, touch and keys`, async ({ browser }) => {
  const { page, h, end } = await open(browser, size), side = size[0] >= 900;
  expect(await h.upright(), 'upright on its side').toBe(side);
  // sizes of SPEC.md, section 2
  const box = await page.evaluate(() => { const s = suite.f.strip, q = e => { const r = document.querySelector(e).getBoundingClientRect(); return [r.width, r.height]; }; return { strip: s.R, all: q('.strip'), hand: q('.sf-hand'), main: q('.sf-acts .main') }; });
  if (side) { expect(box.hand[0]).toBe(336); expect(box.strip).toBe(124); expect(box.main[1]).toBe(74); } else { expect(box.all[1]).toBe(size[1] <= 700 ? 140 : 152); expect(box.strip).toBe(size[1] <= 700 ? 96 : 108); expect(box.main[1]).toBe(56); }
  // the finger: 1 to 1 on steps, rests on a step, one touch is one step of undo
  await h.choose('mood'); const m0 = await h.word(), u = await page.evaluate(() => suite.f.strip.word.unit); const at = await h.swipe(u * -1.2); expect(Math.abs(at - (m0.v - 1.2))).toBeLessThan(.15); await h.still(); expect((await h.word()).v).toBe(m0.v - 1);
  expect(await page.evaluate(() => suite.run.undo.length)).toBe(1); await page.getByRole('button', { name: 'Undo' }).tap(); await h.still(); expect((await h.word()).v).toBe(m0.v); await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  // an end gives way at most 26 px and comes back; a touch that changes nothing is no step
  await h.choose('format'); const f0 = await h.word(), u2 = await page.evaluate(() => suite.f.strip.word.unit); await h.swipe(-(f0.v + 2) * u2); await h.still(); expect((await h.word()).v).toBe(0);
  await page.evaluate(() => { suite.run.undo.length = 0; }); await h.swipe(-300); await h.still(); expect(await page.evaluate(() => suite.run.undo.length)).toBe(0);
  // a tap goes to that place
  const r = await page.locator('.strip-ruler').boundingBox(); await page.touchscreen.tap(r.x + r.width / 2 + (side ? 0 : u2), r.y + r.height / 2 - (side ? u2 : 0)); await h.still(); expect((await h.word()).v).toBe(1);
  // keys, and what a screen reader hears
  const rule = page.locator('.strip-ruler'); await rule.focus(); await page.keyboard.press('ArrowRight'); await h.still(); expect((await h.word()).v).toBe(2); expect(await rule.getAttribute('aria-valuetext')).toBe('9:16'); await page.keyboard.press('End'); await h.still(); expect((await h.word()).v).toBe(3); await page.keyboard.press('Home'); await h.still(); expect((await h.word()).v).toBe(0);
  await page.locator('.strip-words [aria-checked=true]').focus(); await page.keyboard.press('ArrowRight'); await h.still(); expect((await h.word()).k).toBe('mood');
  await end();
});

for (const [name, size] of Object.entries(SIZES)) test(`${name}: every button is 44 px, whole and on the screen, in all panels`, async ({ browser }) => {
  const { page, h, end } = await open(browser, size), bad = [];
  const look = async where => bad.push(...(await page.evaluate(() => [...document.querySelectorAll('#app button, #app input, #app summary')].filter(e => !e.closest('.strip-words') && e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent || e.getAttribute('aria-labelledby') || e.type, e.getBoundingClientRect(), e.tagName === 'BUTTON' ? e.scrollWidth - e.clientWidth : 0]).filter(([, q, o]) => q.width < 43.9 || q.height < 43.9 || q.left < -.5 || q.right > innerWidth + .5 || o > 1).map(([t, q, o]) => `${t} ${Math.round(q.width)}x${Math.round(q.height)}${o > 1 ? ' cut' : ''}`))).map(x => `${where}: ${x}`));
  await look('simple'); await page.locator('.sf-out').tap(); await h.still(); await look('export, simple'); await page.getByRole('button', { name: 'Back' }).tap(); await page.locator('.sf-name').tap(); await h.still(); await look('apps, simple'); await page.getByRole('button', { name: 'Back' }).tap();
  await page.getByRole('radio', { name: 'Advanced' }).tap();
  for (const [s, tabs] of await page.evaluate(() => suite.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await page.evaluate(([s, t]) => suite.f.open(s, t), [s, t]); await page.evaluate(() => document.querySelectorAll('.rest').forEach(d => { d.open = true; })); await look(`${s}, ${t}`); const stage = await page.locator('.stage canvas').boundingBox(); if (stage.height < 60) bad.push(`${s}, ${t}: the work is ${Math.round(stage.height)} px high`); }
  await page.locator('.sf-name').tap(); await look('menu'); await page.locator('.sheet .sf-head button').tap(); await page.locator('.sf-out').tap(); await look('export'); expect(bad).toEqual([]); await end();
});

test('a phone on its side: the strip stands beside the work, which has the height', async ({ browser }) => {
  const { page, h, end } = await open(browser, [844, 390]); expect(await h.upright()).toBe(true); const s = await page.locator('.stage canvas').boundingBox(); expect(s.height).toBeGreaterThan(330); const r = await page.locator('.strip-ruler').boundingBox(); expect(r.height).toBeGreaterThan(180); expect(await page.evaluate(() => [...document.querySelectorAll('.sf-acts button, .sf-top button')].every(b => { const q = b.getBoundingClientRect(); return q.height >= 44 && q.bottom <= innerHeight; }))).toBe(true); await end();
});

test('the strip goes to the left side by hand, at once', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.wide), x = async () => (await page.locator('.sf-hand').boundingBox()).x; expect(await x()).toBe(844); await page.locator('.sf-name').tap(); await h.still(); await h.choose('suite:side'); await h.swipe(90); await h.still(); await page.waitForFunction(() => document.querySelector('.sf-hand').getBoundingClientRect().x === 0); expect((await h.word()).said).toBe('Left'); await page.getByRole('button', { name: 'Back' }).tap(); expect(await x()).toBe(0); await end();
});

test('the change of app: six of them, and none is a door any more', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone); await page.locator('.sf-name').tap(); await h.still(); const at = (await h.word()).said; expect(at).toBe('rstr');
  const doors = await page.evaluate(() => suite.f.strip.words[0].max + 1); expect(doors).toBe(6); await page.locator('.strip-ruler').focus(); await page.keyboard.press('End'); await h.still(); await expect(page.locator('.door')).toContainText('Posters that move'); await expect(page.locator('.sf-acts .main')).toHaveText('Open video');
  await page.getByRole('button', { name: 'Back' }).tap(); await expect(page.locator('.door')).toBeHidden(); expect((await h.word()).k).toBe('mood'); await end();
});

test('Simple and Advanced: the option and its value stay, and the focus comes back', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone), sw = n => page.getByRole('radio', { name: n, exact: true }).tap(), tab = () => page.locator('.sf-tabs [aria-selected=true]').textContent();
  await h.choose('finish'); await sw('Advanced'); await page.keyboard.press('Escape'); await expect(page.locator('.sf-panel')).toHaveCount(0); await page.evaluate(() => suite.f.open('Style', 'Finish')); expect(await tab()).toBe('Finish'); await sw('Simple'); expect((await h.word()).k).toBe('finish'); await h.choose('offer'); await sw('Advanced'); expect(await tab()).toBe('Palette'); await page.locator('.sf-close').tap(); expect(await page.evaluate(() => document.activeElement.textContent)).toBe('Colour');
  await page.getByRole('button', { name: 'Layout', exact: true }).tap(); await sw('Simple'); expect((await h.word()).k).toBe('near'); await end();
});

test('Keep, open, delete, and all of it after a new start', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone), keep = page.getByRole('button', { name: /^Keep/ }), first = (await h.state()).work;
  await keep.tap(); await keep.tap(); await expect(page.locator('.toast')).toHaveText('It is kept already'); await page.locator('.sf-acts .main').tap(); await page.waitForFunction(() => suite.run.undo.length === 1); await h.drawn(); await keep.tap(); expect(await page.evaluate(() => suite.run.kept.length)).toBe(2);
  await h.drawn(); await page.locator('.sf-acts .main').tap(); await page.waitForFunction(() => suite.run.undo.length === 2); await h.choose('suite:kept'); await h.drawn(); expect(await page.evaluate(() => JSON.stringify(suite.run.kept[1]) === JSON.stringify(suite.run.s.work)), 'the kept one at the point is on the screen').toBe(true); await page.locator('.strip-ruler').focus(); await page.keyboard.press('Home'); await h.drawn(); expect((await h.state()).work).toEqual(first);
  await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => suite.run.settled); expect((await h.state()).work).toEqual(first); expect(await page.evaluate(() => suite.run.kept.length)).toBe(2); await expect(page.getByRole('button', { name: 'Undo' }), 'the steps back are there too').toBeEnabled();
  await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.views button', { hasText: 'Kept' }).tap(); await page.locator('.drop').first().tap(); expect(await page.evaluate(() => suite.run.kept.length)).toBe(1); await page.getByRole('button', { name: 'Undo' }).tap(); await expect(page.locator('.pic')).toHaveCount(2); await page.locator('.drop').first().tap(); await page.locator('.pic').first().tap(); await expect(page.locator('.over')).toBeHidden(); await end();
});

test('less motion: nothing moves by itself, and the value is there at once', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone, { reducedMotion: 'reduce' }); await page.waitForFunction(() => suite.run.bench.idle && !suite.f.strip.busy); await page.waitForTimeout(500);
  const a = await page.screenshot(); await page.waitForTimeout(600); expect(a.equals(await page.screenshot()), 'two pictures of the screen, 600 ms apart').toBe(true); expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await h.choose('format'); await page.locator('.strip-ruler').focus(); const v = (await h.word()).v; await page.keyboard.press(v ? 'ArrowLeft' : 'ArrowRight'); await page.waitForTimeout(60); expect(await page.evaluate(() => [suite.f.strip.word.get(), suite.f.strip.busy])).toEqual([v ? v - 1 : 1, false]); await end();
});

test('the look: dark grey is the start on every device, light is a choice that stays; the colours of SPEC.md with enough contrast', async ({ browser }) => {
  const { page, h, end } = await open(browser, SIZES.phone, { colorScheme: 'light' }), read = () => page.evaluate(() => { const g = e => getComputedStyle(suite.root).getPropertyValue(`--strip-${e}`).trim(), L = h => { const q = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * q[0] + .7152 * q[1] + .0722 * q[2]; }, R = (a, b) => { const [x, y] = [L(g(a)), L(g(b))].sort((p, q) => q - p); return (x + .05) / (y + .05); }; return { col: [g('page'), g('plane'), g('accent'), suite.f.strip.col.plane], words: Math.min(R('ink', 'page'), R('ink', 'hand'), R('ink', 'key'), R('on-main', 'main'), R('mark', 'plane'), R('soft', 'plane'), R('soft', 'page'), R('soft', 'hand'), R('soft', 'key')), marks: Math.min(R('accent', 'plane'), R('accent', 'page'), R('accent', 'hand'), R('accent', 'key')) }; });
  const dark = await read(); expect(dark.col).toEqual(['#161618', '#2c2c31', '#ff6b6b', '#2c2c31']); await page.locator('.sf-name').tap(); await page.getByRole('button', { name: 'Light' }).tap(); const light = await read(); expect(light.col).toEqual(['#e4e3df', '#f6f5f1', '#c9342f', '#f6f5f1']);
  for (const m of [dark, light]) { expect(m.words).toBeGreaterThanOrEqual(4.5); expect(m.marks).toBeGreaterThanOrEqual(3); } await page.reload(); await page.waitForFunction(() => suite.run.settled); expect((await read()).col).toEqual(light.col); await h.still(); await end();
});

test('the look: every corner is square, nothing has a shadow, and the only colour on the strip is one point', async ({ browser }) => {
  // the density of a phone: at 1 a desktop gives the edges of letters a colour
  const { page, h, end } = await open(browser, SIZES.phone, { deviceScaleFactor: 2 }), bad = [];
  const look = async where => bad.push(...(await page.evaluate(() => [...document.querySelectorAll('#app, #app *')].flatMap(e => [null, '::before', '::after'].map(p => [e, getComputedStyle(e, p), p])).filter(([, c]) => ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].some(k => parseFloat(c[k])) || c.boxShadow !== 'none' || c.textShadow !== 'none' || c.filter !== 'none').map(([e, , p]) => `${e.tagName}.${e.className}${p ?? ''}`))).map(x => `${where}: ${x}`));
  const colour = () => page.evaluate(() => { const c = document.querySelector('.sf-low .strip canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, x1 = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 40) { const x = i / 4 % c.width; x0 = Math.min(x0, x); x1 = Math.max(x1, x); n++; } return { n, wide: x1 - x0, mid: Math.abs((x0 + x1) / 2 - c.width / 2) }; });
  for (const k of ['mood', 'offer', 'near', 'finish']) { await h.choose(k); await h.wait(300); const c = await colour(); if (c.n < 10 || c.wide > 24 || c.mid > 2) bad.push(`${k}: colour on the strip ${JSON.stringify(c)}`); }
  await look('simple'); await page.locator('.stage canvas').tap(); await look('words'); await page.keyboard.press('Enter'); await page.getByRole('button', { name: 'Keep' }).tap(); await page.getByRole('radio', { name: 'Advanced' }).tap();
  for (const [s, tabs] of await page.evaluate(() => suite.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await page.evaluate(([s, t]) => suite.f.open(s, t), [s, t]); await look(`${s}, ${t}`); }
  await page.locator('.views button', { hasText: 'Kept' }).tap(); await look('kept'); await page.locator('.sf-name').tap(); await look('menu'); await page.locator('.sheet .sf-head button').tap(); await page.locator('.sf-out').tap(); await look('export'); expect([...new Set(bad)]).toEqual([]); await end();
});

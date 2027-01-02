// The desktop: 1024, 1440 and 1920 px, by mouse and by keys, with no touch. Every page is whole, no text is under 14 px, and what a finger does the mouse does too.
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { FIRST, same } from './hand.mjs';

test.describe('the desktop', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  const SIZES = [[1024, 768], [1440, 900], [1920, 1080]];
  const open = async (browser, [width, height]) => {
    const c = await browser.newContext({ viewport: { width, height }, colorScheme: 'dark', serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await c.newPage(), bad = []; page.setDefaultTimeout(9000); page.on('pageerror', e => bad.push(e.message)); await same(page); await page.goto(site.origin); await page.waitForFunction(() => vdo.run.settled || film.on, null, { timeout: FIRST });
    /** What is wrong on the page as it stands: text under 14 px, text that is cut or outside, a frame that has moved. */
    const look = async where => { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); bad.push(...(await page.evaluate(() => {
      const l = []; for (const e of document.querySelectorAll('body *')) {
        const s = getComputedStyle(e); if (e.closest('.strip-words, .sr') || s.visibility === 'hidden' || !e.getClientRects().length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const r = e.getBoundingClientRect(), t = `"${e.textContent.trim().slice(0, 24)}"`; if (parseFloat(s.fontSize) < 14) l.push(`${t} has ${s.fontSize}`); if (r.left < -.5 || r.right > innerWidth + .5) l.push(`${t} is outside`);
        const b = e.closest('button'); if (e.scrollWidth - e.clientWidth > 1 && s.display !== 'inline') l.push(`${t} is cut`); else if (b && (r.left < b.getBoundingClientRect().left - .5 || r.right > b.getBoundingClientRect().right + .5)) l.push(`${t} is wider than its key`);
      }
      const a = document.getElementById('app'); if (a.scrollTop || a.scrollLeft) l.push(`the frame has moved by ${a.scrollTop} px`); return l;
    })).map(x => `${where}: ${x}`)); };
    return { c, page, look, bad, end: async () => { expect([...new Set(bad)]).toEqual([]); await c.close(); } };
  };
  const play = async page => { await page.locator('#app .play-door').click(); /* the keys stay from the first moment: on a slow machine they had gone before the second picture came, and then the test found no key */ await page.waitForFunction(() => { if (!globalThis.play?.film) return false; play.idle = () => false; return true; }, null, { timeout: FIRST }); await page.waitForFunction(() => play.film.stats.shown > 1, null, { timeout: FIRST }); };
  /** All that the hands do in Play, as the film hears it. */
  const hears = page => page.evaluate(() => { globalThis.did = []; const act = play.act.bind(play); play.act = (...a) => { did.push(a); act(...a); }; }), did = page => page.evaluate(() => did.splice(0));

  for (const size of SIZES) test(`${size[0]}: every page of Watch is whole, with no text under 14 px`, async ({ browser }) => {
    test.setTimeout(60000); const { page, look, bad, end } = await open(browser, size); await look('Simple');
    // the figures and words that are drawn on the strip, for each thing that it sets. Its column is as wide on each desktop: one size is enough
    if (size === SIZES[0]) { bad.push(...await page.evaluate(() => { const s = vdo.f.strip, g = s.g, fill = g.fillText.bind(g), l = new Set(); let on = ''; g.fillText = (t, ...a) => { const z = parseFloat(g.font.match(/([\d.]+)px/)[1]); if (z < 14) l.add(`${on}: "${t}" is drawn with ${z} px`); fill(t, ...a); }; for (const theme of vdo.run.control('theme').steps(vdo.run.s)) { vdo.run.put(q => ({ ...q, work: { ...q.work, theme: theme.id } })); vdo.f.refresh(); s.words.forEach((w, i) => { on = w.k; s.pos = s.cur = i; s.draw(); }); } g.fillText = fill; return [...l]; })); await page.reload(); await page.waitForFunction(() => vdo.run.settled || film.on, null, { timeout: FIRST }); }
    await page.locator('.sf-out').click(); await look('Export'); await page.locator('.sf-out').click(); await page.locator('.sf-name').click(); await look('Settings'); await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Keep/ }).click();
    await page.getByRole('radio', { name: 'Advanced' }).click();
    for (const s of await page.evaluate(() => vdo.m.sections.map(s => s.name))) { const b = page.locator('.sf-sections button', { hasText: s }); if (await b.getAttribute('aria-expanded') !== 'true') await b.click(); await page.evaluate(() => { document.querySelectorAll('.rest').forEach(d => { d.open = true; }); }); await look(s); }
    // a word that comes does not lie on the views; Kept has no key for the picture that it hides
    await page.evaluate(() => vdo.say('Kept')); const t = await page.locator('.toast').boundingBox(), v = await page.locator('.views').boundingBox(); expect(t.y).toBeGreaterThanOrEqual(v.y + v.height);
    await page.locator('.views button', { hasText: 'Kept' }).click(); await look('Kept'); await expect(page.locator('.square')).toBeHidden(); await page.locator('.views button').first().click();
    // the key lies on the picture, as far from its two edges
    const c = await page.locator('.stage canvas').boundingBox(), q = await page.locator('.square').boundingBox(), right = c.x + c.width - q.x - q.width; expect(right).toBeGreaterThan(8); expect(Math.abs(right - (c.y + c.height - q.y - q.height))).toBeLessThan(1.5);
    await page.locator('.sf-out').click(); await look('Export in Advanced'); expect((await page.locator('.square').boundingBox()).x, 'nothing of the key looks out beside the sheet').toBeGreaterThanOrEqual((await page.locator('.sheet').boundingBox()).x); await page.keyboard.press('Escape'); await page.locator('.views button', { hasText: 'Full' }).click(); await look('Full'); await end();
  });

  // in four parts: a machine with no graphics chip took 40 to 60 s for all things at 1920, and the test may take 60
  for (const size of SIZES) for (const part of [0, 1, 2, 3]) test(`${size[0]}: Advanced opens at the thing that the strip had, and the frame stands still, part ${part + 1} of 4`, async ({ browser }) => {
    test.setTimeout(60000); const { page, look, end } = await open(browser, size);
    const all = await page.evaluate(() => vdo.f.strip.words.map(w => w.k).filter(k => !k.startsWith('vdo:'))); expect(all.length).toBeGreaterThan(8); for (const k of all.filter((_, i) => i % 4 === part)) { await page.evaluate(k => vdo.f.strip.choose(k), k); await page.waitForFunction(() => !vdo.f.strip.busy); await page.getByRole('radio', { name: 'Advanced' }).click(); await look(`Advanced from ${k}`); await page.getByRole('radio', { name: 'Simple' }).click(); }
    if (part) { await end(); return; } await page.evaluate(() => vdo.f.strip.choose('ground')); await page.waitForFunction(() => !vdo.f.strip.busy); await page.getByRole('radio', { name: 'Advanced' }).click(); expect(await page.evaluate(() => { const b = document.querySelector('.sf-body').getBoundingClientRect(), r = document.querySelector('[data-control=ground]').getBoundingClientRect(); return r.top >= b.top - 1 && r.top + 40 < b.bottom; }), 'the ground is in sight').toBe(true); await end();
  });

  for (const size of SIZES) test(`${size[0]}: every page of Play is whole, with no text under 14 px`, async ({ browser }) => {
    test.setTimeout(60000); const { c, page, look, end } = await open(browser, size); await play(page); await look('Play'); await page.locator('.play-theme').click(); const n = await page.locator('.play-banks button').count(); await page.locator('.play-theme').click();
    for (let i = 0; i < n; i++) { await page.locator('.play-theme').click(); await look('the themes'); await page.locator('.play-banks button').nth(i).click(); await look(`eight scenes, ${i + 1}`); }
    await page.locator('.play-tint').click(); await look('the colours'); await page.locator('.play-sign').click(); await look('the tempo');
    const [other] = await Promise.all([c.waitForEvent('page'), page.locator('.play-out').click()]); await page.waitForFunction(() => document.querySelector('.play.desk')); await look('the desk'); const note = await page.locator('.play-note').boundingBox(), place = await page.locator('.play-place').boundingBox(); expect(note.x).toBeGreaterThanOrEqual(place.x); expect(note.x + note.width, 'the word stands on the picture, not under the keys').toBeLessThanOrEqual(place.x + place.width);
    await page.locator('.play-tint').click(); await look('the colours of the desk'); await other.close(); await end();
  });

  for (const size of [[390, 844], [899, 800], [850, 390]]) test(`${size.join(' x ')}: Kept in Advanced has no key for the picture that it hides`, async ({ browser }) => {
    const { page, end } = await open(browser, size); await page.getByRole('button', { name: /^Keep/ }).click(); await page.getByRole('radio', { name: 'Advanced' }).click(); await expect(page.locator('.square')).toBeVisible();
    await page.locator('.views button', { hasText: 'Kept' }).click(); await expect(page.locator('.pic')).toHaveCount(1); await expect(page.locator('.square')).toBeHidden(); await page.locator('.views button').first().click(); await expect(page.locator('.square')).toBeVisible(); await end();
  });

  for (const size of [[850, 390], [720, 360], [640, 360]]) test(`${size.join(' x ')}: two screens on a phone on its side: the word stands on the picture, and no key covers it`, async ({ browser }) => {
    const { c, page, end } = await open(browser, size); await play(page); await page.locator('.play-sign').click(); const [other] = await Promise.all([c.waitForEvent('page'), page.locator('.play-out').click()]); await page.waitForFunction(() => document.querySelector('.play.desk.lies')); const word = page.locator('.play-note'); await expect(word).toBeVisible();
    const n = await word.boundingBox(), p = await page.locator('.play-place').boundingBox(); expect(n.x).toBeGreaterThanOrEqual(p.x); expect(n.x + n.width, 'not under the keys at the right').toBeLessThanOrEqual(p.x + p.width + .5); expect(n.y).toBeGreaterThanOrEqual(p.y); expect(n.y + n.height, 'not under the keys below').toBeLessThanOrEqual(p.y + p.height + .5);
    expect(await word.evaluate(e => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1), 'the word is whole').toBe(true); await other.close(); await end();
  });

  for (const size of [[390, 844], [899, 800]]) test(`${size[0]}: below 900 px the sizes and places are the old ones`, async ({ browser }) => {
    const { page, end } = await open(browser, size), read = l => page.evaluate(l => Object.fromEntries(l.map(([q, k]) => [q, getComputedStyle(document.querySelector(q))[k]])), l);
    await page.getByRole('radio', { name: 'Advanced' }).click(); expect(await read([['.hint', 'fontSize'], ['.sf-sections button', 'fontSize'], ['.square', 'bottom'], ['.sf-body', 'position']])).toEqual({ '.hint': '13px', '.sf-sections button': '13px', '.square': '20px', '.sf-body': 'static' }); expect(await read([['.square', 'right']])).toEqual({ '.square': '16px' });
    const wide = size[0] > size[1]; await play(page); expect(await read([['.play-loop', 'fontSize'], ['.pad span', 'fontSize'], ['.play-theme small', 'fontSize']])).toEqual({ '.play-loop': '11px', '.pad span': wide ? '13px' : '11px', '.play-theme small': '10px' }); await end();
  });

  test('the mouse on the strip: a drag moves it, and the other button does nothing', async ({ browser }) => {
    const { page, end } = await open(browser, SIZES[1]), v = () => page.evaluate(() => vdo.f.strip.word.get()); await page.evaluate(() => vdo.f.strip.choose('scene')); await page.waitForFunction(() => !vdo.f.strip.busy); const r = await page.locator('.strip-ruler').boundingBox(), x = r.x + 60, y = r.y + r.height / 2, u = await page.evaluate(() => vdo.f.strip.word.unit), from = await v();
    const drag = async (button, d) => { await page.mouse.move(x, y); await page.mouse.down({ button }); await page.mouse.move(x, y + d, { steps: 6 }); const held = await page.evaluate(() => vdo.f.strip.held); await page.waitForTimeout(120); await page.mouse.up({ button }); await page.waitForFunction(() => !vdo.f.strip.busy); return held; };
    expect(await drag('right', -u * 2)).toBeFalsy(); expect(await v()).toBe(from); expect(await drag('left', -u * 2)).toBe(true); expect(await v()).toBe(from - 2);
    const w = await page.locator('.strip-words').boundingBox(), k = await page.evaluate(() => vdo.f.strip.word.k); await page.mouse.move(w.x + 100, w.y + 300); await page.mouse.down({ button: 'right' }); await page.mouse.move(w.x + 100, w.y + 200, { steps: 4 }); await page.mouse.up({ button: 'right' }); await page.waitForFunction(() => !vdo.f.strip.busy); expect(await page.evaluate(() => vdo.f.strip.word.k)).toBe(k); await end();
  });

  test('Escape in Advanced leaves the panel, its place and the focus as they are', async ({ browser }) => {
    const { page, end } = await open(browser, SIZES[0]); await page.getByRole('radio', { name: 'Advanced' }).click(); const b = page.locator('.sf-body .ctl-mix button').last(); await b.focus(); const at = () => page.evaluate(() => [document.activeElement.textContent, document.querySelector('.sf-body').scrollTop]), was = await at(); expect(was[1]).toBeGreaterThan(0); await page.keyboard.press('Escape'); expect(await at()).toEqual(was);
    // the panel still answers
    const on = await b.getAttribute('aria-pressed'); await page.keyboard.press('Enter'); await expect(b).not.toHaveAttribute('aria-pressed', on); await end();
  });

  test('Play by mouse: hold and drag on the picture, the wheel as two fingers, an effect while it is held', async ({ browser }) => {
    const { page, end } = await open(browser, SIZES[1]); await play(page); await hears(page); const turned = () => page.evaluate(() => { const f = play.film; return f.fingers.turned(f.beat); });
    await page.mouse.move(500, 300); await page.mouse.down(); await page.mouse.move(700, 300, { steps: 3 }); expect(await page.evaluate(() => play.film.fingers.on)).toBe(true); await page.mouse.up(); expect((await did(page)).map(a => a[0])).toEqual(expect.arrayContaining(['down', 'move', 'up'])); expect(await page.evaluate(() => play.film.fingers.on)).toBe(false);
    await page.locator('.play-holds button', { hasText: 'Hold' }).click(); await page.mouse.move(500, 300); for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100); await expect.poll(async () => (await turned()).zoom).toBeGreaterThan(1.3); await page.mouse.wheel(200, 0); await expect.poll(async () => Math.abs((await turned()).turn)).toBeGreaterThan(.2);
    // with Shift the wheel turns, also in a browser that leaves the way in deltaY; it comes no nearer
    const [near, turns] = await page.evaluate(() => { did.length = 0; const go = o => { document.querySelector('.play-place').dispatchEvent(new WheelEvent('wheel', { clientX: 500, clientY: 300, bubbles: true, cancelable: true, ...o })); const [a, b] = did.slice(-2); return [a[2] - b[2], a[3] - b[3]]; }, a = go({ deltaX: 1 }), b = go({ deltaY: 200, shiftKey: true }); return [Math.hypot(...b) - Math.hypot(...a), Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0])]; }); expect(Math.abs(near)).toBeLessThan(.001); expect(Math.abs(turns)).toBeGreaterThan(.2);
    // the wheel rests: both fingers go, and Hold keeps what they did; without it the picture swings back
    await expect.poll(async () => (await did(page)).filter(a => a[0] === 'up').length).toBeGreaterThanOrEqual(2); await expect.poll(() => page.evaluate(() => play.film.fingers.pair)).toBe(null); expect((await turned()).zoom).toBeGreaterThan(1.3); await page.locator('.play-holds button', { hasText: 'Hold' }).click(); await expect.poll(async () => (await turned()).zoom).toBe(1);
    const g = await page.locator('.play-holds button').nth(0).boundingBox(), z = await page.locator('.play-holds button').nth(1).boundingBox(), held = () => page.evaluate(() => [...play.film.held]); await page.mouse.move(g.x + 9, g.y + 9); await page.mouse.down(); expect(await held()).toEqual(['glitch']); await page.mouse.move(z.x + 9, z.y + 9); expect(await held()).toEqual(['zoom']); await page.mouse.up(); expect(await held()).toEqual([]);
    const p = await page.locator('.play-pads').boundingBox(), bank = () => page.evaluate(() => play.bank.name), was = await bank(); await page.mouse.move(p.x + 700, p.y + 20); await page.mouse.down(); await page.mouse.move(p.x + 500, p.y + 20, { steps: 3 }); await page.mouse.up(); expect(await bank(), 'a swipe over the scenes').not.toBe(was); await end();
  });

  test('Play by keys: Tab reaches the picture, the arrows move a mark, Enter is the finger', async ({ browser }) => {
    const { page, end } = await open(browser, SIZES[1]); await play(page); await hears(page); const focus = () => page.evaluate(() => document.activeElement.matches('.play-place canvas')); for (let i = 0; i < 40 && !await focus(); i++) await page.keyboard.press('Tab'); expect(await focus()).toBe(true); expect(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)).toBe('solid');
    await page.keyboard.press('ArrowRight'); await expect(page.locator('.play-place .mark')).toBeVisible(); await page.keyboard.down('Enter'); expect(await page.evaluate(() => play.film.fingers.on)).toBe(true); await page.keyboard.press('Shift+ArrowUp'); await page.keyboard.up('Enter'); const l = await did(page), down = l.find(a => a[0] === 'down'), move = l.find(a => a[0] === 'move'); expect(down[2]).toBeGreaterThan(0); expect(move[3]).toBeGreaterThan(down[3]); expect(l.at(-1)[0]).toBe('up'); expect(await page.evaluate(() => play.film.fingers.on)).toBe(false);
    // the keys of Play still work there, and a mouse that takes over leaves no frame round the picture
    await page.keyboard.press('3'); expect((await did(page)).some(a => a[0] === 'call')).toBe(true); await page.mouse.click(400, 300); await expect(page.locator('.play-place .mark')).toHaveCount(0); expect(await focus()).toBe(false); expect(await page.evaluate(() => getComputedStyle(document.querySelector('.play-place canvas')).outlineStyle)).toBe('none'); await end();
  });
});

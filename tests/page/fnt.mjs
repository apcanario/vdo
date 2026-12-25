// fnt in the suite, beside the real fnt of the same commit, and the way of its font into rstr.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { realFnt, serve } from '../real/serve.mjs';
import { hand, same } from './hand.mjs';

const SIZES = { small: [360, 640], phone: [390, 844], side: [1024, 768], wide: [1180, 820] };
test.describe('fnt', () => { test.describe.configure({ mode: 'parallel' });
  let site, real; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => { site.close(); real?.close(); });
  const open = async (browser, [width, height] = SIZES.phone, o = {}) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', acceptDownloads: true, ...o }), page = await c.newPage(), bad = []; page.setDefaultTimeout(8000); page.on('pageerror', e => bad.push(e.message)); page.on('request', r => { if (!r.url().startsWith(site.origin) && !r.url().startsWith('blob:')) bad.push(`asks ${r.url()}`); });
    await same(page); await page.goto(site.origin); await page.evaluate(() => suite.go('fnt')); await page.waitForFunction(() => suite.run.settled); return { page, c, h: await hand(page), view: (view, letter) => page.evaluate(([view, letter]) => suite.run.put(s => ({ ...s, desk: { ...s.desk, view, ...(letter ? { letter } : {}) } })), [view, letter]), end: async () => { expect(bad).toEqual([]); await c.close(); } };
  };

  test('the same settings give the same font file as the real app, byte for byte, and the same letters on the screen', async ({ browser }) => {
    test.setTimeout(180000); real = await realFnt(); const { page, end } = await open(browser), c = await browser.newContext({ acceptDownloads: true, serviceWorkers: 'block' }), others = await Promise.all([1, 2, 3].map(() => c.newPage())), [first] = others, wrong = []; for (const q of others) q.on('pageerror', e => wrong.push(e.message));
    // the last font that the real app made for its own page
    await c.addInitScript(() => { const F = FontFace; globalThis.FontFace = class extends F { constructor(n, b, d) { super(n, b, d); if (typeof b !== 'string') globalThis.made = new Uint8Array(b).slice(); } }; }); await Promise.all(others.map(q => q.goto(real.origin))); await first.waitForFunction(() => history.state?.store); const pack = await first.evaluate(() => history.state), sum = b => createHash('sha256').update(b).digest('hex');
    // the six tests of the real app, the start, the ends of all sliders, forms with and without the mix, and twelve of Shuffle
    const list = await page.evaluate(() => { const out = [], by = id => suite.run.control(id), s0 = suite.m.start(), add = s => out.push(s.work.s); for (let i = 0; i < 6; i++) add(by('from').set(s0, i, null)); add(s0);
      const all = v => suite.m.controls.filter(c => c.kind === 'range').reduce((s, c) => c.set(s, v, null), s0); add(all(100)); add(by('weight').set(all(0), 30, null)); let d = by('boxes').flip(s0, 6, null); d = by('boxes').flip(d, 7, null); add(d); add(by('boxes').flip(d, 10, null)); add(by('g').set(by('a').set(by('bends').set(s0, 1, null), 1, null), 1, null)); let s = s0; for (let i = 0; i < 12; i++) { s = suite.m.main.run(s); add(s); } return out; });
    expect(list.length).toBe(24);
    // three pages of the real app side by side, each with a third of the list
    await Promise.all(others.map(async (other, lane) => { for (const [i, s] of list.entries()) { if (i % 3 !== lane) continue;
      const at = i < 6 ? i : 6, store = [...pack.store.slice(0, 6), ...(i < 6 ? [] : [{ name: 'Mine 1', s, marks: [], seen: true, test: false }])];
      await other.evaluate(m => { history.replaceState(m, ''); }, { ...pack, store, at, mines: i < 6 ? 0 : 1, say: 'Raogevx' }); await other.reload(); await other.waitForFunction(() => globalThis.made && history.state?.store); await other.evaluate(() => { delete globalThis.saved; });
      const [d] = await Promise.all([other.waitForEvent('download'), other.locator('#save').click()]), its = readFileSync(await d.path());
      const mine = await page.evaluate(async s => { const [f] = await suite.run.bench.ask({ do: 'make', s: { work: { ...suite.run.s.work, s }, desk: suite.run.s.desk } }, 0), b = new Uint8Array(await f.bytes.arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return { name: f.name, bytes: btoa(t) }; }, s);
      expect(mine.name, `setting ${i}`).toBe(d.suggestedFilename()); expect(sum(Buffer.from(mine.bytes, 'base64')), `the file ${mine.name} of ${JSON.stringify(s)}`).toBe(sum(its));
      // and the picture: the word of the mirror over the same word in the font that the real page shows
      if (i % 2) continue; const font = await other.evaluate(() => Array.from(globalThis.made)); 
      const off = await page.evaluate(async ([bytes, i, s]) => {
        const name = `real${i}`, face = new FontFace(name, new Uint8Array(bytes)); await face.load(); document.fonts.add(face);
        const w = 1800, h = 900, q = suite.m.start(), a = document.createElement('canvas'); a.width = w; a.height = h; a.getContext('2d').drawImage((await suite.run.bench.ask({ do: 'draw', s: { ...q, work: { ...q.work, s, text: 'Raogevx', sheet: 6 } }, w, h, for: 'work', ink: {} }, 0)).picture, 0, 0); const ink = c => { const d = c.getContext('2d').getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let p = 0; p < o.length; p++) if (d[p * 4] < 128) { o[p] = 1; const x = p % w, y = p / w | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } return { o, x0, y0, x1, y1 }; };
        const A = ink(a), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.textRendering = 'geometricPrecision';
        // measured on its ink: the box that the browser gives for a text is a little larger than the text
        const set = (size, x, y) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.font = `${size}px ${name}`; g.fillText('Raogevx', x, y); return ink(c); }; let size = 300, x = 100, y = 500; for (let k = 0; k < 4; k++) { const Q = set(size, x, y), z = (A.x1 - A.x0) / (Q.x1 - Q.x0); x = A.x0 - (Q.x0 - x) * z; y = A.y1 - (Q.y1 - y) * z; size *= z; } set(size, x, y);
        const B = ink(c); let n = 0, all = 0; for (let p = 0; p < A.o.length; p++) { all += A.o[p]; if (A.o[p] !== B.o[p]) n++; } return { box: Math.max(Math.abs(A.y0 - B.y0), Math.abs(A.x1 - B.x1)), edge: n / (A.x1 - A.x0) / 7, all };
      }, [font, i, s]);
      expect(off.all, 'there is ink').toBeGreaterThan(5000); expect(off.box, `setting ${i}: the same width and height ${JSON.stringify(off)}`).toBeLessThanOrEqual(2); expect(off.edge, `setting ${i}: ${JSON.stringify(off)}`).toBeLessThan(.5);
    } }));
    expect(wrong).toEqual([]); await c.close(); await end();
  });

  test('every control of Advanced changes the letters, and nothing breaks', async ({ browser }) => {
    const { page, end } = await open(browser), r = await page.evaluate(async () => {
      const r = suite.run, bad = [], seen = [], pic = async s => { const a = await r.bench.ask({ do: 'draw', s, w: 500, h: 400, for: 'work', ink: {} }, 0), c = document.createElement('canvas'); c.width = 500; c.height = 400; const g = c.getContext('2d'); g.drawImage(a.picture, 0, 0); const d = g.getImageData(0, 0, 500, 400).data; let h = 7; for (let i = 0; i < d.length; i += 4) h = Math.imul(h, 31) + d[i] | 0; return h; };
      const s0 = r.m.start(); s0.work.text = 'Rag Weft AVON'; const with60 = r.control('serifs').set(s0, 60, null), QUIET = ['wrong', 'title', 'para', 'letter'];
      for (const c of r.m.controls) for (const s of [s0, with60]) { if (!(c.there?.(s, null) ?? true) || c.kind === 'act') continue; seen.push(c.id); const was = await pic(s); let any = false, tries = c.kind === 'range' ? [0, 25, 75, 100].map(v => c.set(s, v, null)) : c.kind === 'steps' ? c.steps(s, null).slice(0, 12).map((_, i) => c.set(s, i, null)) : c.kind === 'mix' ? c.steps(s, null).map((_, i) => c.flip(s, i, null)) : [c.set(s, 'Paper', null)];
        const looks = new Set([was]); for (const t of tries) looks.add(await pic(t)); any = looks.size > 1; if (!any && !QUIET.includes(c.id)) bad.push(`${c.id} changes nothing`); if (c.kind === 'range' && looks.size < 3) bad.push(`${c.id}: ${looks.size} looks`); }
      return { bad, seen: new Set(seen).size, all: r.m.controls.filter(c => c.kind !== 'act').length };
    }); expect(r.bad).toEqual([]); expect(r.seen).toBe(r.all); await end();
  });

  test('the letters follow the finger while it is down, and are exact when it rests', async ({ browser }) => {
    const { page, h, end } = await open(browser); await h.choose('weight'); const r = await page.locator('.strip-ruler').boundingBox(), y = r.y + r.height / 2, n = () => page.evaluate(() => [+suite.run.stage.dataset.drawn, suite.run.s.work.s.weight, suite.f.strip.busy, suite.run.settled]), a = await n();
    await h.t('touchStart', 300, y); for (let i = 1; i <= 12; i++) { await h.t('touchMove', 300 - i * 16, y); await h.wait(16); } await h.wait(120); const b = await n(); expect(b[1]).toBeGreaterThan(a[1]); expect(b[2], 'the finger is still down').toBe(true); expect(b[0] - a[0], 'pictures while it moves').toBeGreaterThan(4); await h.t('touchEnd'); await h.drawn(); expect((await n())[3]).toBe(true); expect(await page.evaluate(() => suite.run.undo.length), 'one touch is one step').toBe(1); await end();
  });

  test('the finger never waits: the strip moves in its frame while pages of letters are drawn', { tag: '@alone' }, async ({ browser }) => {
    const { page, h, view, end } = await open(browser); await view('page'); await h.drawn(); await h.choose('weight'); expect(await page.evaluate(() => suite.run.bench.at)).toBe('worker');
    await page.evaluate(() => { const s = suite.run; globalThis.late = []; globalThis.sets = []; globalThis.busy = 0; const p = suite.f.strip, draw = p.draw.bind(p); let t = 0; p.rule.addEventListener('pointermove', () => { t ||= performance.now(); if (s.bench.now) busy++; }); p.draw = () => { draw(); if (t) { late.push(performance.now() - t); t = 0; } }; const put = s.put.bind(s); s.put = (...a) => { const q = performance.now(); put(...a); sets.push(performance.now() - q); };
      for (let i = 0; i < 80; i++) void s.bench.ask({ do: 'draw', s: { ...s.s, work: { ...s.s.work, s: { ...s.s.work.s, corners: 60, print: 60, trap: 60, weight: i } } }, w: 1170, h: 1600, for: 'work', ink: {} }, 1).catch(() => {}); });
    for (const d of [150, -150, 200]) await h.swipe(d); const q = await page.evaluate(() => ({ late, busy, sets })); expect(q.busy).toBeGreaterThan(10); const mid = l => l.sort((a, b) => a - b)[l.length >> 1]; console.log(`fnt: finger to strip, half of them under ${mid(q.late).toFixed(1)} ms; a change takes ${mid(q.sets).toFixed(2)} ms, the slowest ${q.sets.at(-1).toFixed(1)} ms`); expect(mid(q.late)).toBeLessThan(20); expect(mid(q.sets)).toBeLessThan(8); await end();
  });

  test('a letter, a word, a page: touch, keys, own words; a look is no step of undo', async ({ browser }) => {
    const { page, h, end } = await open(browser), stage = page.locator('.stage canvas'), line = page.locator('.line input'), pic = () => page.evaluate(() => suite.run.stage.toDataURL()), steps = () => page.evaluate(() => suite.run.undo.length);
    const words = await pic(); await h.choose('view'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('ArrowLeft'); await h.drawn(); expect((await h.state()).desk.view).toBe('letter'); expect(await pic()).not.toBe(words); expect(await page.evaluate(() => suite.f.strip.words.map(w => w.k))).toContain('letter'); expect(await steps()).toBe(0); await expect(stage).toHaveAttribute('aria-label', /^Letter .*: a$/);
    const b = await stage.boundingBox(); await page.touchscreen.tap(b.x + b.width * .8, b.y + 100); await h.drawn(); expect((await h.state()).desk.letter).toBe('b'); await page.touchscreen.tap(b.x + b.width * .2, b.y + 100); expect((await h.state()).desk.letter).toBe('a');
    await h.choose('letter'); await h.swipe(78 * 3); await h.drawn(); expect((await h.state()).desk.letter).toBe('d'); expect(await steps()).toBe(0);
    await page.getByRole('button', { name: 'Your text' }).tap(); await expect(line).toBeFocused(); expect((await h.state()).desk.view).toBe('word'); await line.press('Control+a'); await page.keyboard.type('Zebra 9', { delay: 15 }); await h.drawn(); expect((await h.state()).work.text).toBe('Zebra 9'); await page.keyboard.press('Enter'); expect(await steps(), 'typing is one step').toBe(1);
    await stage.tap(); await line.press('Control+a'); await page.keyboard.type('Ж'); await h.drawn(); await expect(page.locator('.note')).toHaveText('Not drawn yet: Ж'); await page.keyboard.press('Enter');
    await h.choose('view'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('End'); await h.drawn(); expect((await h.state()).desk.view).toBe('page'); await expect(page.locator('.note')).toBeHidden(); await page.touchscreen.tap(b.x + 60, b.y + 60); await expect(line).toHaveValue('Rivers and Paper'); await page.keyboard.press('Escape'); await page.touchscreen.tap(b.x + 60, b.y + b.height * .6); await expect(line).toHaveValue(/^A page needs/); await page.keyboard.press('Escape'); await end();
  });

  test('Advanced: the row of views follows, one letter gets its form, serifs shut the boxes, and one act opens them', async ({ browser }) => {
    const { page, h, end } = await open(browser), at = (s, t) => page.evaluate(([s, t]) => suite.f.open(s, t), [s, t]), form = page.locator('[data-control=form] button'); await page.getByRole('radio', { name: 'Advanced' }).tap(); await at('Letters', 'One letter');
    await page.locator('[data-control=which] .strip-ruler').focus(); await page.keyboard.press('Home'); await h.wait(300); await expect(page.locator('.views button', { hasText: 'Letter' })).toHaveAttribute('aria-pressed', 'true'); await form.filter({ hasText: 'Dot' }).tap(); await h.drawn(); expect((await h.state()).work.s.deco).toEqual({ forms: { A: 'dot' }, two: false }); await page.getByRole('button', { name: 'All plain' }).tap(); expect('deco' in (await h.state()).work.s).toBe(false);
    await at('Serifs', 'Serifs'); await page.locator('[data-control=serifs] input').focus(); await page.keyboard.press('PageUp'); await h.wait(100); expect((await h.state()).work.s.serifs).toBeGreaterThan(0); await expect(page.locator('[data-control=thick] input')).toBeVisible();
    await at('Letters', 'Decorative'); await expect(page.locator('[data-control=boxes] button')).toHaveCount(0); await page.getByRole('button', { name: 'Set serifs to 0' }).tap(); await expect(page.locator('[data-control=boxes] button')).toHaveCount(11); await page.locator('[data-control=boxes] button', { hasText: 'Closed tops' }).tap(); await page.locator('.views button', { hasText: 'Word' }).tap(); await h.drawn(); await expect(page.locator('.note')).toHaveText('No changed letter is in your text. Type a capital U V W Y');
    await page.locator('.views button', { hasText: 'Full' }).tap(); await expect(page.locator('.full canvas[data-sharp]')).toBeVisible(); await page.keyboard.press('Escape'); await end();
  });

  test('after a flick the first tap counts; light mode reaches the menu; the line for words goes with its view', async ({ browser }) => {
    const { page, h, view, end } = await open(browser), n = () => page.evaluate(() => suite.run.s.work.sheet), b = await page.locator('.sf-acts .main').boundingBox();
    for (const where of ['.strip-ruler', '.strip-words']) for (const d of [150, -150]) { const was = await n(); await h.swipe(d, false, where); await h.wait(150); await h.t('touchStart', b.x + 50, b.y + 20); await h.t('touchEnd'); await expect.poll(n, `the tap after a flick on ${where}`).not.toBe(was); await h.still(); }
    await page.getByRole('button', { name: 'Your text' }).tap(); await expect(page.locator('.line')).toBeVisible(); await view('page'); await expect(page.locator('.line')).toHaveCount(0);
    await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.evaluate(() => suite.run.put(s => suite.run.control('form').set(s, 1, null))); await expect(page.locator('.views button', { hasText: 'Letter' })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.sf-name').tap(); const dark = () => page.evaluate(() => { const c = document.querySelector('canvas[data-sign=fnt]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 60) k++; return k; }); expect(await dark()).toBe(0); await page.locator('.sheet button', { hasText: 'Light' }).tap(); expect(await dark()).toBeGreaterThan(20); await page.locator('.sheet .sf-head button').tap(); await page.locator('.sf-name').tap(); expect(await dark()).toBeGreaterThan(20); await end();
  });

  test('Shuffle, Undo, Keep, and all of it after a new start', async ({ browser }) => {
    const { page, h, end } = await open(browser), main = page.locator('.sf-acts .main'), a = (await h.state()).work; await main.tap(); await main.tap(); await h.drawn(); const b = (await h.state()).work; expect(b.s).not.toEqual(a.s); expect(b.text).toBe(a.text); await page.getByRole('button', { name: /^Keep/ }).tap(); await page.getByRole('button', { name: 'Undo' }).tap(); await page.getByRole('button', { name: 'Undo' }).tap(); await h.drawn(); expect((await h.state()).work).toEqual(a);
    await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => suite.run.settled); expect(await page.evaluate(() => suite.m.id)).toBe('fnt'); expect((await h.state()).work).toEqual(a); await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.views button', { hasText: 'Kept' }).tap(); await page.locator('.pic canvas[data-on]').first().tap(); await h.drawn(); expect((await h.state()).work).toEqual(b); await end();
  });

  test('Save on the strip gives the font file, and the result can be copied', async ({ browser }) => {
    const { page, h, end } = await open(browser, SIZES.phone, { permissions: ['clipboard-read', 'clipboard-write'] }); await page.locator('.sf-out').tap(); await h.still(); const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save' }).tap()]); expect(d.suggestedFilename()).toMatch(/^Letter-Mine-1-[0-9A-Z]{3}\.ttf$/); expect(readFileSync(await d.path()).readUInt32BE(0)).toBe(0x10000);
    await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.sf-name').tap(); await page.locator('[data-control=wrong] button').first().tap(); await page.getByRole('button', { name: 'Copy your result' }).tap(); expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/Mine 1 \(weight 35.*\): wrong a\./); await end();
  });

  test('the way into rstr: by touch, in use at once, one step of undo; what changes in fnt is there when the person comes back', async ({ browser }) => {
    test.setTimeout(60000); const { page, h, end } = await open(browser), main = page.locator('.sf-acts .main'), used = () => page.evaluate(() => ({ app: suite.m.id, pairing: suite.run.n?.scene?.pairing, title: suite.run.n?.scene?.items.filter(i => i.kind === 'text' && i.slot === 'title').some(i => i.font.family.includes('My letters')), note: suite.run.n?.note, undo: suite.run.undo.length, work: JSON.stringify(suite.run.s.work) })), pic = () => page.evaluate(() => suite.run.stage.toDataURL());
    const go = async name => { await page.locator('.sf-name').tap(); await h.still(); const i = await page.evaluate(n => [...Array(6).keys()].find(i => suite.f.strip.words[0].say(i) === n), name); await page.locator('.strip-ruler').focus(); await page.keyboard.press('Home'); for (let k = 0; k < i; k++) { await page.keyboard.press('ArrowRight'); await h.wait(60); } await h.still(); await page.getByRole('button', { name: `Open ${name}` }).tap(); await page.waitForFunction(n => suite.m.id === n && suite.run.settled && suite.run.bench.idle, name); };
    await go('rstr'); const plain = await used(), poster = await pic(); await go('fnt'); await page.evaluate(() => suite.run.put(s => suite.run.control('weight').set(s, 90, null)));
    await page.locator('.sf-out').tap(); await h.still(); await page.locator('.strip-ruler').focus(); await page.keyboard.press('End'); await h.still(); await page.getByRole('button', { name: 'Use in rstr' }).tap(); await page.waitForFunction(() => suite.m.id === 'rstr' && suite.run.n?.scene.pairing === 'own:My letters' && suite.run.settled); await expect(page.locator('.toast')).toHaveText('My letters from fnt is in use'); expect((await h.word()).k).toBe('pairing');
    const one = await used(), first = await pic(); expect([one.title, one.note, one.undo]).toEqual([true, '', 1]); expect(first).not.toBe(poster);
    await page.getByRole('button', { name: 'Undo' }).tap(); await h.drawn(); expect((await used()).work).toBe(plain.work); expect((await used()).undo).toBe(0);
    // again, and now fnt goes on
    await go('fnt'); await page.locator('.sf-out').tap(); await h.still(); await page.locator('.strip-ruler').focus(); await page.keyboard.press('End'); await h.still(); await page.getByRole('button', { name: 'Use in rstr' }).tap(); await page.waitForFunction(() => suite.m.id === 'rstr' && suite.run.n?.scene.pairing === 'own:My letters' && suite.run.settled); const two = await used();
    await go('fnt'); await h.choose('weight'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('Home'); await h.drawn(); await go('rstr'); await expect.poll(async () => await pic() !== first, { timeout: 10000 }).toBe(true); await h.drawn(); const now = await used(); expect([now.pairing, now.title, now.undo, now.work]).toEqual(['own:My letters', true, two.undo, two.work]);
    // the font of now is still there after a new start, and a change in between is not lost
    const thin = await pic(); await go('fnt'); await h.choose('serifs'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('End'); await h.drawn(); await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => suite.run.settled); await go('rstr'); await expect.poll(async () => { const q = await used(); return q.pairing === 'own:My letters' && await pic() !== thin; }, { timeout: 10000 }).toBe(true);
    expect((await page.evaluate(() => indexedDB.databases())).map(d => d.name).every(n => n.startsWith('suite.'))).toBe(true); await end();
  });

  for (const [name, size] of Object.entries(SIZES)) test(`${name}: every button is 44 px, whole and on the screen; square, no shadow; keys`, async ({ browser }) => {
    const { page, h, view, end } = await open(browser, size), bad = [], side = size[0] >= 900; expect(await h.upright()).toBe(side);
    const look = async where => bad.push(...(await page.evaluate(() => { const l = [...document.querySelectorAll('#app button, #app input, #app summary, #app textarea')].filter(e => !e.closest('.strip-words') && e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent || e.getAttribute('aria-labelledby') || e.type, e.getBoundingClientRect(), e.tagName === 'BUTTON' ? e.scrollWidth - e.clientWidth : 0]).filter(([, q, o]) => q.width < 43.9 || q.height < 43.9 || q.left < -.5 || q.right > innerWidth + .5 || o > 1).map(([t, q]) => `${t} ${Math.round(q.width)}x${Math.round(q.height)}`); return [...l, ...[...document.querySelectorAll('#app *')].filter(e => { const c = getComputedStyle(e); return parseFloat(c.borderTopLeftRadius) || c.boxShadow !== 'none'; }).map(e => `${e.tagName}.${e.className} is not flat`)]; })).map(x => `${where}: ${x}`));
    for (const v of ['letter', 'page', 'word']) { await view(v); await h.drawn(); await look(v); } await page.locator('.sf-out').tap(); await h.still(); await look('export, simple'); await page.getByRole('button', { name: 'Back' }).tap();
    for (const k of ['weight', 'square', 'view']) { await h.choose(k); await page.locator('.strip-ruler').focus(); await page.keyboard.press('Home'); await h.still(); expect((await h.word()).v, k).toBe(0); await page.keyboard.press(side ? 'ArrowUp' : 'ArrowRight'); await h.still(); expect((await h.word()).v, k).toBe(1); }
    await page.getByRole('radio', { name: 'Advanced' }).tap(); for (const [s, tabs] of await page.evaluate(() => suite.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await page.evaluate(([s, t]) => suite.f.open(s, t), [s, t]); await page.evaluate(() => document.querySelectorAll('.rest').forEach(d => { d.open = true; })); await look(`${s}, ${t}`); const q = await page.locator('.stage canvas').boundingBox(); if (q.height < 60) bad.push(`${s}, ${t}: the letters have ${Math.round(q.height)} px`); }
    await page.locator('.sf-name').tap(); await look('menu'); await page.locator('.sheet .sf-head button').tap(); await page.locator('.sf-out').tap(); await look('export'); expect(bad).toEqual([]); await end();
  });

  test('less motion: nothing moves by itself, and the value is there at once', async ({ browser }) => {
    const { page, h, end } = await open(browser, SIZES.phone, { reducedMotion: 'reduce' }); await page.waitForTimeout(500); const a = await page.screenshot(); await page.waitForTimeout(500); expect(a.equals(await page.screenshot())).toBe(true); await h.choose('weight'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('PageUp'); await page.waitForTimeout(60); expect(await page.evaluate(() => [suite.f.strip.word.get(), suite.f.strip.busy, document.getAnimations().length])).toEqual([36, false, 0]); await end();
  });
});

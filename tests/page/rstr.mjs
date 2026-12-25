// rstr in the suite, beside the real rstr of the same commit.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { realRstr, serve } from '../real/serve.mjs';
import { hand, same } from './hand.mjs';

test.describe('rstr', () => { test.describe.configure({ mode: 'parallel' });
  let site, real; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => { site.close(); real?.close(); });
  const open = async (browser, o = {}) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', acceptDownloads: true, ...o }), page = await c.newPage(); await same(page); await page.goto(site.origin); await page.waitForFunction(() => suite.run.settled); return { page, h: await hand(page), c }; };

  test('the same settings give the same poster and the same file as the real app, byte for byte', async ({ browser }) => {
    test.setTimeout(90000); real = await realRstr();
    const { page, c } = await open(browser), other = await c.newPage(); await other.route(u => u.origin !== real.origin, r => r.abort()); await other.goto(real.origin); await other.waitForFunction(() => globalThis.__rstr?.app); await other.evaluate(() => __rstr.ready ?? 0);
    // designs of every mood, style, format, finish and mode, from fixed seeds
    const specs = await page.evaluate(() => { const start = suite.m.start().work, by = id => suite.run.control(id), out = []; let n = 11; const seed = () => (n = Math.imul(n ^ (n >>> 15), 2246822519) + 40503 >>> 0);
      for (const [id, len] of [['mood', 6], ['style', 6]]) for (let i = 0; i < len; i++) for (let k = 0; k < 2; k++) { let s = { ...suite.run.s, work: { ...start, seeds: { layout: seed(), colour: seed(), graphic: seed(), type: seed() } } }; s = by('format').set(s, (i + k) % 4, null); s = by('mode').set(s, (i + k) % 2, null); s = by('finish').set(s, (i * 2 + k) % 5, null); s = by('marks').set(s, i % 3, null); s = by(id).set(s, i, null); out.push(s.work); } return out; });
    expect(specs.length).toBe(24);
    const hash = `(d => { let h = 2166136261; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + ':' + d.length; })`;
    for (const [i, spec] of specs.entries()) {
      const mine = await page.evaluate(async ([spec, hash]) => { const s = { ...suite.run.s, work: spec }, [w, h] = suite.m.work.shape(s), a = await suite.run.bench.ask({ do: 'draw', s, w, h, for: 'work', ink: {} }, 0), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(a.picture, 0, 0); return { hash: eval(hash)(g.getImageData(0, 0, w, h).data), pairing: a.n.scene.pairing, note: a.n.note }; }, [spec, hash]);
      const its = await other.evaluate(async spec => { __rstr.app.load(spec); await new Promise(r => setTimeout(r, 0)); for (let i = 0; i < 400; i++) { await __rstr.idle(); if (JSON.stringify(__rstr.app.state().spec) === JSON.stringify(spec)) break; await new Promise(r => setTimeout(r, 10)); } await __rstr.idle(); return { hash: __rstr.app.stage(), pairing: __rstr.drawn?.()?.pairing }; }, spec);
      expect(mine.hash, `design ${i}: ${spec.style} ${spec.format} ${spec.finish} ${mine.pairing} ${mine.note}`).toBe(its.hash);
    }
    for (const [i, kind, size] of [[0, 'jpeg', '1x'], [5, 'png', '1x'], [14, 'webp', '2x']]) {
      const spec = specs[i], mine = await page.evaluate(async ([spec, kind, size]) => { const s = { work: spec, desk: { ...suite.run.s.desk, out: { formats: [], size, bleed: false, kind } } }, [f] = await suite.run.bench.ask({ do: 'make', s }, 0), b = new Uint8Array(await f.bytes.arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return [f.name, btoa(t)]; }, [spec, kind, size]);
      const its = await other.evaluate(async ([spec, kind, size]) => [__rstr.export.name(spec, size, false, kind), (await __rstr.export.url(spec, size, false, kind)).split(',')[1]], [spec, kind, size]), sum = t => createHash('sha256').update(t).digest('hex');
      expect(mine[0]).toBe(its[0]); expect(sum(mine[1]), `the file ${mine[0]}`).toBe(sum(its[1]));
    }
    await c.close();
  });

  test('what Shuffle has just made has the letters of the real app: its font was asked for a moment ago', async ({ browser }) => {
    test.setTimeout(60000); const real = await realRstr('rstr-shuffle'), { page, c } = await open(browser), other = await c.newPage(); await other.route(u => u.origin !== real.origin, r => r.abort()); await other.goto(real.origin); await other.waitForFunction(() => globalThis.__rstr?.app);
    const hash = `(d => { let h = 2166136261; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + ':' + d.length; })`;
    for (let i = 0; i < 18; i++) {
      await page.bringToFront(); await page.locator('.sf-acts .main').tap(); await page.waitForFunction(n => suite.run.undo.length >= n && suite.run.settled, i + 1);
      // the last ones: a swipe of Mood to Raw, a style with other rules for its fonts
      if (i > 13) { await page.evaluate(() => { const r = suite.run, c = r.control('mood'); r.put(s => c.set(s, 2, r.n)); r.put(s => c.set(s, 3, r.n)); }); await page.waitForFunction(() => suite.run.settled); }
      const mine = await page.evaluate(async hash => { const s = suite.run.s, [w, h] = suite.m.work.shape(s), a = await suite.run.bench.ask({ do: 'draw', s, w, h, for: 'work', ink: {} }, 0), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(a.picture, 0, 0); return { spec: s.work, hash: eval(hash)(g.getImageData(0, 0, w, h).data), pairing: a.n.scene.pairing }; }, hash);
      const its = await other.evaluate(async spec => { __rstr.app.load(spec); await new Promise(r => setTimeout(r, 0)); for (let i = 0; i < 400; i++) { await __rstr.idle(); if (JSON.stringify(__rstr.app.state().spec) === JSON.stringify(spec)) break; await new Promise(r => setTimeout(r, 10)); } await __rstr.idle(); return __rstr.app.stage(); }, mine.spec);
      expect.soft(mine.hash, `after Shuffle ${i}: ${mine.spec.style} ${mine.pairing}`).toBe(its);
    }
    real.close(); await c.close();
  });

  test('the finger never waits: the strip moves in the same frame while the bench is busy', { tag: '@alone' }, async ({ browser }) => {
    const { page, h, c } = await open(browser); await h.choose('mood'); expect(await page.evaluate(() => suite.run.bench.at)).toBe('worker');
    await page.evaluate(() => { const s = suite.run; globalThis.late = []; globalThis.busy = 0; const p = suite.f.strip, draw = p.draw.bind(p); let t = 0; p.rule.addEventListener('pointermove', () => { t ||= performance.now(); if (s.bench.now) busy++; }); p.draw = () => { draw(); if (t) { late.push(performance.now() - t); t = 0; } };
      // forty large drawings wait on the bench
      for (let i = 0; i < 40; i++) void s.bench.ask({ do: 'draw', s: { ...s.s, work: { ...s.s.work, finish: 'grunge', seeds: { ...s.s.work.seeds, layout: i } } }, w: 1080, h: 1440, for: 'work', ink: {} }, 1).catch(() => {}); });
    const at = (await h.word()).v; for (const d of [150, -150, 200]) await h.swipe(d); const q = await page.evaluate(() => ({ late, busy, wait: suite.run.bench.wait.length })); expect(q.busy, 'the bench worked while the finger moved').toBeGreaterThan(10); expect(q.late.length).toBeGreaterThan(8);
    const l = q.late.sort((a, b) => a - b), mid = l[l.length >> 1]; console.log(`finger to strip: half of them under ${mid.toFixed(1)} ms, the slowest ${l.at(-1).toFixed(1)} ms, with ${q.wait} drawings waiting`); expect(mid).toBeLessThan(20); await h.still(); expect((await h.word()).v).not.toBe(at); await c.close();
  });

  test('the poster follows the strip in the frame of the finger: the ones beside it are made ahead', { tag: '@alone' }, async ({ browser }) => {
    const { page, h, c } = await open(browser); await h.choose('mood'); await page.waitForFunction(() => suite.run.bench.idle && !suite.f.strip.busy);
    const u = await page.evaluate(() => suite.f.strip.word.unit), r = await page.locator('.strip-ruler').boundingBox(), y = r.y + r.height / 2, drawn = () => page.evaluate(() => [+suite.run.stage.dataset.drawn, suite.run.s.work.pick.mood, suite.f.strip.busy]), a = await drawn();
    await h.t('touchStart', 300, y); for (let i = 1; i <= 6; i++) await h.t('touchMove', 300 - u * i / 8, y); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); const b = await drawn(); expect(b[1]).not.toBe(a[1]); expect(b[2], 'the finger is still down').toBe(true); expect(b[0], 'and the other poster stands there').toBeGreaterThan(a[0]); await h.t('touchEnd'); await h.drawn(); await c.close();
  });

  test('Type stays under the point through ten shuffles, and a screen reader hears the font of now', async ({ browser }) => {
    const { page, h, c } = await open(browser); await h.choose('pairing'); for (let i = 1; i <= 10; i++) { await page.locator('.sf-acts .main').tap(); await page.waitForFunction(n => suite.run.undo.length === n, i); expect((await h.word()).k).toBe('pairing'); } await h.drawn(); const w = await h.word(); expect(w.k).toBe('pairing'); expect(await page.locator('.strip-ruler').getAttribute('aria-valuetext')).toBe(w.said); await c.close();
  });

  test('Shuffle and the locks: a locked thing stays', async ({ browser }) => {
    const { page, h, c } = await open(browser), main = page.locator('.sf-acts .main'); await h.choose('offer'); await page.getByRole('button', { name: 'Lock' }).tap(); await expect(page.getByRole('button', { name: 'Locked' })).toBeVisible(); await h.choose('pairing'); await page.getByRole('button', { name: 'Lock', exact: true }).tap(); const a = (await h.state()).work, had = await page.evaluate(() => [suite.run.n.scene.palette, suite.run.n.scene.pairing]);
    for (let i = 1; i <= 3; i++) { await main.tap(); await page.waitForFunction(n => suite.run.undo.length === n, i); } await h.drawn(); const b = (await h.state()).work; expect([b.seeds.colour, b.seeds.type]).toEqual([a.seeds.colour, a.seeds.type]); expect(b.seeds.layout).not.toBe(a.seeds.layout); expect(await page.evaluate(() => suite.run.n.scene.palette)).toBe(had[0]);
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Undo' }).tap(); await h.drawn(); expect((await h.state()).work).toEqual(a); await c.close();
  });

  test('own words: a tap on the poster, and it follows each letter', async ({ browser }) => {
    const { page, h, c } = await open(browser); await page.locator('.stage canvas').tap(); const line = page.locator('.line input'); await expect(line).toBeFocused(); await line.press('Control+a'); await page.keyboard.type('Rivers', { delay: 20 }); await h.drawn(); expect((await h.state()).work.text[0].v).toBe('Rivers'); await page.keyboard.press('Enter'); await expect(page.locator('.line')).toHaveCount(0); expect(await page.evaluate(() => suite.run.undo.length), 'typing is one step').toBe(1); await page.getByRole('button', { name: 'Undo' }).tap(); expect((await h.state()).work.text[0].v).toBe('Signal and noise'); await c.close();
  });

  for (const style of [0, 1, 2, 3, 4, 5]) test(`style ${style}: every control of Advanced does something, and nothing breaks`, async ({ browser }) => {
    const { page, h, c } = await open(browser), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.getByRole('radio', { name: 'Advanced' }).tap();
    const seen = new Set(), dull = [];
    {
      await page.evaluate(i => { const r = suite.run; r.put(s => r.control('style').set(s, i, r.n)); r.put(s => r.control('marks').set(s, 2, r.n)); r.put(s => r.control('finish').set(s, 1, r.n)); }, style); await h.drawn();
      const r = await page.evaluate(async () => { const r = suite.run, out = [], bad = [], base = r.s, n = r.n, all = []; const add = c => { if (!(c.there?.(base, n) ?? true)) return; c.kind === 'group' ? c.of(base, n).forEach(add) : all.push(c); }; r.m.controls.forEach(add);
        for (const c of all) { let t = base; if (c.kind === 'range') { const [a, b] = c.ends?.(base, n) ?? [c.min, c.max], v = c.get(base, n); if (v < a || v > b) bad.push(`${c.id} stands at ${v}, outside ${a} to ${b}`); const q = v === b ? a : b; t = c.set(base, q, n); if (c.get(t, n) !== q) bad.push(`${c.id} set to ${q} reads ${c.get(t, n)}`); } else if (c.kind === 'steps') { const l = c.steps(base, n), at = c.get(base, n), i = l.findIndex((x, k) => k !== at && !x.off); if (i < 0) { out.push(c.id); continue; } t = c.set(base, i, n); if (c.get(t, n) !== i && c.steps(t, n)[c.get(t, n)]?.id !== l[i].id) bad.push(`${c.id} set to ${l[i].name} reads ${c.get(t, n)}`); } else if (c.kind === 'mix') t = c.flip(base, 0, n); else if (c.kind === 'switch') t = c.set(base, !c.get(base, n), n); else if (c.kind === 'colour') { t = c.set(base, '#123456', n); if (c.get(t, n) !== '#123456') bad.push(`${c.id} does not take a colour`); } else if (c.kind === 'text') t = c.set(base, 'Paper', n); else { out.push(c.id); continue; }
          if (JSON.stringify(t) === JSON.stringify(base)) bad.push(`${c.id} changes nothing`); if (c.free && !JSON.stringify(c.free(t, n))) bad.push(`${c.id}: Auto breaks`); out.push(c.id);
          const [w, h] = r.m.work.shape(t); await r.bench.ask({ do: 'draw', s: t, w: w >> 2, h: h >> 2, for: 'ahead', ink: {} }, 0).catch(e => bad.push(`${c.id}: ${e.message}`)); } return { out, bad }; });
      r.out.forEach(x => seen.add(x)); dull.push(...r.bad.map(x => `style ${style}: ${x}`));
    }
    expect(dull).toEqual([]); expect(errors).toEqual([]); console.log(`${seen.size} controls set and drawn`); expect(seen.size).toBeGreaterThan(40); await c.close();
  });

  test('export: the file of the choice, on the strip and in the sheet', async ({ browser }) => {
    const { page, h, c } = await open(browser); await page.locator('.sf-out').tap(); await h.choose('out-kind'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('ArrowRight'); await h.still(); await h.choose('suite:send'); const [d] = await Promise.all([page.waitForEvent('download'), page.locator('.sf-acts .main').tap()]); expect(d.suggestedFilename()).toMatch(/^rstr-[0-9A-F]{4}-[0-9A-F]{4}-3x4-1080\.png$/); expect(readFileSync(await d.path()).subarray(1, 4).toString()).toBe('PNG');
    await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.sf-out').tap(); await page.locator('[data-control=out-formats] button', { hasText: 'A4' }).tap(); await page.locator('[data-control=out-size] button', { hasText: 'Print' }).tap(); await expect(page.locator('.files')).toContainText('-A-3508.png'); await page.locator('[data-control=out-bleed] button').tap(); await expect(page.locator('.files')).toContainText('-A-3579.png');
    // Simple says how many files come, and has Bleed when Print is chosen
    await page.getByRole('radio', { name: 'Simple' }).tap(); await page.locator('.sf-out').tap(); await h.still(); await expect(page.locator('.sf-acts .main')).toHaveText('Save 2 files'); expect(await page.evaluate(() => suite.f.strip.words.map(w => w.k))).toContain('out-bleed'); await h.choose('out-size'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('Home'); await h.still(); expect(await page.evaluate(() => suite.f.strip.words.map(w => w.k))).not.toContain('out-bleed'); await c.close();
  });

  test('the way of a font from fnt: rstr takes it, shows it at Type and draws with it, also after a new start', async ({ browser }) => {
    const { runnerImport } = await import('vite'), { module } = await runnerImport('./tests/real/font.ts', { logLevel: 'error' }), file = Buffer.from(module.font('Rivers', { weight: 90, serifs: 70 })).toString('base64');
    const { page, h, c } = await open(browser), before = await page.evaluate(() => suite.run.n.scene.pairing);
    await page.evaluate(b64 => { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return suite.receive(suite.m, { kind: 'font', from: 'fnt', name: 'Rivers', files: [{ name: 'Rivers.ttf', bytes: b.buffer }] }); }, file);
    await h.drawn(); expect((await h.word()).k).toBe('pairing'); expect((await h.word()).said).toContain('Rivers'); expect(before).not.toContain('Rivers'); await expect(page.locator('.toast')).toHaveText('Rivers from fnt is in use');
    const used = () => page.evaluate(() => [suite.run.n.scene.pairing, suite.run.n.note, suite.run.n.scene.items.filter(i => i.kind === 'text' && i.slot === 'title').some(i => i.font.family.includes('Rivers'))]); expect(await used()).toEqual(['own:Rivers', '', true]);
    await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => suite.run.settled); expect(await used()).toEqual(['own:Rivers', '', true]);
    // the databases have names of the suite: the ones of the real app are not touched
    expect((await page.evaluate(() => indexedDB.databases())).map(d => d.name).every(n => n.startsWith('suite.'))).toBe(true); await c.close();
  });

  test('a photo and a logo: added, treated, taken out', async ({ browser }) => {
    const { page, h, c } = await open(browser), pick = async (section, tab, name, file) => { await page.evaluate(([s, t]) => suite.f.open(s, t), [section, tab]); const [f] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name }).tap()]); await f.setFiles(file); };
    await page.getByRole('radio', { name: 'Advanced' }).tap(); await pick('Photo', 'Photo', 'Add a photo', 'public/icon-512.png'); await page.waitForFunction(() => suite.run.s.work.photo); await h.drawn(); await expect(page.locator('[data-control=photo] .hint')).toHaveText('512 × 512 px'); await expect(page.locator('[data-control=photo-scale] input')).toBeVisible();
    await page.evaluate(() => suite.f.open('Photo', 'Treatment')); await page.locator('[data-control=treatment] button', { hasText: 'Halftone' }).tap(); await h.drawn(); expect((await h.state()).work.photo.treatment).toBe('halftone'); await expect(page.locator('[data-control=screen] input')).toBeVisible();
    await pick('Photo', 'Logo', 'Add a logo', 'public/icon.svg'); await page.waitForFunction(() => suite.run.s.work.logo); await h.drawn(); await page.locator('[data-control=logo-colour] button', { hasText: 'One colour' }).tap(); await page.locator('[data-control=logo-as] button', { hasText: 'Accent' }).tap(); expect((await h.state()).work.logo.colour).toEqual({ one: 'accent' });
    await page.locator('[data-control=logo] button', { hasText: 'Remove' }).tap(); await page.evaluate(() => suite.f.open('Photo', 'Photo')); await page.locator('[data-control=photo] button', { hasText: 'Remove' }).tap(); const s = await h.state(); expect([s.work.photo, s.work.logo ?? null]).toEqual([null, null]); await c.close();
  });

  test('dist/suite.html: one file under 8 MB, in a closed frame, asks no host and draws', async ({ browser }) => {
    const bytes = readFileSync('dist/suite.html'); expect(bytes.length).toBeLessThan(8 * 1024 * 1024);
    const shut = await serve('dist', {}, { 'content-security-policy': "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'" }), c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), page = await c.newPage(), asks = [], bad = [];
    page.on('request', r => { if (!r.url().startsWith('blob:')) asks.push(r.url()); }); page.on('pageerror', e => bad.push(e.message)); page.on('console', m => { if (m.type() === 'error') bad.push(m.text()); });
    await page.goto(`${shut.origin}/suite.html`); await page.waitForFunction(() => suite.run.settled, null, { timeout: 15000 }); const h = await hand(page); expect(await page.evaluate(() => suite.run.bench.at)).toBe('worker'); await page.locator('.sf-acts .main').tap(); await page.waitForFunction(() => suite.run.undo.length === 1); await h.drawn(); expect(await h.colours()).toBeGreaterThan(2); expect(asks.filter(u => !u.endsWith('/suite.html') && !u.endsWith('/favicon.ico'))).toEqual([]); expect(bad).toEqual([]); await c.close(); shut.close();
  });
});

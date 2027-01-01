// A film of minutes: it is written in parts, so the memory does not grow with it; it plays to its end; what is stopped leaves nothing.
// One picture a second: the time of these films is their length, not the number of their pictures.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { same, SMALL, some } from './hand.mjs';

/** Seconds of the long film: five minutes, and two on GitHub. */ const LONG = SMALL ? 120 : 300;
test.describe('a long film', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  const come = async (c, before) => { const page = await c.newPage(); page.setDefaultTimeout(9000); await same(page); if (before) await page.addInitScript(before); await page.goto(site.origin); await page.waitForFunction(() => vdo.run.settled || film.on); return page; };
  const open = async (browser, before) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', acceptDownloads: true }), page = await come(c, before), bad = []; page.on('pageerror', e => bad.push(e.message)); return { c, page, end: async () => { expect(bad).toEqual([]); await c.close(); } }; };
  /** `grain` makes pictures that need many bytes. */
  const set = (page, desk, work = {}) => page.evaluate(([desk, { grain = 0, theme = 'swiss', ...work }]) => { film.stop(); const c = vdo.run.control('theme'); vdo.run.put(s => c.set(s, c.steps(s).findIndex(t => t.id === theme), null)); vdo.run.put(s => ({ work: { ...s.work, source: 'beat', format: '1:1', over: { ...s.work.over, grain }, ...work }, desk: { ...s.desk, frames: 1, ...desk } })); }, [desk, work]);
  /** How many films are in the private folder of the page: one that is written has a second file beside it. */
  const left = page => page.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('vdo-films', { create: true }), l = []; for await (const n of d.keys()) l.push(n.split('.')[0]); return new Set(l).size; });
  const lengths = page => page.evaluate(() => vdo.run.control('seconds').steps(vdo.run.s).map(q => q.name)), offered = page => expect.poll(() => lengths(page)).toContain('5 min');

  // each film in a test of its own, so that the slowest machine of GitHub has the time; the second compares
  test.describe.serial('the memory of the page', () => { let short; for (const seconds of [60, LONG]) test(seconds === 60 ? 'a film of one minute is made' : 'no more for minutes than for one minute', async ({ browser }) => {
    test.setTimeout(240000); const { c, page, end } = await open(browser), cdp = await c.newCDPSession(page), now = async () => { await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'); return (h.usedSize + h.backingStorageSize) / 1e6; };
    /** The most that is held while a film is made, MB, and the size of its file. */
    const made = async seconds => { await set(page, { seconds }, { grain: 100, scene: 'stripes', evolve: 0 }); await page.evaluate(() => { globalThis.done = null; vdo.m.out.make(vdo.run.s, () => {}).then(([f]) => { done = f.bytes.size / 1e6; }, e => { done = String(e); }); }); let top = 0, done = null; while (done === null) { top = Math.max(top, await now()); await page.waitForTimeout(250); done = await page.evaluate(() => globalThis.done); } expect(typeof done, String(done)).toBe('number'); return { top, file: done }; };
    if (seconds === 60) { short = await made(60); await end(); return; } await offered(page); const long = await made(LONG); console.log(`the memory while a film is made: ${short.top.toFixed(0)} MB for 60 s (a file of ${short.file.toFixed(0)} MB), ${long.top.toFixed(0)} MB for ${LONG} s (${long.file.toFixed(0)} MB)`);
    expect(long.file, 'the file is a longer one').toBeGreaterThan(short.file * LONG / 60 * .7); expect(long.top).toBeLessThan(short.top * 1.1); await end();
  }); });

  for (const [closed, theme] of some([[true, 'swiss'], [false, 'phosphor']], [[true, 'swiss']])) test(`${closed ? 'a loop' : 'an open film'}, ${theme}: picture and sound are together from the beginning to the end, and one can jump in it`, async ({ browser }) => {
    test.setTimeout(240000); const { page, end } = await open(browser); await offered(page); await set(page, { seconds: LONG, closed }, { theme }); await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.sf-out').tap(); if (!SMALL) await page.getByRole('radio', { name: '5 min' }).tap();
    await expect(page.locator('.sheet .files')).toContainText(`-${LONG}s.mp4`); const file = page.waitForEvent('download', { timeout: 200000 }); await page.locator('.sheet .go .main').tap(); const data = readFileSync(await (await file).path()); expect(await left(page), 'it stays while it may still be read').toBe(1);
    // the index stands before the data: a player can begin before it has read to the end
    expect(data.indexOf('moov')).toBeLessThan(200); expect(data.indexOf('mdat')).toBeGreaterThan(data.indexOf('moov'));
    await page.route('**/long.mp4', r => r.fulfill({ body: data, contentType: 'video/mp4' })); const got = await page.evaluate(async () => {
      const b = await (await fetch('long.mp4')).blob(), v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(b); await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error(v.error.message)); });
      const r = await film.reel(vdo.run.s), n = r.n, c = document.createElement('canvas'); c.width = c.height = 60; const g = c.getContext('2d', { willReadFrequently: true }), /* first at its full size: a browser makes a video small in another way than a canvas */ full = Object.assign(document.createElement('canvas'), { width: r.w, height: r.h }), read = x => { full.getContext('2d').drawImage(x, 0, 0, r.w, r.h); g.imageSmoothingQuality = 'high'; g.drawImage(full, 0, 0, 60, 60); return g.getImageData(0, 0, 60, 60).data; }, d = (a, b) => { let q = 0; for (let i = 0; i < a.length; i++) q += Math.abs(a[i] - b[i]); return q / a.length; };
      // jumps forward and back, and the picture there is the one that was drawn for that moment
      const at = [n - 2, 1, n >> 1, 5, n - 7], drawn = new Map(), off = []; for (const i of at.flatMap(i => [i - 1, i, i + 1]).sort((a, b) => a - b)) { r.paint(i); drawn.set(i, read(r.paint.canvas)); }
      for (const i of at) { v.currentTime = (i + .5) / (n / r.seconds); await new Promise(q => { v.onseeked = q; }); const p = read(v); off.push({ i, own: d(p, drawn.get(i)), next: Math.min(d(p, drawn.get(i - 1)), d(p, drawn.get(i + 1))) }); }
      // the sound of the file against the sound that was made for it, near the beginning, at a join of two parts and near the end: how many samples apart
      const s = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await b.arrayBuffer()), x = s.getChannelData(0), late = []; for (const t of [1, 20, r.seconds - 1.5]) { const from = Math.round(t * 48000), [y] = await r.snd.read(from, 24000); let best = 0, top = -1; for (let k = -2400; k <= 2400; k++) { let q = 0; for (let i = 0; i < 24000; i += 7) q += (x[from + i + k] ?? 0) * y[i]; if (q > top) { top = q; best = k; } } late.push(best); }
      const first = (r.paint(0), read(r.paint.canvas)); r.paint(n); const after = d(first, read(r.paint.canvas)); r.end(); return { long: v.duration, sound: s.duration, off, late, after };
    });
    console.log(`${theme}, ${LONG} s: ${got.off.map(o => `picture ${o.i} ${o.own.toFixed(1)} from its own, ${o.next.toFixed(1)} from the next`).join('; ')}; the sound is off by ${got.late.join(', ')} samples`);
    expect(Math.abs(got.long - LONG)).toBeLessThan(.05); expect(Math.abs(got.sound - LONG)).toBeLessThan(.25); for (const o of got.off) { expect(o.own, `picture ${o.i}`).toBeLessThan(3); expect(o.own, `picture ${o.i} is that one`).toBeLessThan(o.next); } /* how a browser reads the silence before Opus is the same for the whole film, 6.5 ms here and in a short film; what counts is that it does not grow */ expect(Math.abs(got.late[0]), 'samples').toBeLessThan(480); for (const k of got.late) expect(Math.abs(k - got.late[0]), 'samples').toBeLessThan(24); if (closed) expect(got.after, 'the picture after the last is the first').toBeLessThan(.1); await end();
  });

  test('stopped, no room, a page that closes: it says so, and nothing of the film stays', async ({ browser }) => {
    test.setTimeout(150000); const { c, page, end } = await open(browser), loads = []; page.on('download', d => loads.push(d)); await offered(page); /* a scene that is quick to draw: with no graphics chip a tap waits behind the pictures */ await set(page, { seconds: 300 }, { source: 'none', scene: 'stripes', from: null, call: 1 }); await page.getByRole('radio', { name: 'Advanced' }).tap(); const out = page.locator('.sf-out'), begin = async () => { await out.tap(); await page.locator('.sheet .go .main').tap(); }, toast = page.locator('.toast'), size = () => page.evaluate(() => globalThis.wrote);
    await page.evaluate(() => { globalThis.wrote = 0; globalThis.most = Infinity; const P = FileSystemWritableFileStream.prototype, write = P.write; P.write = function (x) { wrote += x.data.length; return wrote > most ? Promise.reject(new DOMException('', 'QuotaExceededError')) : write.call(this, x); }; });
    await begin(); await expect.poll(size, { timeout: 60000 }).toBeGreaterThan(1000); await expect(toast).toHaveText(/^Making \d+ %, \d+ (s|min) to go$/); expect(await left(page)).toBeGreaterThan(0); await expect(out).toHaveText('Cancel'); await out.tap({ timeout: 40000 }); await expect(toast).toHaveText('Stopped: no file was made'); await expect.poll(() => left(page)).toBe(0);
    await page.evaluate(() => { most = wrote + 1000; }); await begin(); await expect(toast).toHaveText('There is no room for this film here. No file was made', { timeout: 60000 }); await expect.poll(() => left(page)).toBe(0); await expect(out, 'and it can be tried again').toHaveText('Export');
    // a page that closes in the middle: the next one that opens takes it away, and leaves alone what a page still has
    await page.evaluate(() => { most = Infinity; wrote = 0; }); await begin(); await expect.poll(size, { timeout: 60000 }).toBeGreaterThan(1000); const other = await come(c); await offered(other); expect(await left(other), 'the film of the first page').toBe(1); await page.close(); const third = await come(c); await offered(third); await expect.poll(() => left(third)).toBe(0); expect(loads).toEqual([]); await end();
  });

  test('a browser that refuses to share a large film: the film is saved, not thrown away', async ({ browser }) => {
    const { page, end } = await open(browser, () => { navigator.canShare = () => true; navigator.share = () => Promise.reject(new DOMException('', 'NotAllowedError')); }); await page.evaluate(() => { globalThis.made = 0; vdo.run.make = async () => { made++; return [{ name: 'film.mp4', type: 'video/mp4', bytes: new Blob([new Uint8Array(5000)]) }]; }; }); await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.locator('.sf-out').tap(); const share = page.locator('.sheet .go').getByRole('button', { name: 'Share' }), toast = page.locator('.toast');
    await share.tap(); await expect(toast).toHaveText('Ready. Tap Share again'); const come = page.waitForEvent('download'); await share.tap(); expect((await come).suggestedFilename()).toBe('film.mp4'); await expect(toast).toHaveText('Saved: film.mp4'); expect(await page.evaluate(() => made), 'it was made once').toBe(1); await end();
  });

  test('an open film with a sound file of one side fades out once, on both sides', async ({ browser }) => {
    const { page, end } = await open(browser); await set(page, { seconds: 8, closed: false }, { source: 'file' }); const got = await page.evaluate(async () => { const c = new OfflineAudioContext(1, 1, 48000), b = c.createBuffer(1, 48000, 48000); b.getChannelData(0).fill(.5); film.sounds.file = { name: 'one', buffer: b }; const r = await film.reel(vdo.run.s), two = await r.snd.read(r.snd.n - 24000, 24000); r.end(); return two.map(x => [4800, 12000, 19200].map(i => +x[i].toFixed(2))); }); expect(got).toEqual([[.4, .25, .1], [.4, .25, .1]]); await end();
  });

  test('a person who comes back to the page finds the film still there, and the length too', async ({ browser }) => {
    test.setTimeout(90000); const { page, end } = await open(browser, () => { StorageManager.prototype.estimate = async () => ({ quota: 7e8, usage: globalThis.made ?? 0 }); }); await offered(page); await set(page, { seconds: 62 }, { source: 'none', scene: 'stripes', from: null, call: 1 }); const got = await page.evaluate(async () => { const [f] = await vdo.m.out.make(vdo.run.s, () => {}); globalThis.made = f.bytes.size + 2.186e8; /* room for one more only when this one goes */ const now = Date.now; Date.now = () => now() + 61000; document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 700)); return [(await f.bytes.arrayBuffer()).byteLength === f.bytes.size, vdo.run.control('seconds').steps(vdo.run.s).length, f.bytes.size]; }); expect(got.slice(0, 2), 'it can still be read, and 5 min is there').toEqual([true, 5]); await end();
  });

  test('no room now, and room again later: five minutes go away and come back', async ({ browser }) => {
    const { page, end } = await open(browser, () => { const real = StorageManager.prototype.estimate; globalThis.little = false; StorageManager.prototype.estimate = function () { return little ? Promise.resolve({ quota: 1e6, usage: 0 }) : real.call(this); }; }); await offered(page); await set(page, { seconds: 300 }); const said = await page.evaluate(async () => { little = true; return vdo.m.out.make(vdo.run.s, () => {}).then(() => '', e => e.message); }); expect(said).toBe('There is no room for this film here. No file was made'); expect(await lengths(page)).not.toContain('5 min');
    await page.evaluate(() => { little = false; document.dispatchEvent(new Event('visibilitychange')); }); await offered(page); await end();
  });

  for (const [why, before] of [['no private folder', () => { StorageManager.prototype.getDirectory = () => Promise.reject(new DOMException('', 'SecurityError')); }], ['a folder that takes no file', () => { delete FileSystemFileHandle.prototype.createWritable; }], ['no encoder', () => { delete globalThis.VideoEncoder; }], ['no encoder for sound', () => { delete globalThis.AudioEncoder; }], ['little room', () => { StorageManager.prototype.estimate = async () => ({ quota: 3e8, usage: 0 }); }], ['the Android app with room for one copy', () => { globalThis.Capacitor = {}; StorageManager.prototype.estimate = async () => ({ quota: 1e9, usage: 0 }); }]]) test(`${why}: five minutes are not offered, and a film that was stored with them has 60 s`, async ({ browser }) => {
    const { page, end } = await open(browser, before); await page.waitForTimeout(500); await set(page, { seconds: 300, frames: 30 }); expect(await lengths(page)).toEqual(['8 s', '15 s', '30 s', '60 s']); expect(await page.evaluate(() => { const c = vdo.run.control('seconds'), s = vdo.run.s; return [c.get(s), vdo.m.out.line(s).includes('-60s.mp4')]; })).toEqual([3, true]); await end();
  });
});

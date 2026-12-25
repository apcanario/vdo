// Ten minutes of esc in real time, with a hand on it: does memory grow, does the sound break?   node tests/real/esc-soak.mjs [minutes] [folder of the build]
// Not in `npm run check`: it takes the time that it takes. It needs a build in dist/.
import { chromium } from '@playwright/test';
import { serve } from './serve.mjs';

const min = +(process.argv[2] ?? 10), exe = process.env.VERIFY_CHROMIUM, site = await serve(process.argv[3] ?? 'dist'), browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--autoplay-policy=user-gesture-required'] }), page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' })).newPage(), cdp = await page.context().newCDPSession(page), bad = []; page.on('pageerror', e => bad.push(e.message));
await page.goto(site.origin); await page.waitForFunction(() => globalThis.suite); await page.evaluate(() => suite.go('esc')); await page.locator('.sf-acts .main').tap(); await cdp.send('Performance.enable'); const t0 = Date.now(), rows = []; let i = 0;
while (Date.now() - t0 < min * 60000) {
  // a hand: the pan, another mood, scene and volume, now and then the ring
  for (let k = 0; k < 6; k++) { await page.touchscreen.tap(120 + 25 * (i * 3 + k * 2 & 7), 260 + 20 * (i + k * 3 & 7)); await page.waitForTimeout(400); }
  await page.evaluate(i => suite.run.put(s => ({ work: { ...s.work, mood: ['calm', 'relax', 'happy', 'energy', 'mystic', 'sleep'][i % 6], volume: 40 + i * 7 % 50 }, desk: { ...s.desk, view: i % 5 === 4 ? 'breathe' : 'listen' } })), i++); await page.waitForTimeout(11000);
  if (i % 3) continue; await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(q => [q.name, q.value])), q = await page.evaluate(() => ({ ...escHost.stats, on: escHost.playing(), drawn: +suite.run.stage.dataset.drawn })); rows.push([Math.round((Date.now() - t0) / 1000), +(m.JSHeapUsedSize / 1048576).toFixed(2), m.AudioHandlers, m.Nodes, q.drawn, q.on]); console.log(`${rows.at(-1)[0]} s: heap ${rows.at(-1)[1]} MB, audio nodes ${m.AudioHandlers}, page nodes ${m.Nodes}, ${q.drawn} pictures, playing ${q.on}, recorded ${q.recorded}`);
}
await browser.close(); site.close(); const third = Math.ceil(rows.length / 3), mean = (l, k) => l.reduce((a, r) => a + r[k], 0) / l.length; console.log(`first third to last third: heap ${mean(rows.slice(0, third), 1).toFixed(2)} to ${mean(rows.slice(-third), 1).toFixed(2)} MB, audio nodes ${mean(rows.slice(0, third), 2).toFixed(0)} to ${mean(rows.slice(-third), 2).toFixed(0)}`); console.log(bad.join('\n') || 'no error');

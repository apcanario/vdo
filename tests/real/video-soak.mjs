// Ten minutes of the video app, by hand: node tests/real/video-soak.mjs [minutes] [folder]. New posters, other ways, other sounds. The memory of the page
// and of its whole process must not grow. Needs dist/ (npm run build) and VERIFY_CHROMIUM or an installed Chromium.
import { execSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { serve } from './serve.mjs';
const minutes = +(process.argv[2] ?? 10), site = await serve(process.argv[3] ?? 'dist'), b = await chromium.launch({ executablePath: process.env.VERIFY_CHROMIUM || undefined }), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' })).newPage(), cdp = await p.context().newCDPSession(p), bad = []; p.on('pageerror', e => bad.push(e.message));
const browser = await b.newBrowserCDPSession(), mb = async () => { const { processInfo } = await browser.send('SystemInfo.getProcessInfo'); let kb = 0; for (const q of processInfo.filter(q => /renderer|GPU/i.test(q.type))) try { kb += +execSync(`ps -o rss= -p ${q.id}`).toString(); } catch { /* it has ended */ } return Math.round(kb / 1024); };
await p.goto(site.origin); await p.waitForFunction(() => suite.run.settled); await p.evaluate(() => suite.go('video')); await p.waitForFunction(() => suite.run.n?.ready); await p.locator('.sf-acts .main').tap(); await cdp.send('Performance.enable'); const out = [], t0 = Date.now();
for (let i = 0; Date.now() - t0 < minutes * 6e4; i++) {
  await p.evaluate(i => { const r = suite.run, set = (id, v) => { const c = r.control(id); r.put(s => c.set(s, v, r.n), 'soak'); }; set('way', i % 8); set('amount', 20 + i * 13 % 80); set('pace', 1 + i % 8); if (i % 12 === 0) set('source', 1 + (i / 12) % 3); }, i); await p.waitForTimeout(1500);
  if (i % 5 === 4) { await p.evaluate(async () => { const r = suite.runs.get('rstr'); await r.job('shuffle'); await film.take(); }); }
  if (i % 30 === 29 || Date.now() - t0 > minutes * 6e4 - 2000) { await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(q => [q.name, q.value])); out.push({ heap: +(m.JSHeapUsedSize / 1e6).toFixed(1), all: await mb(), nodes: m.Nodes, posters: await p.evaluate(() => film.stats.posters) }); console.log(`${((Date.now() - t0) / 6e4).toFixed(1)} min`, JSON.stringify(out.at(-1))); }
}
const a = out[Math.floor(out.length / 3)], z = out.at(-1); if (!(await p.evaluate(() => suite.m.sound.playing()))) bad.push('it does not play any more'); if (z.heap - a.heap > 5 || z.all - a.all > 120) bad.push(`it grew: ${JSON.stringify(a)} to ${JSON.stringify(z)}`); console.log(bad.join('\n') || 'steady'); process.exitCode = bad.length ? 1 : 0; await b.close(); site.close();

// Round all apps for ten minutes, by hand: node tests/round.mjs [minutes]. In each app a hand changes something, plays, opens a panel and Full, and goes on.
// What stands in memory after a clean-up must not grow: the heap, the elements, the sound nodes, and the whole process with its workers and pictures.
// Needs dist/ (npm run build) and VERIFY_CHROMIUM or an installed Chromium.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from './real/serve.mjs';

const minutes = +(process.argv[2] ?? 10), site = await serve('dist'), b = await chromium.launch({ executablePath: process.env.VERIFY_CHROMIUM || undefined, args: ['--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(), cdp = await c.newCDPSession(p), top = await b.newBrowserCDPSession(), bad = [];
p.on('pageerror', e => bad.push(e.message)); await p.goto(site.origin); await p.waitForFunction(() => suite.run.settled); await cdp.send('Performance.enable');
const apps = process.argv[3]?.split(',') ?? await p.evaluate(() => { suite.f.setMode('advanced'); suite.leadEl.click(); const l = [...document.querySelectorAll('.apps button')].filter(b => !/Later/.test(b.textContent)).map(b => b.querySelector('canvas').dataset.sign); suite.shut(); suite.f.setMode('simple'); return l; });
const size = async () => { const { processInfo } = await top.send('SystemInfo.getProcessInfo'); return Math.round(Math.max(...processInfo.filter(q => q.type === 'renderer').map(q => { try { return +readFileSync(`/proc/${q.id}/status`, 'utf8').match(/VmRSS:\s+(\d+)/)[1] / 1024; } catch { return 0; } }))); };
const look = async () => { for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(q => [q.name, q.value])); return { heap: +(m.JSHeapUsedSize / 1e6).toFixed(1), nodes: m.Nodes, listeners: m.JSEventListeners, audio: m.AudioHandlers, process: await size() }; };
const one = async (id, i) => {
  await p.evaluate(id => suite.go(id), id); await p.evaluate(i => { const r = suite.run, l = suite.m.strip(r.s, false).map(k => r.control(k)).filter(c => c.kind === 'range' || c.kind === 'steps'), c = l[i % l.length], n = c.kind === 'range' ? c.max : c.steps(r.s, r.n).length - 1; r.begin(); for (let k = 0; k < 6; k++) r.put(s => c.set(s, Math.round((c.min ?? 0) + (n - (c.min ?? 0)) * ((i * 7 + k * 3) % 11) / 10), r.n)); r.end(); }, i);
  await p.locator('.sf-acts .main').tap(); await p.waitForTimeout(500); await p.evaluate(() => { suite.f.setMode('advanced'); suite.f.open(suite.m.sections[1].name); }); await p.locator('.views button', { hasText: 'Full' }).tap(); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.evaluate(() => suite.f.setMode('simple')); await p.waitForTimeout(300);
};
const out = [], t0 = Date.now(), at = () => (Date.now() - t0) / 6e4; let i = 0;
while (at() < minutes) { for (const id of apps) await one(id, i); i++; if (at() >= (out.length + 1) * minutes / 10) { await p.evaluate(() => suite.go('rstr')); await p.waitForTimeout(300); out.push(await look()); console.log(`${at().toFixed(1)} min, ${i} rounds`, JSON.stringify(out.at(-1))); } }
// what a browser cleans by itself goes up and down: a leak lifts the lowest point. The first two tenths fill what is kept on purpose: the steps of undo, the pictures beside the strip
const low = (l, k) => Math.min(...l.map(q => q[k])), a = out.slice(2, 6), z = out.slice(-4), grown = Object.fromEntries(Object.keys(out[0]).map(k => [k, +(low(z, k) - low(a, k)).toFixed(1)]));
if (grown.heap > 3 || grown.nodes > 60 || grown.listeners > 100 || grown.audio > 300 || grown.process > 60) bad.push(`it grew: ${JSON.stringify(grown)}`); console.log(bad.join('\n') || `steady over ${i} rounds of ${apps.length} apps: ${JSON.stringify(grown)}`); process.exitCode = bad.length ? 1 : 0; await b.close(); site.close();

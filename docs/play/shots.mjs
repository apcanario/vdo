// The store pictures, from the built app: `npm run build`, then `node docs/play/shots.mjs [name ...]`. Look at each one before it goes in: the
// app draws in real time, so a second run gives another moment. Needs a Chromium (VERIFY_CHROMIUM, or the one of Playwright).
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { FEATURE, SHOTS } from './states.mjs';

const want = process.argv.slice(2), exe = process.env.VERIFY_CHROMIUM, here = new URL('.', import.meta.url).pathname;
// CSS size and scale; every picture has a side of 1080 or more and stands 9:16 or 16:9
const SIZES = { phone: [432, 768, 2.5], 'tablet-7': [648, 1152, 2], 'tablet-7-side': [1152, 648, 2], 'tablet-10': [1280, 720, 2] };
const site = await serve('dist'), browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

/** In the page: a control by its id gets a step by its name, or a number. */
const set = (page, values) => page.evaluate(values => {
  const shell = globalThis.vdo;
  for (const [id, v] of Object.entries(values)) {
    const run = shell.run, c = run.control(id); if (!c) throw new Error(`no control ${id}`); let to = v;
    if (c.kind === 'steps') { const l = c.steps(run.s, run.n); to = l.findIndex(x => (x.name ?? x) === v || x.id === v); if (to < 0) throw new Error(`${id} has no ${v}: ${l.map(x => x.name ?? x)}`); }
    run.put(s => c.set(s, to, run.n));
  }
}, values);
const open = async ([width, height, deviceScaleFactor], scheme = 'dark') => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', e => { console.log('error in the page:', e.message); process.exitCode = 1; }); page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(site.origin)) { console.log('asked outside:', r.url()); process.exitCode = 1; } });
  await page.addInitScript(() => { let n = 20261226; Math.random = () => { n = Math.imul(n ^ n >>> 15, n | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; });
  await page.goto(site.origin); await page.waitForFunction(() => globalThis.vdo?.run); await page.waitForTimeout(600); return { page, context };
};
const tools = page => ({ page, main: () => page.locator('.sf-acts .main').tap(), set: v => set(page, v), wait: s => page.waitForTimeout(s * 1000), word: k => page.evaluate(k => globalThis.vdo.f.strip.choose(k), k), part: (s, t) => page.evaluate(([s, t]) => { globalThis.vdo.f.setMode('advanced'); globalThis.vdo.f.open(s, t); }, [s, t]), go: id => page.evaluate(id => globalThis.vdo.go(id), id), light: () => page.evaluate(() => document.documentElement.dataset.theme = 'light') });

for (const [name, size, make] of SHOTS) {
  if (want.length && !want.some(w => `${size}/${name}`.includes(w))) continue; const dir = `${here}${size.replace('-side', '')}/`; mkdirSync(dir, { recursive: true });
  const { page, context } = await open(SIZES[size]); await make(tools(page)); await page.screenshot({ path: `${dir}${name}.png` }); console.log(`${size}/${name}.png`); await context.close();
}
if (!want.length || want.includes('feature')) await FEATURE({ open, tools, browser, here });
await browser.close(); site.close();

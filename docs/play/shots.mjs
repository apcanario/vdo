// The store pictures, from the built app: `npm run store` makes all; after `npm run build`, `node docs/play/shots.mjs [name ...]` makes some. Look at each one before it goes in: the
// app draws in real time, so a second run gives another moment. Needs a Chromium (VERIFY_CHROMIUM, or the one of Playwright).
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { BANNER, SIZES, framed, screen } from './frame.mjs';
import { SHOTS } from './states.mjs';

const want = process.argv.slice(2), exe = process.env.VERIFY_CHROMIUM, here = new URL('.', import.meta.url).pathname;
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
const open = async kind => {
  const context = await browser.newContext({ viewport: screen(kind).page, deviceScaleFactor: screen(kind).scale, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', e => { console.log('error in the page:', e.message); process.exitCode = 1; }); page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(site.origin)) { console.log('asked outside:', r.url()); process.exitCode = 1; } });
  await page.addInitScript(() => { let n = 20261226; Math.random = () => { n = Math.imul(n ^ n >>> 15, n | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; });
  // A machine with no graphics chip is slow, and the film gets fewer pixels there (Pace in src/engine/stream.ts). Each picture says here that it was quick: so all of them are drawn, as on a phone.
  await page.addInitScript(() => { const Real = globalThis.Worker; globalThis.Worker = class extends Real { set onmessage(f) { super.onmessage = e => { if (e.data?.ms) e.data.ms = 1; f(e); }; } }; });
  await page.goto(site.origin); await page.waitForFunction(() => globalThis.vdo?.run); await page.waitForTimeout(600); return { page, context };
};
const tools = page => ({ page, main: () => page.locator('.sf-acts .main').tap(), set: v => set(page, v), wait: s => page.waitForTimeout(s * 1000), word: k => page.evaluate(k => globalThis.vdo.f.strip.choose(k), k), part: (s, t) => page.evaluate(([s, t]) => { globalThis.vdo.f.setMode('advanced'); globalThis.vdo.f.open(s, t); }, [s, t]), go: id => page.evaluate(id => globalThis.vdo.go(id), id), light: () => page.evaluate(() => document.documentElement.dataset.theme = 'light') });

/** A drawing of the script, at its own size. Its ground covers all, so the PNG has no alpha. */
const draw = async (width, height, html, path) => { const page = await browser.newPage({ viewport: { width, height } }); await page.setContent(html); await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.querySelectorAll('image')].map(i => i.decode())])); await page.screenshot({ path }); await page.close(); };

for (const [name, kind, caption, make] of SHOTS) {
  if (want.length && !want.some(w => `${kind}/${name}`.includes(w))) continue; mkdirSync(`${here}${kind}`, { recursive: true });
  const { page, context } = await open(kind); await make(tools(page)); const sharp = await page.evaluate(() => globalThis.film.stats.sharp); if (sharp !== 1) throw new Error(`${name}: drawn with ${sharp} of the sharpness`); const png = await page.screenshot(); await context.close();
  await draw(SIZES[kind][0], SIZES[kind][1], framed(kind, caption, png), `${here}${kind}/${name}.png`); console.log(`${kind}/${name}.png: ${caption}`);
}
if (!want.length || want.includes('feature')) { await draw(1024, 500, BANNER, `${here}feature-graphic-1024x500.png`); console.log('feature-graphic-1024x500.png'); }
await browser.close(); site.close();

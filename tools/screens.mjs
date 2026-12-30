// Does the page look the same as in another version? Each screen of the app at six sizes, dark and light, as pictures. Build both, then: node tools/screens.mjs <a folder for the pictures> [the folder of the version, else this one]
// Two folders of pictures are compared with: node tools/screens.mjs --compare <one> <other>. It names each screen that differs, and by how many px.
// The film stands at its first picture, with a fixed seed; the film itself is compared by tools/same.mjs.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';

const [first, ...rest] = process.argv.slice(2);
if (first === '--compare') {
  const [a, b] = rest, l = readdirSync(a).sort(), m = readdirSync(b).sort(), bad = [...l.filter(f => !m.includes(f)), ...m.filter(f => !l.includes(f))].map(f => `${f}: only in one`);
  const b0 = await chromium.launch(process.env.VERIFY_CHROMIUM ? { executablePath: process.env.VERIFY_CHROMIUM } : {}), page = await b0.newPage();
  for (const f of l.filter(f => m.includes(f))) { const p = readFileSync(join(a, f)), q = readFileSync(join(b, f)); if (p.equals(q)) continue; const n = await page.evaluate(async two => { const [x, y] = await Promise.all(two.map(async t => { const i = new Image(); i.src = `data:image/png;base64,${t}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); })); if (x.width !== y.width || x.height !== y.height) return -1; let n = 0; for (let i = 0; i < x.data.length; i += 4) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) n++; return n; }, [p.toString('base64'), q.toString('base64')]); if (n) bad.push(`${f}: ${n < 0 ? 'another size' : `${n} px`}`); }
  await b0.close();
  console.log(bad.length ? bad.join('\n') : `${l.length} screens, all equal`); process.exit(bad.length ? 1 : 0);
}
const to = resolve(first), site = await serve(resolve(rest[0] ?? '.', 'dist')), browser = await chromium.launch(process.env.VERIFY_CHROMIUM ? { executablePath: process.env.VERIFY_CHROMIUM } : {}); mkdirSync(to, { recursive: true });
const SIZES = { small: [360, 640], phone: [390, 844], low: [844, 390], tablet: [1024, 768], desk: [1440, 900], wide: [1920, 1080] };
async function shoot(size, theme) {
  const [width, height] = SIZES[size], c = await browser.newContext({ viewport: { width, height }, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => { console.error(`${size} ${theme}: ${e.message}`); process.exitCode = 1; });
  await p.addInitScript(theme => { let n = 20261230; Math.random = () => { n = Math.imul(n ^ n >>> 15, n | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; localStorage.setItem('vdo.v1', JSON.stringify({ app: 'vdo', theme, left: false, ties: {} })); }, theme);
  await p.goto(site.origin); await p.waitForFunction(() => vdo.run.settled || film.on); await p.evaluate(() => { film.stop(); vdo.run.draw(); }); let n = 0;
  // the picture of the film is away: here only the page round it counts
  await p.addStyleTag({ content: '.stage canvas, .play-place canvas, .kept canvas, .small canvas { opacity: 0 !important; } .toast { visibility: hidden !important; } * { caret-color: transparent !important; }' });
  const shot = async name => { await p.waitForFunction(() => !vdo.f.strip.busy); await p.waitForTimeout(120); writeFileSync(join(to, `${size}-${theme}-${String(++n).padStart(2, '0')}-${name}.png`), await p.screenshot()); };
  await shot('simple'); for (const k of ['theme', 'scene', 'palette', 'source']) { await p.evaluate(k => vdo.f.options(k), k); await shot(`simple-${k}`); }
  await p.evaluate(() => vdo.run.keep()); await p.locator('.sf-out').click(); await shot('simple-export'); await p.getByRole('button', { name: 'Back' }).click(); await p.locator('.sf-name').click(); await shot('settings'); await p.locator('.sheet .sf-head button').click();
  await p.getByRole('radio', { name: 'Advanced' }).click();
  for (const [s, tabs] of await p.evaluate(() => vdo.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await p.evaluate(([s, t]) => vdo.f.open(s, t), [s, t]); await shot(`${s}-${t}`); }
  await p.locator('.views button', { hasText: 'Kept' }).click(); await shot('kept'); await p.locator('.sf-out').click(); await shot('export'); await p.locator('.sheet .sf-head button').click();
  await p.getByRole('radio', { name: 'Simple' }).click(); await p.getByRole('button', { name: 'The whole screen' }).click(); await shot('whole'); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.whole'));
  // Play: its clock stands, so the keys stay as they are
  await p.locator('#app .play-door').click(); await p.waitForFunction(() => play.film.stats.shown > 0); await p.evaluate(() => { cancelAnimationFrame(play.frame); document.querySelectorAll('.play .lit').forEach(e => e.classList.remove('lit')); }); await shot('play');
  for (const [name, key] of [['more', 'play-sign'], ['themes', 'play-theme'], ['colours', 'play-tint']]) { await p.evaluate(key => document.querySelector(`.${key}`).click(), key); await shot(`play-${name}`); }
  await c.close(); return n;
}
const jobs = (process.env.ONLY?.split(",") ?? Object.keys(SIZES)).flatMap(s => [[s, 'dark'], [s, 'light']]); let all = 0; await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) { const n = await shoot(...j); all += n; } }));
await browser.close(); site.close(); console.log(`${all} screens in ${to}`);

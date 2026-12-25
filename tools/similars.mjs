// Each scene behind the switch (src/themes/similars.ts) at four moments, beside its relative in another theme: docs/similars.jpg. After `VITE_SIMILARS=on npm run build`:
//   node tools/similars.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';
/** theme, scene, its relative: theme, scene, the moments in seconds. */
const LIST = [['liquid', 'ink-tunnel', 'phosphor', 'passage', [8, 70, 134, 262]], ['liquid', 'surf', 'swiss', 'sheet', [12, 78, 150, 214]], ['liquid', 'ink-smoke', 'phosphor', 'haze', [4, 74, 132, 262]], ['brutalist', 'bars', 'phosphor', 'meter', [6, 72, 128, 200]], ['brutalist', 'lock', 'swiss', 'rings', [40, 100, 140, 232]], ['brutalist', 'swell', 'swiss', 'sheet', [4, 66, 132, 196]], ['swiss', 'flock', 'phosphor', 'swarm', [4, 40, 226, 262]]];
const { env } = process, site = await serve('dist'), browser = await chromium.launch(env.VERIFY_CHROMIUM ? { executablePath: env.VERIFY_CHROMIUM } : {}), page = await browser.newPage(); page.on('pageerror', e => console.log(e.message)); await page.goto(site.origin); await page.waitForFunction(() => globalThis.film);
const url = await page.evaluate(LIST => {
  film.stop(); const WIDE = 1200, GAP = 8, SIDE = 24, HEAD = 28, W = (WIDE - SIDE - GAP * 6) / 5, H = Math.round(W * 1.3), c = document.createElement('canvas'), g = c.getContext('2d'), one = document.createElement('canvas'), o = one.getContext('2d'); one.width = Math.round(W * 2); one.height = H * 2; c.width = WIDE; c.height = LIST.length * (H + HEAD + GAP) + GAP; g.fillStyle = '#161618'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.fillStyle = '#f2f2f0';
  const wear = id => { const k = vdo.run.control('theme'); vdo.run.put(s => k.set(s, k.steps(s).findIndex(t => t.id === id), null)); film.stop(); return film.parts.themeOf(vdo.run.s.work); };
  const put = (theme, id, t, x, y) => { const T = wear(theme), scene = T.scenes.findIndex(s => s.id === id); film.still(o, one.width, one.height, { kind: 'loop', beats: T.scenes[scene].beats, visit: { scene, inks: [0, 1, 2], v: [.62, .35, .7, .15] } }, .3, { t }); g.drawImage(one, x, y, W, H); return `${T.name}: ${T.scenes[scene].name}`; }, say = (t, x, y, much) => { g.globalAlpha = much; g.font = `${much === 1 ? 600 : 400} 16px system-ui, sans-serif`; g.fillText(t, x, y); g.globalAlpha = 1; };
  LIST.forEach(([theme, id, by, relative, times], r) => { const y = GAP + r * (H + HEAD + GAP), x = GAP + SIDE + W + GAP; say(put(by, relative, 70, GAP, y + HEAD), GAP, y + 19, .65); let name; times.forEach((t, i) => { name = put(theme, id, t, x + i * (W + GAP), y + HEAD); say(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, x + i * (W + GAP) + W - 34, y + 19, .65); }); say(name, x, y + 19, 1); });
  return c.toDataURL('image/jpeg', .86);
}, LIST);
const data = Buffer.from(url.split(',')[1], 'base64'); writeFileSync('docs/similars.jpg', data); console.log(`docs/similars.jpg: ${(data.length / 1024).toFixed(0)} KB`); await browser.close(); site.close();

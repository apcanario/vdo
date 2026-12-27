// What waits for the bar in Play, at 390 px: docs/bar.png, a change of the scene beat by beat, and docs/bar-keys.png, the keys. After `npm run build`: node tools/bar.mjs [a dist of the version before]
// With the other dist both pictures show before and after.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';

const b = await chromium.launch(process.env.VERIFY_CHROMIUM ? { executablePath: process.env.VERIFY_CHROMIUM } : {}), old = process.argv[2], W = 390, H = 844;
const open = async dir => {
  const site = await serve(dir), p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, colorScheme: 'dark' }); await p.addInitScript(() => { let n = 7; Math.random = () => (n = n * 16807 % 2147483647) / 2147483647; }); await p.goto(site.origin); await p.waitForFunction(() => film.stats.pictures > 0, null, { timeout: 60000 }); await p.locator('.play-door').first().tap(); await p.waitForFunction(() => play.film.stats.shown > 1, null, { timeout: 60000 });
  await p.evaluate(() => {
    cancelAnimationFrame(play.frame); play.idle = () => false; const f = play.film; f.seen = false; f.long = .5; let now = play.last;
    globalThis.go = async ms => { for (let left = ms; left > 1; left -= 20) { play.tick(now += 20); cancelAnimationFrame(play.frame); if (left <= 41) while (film.pipe.busy) await new Promise(r => setTimeout(r, 4)); } await new Promise(r => setTimeout(r, 30)); };
    /** To this beat of the bar. */ globalThis.to = async at => { await go(20); const end = f.beat + (at - f.beat % 4 + 4) % 4; while (f.beat < end - .02) { play.tick(now += 20); cancelAnimationFrame(play.frame); } await go(20); };
  }); return { p, site };
};
const label = (t, w) => `<p style="margin:10px 0 0;width:${w}px">${t}</p>`, img = (s, w) => `<img style="display:block;width:${w}px" src="data:image/png;base64,${s.toString('base64')}">`, body = l => `<body style="margin:0;background:#161618;color:#f2f2f0;font:600 20px system-ui;padding:20px;width:max-content">${l}`;
const save = async (html, file) => { const p = await b.newPage({ viewport: { width: 400, height: 300 } }); await p.setContent(html); writeFileSync(file, await p.locator('body').screenshot()); await p.close(); };
const sides = [...(old ? [['Before', old]] : []), ['Now', 'dist']];

// a scene that is asked for at the first beat of a bar, then each beat until it stands
const BEATS = [-3, -2, -1, 0, 1, 2, 3, 4], CHANGES = [['swiss', 'cone', 'stripes'], ['liquid', 'eddies', 'drops']], strips = await Promise.all(sides.map(async ([name, dir]) => { const { p, site } = await open(dir), rows = []; for (const [theme, from, into] of CHANGES) { await p.evaluate(async ([t, s]) => { play.act('call', t, s); await go(9000); }, [theme, from]); await p.evaluate(async ([t, s]) => { await to(.2); play.act('call', t, s); }, [theme, into]); const l = []; for (const n of BEATS) { await p.evaluate(n => to((n + 4) % 4), n); l.push(await p.locator('.play canvas').screenshot({ clip: { x: 0, y: 0, width: W, height: 640 } })); } rows.push(l); } await p.close(); site.close(); return [name, rows]; }));
await save(body(CHANGES.map((_, c) => strips.map(([name, rows]) => `<div style="display:flex;gap:8px;margin-bottom:22px"><p style="width:80px;margin:0">${name}</p>${rows[c].map((s, i) => `<figure style="margin:0;${BEATS[i] ? '' : 'outline:4px solid #ff6b6b'}">${img(s, 180)}${label(BEATS[i] ? `${Math.abs(BEATS[i])} beat${Math.abs(BEATS[i]) > 1 ? 's' : ''} ${BEATS[i] < 0 ? 'before' : 'after'}` : '&nbsp;The bar', 180)}</figure>`).join('')}</div>`).join('')).join('')), 'docs/bar.png');

// the keys
const keys = await Promise.all(sides.map(async ([name, dir]) => { const { p, site } = await open(dir), out = [], shot = async t => { await p.waitForTimeout(250); out.push([`${name}: ${t}`, await p.screenshot()]); }, tap = s => p.locator(s).first().tap(); await p.evaluate(async () => { play.act('call', 'swiss', 'dots'); await go(8000); }); await shot('the rows'); if (name === 'Now') { await tap('.play-tint'); await p.evaluate(() => to(1.6)); await p.locator('.play-colours button').nth(3).tap(); await p.evaluate(() => to(3.1)); await shot('yellow waits for the bar'); await p.evaluate(() => to(.5)); await shot('half a beat after the bar'); await tap('.play-tint'); }
  await tap('.play-sign'); if (name === 'Now') { await tap('.play-faster'); await tap('.play-faster'); } await shot(name === 'Now' ? 'two more with +' : 'the tempo'); await tap('.play-sign'); await tap('.play-theme'); await p.locator('.play-banks button', { hasText: 'Liquid' }).tap(); await p.evaluate(async now => { play.act('call', 'liquid', now ? 'ink-cells' : 'eddies'); await go(26000); }, name === 'Now'); await shot(name === 'Now' ? 'Liquid has eight, the last is Cells' : 'Liquid, one pad is empty'); await p.close(); site.close(); return out; }));
await save(body(keys.map(l => `<div style="display:flex;gap:16px;margin-bottom:24px">${l.map(([t, s]) => `<figure style="margin:0">${img(s, W)}${label(t, W)}</figure>`).join('')}</div>`).join('')), 'docs/bar-keys.png');
await b.close(); process.exit(0);

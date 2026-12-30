// The pictures of Escape for the owner, and one short film. Build first, then: node tools/escape.mjs <the dist of the version before> [ffmpeg]
// docs/escape-390.jpg and docs/escape-1440.jpg: the page before and now, and all eleven. docs/escape-film.webm: three of them and the ways between.
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';
const [old, ffmpeg] = process.argv.slice(2), b = await chromium.launch(process.env.VERIFY_CHROMIUM ? { executablePath: process.env.VERIFY_CHROMIUM } : {}), sites = { Before: await serve(old), Now: await serve('dist') };
const page = async (name, width, height, scene) => {
  const p = await b.newPage({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark' }); p.on('pageerror', e => console.log(e.message)); await p.goto(sites[name].origin); await p.waitForFunction(() => film.on ? film.stats.pictures > 0 : vdo.run.settled, null, { timeout: 60000 });
  if (scene) await p.evaluate(scene => { const set = (id, at) => { const c = vdo.run.control(id); vdo.run.put(s => c.set(s, c.steps(s).findIndex(t => t.id === at), null)); }; set('theme', 'escape'); set('scene', scene); }, scene); if (scene) await p.waitForFunction(scene => film.stats.scene === scene && film.stats.kind === 'loop', scene, { timeout: 60000 }); await p.waitForTimeout(1500); return p;
};
for (const [width, height, cols, w, h] of [[390, 844, 6, 195, 422], [1440, 900, 4, 432, 270]]) {
  const shots = []; for (const [name, scene] of [['Before', null], ['Now', null], ['Now', 'wave']]) { const p = await page(name, width, height, scene); shots.push([scene ? 'Now: Escape, Wave' : name, (await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')]); await p.close(); }
  const p = await page('Now', 390, 844, 'tide'), all = await p.evaluate(([w, h]) => { film.stop(); const c = vdo.run.control('scene'), T = film.parts.themeOf(vdo.run.s.work); return T.scenes.map((s, i) => { vdo.run.put(q => c.set(q, i, null)); const o = document.createElement('canvas'); o.width = w * 2; o.height = h * 2; film.still(o.getContext('2d'), w * 2, h * 2, { kind: 'loop', beats: 8, visit: { scene: i, inks: [0, 1, 2], v: [.1, .62, .3, .8] } }, .3, { t: 20 }); return [s.name, o.toDataURL('image/jpeg', .85).split(',')[1]]; }); }, [w, h]); await p.close();
  const q = await b.newPage({ viewport: { width: cols * (w + 12) + 12, height: 100 }, deviceScaleFactor: 1.5 }), box = (l, w) => `<div>${l.map(([n, d]) => `<figure><figcaption>${n}</figcaption><img width="${w}" src="data:image/jpeg;base64,${d}"></figure>`).join('')}</div>`;
  await q.setContent(`<style>body{margin:12px 0 0 12px;background:#0a0a0c;color:#eee;font:14px sans-serif}div{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:12px}figure{margin:0}figcaption{margin-bottom:4px}img{display:block}</style>${box(shots, width < 500 ? 390 : 568)}${box(all, w)}`); await q.screenshot({ path: `docs/escape-${width}.jpg`, type: 'jpeg', quality: 80, fullPage: true }); await q.close();
}
if (ffmpeg) {
  const p = await page('Now', 390, 844, 'wave'), out = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '25', '-i', 'pipe:0', '-c:v', 'vp8', '-b:v', '1800k', '-crf', '10', 'docs/escape-film.webm'], { stdio: ['pipe', 'inherit', 'inherit'] });
  await p.evaluate(() => { film.stop(); const { Walk, themeOf, rules, visit } = film.parts, s = vdo.run.s, c = document.createElement('canvas'); c.width = 360; c.height = 640; const g = c.getContext('2d'), t = themeOf(s.work), walk = new Walk(t, () => rules(s), visit(s)), roll = film.roll(360, 640, walk, {}, () => ({ bass: 0, high: 0 })), way = ['whirl', 'light']; let n = 0; globalThis.next = () => { if (n === 110 || n === 330) { const id = way.shift(); walk.next({ scene: t.scenes.findIndex(q => q.id === id) }); } n++; roll(g, 1 / 25); return c.toDataURL('image/jpeg', .92).split(',')[1]; }; });
  const shut = new Promise(r => out.on('close', r)); out.stdin.on('error', () => {});
  for (let i = 0; i < 550; i++) out.stdin.write(Buffer.from(await p.evaluate(() => next()), 'base64')); out.stdin.end(); await shut; await p.close();
}
await b.close(); for (const s of Object.values(sites)) s.close();

// The effects over the film, in pixels: nothing at 0, the same film each time, no more flashes than the film itself may have, and in time.
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { hand, same } from './hand.mjs';

const THEMES = ['swiss', 'phosphor'], ALL = ['grain', 'glitch', 'bokeh', 'film', 'tape', 'print', 'glow'];
test.describe('effects', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  const open = async (browser, theme, more = {}) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', ...more }), page = await c.newPage(), bad = []; page.setDefaultTimeout(9000); page.on('pageerror', e => bad.push(e.message)); await same(page); await page.goto(site.origin); await page.waitForFunction(() => film.on ? film.stats.pictures > 0 : vdo.run.settled);
    await page.evaluate(theme => { const c = vdo.run.control('theme'); vdo.run.put(s => c.set(s, c.steps(s).findIndex(t => t.id === theme), null)); }, theme); return { page, h: await hand(page), end: async () => { expect(bad).toEqual([]); await c.close(); } };
  };

  for (const theme of THEMES) test(`${theme}: at 0 the picture is the picture, at 1 it is nearly that, at 100 each effect is seen; the same moment is the same picture`, async ({ browser }) => {
    test.setTimeout(60000); const { page, end } = await open(browser, theme), r = await page.evaluate(ALL => { film.stop(); const w = 156, h = 220, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), t = film.parts.themeOf(vdo.run.s.work), bad = [], out = {};
      const at = (scene, over, time = 3.37) => { film.still(g, w, h, { kind: 'loop', beats: 8, visit: { scene, inks: [0, 1, 2], v: [.1, .6, .3, .8] } }, .3, { trail: .5, time, ...(over ? { over } : {}), ears: { bass: 0, high: 0, middle: 0, beat: .8, age: .05 } }); return g.getImageData(0, 0, w, h).data.slice(); }, top = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n = Math.max(n, Math.abs(a[i] - b[i])); return n; }, mean = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += Math.abs(a[i] - b[i]); return n / a.length; };
      for (const scene of [0, 3, 5]) { const plain = at(scene); if (top(plain, at(scene, Object.fromEntries(ALL.map(e => [e, 0]))))) bad.push(`${t.scenes[scene].id}: 0 is not the picture`);
        for (const e of ALL) { const little = mean(plain, at(scene, { [e]: .01 })), much = at(scene, { [e]: 1 }), far = mean(plain, much); out[e] = Math.max(out[e] ?? 0, far); if (little > 1.6) bad.push(`${t.scenes[scene].id}, ${e}: at 1 it changes ${little.toFixed(2)}`); if (top(much, at(scene, { [e]: 1 }))) bad.push(`${e}: the same moment twice is not the same`); }
        if (top(plain, at(scene))) bad.push('the picture is another one after the effects'); }
      for (const e of ALL) if (out[e] < .8) bad.push(`${e}: at 100 it changes only ${out[e].toFixed(2)}`); return { bad, out }; }, ALL);
    console.log(`${theme}, effects at 100 change a point by so many of 255: ${ALL.map(e => `${e} ${r.out[e].toFixed(1)}`).join(', ')}`); expect(r.bad).toEqual([]); await end();
  });

  test('on a light ground the light of Phosphor becomes ink: dark on light, and the picture stands out', async ({ browser }) => {
    const { page, end } = await open(browser, 'phosphor'), r = await page.evaluate(() => { film.stop(); const w = 156, h = 220, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), out = []; for (const ground of ['white', 'yellow', 'blue', 'black']) { vdo.run.put(s => ({ ...s, work: { ...s.work, ground } })); const t = film.parts.themeOf(vdo.run.s.work), G = [1, 3, 5].map(i => parseInt(t.palettes[0].colours[0].slice(i, i + 2), 16)); t.scenes.forEach((s, scene) => { film.still(g, w, h, { kind: 'loop', beats: s.beats, visit: { scene, inks: [0, 1, 2], v: [.1, .6, .3, .8] } }, .3, { trail: .6 }); const d = g.getImageData(0, 0, w, h).data; let up = 0, down = 0, near = 0; for (let i = 0; i < d.length; i += 4) { const n = d[i] + d[i + 1] + d[i + 2] - G[0] - G[1] - G[2]; if (n > 40) up++; else if (n < -40) down++; else near++; } out.push({ what: `${s.id} on ${ground}`, up: up / w / h, down: down / w / h, near: near / w / h }); }); } return out; });
    for (const q of r) { const dark = /blue|black/.test(q.what); expect(dark ? q.up : q.down, q.what).toBeGreaterThan(.02); expect(dark ? q.down : q.up, q.what).toBe(0); } await end();
  });

  // each effect alone, and all of them, over the films in which the scenes change the fastest
  for (const theme of THEMES) for (const [name, sets] of [['each alone', ALL.map(e => [e])], ['all together', [ALL, ALL, ALL, ALL]]]) test(`${theme}, flashes: at most two in a second of a large area, with the effects at 100, ${name}`, async ({ browser }) => {
    test.setTimeout(120000); const { page, end } = await open(browser, theme), r = await page.evaluate(async ([sets, more]) => {
      film.stop(); const { Walk, Follower, rules, themeOf, visit } = film.parts, w = 36, h = 52, fps = 30, S = 20, c = document.createElement('canvas'); c.width = w * fps; c.height = h * S; const g = c.getContext('2d', { willReadFrequently: true }), lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), base = vdo.run.s, whole = themeOf(base.work); let worst = 0, where = ''; const all = [];
      for (const [nr, set] of sets.entries()) { const s = { ...base, desk: { ...base.desk, held: false }, work: { ...base.work, pool: whole.scenes.map(q => q.id), evolve: 100, speed: 100, react: 100, bass: 100, middle: 100, high: 100, kick: 100, wander: true, inks: 1 + nr % 2, seed: 60 + nr + more, palette: whole.palettes[(nr * 5 + 1) % whole.palettes.length].id, ground: nr % 4 === 2 ? 'white' : 'own' } }, t = themeOf(s.work), W = new Walk(t, () => rules(s), { ...visit(s), scene: nr * 3 % t.scenes.length }), f = new Follower(), areas = [0, 1, 2, 3, 4].map(() => ({ last: null, dir: 0, turns: [] })), said = []; vdo.run.put(() => s); film.stop();
        let now = { bass: 0, high: 0 }, top = 0; const look = { density: nr % 3 / 2, size: .5 + nr % 2 / 2, trail: nr % 2, over: Object.fromEntries(set.map(e => [e, 1])) }, roll = film.roll(w, h, W, look, () => now);
        for (let i = 0; i < S * fps; i++) { const beat = i / fps / (60 / 160); f.step(1 / fps, nr % 2 ? (beat % 1 < .3 ? [-8, -18, -14, -6] : [-70, -70, -70, -70]) : null, s.work.hold / 100); if (nr % 2) now = film.ears(f.heard, s); roll(g, 1 / fps, i % fps * w, Math.floor(i / fps) * h); said.push(`${W.piece.kind} ${t.scenes[W.scene].id} ${W.piece.door ?? ''}`); }
        const d = g.getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < S * fps; i++) { const X = i % fps * w, Y = Math.floor(i / fps) * h, sum = [0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = ((Y + y) * c.width + X + x) * 4, l = .2126 * lin[d[o]] + .7152 * lin[d[o + 1]] + .0722 * lin[d[o + 2]], q = 1 + +(x >= w / 2) + 2 * +(y >= h / 2); sum[0] += l; n[0]++; sum[q] += l; n[q]++; }
          areas.forEach((a, k) => { const v = sum[k] / n[k]; a.last ??= v; const step = v - a.last; if (Math.abs(step) >= .1) { const dir = Math.sign(step); if (dir !== a.dir) { a.dir = dir; a.turns.push(i / fps); } a.last = v; } else if (Math.sign(step) === a.dir) a.last = v; while (a.turns.length && a.turns[0] < i / fps - 1) a.turns.shift(); const flashes = a.turns.length / 2; top = Math.max(top, flashes); if (flashes > worst) { worst = flashes; where = `${set.length > 1 ? 'all' : set[0]}, film ${nr}, ${(i / fps).toFixed(1)} s, area ${k}, ${said[i]}`; } }); }
        all.push(top); await new Promise(r => setTimeout(r)); }
      return { worst, where, all }; }, [sets, +(process.env.SEED ?? 0)]);
    console.log(`${theme}, flashes with effects, ${name}: at most ${r.worst} in a second (${r.where}); ${r.all.join(' ')}`); expect(r.worst).toBeLessThanOrEqual(2); await end();
  });

  test('on the strip: Ground and Effect, and Strength only with an effect; Keep has them; Advanced lays several over each other', async ({ browser }) => {
    test.setTimeout(60000); const { page, h, end } = await open(browser, 'swiss'), work = async () => (await h.state()).work, words = () => page.evaluate(() => [...document.querySelectorAll('.strip-words [aria-checked]')].map(e => e.getAttribute('aria-label') ?? e.title).join()), press = async k => { await page.locator('.strip-ruler').focus(); await page.keyboard.press(k); await h.still(); };
    await h.choose('ground'); await press('End'); expect((await work()).ground).toBe('black'); expect(await words()).not.toContain('Strength'); await h.choose('effect'); await press('ArrowRight'); expect((await work()).over).toEqual(expect.objectContaining({ grain: 50, film: 0 })); expect((await h.word()).said).toBe('Grain'); expect(await words()).toContain('Strength'); await h.choose('strength'); await press('End'); expect((await work()).over.grain).toBe(100);
    await h.choose('effect'); await press('ArrowRight'); expect((await work()).over).toEqual(expect.objectContaining({ grain: 0, glitch: 100 })); await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.evaluate(() => { for (const [id, v] of [['over-film', 70], ['over-tape', 40]]) vdo.run.put(s => vdo.run.control(id).set(s, v, null)); }); expect((await work()).over).toEqual(expect.objectContaining({ glitch: 100, film: 70, tape: 40 })); const n = await page.evaluate(() => film.stats.pictures); await page.waitForFunction(n => film.stats.pictures > n + 10, n); await end();
  });

  for (const theme of THEMES) test(`@alone ${theme}, two effects at 390: the film stays in time, and the finger comes first`, async ({ browser }) => {
    test.setTimeout(60000); const { page, h, end } = await open(browser, theme); await h.choose('density'); const got = [];
    for (const [a, b] of [['grain', 'film'], ['bokeh', 'glow'], ['glitch', 'tape'], ['print', 'grain']]) {
      await page.evaluate(([a, b]) => { vdo.run.put(s => ({ ...s, work: { ...s.work, over: { ...Object.fromEntries(Object.keys(s.work.over).map(k => [k, 0])), [a]: 80, [b]: 80 } } })); }, [a, b]); const n = await page.evaluate(() => film.stats.pictures); await page.waitForFunction(n => film.stats.pictures > n + 20, n);
      await page.evaluate(() => { const c = globalThis.cost = []; if (!globalThis.was) { const d = globalThis.was = vdo.run.m.work.draw; vdo.run.m.work.draw = q => { const t = performance.now(), r = d(q); globalThis.cost.push(performance.now() - t); return r; }; } globalThis.from = [performance.now(), film.stats.pictures]; }); await h.swipe(60); await h.swipe(-60); await h.still(); await h.wait(2500);
      got.push({ what: `${a} and ${b}`, ...await page.evaluate(() => ({ film: (performance.now() - from[0]) / (film.stats.pictures - from[1]), slow: [...cost].sort((a, b) => a - b)[Math.floor(cost.length * .95)] })) });
    }
    console.log(`${theme}: ${got.map(g => `${g.what}: a picture every ${g.film.toFixed(1)} ms, the page works ${g.slow.toFixed(1)}`).join('; ')}`); for (const g of got) { expect(g.slow, g.what).toBeLessThan(8); expect(g.film, g.what).toBeLessThan(18); } await end();
  });
});

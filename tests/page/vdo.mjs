// vdo in a browser: the seams between scenes and the flashes, measured in pixels; the film by touch; the export.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';
import { hand, same } from './hand.mjs';

const THEMES = ['swiss', 'phosphor'];
test.describe('vdo', () => {
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site?.close());
  const open = async (browser, [width, height] = [390, 844], more = {}) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', acceptDownloads: true, ...more }), page = await c.newPage(), bad = []; page.setDefaultTimeout(9000); page.on('pageerror', e => bad.push(e.message)); await same(page); await page.goto(site.origin); await page.waitForFunction(() => film.on ? film.stats.pictures > 0 : vdo.run.settled);
    return { page, h: await hand(page), main: page.locator('.sf-acts .main'), next: page.getByRole('button', { name: 'Next' }), end: async () => { expect(bad).toEqual([]); await c.close(); } };
  };
  /** Another theme, as the control does it. */
  const wear = (page, theme) => page.evaluate(theme => { const c = vdo.run.control('theme'); vdo.run.put(s => c.set(s, c.steps(s).findIndex(t => t.id === theme), null)); }, theme);
  /** The picture as a number. */
  const look = page => page.evaluate(() => { const c = vdo.run.stage, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4 * 7) h = Math.imul(h ^ d[i] ^ d[i + 1] << 8 ^ d[i + 2] << 16, 16777619); return h; });
  /** The picture becomes another one than that. */
  const moves = (page, was) => expect.poll(() => look(page), { message: 'it moves', timeout: 5000 }).not.toBe(was);
  const stats = page => page.evaluate(() => film.stats), work = (page, w) => page.evaluate(w => vdo.run.put(s => ({ ...s, work: { ...s.work, ...w } })), w);

  // the settings at which the seams are looked at, in three parts: a machine without a graphics chip takes long for each
  const LOOKS = { 'as it starts, and few': [{}, { density: .1 }], 'many and large, and small': [{ density: .93, size: 1 }, { size: 0 }], 'with sound': [{ ears: { bass: 1, high: 1 } }, { size: .8, ears: { bass: .6, high: .3 } }] };
  for (const theme of THEMES) for (const [w, h] of [[72, 104], [112, 64]]) for (const inside of [...Object.keys(LOOKS), null]) test(`${theme}, no cut: ${inside === null ? 'inside a scene and a door no picture jumps' : `each door begins at the home of its scene and ends in the state that the others share, ${inside}`}, ${w} x ${h}`, async ({ browser }) => {
    test.setTimeout(60000); const { page, end } = await open(browser); await wear(page, theme); const r = await page.evaluate(([w, h, looks]) => {
      const inside = !looks;
      film.stop(); const t = film.parts.themeOf(vdo.run.s.work), COLS = 16;
      /** Draws a list of pictures side by side and reads them once. Gives the pixels of picture n. */
      const sheet = list => { const d = film.sheet(w, h, COLS, list.map(([scene, kind, door, u, v, more]) => [{ kind, door, beats: 8, visit: { scene, inks: [0, 1, 2], v } }, u, more])), W = w * COLS; return n => { const o = new Uint8ClampedArray(w * h * 4), X = n % COLS * w, Y = Math.floor(n / COLS) * h; for (let y = 0; y < h; y++) o.set(d.subarray(((Y + y) * W + X) * 4, ((Y + y) * W + X + w) * 4), y * w * 4); return o; }; };
      /** The share of the pixels that are another colour. */ const other = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n / (w * h); }; const bad = [], states = new Map(); let top = 0, seams = 0, most = 0;
      const see = (what, a, b) => { const d = other(a, b); seams++; top = Math.max(top, d); if (d > .004) bad.push(`${what}: ${(d * 100).toFixed(1)} %`); };
      if (!inside) for (const more of looks) for (const v of [[.1, .2, .1, .4], [.45, .6, .4, .9], [.8, .1, .6, .2], [.95, .9, .9, .6]]) {
        const k = JSON.stringify(more), list = [], then = []; t.scenes.forEach((s, i) => {
          const home = list.push([i, 'loop', undefined, 0, v, more]) - 1, end = list.push([i, 'loop', undefined, 1, v, more]) - 1; then.push(at => see(`${s.id}: the loop, ${k}`, at(home), at(end)));
          for (const d of Object.keys(s.doors)) { const a = list.push([i, 'out', d, 0, v, more]) - 1, z = list.push([i, 'out', d, 1, v, more]) - 1; then.push(at => { see(`${s.id} ${d}: at home, ${k} ${v}`, at(home), at(a)); const q = at(z), key = d + k, was = states.get(key); if (was) see(`${s.id} ${d}: the state, ${k} ${v}`, was, q); else states.set(key, q); }); }
        }); const at = sheet(list); then.forEach(f => f(at));
      }
      // and inside: no step from picture to picture that is a cut, at 30 a second and the fastest tempo. Fine lines that turn change many pixels and no area: the means of 5 x 5 px are compared
      const areas = a => { const o = []; for (let y = 0; y + 5 <= h; y += 5) for (let x = 0; x + 5 <= w; x += 5) { let n = 0; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const q = ((y + j) * w + x + i) * 4; n += a[q] + a[q + 1] + a[q + 2]; } o.push(n / 19125); } return o; };
      if (inside) t.scenes.forEach((s, i) => { for (const [kind, d, beats] of [['loop', undefined, s.beats], ...Object.keys(s.doors).map(d => ['out', d, 4])]) { const n = Math.round(beats * 60 / 160 * 30), at = sheet(Array.from({ length: n + 1 }, (_, k) => [i, kind, d, k / n, [.1, .6, .3, .8], {}])); let was = null; for (let k = 0; k <= n; k++) { const v = areas(at(k)); if (was) { const x = v.reduce((n, a, i) => n + Math.abs(a - was[i]), 0) / v.length; most = Math.max(most, x); if (x > .2) bad.push(`${s.id} ${d ?? 'loop'}: ${(x * 100).toFixed(0)} % in one picture at ${(k / n).toFixed(2)}`); } was = v; } } });
      return { bad, top, seams, most };
    }, [w, h, LOOKS[inside] ?? null]); console.log(theme + ': ' + (inside === null ? `inside a scene an area changes by at most ${(r.most * 100).toFixed(0)} % in the mean from one picture to the next` : `${r.seams} seams: at most ${(r.top * 100).toFixed(2)} % of the pixels differ`)); if (inside === null) expect(r.most, 'it has looked').toBeGreaterThan(.01); else expect(r.seams, 'it has looked at each').toBe(theme === 'swiss' ? 1030 : 480); expect(r.bad.slice(0, 30)).toEqual([]); await end();
  });

  for (const theme of THEMES) for (const seed of [3, 7, 12]) test(`${theme}: a full screen of one colour is a moment, not a pause, film ${seed}`, async ({ browser }) => {
    test.setTimeout(60000); const { page, end } = await open(browser); await wear(page, theme); const r = await page.evaluate(seed => {
      film.stop(); const { Walk, rules, themeOf, visit } = film.parts, s = vdo.run.s, t = themeOf(s.work), w = 36, h = 52, W0 = w * 60, long = 60 / (40 * 4 ** .6); let run = 0, top = 0, sum = 0, n = 0, where = '';
      { const W = new Walk(t, () => ({ ...rules(s), seed, evolve: 100 }), visit(s)), said = [], list = []; for (let i = 0; i < 2400; i++) { W.go(1 / 20 / long); list.push([W.piece, W.u]); said.push(`${W.piece.kind} ${t.scenes[W.scene].id} ${W.piece.door ?? ''}`); }
        const d = film.sheet(w, h, 60, list); for (let i = 0; i < 2400; i++) { const X = i % 60 * w, Y = Math.floor(i / 60) * h, at = (x, y) => ((Y + y) * W0 + X + x) * 4, o = at(0, 0); let flat = true; for (let y = 0; y < h && flat; y++) for (let x = 0; x < w; x++) { const q = at(x, y); if (Math.abs(d[q] - d[o]) + Math.abs(d[q + 1] - d[o + 1]) + Math.abs(d[q + 2] - d[o + 2]) > 40) { flat = false; break; } } if (flat) { run++; n++; if (run > top) { top = run; where = said[i]; } } else run = 0; } sum += 2400; }
      return { top: top / 20, share: n / sum, where }; }, seed); console.log(`${theme}: a full screen lasts at most ${r.top.toFixed(2)} s (${r.where}), ${(r.share * 100).toFixed(1)} % of the time`); expect(r.top).toBeLessThan(.6); await end();
  });

  // each palette has its film, in six parts of the list: a machine without a graphics chip takes long for each
  for (const theme of THEMES) for (const part of [0, 1, 2, 3, 4, 5]) for (const [name, sound, hurry] of [['the hardest settings', false, false], ['and a hard beat', true, false], ['and Next again and again', true, true]]) test(`${theme}, flashes: at most two in a second of a large area, at ${name}, part ${part + 1} of 6`, async ({ browser }) => {
    test.setTimeout(120000); const { page, end } = await open(browser); await wear(page, theme); const r = await page.evaluate(async ([sound, hurry, more, part]) => {
      film.stop(); const { Walk, Follower, rules, themeOf, visit } = film.parts, w = 36, h = 52, fps = 30, S = 20, W0 = w * fps, lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); let worst = 0, where = '';
      const base = vdo.run.s, t = themeOf(base.work), list = [...t.palettes.map((p, i) => ({ palette: p.id, seed: 10 + i, density: 50, size: 50 })), { palette: 'black', seed: 77, density: 100, size: 100 }, { palette: 'black', seed: 78, density: 0, size: 100 }, { palette: 'night', seed: 79, density: 0, size: 0 }];
      for (const l of list) l.seed += more; for (const [nr, more] of list.entries()) { if (nr % 6 !== part) continue; const inks = nr < t.palettes.length ? 2 : 1; const at = nr % t.scenes.length, s = { ...base, desk: { ...base.desk, held: false }, work: { ...base.work, pool: t.scenes.map(q => q.id), evolve: 100, speed: 100, react: 100, bass: 100, middle: 100, high: 100, wander: !!t.light, inks, ...more } }, W = new Walk(t, () => rules(s), { ...visit(s), scene: at }), f = new Follower(), areas = [0, 1, 2, 3, 4].map(() => ({ last: null, dir: 0, turns: [] })), said = [], list0 = []; const db = v => v ? [-8, -18, -14, -6] : [-70, -70, -70, -70];
        vdo.run.put(() => s); film.stop(); let now = { bass: 0, high: 0 }; const look = { density: s.work.density / 100, size: s.work.size / 100, trail: nr % 2 }, roll = film.roll(w, h, W, look, () => now); for (let i = 0; i < S * fps; i++) { const long = 60 / 160, beat = i / fps / long; if (hurry && i % 9 === 0) W.next({}, () => film.soon(W, beat, long)); f.step(1 / fps, sound ? db(beat % 1 < .3) : null, s.work.hold / 100);
          if (sound) now = film.ears(f.heard, s); list0.push(roll.next(1 / fps)); said.push(`${W.piece.kind} ${t.scenes[W.scene].id} ${W.piece.door ?? ''}`); }
        const d = film.sheet(w, h, fps, list0); for (let i = 0; i < S * fps; i++) { const X = i % fps * w, Y = Math.floor(i / fps) * h, sum = [0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = ((Y + y) * W0 + X + x) * 4, l = .2126 * lin[d[o]] + .7152 * lin[d[o + 1]] + .0722 * lin[d[o + 2]], q = 1 + +(x >= w / 2) + 2 * +(y >= h / 2); sum[0] += l; n[0]++; sum[q] += l; n[q]++; }
          // a flash: up and down by a tenth and more. The turning points are counted
          areas.forEach((a, k) => { const v = sum[k] / n[k]; a.last ??= v; const step = v - a.last; if (Math.abs(step) >= .1) { const dir = Math.sign(step); if (dir !== a.dir) { a.dir = dir; a.turns.push(i / fps); } a.last = v; } else if (Math.sign(step) === a.dir) a.last = v; while (a.turns.length && a.turns[0] < i / fps - 1) a.turns.shift(); const flashes = a.turns.length / 2; if (flashes > worst) { worst = flashes; where = `${JSON.stringify(more)} inks ${inks}, ${(i / fps).toFixed(1)} s, area ${k}, ${said[i]}`; } }); }
        await new Promise(r => setTimeout(r)); }
      return { worst, where };
    }, [sound, hurry, +(process.env.SEED ?? 0), part]); // SEED=1000: other films than those of each run
    console.log(`${theme}, flashes, ${name}, part ${part + 1}: at most ${r.worst} in a second (${r.where})`); expect(r.worst).toBeLessThanOrEqual(2); await end();
  });

  test('it plays when it opens; Play and Stop; a tap holds the scene; Next goes on without a cut', async ({ browser }) => {
    const { page, h, main, next, end } = await open(browser); await expect(main).toHaveText('Stop'); expect(await page.evaluate(() => { vdo.go('vdo'); return document.querySelector('.sf-acts .main').textContent; }), 'the button is right from the first moment').toBe('Stop'); const a = await look(page); await moves(page, a);
    await main.tap(); await expect(main).toHaveText('Play'); await h.wait(150); const still = await look(page); await h.wait(400); expect(await look(page), 'it stands').toBe(still); await main.tap(); await expect(main).toHaveText('Stop');
    const from = await stats(page); await next.tap(); await page.waitForFunction(n => film.stats.step > n, from.step, { timeout: 4000 }); expect(await page.evaluate(() => vdo.run.undo.length), 'Next is one step of undo').toBe(1);
    await page.locator('.stage canvas').tap(); await expect(page.locator('.toast')).toHaveText('The scene stays'); expect((await h.state()).desk.held).toBe(true); await page.locator('.stage canvas').tap(); await expect(page.locator('.toast')).toHaveText('The film goes on'); await end();
  });

  test('Evolve on the strip: at 100 the scenes change, at 0 they stay; Scene brings the one that is asked for', async ({ browser }) => {
    test.setTimeout(60000); const { page, h, end } = await open(browser); await work(page, { speed: 100 }); await h.choose('evolve'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('End'); await h.still(); expect((await h.state()).work.evolve).toBe(100); const n = (await stats(page)).step; await page.waitForFunction(n => film.stats.step >= n + 2, n, { timeout: 20000 });
    await page.keyboard.press('Home'); await h.still(); expect((await h.word()).said).toBe('Hold'); await page.waitForFunction(() => film.stats.kind === 'loop'); const m = (await stats(page)).step; await h.wait(7000); expect((await stats(page)).step).toBe(m);
    await h.choose('scene'); await page.keyboard.press('End'); await h.still(); await page.waitForFunction(() => film.stats.scene === 'sheet' && film.stats.kind === 'loop', null, { timeout: 9000 }); expect((await h.word()).said).toBe('Sheet'); await end();
  });

  test('the control Theme: on the strip and in Advanced; what belongs to one theme only is there only then; Undo goes back', async ({ browser }) => {
    const { page, h, end } = await open(browser), theme = async () => (await h.state()).work.theme, words = () => page.evaluate(() => [...document.querySelectorAll('.strip-words [aria-checked]')].map(e => e.getAttribute('aria-label') ?? e.title).join()); await h.choose('theme'); expect(await words()).toContain('Density'); expect(await words()).not.toContain('Echo'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('ArrowRight'); await h.still(); expect(await theme()).toBe('phosphor'); expect((await h.word()).said).toBe('Phosphor'); expect(await words()).toContain('Echo');
    const come = (await stats(page)).pictures; await page.waitForFunction(n => film.stats.pictures > n + 5, come); await moves(page, await look(page)); await page.getByRole('button', { name: 'Undo' }).tap(); await h.still(); expect(await theme()).toBe('swiss');
    await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.getByRole('button', { name: 'Phosphor', exact: true }).or(page.getByRole('radio', { name: 'Phosphor', exact: true })).first().tap(); expect(await theme()).toBe('phosphor'); await end();
  });

  test('phosphor: a picture is the same when it is drawn from nothing, and the film goes on without a cut', async ({ browser }) => {
    test.setTimeout(90000); const { page, end } = await open(browser); await wear(page, 'phosphor'); const r = await page.evaluate(() => {
      film.stop(); const { Walk, Past, rules, themeOf, visit } = film.parts, s = { ...vdo.run.s, work: { ...vdo.run.s.work, evolve: 100, speed: 60 } }; vdo.run.put(() => s); const t = themeOf(s.work), w = 156, h = 220, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), pix = () => g.getImageData(0, 0, w, h).data, quiet = { bass: 0, high: 0 };
      const far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n = Math.max(n, Math.abs(a[i] - b[i])); return n; }, areas = a => { const o = []; for (let y = 0; y + 5 <= h; y += 5) for (let x = 0; x + 5 <= w; x += 5) { let n = 0; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const q = ((y + j) * w + x + i) * 4; n += a[q] + a[q + 1] + a[q + 2]; } o.push(n / 19125); } return o; };
      const run = (fps, seconds, each) => { const W = new Walk(t, () => rules(s), visit(s)), roll = film.roll(w, h, W, { trail: .7 }, () => quiet); for (let i = 1; i <= seconds * fps; i++) { roll(g, 1 / fps); each?.(i / fps, W, roll); } return pix(); };
      let fresh = 0, step = 0, was = null, seen = 0, kinds = new Set(); const a = run(30, 24, (at, W, roll) => { const q = pix(), v = areas(q); if (was) step = Math.max(step, v.reduce((n, x, i) => n + Math.abs(x - was[i]), 0) / v.length); was = v; if (Math.round(at * 30) % 48 === 7) { kinds.add(W.piece.kind); const other = document.createElement('canvas'); other.width = w; other.height = h; roll.alone(g); fresh = Math.max(fresh, far(q, pix())); seen++; } });
      const b = run(30, 24), z = run(12, 24); return { again: far(a, b), pace: far(a, z), fresh, step, seen, kinds: [...kinds].length }; });
    console.log(`phosphor: drawn from nothing a point differs by at most ${r.fresh} of 255 (${r.seen} pictures), at another pace by ${r.pace}; from picture to picture an area changes by at most ${(r.step * 100).toFixed(1)} % in the mean`); expect(r.again, 'the same film again').toBe(0); expect(r.fresh).toBeLessThanOrEqual(2); expect(r.pace).toBeLessThanOrEqual(3); expect(r.kinds).toBe(3); expect(r.step).toBeLessThan(.1); await end();
  });

  test('phosphor: no change goes dark on its way, and its light does not jump', async ({ browser }) => {
    test.setTimeout(60000); const { page, end } = await open(browser); await wear(page, 'phosphor'); const r = await page.evaluate(() => { film.stop(); const t = film.parts.themeOf(vdo.run.s.work), w = 156, h = 220, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), bad = []; let jump = 0, low = 9;
      t.scenes.forEach((s, scene) => { for (const door of Object.keys(s.doors)) if (door !== 'clear') for (const v of [[.1, .6, .3, .8], [.7, .2, .8, .3]]) { const l = []; for (let k = 0; k <= 45; k++) { film.still(g, w, h, { kind: 'out', door, beats: 3, visit: { scene, inks: [0, 1, 2], v } }, k / 45); const d = g.getImageData(0, 0, w, h).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2]; l.push(n / w / h / 7.65); }
        const least = Math.min(l[0], l[45]), dip = Math.min(...l) / least, step = Math.max(...l.slice(1).map((x, i) => Math.abs(x - l[i]) / Math.max(x, l[i]))); jump = Math.max(jump, step); low = Math.min(low, dip); if (dip < .6 || step > .2) bad.push(`${s.id} ${door}: down to ${(dip * 100).toFixed(0)} %, a jump of ${(step * 100).toFixed(0)} %`); } }); return { bad, jump, low }; });
    console.log(`phosphor: on the way from a scene to a state the light falls to ${(r.low * 100).toFixed(0)} % of the darker of the two at most, and changes by ${(r.jump * 100).toFixed(0)} % from picture to picture at most`); expect(r.bad).toEqual([]); await end();
  });

  test('phosphor: bass, middle, high and the beat each reach every scene, and each in its own way', async ({ browser }) => {
    test.setTimeout(60000); const { page, end } = await open(browser); await wear(page, 'phosphor'); const r = await page.evaluate(() => { film.stop(); const t = film.parts.themeOf(vdo.run.s.work), w = 156, h = 220, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), none = { bass: 0, high: 0, middle: 0, beat: 0, age: 9 }, bad = [];
      t.scenes.forEach((s, scene) => { const at = ears => { film.still(g, w, h, { kind: 'loop', beats: s.beats, visit: { scene, inks: [0, 1, 2], v: [.1, .6, .3, .8] } }, .3, { ears: { ...none, ...ears } }); return Float32Array.from(g.getImageData(0, 0, w, h).data); }, d = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += Math.abs(a[i] - b[i]); return n / a.length; }, all = { silence: at({}), bass: at({ bass: 1 }), middle: at({ middle: 1 }), high: at({ high: 1 }), beat: at({ beat: 1, age: .15 }) }, k = Object.keys(all); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const n = d(all[k[i]], all[k[j]]); if (n < .4) bad.push(`${s.id}: ${k[i]} and ${k[j]} ${n.toFixed(2)}`); } }); return bad; }); expect(r).toEqual([]); await end();
  });

  for (const [name, on] of [['while it plays', true], ['while it stands', false]]) test(`Undo after Next brings the scene before it back, ${name}`, async ({ browser }) => {
    test.setTimeout(60000); const { page, h, main, next, end } = await open(browser), undo = page.getByRole('button', { name: 'Undo' }), now = () => page.evaluate(() => JSON.stringify(film.now)), gone = async was => page.waitForFunction(was => film.stats.kind === 'loop' && JSON.stringify(film.now) !== was, was, { timeout: 9000 }), back = async to => page.waitForFunction(to => film.stats.kind === 'loop' && JSON.stringify(film.now) === to, to, { timeout: 12000 });
    await work(page, { evolve: 0, speed: 100 }); await page.evaluate(() => { vdo.run.undo.length = 0; }); const a = await now(); await h.wait(700); await next.tap(); await gone(a); const b = await now(); await next.tap(); await gone(b); if (!on) { await main.tap(); await expect(main).toHaveText('Play'); }
    await undo.tap(); await back(b); await undo.tap(); await back(a); await expect(undo).toBeDisabled(); if (!on) { await main.tap(); await h.wait(400); expect(await now()).toBe(a); } await end();
  });

  for (const size of [[390, 844], [1180, 820]]) test(`${size[0]}: a film in the shape of the screen has the edges of the picture on the page`, async ({ browser }) => {
    const { page, end } = await open(browser, size), r = await page.evaluate(() => { const c = vdo.run.stage, [, w, h] = vdo.m.out.line(vdo.run.s).match(/ (\d+) x (\d+) /); return { page: c.width / c.height, film: w / h, line: w + ' x ' + h }; }); expect(Math.abs(r.film / r.page - 1), r.line).toBeLessThan(.01); await end();
  });

  for (const theme of THEMES) test(`${theme}: Keep has what is on the screen, after a new start the same picture stands there`, async ({ browser }) => {
    const { page, h, main, next, end } = await open(browser, [390, 844], { reducedMotion: 'reduce' }), all = () => page.evaluate(() => { const c = vdo.run.stage; return Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((_, i) => i % 13 === 0)); }); await wear(page, theme); await main.tap(); await next.tap(); await page.waitForFunction(() => film.stats.pictures > 0); await page.waitForFunction(() => film.stats.step >= 1); await h.wait(900); await main.tap(); await expect(main).toHaveText('Play'); await h.wait(100); const a = await all(), at = await stats(page);
    await page.getByRole('button', { name: /^Keep/ }).tap(); await expect(page.locator('.toast')).toHaveText('Kept'); await page.getByRole('button', { name: /^Keep/ }).tap(); await expect(page.locator('.toast')).toHaveText('It is kept already'); await h.choose('vdo:kept'); await h.still(); await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => vdo.run.settled);
    const z = await all(), far = z.reduce((n, v, i) => Math.max(n, Math.abs(v - a[i])), 0); expect(z.length).toBe(a.length); expect(far, `${at.kind} ${at.scene}: of 255`).toBeLessThanOrEqual(theme === 'swiss' ? 0 : 2); const still = await look(page); await main.tap(); await page.waitForFunction(() => film.stats.pictures > 0); await moves(page, still); await end();
  });

  test('the beat sounds and moves the picture; a file is asked for; no microphone is said in words', async ({ browser }) => {
    const { page, h, main, end } = await open(browser); await h.choose('source'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('ArrowRight'); await h.still(); expect((await h.state()).work.source).toBe('beat'); await page.waitForFunction(() => film.stats.on === 'beat' && film.stats.audio === 'running' && film.stats.ears.bass > .2);
    await main.tap(); expect((await stats(page)).on).toBe('none'); await main.tap(); await page.waitForFunction(() => film.stats.on === 'beat');
    await (await page.context().newCDPSession(page)).send('Browser.setPermission', { permission: { name: 'microphone' }, setting: 'denied' }); await work(page, { source: 'mic' }); await expect(page.locator('.note')).toContainText('microphone is not open', { timeout: 5000 });
    await work(page, { source: 'file' }); await expect(page.locator('.note')).toHaveText('Tap the picture to choose a sound file'); const come = page.waitForEvent('filechooser'); await page.locator('.stage canvas').tap(); const wav = Buffer.alloc(44 + 96000); wav.write('RIFF', 0); wav.writeUInt32LE(36 + 96000, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(48000, 24); wav.writeUInt32LE(96000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(96000, 40); for (let i = 0; i < 48000; i++) wav.writeInt16LE(Math.round(Math.sin(i * .012) * 20000 * Math.exp(-(i % 24000) / 6000)), 44 + i * 2);
    await (await come).setFiles({ name: 'low.wav', mimeType: 'audio/wav', buffer: wav }); await page.waitForFunction(() => film.stats.on === 'file' && film.stats.ears.bass > .1); await expect(page.locator('.note')).toBeHidden(); await end();
  });

  // a short one with 15 pictures a second: a machine without a graphics chip needs most of a second for each. That a long film closes too stands in src/engine/walk.test.ts
  for (const theme of THEMES) test(`@alone ${theme}, the export: a film with its sound that a player opens; a loop whose end is its beginning; it can be stopped`, async ({ browser }) => {
    test.setTimeout(150000); const { page, main, end } = await open(browser); await wear(page, theme); await work(page, { source: 'beat', format: '1:1', evolve: 100, speed: 100, scene: theme === 'swiss' ? 'stripes' : 'ribbon', from: null, call: 1 }); await page.evaluate(() => vdo.run.put(s => ({ ...s, desk: { ...s.desk, seconds: 3, frames: 15 } }))); await page.waitForFunction(() => /stripes|ribbon/.test(film.stats.scene) && film.stats.kind === 'loop'); const out = page.locator('.sf-out');
    await out.tap(); await main.tap(); await expect(out).toHaveText('Cancel'); await out.tap(); await expect(page.locator('.toast')).toHaveText('Stopped: no file was made'); await expect(out).toHaveText('Export');
    await out.tap(); const said = await page.evaluate(() => vdo.m.out.line(vdo.run.s)); expect(said).toContain('1080 x 1080 · the end is the beginning · with sound'); const come = page.waitForEvent('download', { timeout: 110000 }); await main.tap(); const file = await (await come).path(), data = readFileSync(file).toString('base64');
    const got = await page.evaluate(async data => {
      const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'video/mp4' })), v = document.createElement('video'); v.muted = true; v.src = u; await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error(v.error.message)); }); const s = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await (await fetch(u)).arrayBuffer()); let top = 0; for (const x of s.getChannelData(0)) top = Math.max(top, Math.abs(x));
      const c = document.createElement('canvas'); c.width = c.height = 90; const g = c.getContext('2d'), at = async t => { v.currentTime = t; await new Promise(r => { v.onseeked = r; }); g.drawImage(v, 0, 0, 90, 90); return g.getImageData(0, 0, 90, 90).data; }, a = await at(.001), m = await at(v.duration / 2), z = await at(v.duration - .01), y = await at(v.duration - .01 - 1 / 15), b = await at(.001 + 1 / 15), d = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 60) n++; return n / 8100; };
      return { w: v.videoWidth, h: v.videoHeight, long: v.duration, sound: s.duration, top, close: d(a, z), beside: Math.max(d(y, z), d(a, b)), middle: d(a, m) }; }, data);
    expect([got.w, got.h]).toEqual([1080, 1080]); expect(Math.abs(got.long - +said.match(/-(\d+)s\./)[1]), 'as long as it said').toBeLessThan(.6); expect(Math.abs(got.sound - got.long)).toBeLessThan(.25); expect(got.top).toBeGreaterThan(.1); console.log(`${theme}, the export: from the last picture to the first ${(got.close * 100).toFixed(1)} % change, beside them ${(got.beside * 100).toFixed(1)} %`);
    // a flight of stars changes a fifth of its points from any picture to the next: there the join may not be more than the steps beside it
    expect(got.close, 'the last picture is beside the first').toBeLessThan(theme === 'swiss' ? .06 : got.beside * 1.3 + .01); await end();
  });

  test('less motion: a still picture, and the film only on Play', async ({ browser }) => {
    const { page, h, main, end } = await open(browser, [390, 844], { reducedMotion: 'reduce' }), a = await look(page); await expect(main).toHaveText('Play'); await h.wait(600); expect(await look(page)).toBe(a); await main.tap(); await page.waitForFunction(() => film.stats.pictures > 0); await moves(page, a); await end();
  });

  for (const theme of THEMES) for (const size of [[390, 844], [1180, 820]]) test(`@alone ${theme} ${size[0]}: the finger comes first while the film and its sound run`, async ({ browser }) => {
    test.setTimeout(80000); const { page, h, end } = await open(browser, size), t0 = Date.now(), come = (await stats(page)).pictures; await wear(page, theme); await page.waitForFunction(n => film.stats.pictures > n + 5, come); /* its shader is made one time, at the first change */ const first = Date.now() - t0; await work(page, { source: 'beat' }); await page.locator('.stage canvas').tap(); await h.choose('density');
    // the film looks for the sharpness that this machine can draw in time: that takes it a few seconds, and what is measured is the film after them
    await h.wait(5000); await page.evaluate(() => { const l = globalThis.frames = []; let was = performance.now(); globalThis.from = [was, film.stats.pictures]; const go = t => { l.push(t - was); was = t; requestAnimationFrame(go); }; requestAnimationFrame(go); const d = vdo.run.m.work.draw, k = globalThis.cost = []; vdo.run.m.work.draw = q => { const t = performance.now(), r = d(q); k.push(performance.now() - t); return r; }; });
    for (const id of await page.evaluate(() => vdo.run.control('scene').steps(vdo.run.s).map(s => s.id))) { await page.evaluate(id => vdo.run.put(s => ({ ...s, work: { ...s.work, scene: id, call: s.work.call + 1 } })), id); await h.swipe(70); await h.swipe(-70); await h.still(); await h.wait(700); } const r = await page.evaluate(() => { const at = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)]; return { sharp: film.stats.sharp, film: (performance.now() - from[0]) / (film.stats.pictures - from[1]), frame: at(frames, .5), late: at(frames, .95), draw: at(cost, .5), slow: at(cost, .95) }; });
    console.log(`${theme} at ${size[0]}: a frame ${r.frame.toFixed(1)} ms, 95 % under ${r.late.toFixed(1)}; a new picture every ${r.film.toFixed(1)} ms, with ${Math.round(r.sharp * 100)} % of the sharpness; the page works ${r.draw.toFixed(1)} ms for it, 95 % under ${r.slow.toFixed(1)}; the theme stood there after ${first} ms`); expect(r.slow, 'the work of the page').toBeLessThan(8); expect(r.frame).toBeLessThan(18); if (size[0] < 900) expect(r.film, 'the film itself').toBeLessThan(18); await end();
  });
});

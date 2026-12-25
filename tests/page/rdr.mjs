// rdr in the suite, beside the real rdr of the same commit; and what a person does with it, by touch and by key, with the sound recorded.
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { serve } from '../real/serve.mjs';
import { hand, same } from './hand.mjs';

const SIZES = { small: [360, 640], phone: [390, 844], side: [1024, 768], wide: [1180, 820] };
/** Writes down each voice that starts at a time: when, how high, which wave. */
const log = page => page.addInitScript(() => {
  globalThis.played = []; const set = AudioParam.prototype.setValueAtTime; AudioParam.prototype.setValueAtTime = function (v, t) { this.first ??= v; return set.call(this, v, t); };
  const start = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t) { if (t !== undefined && this.type !== 'sawtooth') played.push([t, this.frequency.first ?? this.frequency.value, this.type]); return start.call(this, t); };
});
test.describe('rdr', () => { test.describe.configure({ mode: 'parallel' });
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site.close());
  const open = async (browser, [width, height] = SIZES.phone, o = {}) => { const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', ...o }), page = await c.newPage(), bad = []; page.setDefaultTimeout(6000); page.on('pageerror', e => bad.push(e.message)); await same(page); await log(page); await page.goto(site.origin); await page.waitForFunction(() => suite.run.settled); await page.evaluate(() => suite.go('rdr')); await page.waitForFunction(() => suite.run.settled); return { page, h: await hand(page), c, main: page.locator('.sf-acts .main'), end: async () => { expect(bad).toEqual([]); await c.close(); } }; };
  const put = (page, l) => page.evaluate(l => { for (const [id, v] of l) { const c = suite.run.control(id); suite.run.put(s => c.set(s, v, null)); } }, l);

  test('the same settings and the same seed give the same notes as the real app', { tag: '@alone' }, async ({ browser }) => {
    test.setTimeout(90000); const real = await serve(resolve('apps/rdr'));
    // by the hand of each app: the sliders and lists of the real page, the controls of the suite. [id in the real page, its value], [id in the suite, its value]
    const SETS = [
      { real: { s_loop: 2 }, mine: [['speed', 60]] },
      { real: { s_loop: 2, s_rings: 9, s_maxDots: 4, s_spread: .73, s_grid: 0, s_drift: .35, s_probability: .6, s_centre: 71, s_span: 4, s_gap: .55, root: 3, scale: 'lydian', prog: 'i · VII · VI · VII', s_chordLaps: 1, s_glide: .75, s_hCentre: 50, s_hSpan: 2, s_hGap: .4, s_len: 1.3, s_drum: .8, s_dHits: 7, s_dRand: .45, s_dPunch: .9, s_duck: .3, s_bass: .2, s_pad: .7, s_tone: .5, s_sweep: .2, s_drive: .3, s_chorus: .4, s_phaser: .6, s_wobble: .25, s_echo: .5, s_space: .9, s_noise: .15, s_ncol: .8, s_waves: .65, s_wlen: 7 }, points: [2, 5], dice: 2,
        mine: [['speed', 60], ['rings', 9], ['maxDots', 4], ['spread', 73], ['grid', 0], ['drift', 35], ['probability', 60], ['centre', 71], ['span', 4], ['gap', 55], ['root', 3], ['scale', 3], ['progression', 2], ['chordLaps', 1], ['glide', 3], ['hCentre', 50], ['hSpan', 2], ['hGap', 40], ['len', 13], ['drum', 80], ['dHits', 7], ['dRand', 45], ['dPunch', 90], ['duck', 30], ['bass', 20], ['pad', 70], ['tone', 50], ['sweep', 20], ['drive', 30], ['chorus', 40], ['phaser', 60], ['wobble', 25], ['echo', 50], ['space', 90], ['noise', 15], ['ncol', 80], ['waves', 65], ['wlen', 7]] },
      { bloom: true, real: { s_loop: 3, s_rings: 6, s_stageLaps: 1, s_bGlide: .5, s_stagger: .35, bprog: '3', border: 'high to low', s_drum: .5, s_dDrive: .4, s_dTone: .3, s_dRev: .7, s_dBpm: 140 }, press: ['unison', 'rover', 'saw', 'dSync', 'dOwn'],
        mine: [['speed', 40], ['rings', 6], ['stageLaps', 1], ['bGlide', 2], ['stagger', 35], ['bloom-progression', 3], ['order', 2], ['drum', 50], ['dDrive', 40], ['dTone', 30], ['dRev', 70], ['dBpm', 140], ['unison', false], ['rOver', true], ['saw', true], ['dSync', 1], ['dOwn', 1]] },
    ];
    await Promise.all(SETS.map(async set => {
      const { page, main, end } = await open(browser), c = await browser.newContext({ serviceWorkers: 'block' }), other = await c.newPage(); await log(other); await other.goto(real.origin); await other.waitForFunction(() => document.querySelector('#s_rings'));
      const its = await other.evaluate(async set => {
        const $ = id => document.getElementById(id); Math.random = () => .4321; if (set.bloom) { $('view').click(); $('view').click(); }
        for (const [id, v] of Object.entries(set.real)) { const e = $(id); e.value = String(v); if (e.tagName !== 'SELECT' && Math.abs(+e.value - v) > 1e-9) throw new Error(`${id} ${e.value}`); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }
        for (const id of set.press ?? []) $(id).click(); for (const k of set.points ?? []) document.querySelectorAll('[data-part=radar] [data-el=mark]')[k].click(); if (set.dice) $('dice').click();
        const { C } = await import('/clock.js'), P = { ...C.P }; for (const k of ['scale', 'chord', 'barTranspose']) delete P[k]; $('play').click(); return { P, scale: C.scaleKey, prog: C.progKey }; }, set);
      await put(page, [['stageLaps', 4], ['bGlide', 8]]); if (set.bloom) await put(page, [['view', 2]]); await put(page, set.mine); await page.evaluate(set => { Math.random = () => .4321; for (const k of set.points ?? []) suite.run.put(s => suite.run.control('points').flip(s, k, null)); }, set); if (set.dice) await page.getByRole('button', { name: 'Shuffle' }).tap();
      const w = await page.evaluate(() => suite.run.s.work); expect(Object.keys(w.P).sort()).toEqual(Object.keys(its.P).sort()); for (const k in its.P) typeof its.P[k] === 'number' ? expect(w.P[k], k).toBeCloseTo(its.P[k], 12) : expect(w.P[k], k).toEqual(its.P[k]); expect([w.scale, w.prog]).toEqual([its.scale, its.prog]);
      await main.tap(); for (const p of [other, page]) await p.waitForFunction(() => played.filter(q => q[0] > 0).length >= 80, null, { timeout: 40000 });
      const read = p => p.evaluate(() => { const l = played.filter(q => q[0] > 0).sort((a, b) => a[0] - b[0] || a[1] - b[1]), t = l[0][0]; return l.map(([a, f, k]) => [+(a - t).toFixed(4), +f.toFixed(3), k]); }), [a, b] = [await read(other), await read(page)], n = Math.min(a.length, b.length) - 10;
      // the first note can be moved a little when the sound has just been opened, so the times count from the notes in the middle
      expect(n, 'enough notes to compare').toBeGreaterThan(20); const mid = n >> 1; for (let i = 0; i < n; i++) { expect(b[i].slice(1), `voice ${i}`).toEqual(a[i].slice(1)); expect(b[i][0] - b[mid][0], `the time of voice ${i}`).toBeCloseTo(a[i][0] - a[mid][0], 2); }
      await c.close(); await end();
    })); real.close();
  });

  test('the sound: it starts with a touch, has no gap and no click while the strip moves, can be read by another app, and stops when the person leaves', { tag: '@alone' }, async ({ browser }) => {
    test.setTimeout(45000); const { page, h, main, end } = await open(browser); expect(await page.evaluate(() => played.length)).toBe(0); await put(page, [['probability', 100], ['wobble', 0]]);
    // what another app of the suite does to read it
    await page.evaluate(() => { globalThis.rec = []; suite.m.sound.listen((ctx, out) => { globalThis.ctx = ctx; const code = `registerProcessor('rec', class extends AudioWorkletProcessor { process([i]) { if (i[0]) this.port.postMessage([currentTime, i[0].slice()]); return true; } })`; void ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))).then(() => { const n = new AudioWorkletNode(ctx, 'rec', { numberOfOutputs: 0 }); n.port.onmessage = e => rec.push(e.data); out.connect(n); }); }); });
    await main.tap(); await expect(main).toHaveText('Stop'); await page.waitForFunction(() => rec.length > 10); await h.wait(1500);
    // the loudest jump between three samples, and the quietest 50 ms: of what came since the last call
    const heard = () => page.evaluate(() => { const l = rec.splice(0), x = new Float32Array(l.length * 128); l.forEach(([, d], i) => x.set(d, i * 128)); let jump = 0, low = 9, top = 0; for (let i = 2; i < x.length; i++) { jump = Math.max(jump, Math.abs(x[i] - 2 * x[i - 1] + x[i - 2])); top = Math.max(top, Math.abs(x[i])); } for (let i = 0; i + 2400 <= x.length; i += 2400) { let e = 0; for (let k = 0; k < 2400; k++) e += x[i + k] ** 2; low = Math.min(low, Math.sqrt(e / 2400)); } // a time stamp can come one block late, so the blocks are counted against the whole time
      const lost = Math.round((l.at(-1)[0] - l[0][0]) * ctx.sampleRate / 128) - (l.length - 1); return { jump, low, top, lost, seconds: x.length / ctx.sampleRate }; });
    await heard(); await h.wait(3000); const calm = await heard();
    for (const [k, d] of [['rings', 160], ['spread', 200], ['speed', 150], ['chords', 150], ['scale', -150], ['space-strip', -200], ['tone', -250], ['tone', 200]]) { await h.choose(k); await h.swipe(d); await h.still(); } for (const v of [1, 2, 0]) { await put(page, [['view', v]]); await h.wait(250); } await page.getByRole('button', { name: 'Shuffle' }).tap(); await page.getByRole('button', { name: 'Undo' }).tap(); await h.wait(300);
    const moved = await heard(); console.log(`sound at rest ${JSON.stringify(calm)}, while a hand moves everything ${JSON.stringify(moved)}`);
    for (const s of [calm, moved]) { expect(s.low, 'no gap').toBeGreaterThan(.002); expect(Math.abs(s.lost), 'no block is lost').toBeLessThan(3); expect(s.top).toBeLessThan(1); } expect(moved.jump, 'no click').toBeLessThan(Math.max(.03, calm.jump * 2.5));
    // another app comes to the front: silent soon, and with no click
    await page.evaluate(() => suite.go('rstr')); await h.wait(500); const gone = await heard(); expect(gone.jump).toBeLessThan(Math.max(.03, calm.jump * 2.5)); await h.wait(400); expect((await heard()).top).toBeLessThan(1e-4); expect(await page.evaluate(() => suite.runs.get('rdr').m.sound.playing())).toBe(false);
    // and the page itself goes to the back
    await page.evaluate(() => suite.go('rdr')); await expect(main).toHaveText('Play'); await main.tap(); await expect(main).toHaveText('Stop'); await h.wait(800); expect((await heard()).top).toBeGreaterThan(.01); await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await expect(main).toHaveText('Play'); await end();
  });

  test('the strip answers in the same frame while it sounds', { tag: '@alone' }, async ({ browser }) => {
    const { page, h, main, end } = await open(browser); await put(page, [['rings', 12], ['maxDots', 4], ['speed', 60], ['drum', 80]]); await main.tap(); await h.wait(500);
    await page.evaluate(() => { globalThis.late = []; globalThis.cost = []; const p = suite.f.strip, draw = p.draw.bind(p), put = suite.run.put.bind(suite.run); let t = 0; p.rule.addEventListener('pointermove', () => { t ||= performance.now(); }); p.draw = () => { draw(); if (t) { late.push(performance.now() - t); t = 0; } }; suite.run.put = (f, as) => { const q = performance.now(); put(f, as); cost.push(performance.now() - q); }; });
    for (const k of ['rings', 'speed', 'scale', 'tone']) { await h.choose(k); for (const d of [120, -160]) await h.swipe(d); await h.still(); }
    const q = await page.evaluate(() => ({ late: late.sort((a, b) => a - b), cost: cost.sort((a, b) => a - b) })), mid = l => l[l.length >> 1]; console.log(`finger to strip while rdr plays: half under ${mid(q.late).toFixed(1)} ms, the slowest ${q.late.at(-1).toFixed(1)}; a change costs ${mid(q.cost).toFixed(1)} ms, at most ${q.cost.at(-1).toFixed(1)}`);
    expect(q.late.length).toBeGreaterThan(20); expect(mid(q.late)).toBeLessThan(20); expect(mid(q.cost)).toBeLessThan(8); await expect(main).toHaveText('Stop'); await end();
  });

  test('phone: the rim, the pad with two fingers, the lines of Bloom', async ({ browser }) => {
    const { page, h, end } = await open(browser), b = await page.locator('.stage canvas').boundingBox(), view = async v => { await h.choose('view'); await page.locator('.strip-ruler').focus(); await page.keyboard.press(v); await h.still(); };
    const cx = b.x + b.width / 2, cy = b.y + (b.height - 74) / 2, side = Math.min(b.width, b.height - 74), rim = k => [cx + Math.sin(k / 8 * 2 * Math.PI) * side * .465, cy - Math.cos(k / 8 * 2 * Math.PI) * side * .465];
    await page.touchscreen.tap(...rim(3)); expect((await h.state()).work.P.bars).toEqual([1, 0, 0, 1, 0, 0, 0, 0]); await page.touchscreen.tap(...rim(0)); await page.touchscreen.tap(cx, cy); expect((await h.state()).work.P.bars).toEqual([0, 0, 0, 1, 0, 0, 0, 0]); await page.getByRole('button', { name: 'Undo' }).tap(); expect((await h.state()).work.P.bars[0]).toBe(1);
    await view('ArrowRight'); expect(await page.evaluate(() => suite.f.strip.words.map(w => w.name))).toEqual(['View', 'Key', 'Scale', 'Chords', 'Space', 'Tone']); const cdp = await page.context().newCDPSession(page), touch = (type, ...l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) }), voices = () => page.evaluate(() => played.length);
    await touch('touchStart', [cx, cy]); await touch('touchStart', [cx, cy], [cx + 60, cy - 100]); await h.wait(120); const seen = await page.evaluate(() => [...new Uint8Array(suite.run.stage.getContext('2d').getImageData(0, 0, suite.run.stage.width, suite.run.stage.height).data)].filter((v, i, d) => i % 4 === 0 && v > 240 && d[i + 1] < 120).length); expect(seen, 'the finger is seen in its colour').toBeGreaterThan(500); await touch('touchMove', [cx, cy + 120], [cx + 60, cy - 100]); await touch('touchEnd'); await expect(page.locator('.sf-acts .main'), 'the pad plays by itself').toHaveText('Play'); expect(await page.evaluate(() => suite.run.undo.length)).toBe(1);
    await h.wait(900); const still = await page.evaluate(() => +suite.run.stage.dataset.drawn); await h.wait(300); expect(await page.evaluate(() => +suite.run.stage.dataset.drawn), 'and it rests when the trail has gone').toBe(still); expect(await voices()).toBe(0);
    await view('ArrowRight'); await page.touchscreen.tap(cx + b.width / 6 * .5, b.y + 12); expect((await h.state()).desk.sel).toEqual({ stage: 0, voice: -1 }); await page.touchscreen.tap(cx + b.width / 6 * .5, b.y + 12); expect((await h.state()).desk.sel).toBeNull(); await end();
  });

  test('keys: the picture is played with the arrows and Enter, and Full is live', async ({ browser }) => {
    const { page, h, main, end } = await open(browser), stage = page.locator('.stage canvas'); await stage.focus(); for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowDown'); await page.keyboard.press('Enter'); expect((await h.state()).work.P.bars[4]).toBe(1); await expect(page.locator('.mark')).toBeVisible();
    await put(page, [['view', 1]]); await stage.focus(); await page.keyboard.down('Enter'); await h.wait(100); await page.keyboard.press('ArrowUp'); expect(await page.evaluate(() => suite.run.settled), 'it is drawn while the key is down').toBeDefined(); await page.keyboard.up('Enter');
    await put(page, [['view', 0]]); await page.getByRole('radio', { name: 'Advanced' }).tap(); await main.tap(); await page.getByRole('button', { name: 'Full' }).tap(); const n = await page.evaluate(() => +suite.run.stage.dataset.drawn); await expect.poll(async () => (await page.locator('.full canvas').boundingBox()).height).toBeGreaterThan(700); await h.wait(300); expect(await page.evaluate(() => +suite.run.stage.dataset.drawn)).toBeGreaterThan(n + 5); await page.keyboard.press('Escape'); await expect(page.locator('.stage canvas')).toBeVisible(); await expect(main).toHaveText('Stop'); await end();
  });

  test('Bloom: a stage is changed, copied and deleted; the copy is in the menu; Kept shows a picture', async ({ browser }) => {
    const { page, h, end } = await open(browser), tap = n => page.locator('.sf-panel').getByRole('button', { name: n, exact: true }).tap(), own = async () => (await h.state()).work.own; await put(page, [['view', 2]]); await page.getByRole('radio', { name: 'Advanced' }).tap(); await page.evaluate(() => suite.f.open('Bloom', 'Stages'));
    await page.evaluate(() => document.querySelectorAll('.rest').forEach(d => { d.open = true; })); await expect(page.locator('.sf-panel')).toContainText('Tap a stage on the picture'); await page.locator('[data-control=stage] button').nth(1).tap(); await page.locator('[data-control=voice] button').nth(1).tap(); await tap('Half step up'); expect((await own()).stages[1][0]).toBe(45); expect((await own()).stages[1][1]).toBe(52);
    await page.locator('[data-control=fine] input').fill('-25'); await page.evaluate(() => suite.run.end()); expect((await own()).stages[1][0]).toBeCloseTo(44.75, 6); await tap('Copy'); expect((await own()).stages).toHaveLength(7); await tap('Delete'); expect((await own()).stages).toHaveLength(6);
    await page.locator('[data-control=bloom-progression] button').first().tap(); expect(await own()).toBeNull(); await page.locator('.sf-name').tap(); await page.locator('.sheet [data-control=mine] button').tap(); expect((await own()).stages[1][0]).toBeCloseTo(44.75, 6); await page.locator('.sheet .sf-head button').tap();
    await page.getByRole('button', { name: 'Keep' }).tap(); await page.locator('.views button', { hasText: 'Kept' }).tap(); expect(await page.locator('.pic canvas').first().evaluate(c => new Set(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).size)).toBeGreaterThan(20);
    await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => suite.m.id === 'rdr' && suite.run.settled); expect((await own()).stages[1][0]).toBeCloseTo(44.75, 6); expect(await page.evaluate(() => Object.keys(localStorage).filter(k => !k.startsWith('suite.')))).toEqual([]); await end();
  });

  for (const [name, size] of Object.entries(SIZES)) test(`${name}: every button is 44 px and whole, in all panels and views, and every corner is square`, async ({ browser }) => {
    const { page, h, end } = await open(browser, size), bad = [], side = size[0] >= 900; expect(await h.upright()).toBe(side);
    const look = async where => bad.push(...(await page.evaluate(() => [...[...document.querySelectorAll('#app button, #app input, #app summary')].filter(e => !e.closest('.strip-words') && e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent || e.getAttribute('aria-labelledby'), e.getBoundingClientRect(), e.tagName === 'BUTTON' ? e.scrollWidth - e.clientWidth : 0]).filter(([, q, o]) => q.width < 43.9 || q.height < 43.9 || q.left < -.5 || q.right > innerWidth + .5 || o > 1).map(([t, q]) => `${t} ${Math.round(q.width)}x${Math.round(q.height)}`), ...[...document.querySelectorAll('#app *')].filter(e => parseFloat(getComputedStyle(e).borderTopLeftRadius) || getComputedStyle(e).boxShadow !== 'none').map(e => `round ${e.className}`)])).map(x => `${where}: ${x}`));
    for (const v of [0, 1, 2]) { await put(page, [['view', v]]); await page.evaluate(() => suite.words()); const l = await page.evaluate(() => suite.f.strip.words.map(w => w.k)); for (const k of l) { await h.choose(k); const small = await page.locator('.small').count(); expect(small, `${k}: the second picture`).toBe(side && ['view', 'points', 'notes'].includes(k) ? 1 : 0); } await look(`simple ${v}`); }
    await page.getByRole('radio', { name: 'Advanced' }).tap(); for (const [s, tabs] of await page.evaluate(() => suite.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await page.evaluate(([s, t]) => { suite.f.open(s, t); document.querySelectorAll('.rest').forEach(d => { d.open = true; }); }, [s, t]); await look(`${s}, ${t}`); const b = await page.locator('.stage canvas').boundingBox(); if (b.height < 60) bad.push(`${s}, ${t}: the picture is ${b.height} px high`); }
    await page.locator('.sf-name').tap(); await look('menu'); expect(bad).toEqual([]); await end();
  });

  test('the tablet on its side: points and notes under the thumb', async ({ browser }) => {
    const { page, h, end } = await open(browser, SIZES.wide), r = await page.locator('.strip-ruler').boundingBox(); expect(await page.evaluate(() => suite.f.strip.words.map(w => w.name))).toEqual(['View', 'Points', 'Rings', 'Spread', 'Speed', 'Chords', 'Scale', 'Space', 'Tone']); await h.choose('points'); await page.locator('.strip-ruler').tap(); await h.still(); expect((await h.state()).work.P.bars[0]).toBe(0);
    await put(page, [['view', 1]]); await page.evaluate(() => suite.words('notes')); await h.still(); const n = await page.evaluate(() => +suite.run.stage.dataset.drawn); await h.t('touchStart', r.x + 80, r.y + 200); for (let i = 0; i < 8; i++) { await h.t('touchMove', r.x + 80, r.y + 200 + i * 20); await h.wait(16); } expect(await page.evaluate(() => +suite.run.stage.dataset.drawn), 'the large picture shows the thumb').toBeGreaterThan(n + 3); await h.t('touchEnd'); await end();
  });

  test('what a second hand does: Play and Stop while a finger holds a note; Shuffle on the pad is seen at once; the small picture stays when the view changes', async ({ browser }) => {
    const { page, main, end } = await open(browser), cdp = await page.context().newCDPSession(page), touch = (type, ...l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) }); await put(page, [['view', 1]]); await page.evaluate(() => suite.words()); const s = await page.locator('.stage canvas').boundingBox(), b = await main.boundingBox(), one = [s.x + 90, s.y + 90], act = [b.x + b.width / 2, b.y + 20];
    for (const word of ['Stop', 'Play']) { await touch('touchStart', one); await touch('touchStart', one, act); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: act[0], y: act[1], id: 1 }] }); await expect(main).toHaveText(word); await touch('touchEnd'); await expect(main).toHaveText(word); }
    await page.waitForTimeout(1200); const look = () => page.evaluate(() => suite.run.stage.toDataURL()), was = await look(); await page.getByRole('button', { name: 'Shuffle' }).tap(); await page.waitForTimeout(100); expect(await look()).not.toBe(was); await end();
    const t = await open(browser, SIZES.side); await t.h.choose('view'); for (let i = 0; i < 3; i++) { await expect(t.page.locator('.small canvas')).toBeVisible(); await t.page.locator('.strip-ruler').focus(); await t.page.keyboard.press(i < 2 ? 'ArrowUp' : 'Home'); await t.h.still(); } await expect(t.page.locator('.small canvas')).toBeVisible(); await t.end();
  });

  test('less motion: nothing moves at rest, and while it plays the dots stay in their places', async ({ browser }) => {
    const { page, h, main, end } = await open(browser, SIZES.phone, { reducedMotion: 'reduce' }), dots = () => page.evaluate(() => { const c = suite.run.stage, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 90 && d[i + 2] > 180 && d[i] < 100) { x += i / 4 % c.width; n++; } return n ? x / n : -1; });
    const a = await page.screenshot(); await h.wait(400); expect(a.equals(await page.screenshot())).toBe(true); const x = await dots(); expect(x).toBeGreaterThan(0); await main.tap(); await h.wait(1200); expect(Math.abs(await dots() - x)).toBeLessThan(12); await main.tap(); await end();
  });
});

// esc in the suite, beside what the real esc of the same commit plays (tests/real/esc-notes.json).
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { serve } from '../real/serve.mjs';
import { ear, SECONDS, sums } from '../real/ear.mjs';
import { hand } from './hand.mjs';

const SIZES = { small: [360, 640], phone: [390, 844], side: [1024, 768], wide: [1180, 820] };
test.describe('esc', () => { test.describe.configure({ mode: 'parallel' });
  let site; test.beforeAll(async () => { site = await serve('dist'); }); test.afterAll(() => site.close());
  const open = async (browser, size = SIZES.phone, o = {}, before) => {
    const c = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', ...o }), page = await c.newPage(), bad = [], asked = []; page.setDefaultTimeout(6000); page.on('pageerror', e => bad.push(e.message)); page.on('request', r => { asked.push(r.url().split('/').at(-1)); if (!r.url().startsWith(site.origin) && !r.url().startsWith('blob:')) bad.push(`asks ${r.url()}`); });
    await before?.(page); await page.goto(site.origin); await page.waitForFunction(() => globalThis.suite); await page.evaluate(() => suite.go('esc')); await page.waitForFunction(() => suite.run.settled);
    const set = (part, more) => page.evaluate(([part, more]) => suite.run.put(s => ({ ...s, [part]: { ...s[part], ...more } })), [part, more]), main = page.locator('.sf-acts .main'), stage = page.locator('.stage canvas');
    /** The middle of a field of the pan on the page: -1 the low note, 0 to 7 the others. */
    const at = async n => { const b = await stage.boundingBox(), d = Math.min(b.width, b.height) * .9, a = (Math.floor(n / 2) + .5) / 8 * (n % 2 ? 1 : -1) * 2 * Math.PI; return n < 0 ? [b.x + b.width / 2, b.y + b.height / 2] : [b.x + b.width / 2 + d * .35 * Math.sin(a), b.y + b.height / 2 + d * .35 * Math.cos(a)]; };
    return { page, h: await hand(page), c, set, main, stage, at, asked, drawn: () => page.evaluate(() => +suite.run.stage.dataset.drawn), end: async () => { expect(bad).toEqual([]); await c.close(); } };
  };
  /** Every note that begins, live: n is its pitch in Hz. */
  const notes = page => page.addInitScript(() => { globalThis.heard = []; const make = AudioContext.prototype.createOscillator; let last = 0; AudioContext.prototype.createOscillator = function () { const o = make.call(this), start = o.start.bind(o); o.start = t => { if (t !== undefined && t !== last) { last = t; heard.push(Math.round(o.frequency.value)); } start(t); }; return o; }; });
  // the pan of the mood Calm, D Kurd: the low D, then the eight fields
  const HZ = [147, 220, 233, 262, 294, 330, 349, 392, 440];

  test('the same notes as the real app: every mood, every breath, the whole pace, and a change on the way', async ({ browser }) => {
    const want = JSON.parse(readFileSync('tests/real/esc-notes.json', 'utf8')); expect(want.commit, 'node tests/real/esc-record.mjs after a new take').toBe(JSON.parse(readFileSync('apps/lock.json', 'utf8')).apps.esc.commit); expect(want.cases.length).toBeGreaterThan(10);
    await Promise.all(want.cases.map(async w => {
      const { page, set, main, end } = await open(browser, SIZES.phone, {}, ear); await set('work', { mood: w.mood, pace: w.pace, breath: w.breath ?? 'unwind' }); if (w.breath) await set('desk', { view: 'breathe' }); await main.tap(); await page.waitForFunction(() => ear.timers.size);
      const a = await page.evaluate(s => ear.go(s), SECONDS / 2); if (w.then) await set('work', w.then); const all = [...a, ...await page.evaluate(s => ear.go(s), SECONDS / 2)]; expect(sums(all), `${w.mood}, pace ${w.pace}, ${w.breath ?? 'no ring'}`).toEqual(w.notes); await end();
    }));
  });

  test('the sound: only after a touch, off when another app comes or the page goes, and it leaves nothing behind', async ({ browser }) => {
    const { page, h, main, drawn, end } = await open(browser), state = () => page.evaluate(() => suite.m.sound.playing()), ctx = () => page.evaluate(() => made.map(c => c.state));
    await page.evaluate(() => { globalThis.made = []; const Real = AudioContext; globalThis.AudioContext = class extends Real { constructor(o) { super(o); made.push(this); } }; }); const still = await drawn(); await h.wait(300); expect(await drawn(), 'silent, it stands still').toBe(still); expect(await ctx()).toEqual([]);
    await main.tap(); await expect(main).toHaveText('Stop'); await page.waitForFunction(() => made[0].state === 'running'); await h.wait(400); expect(await drawn() - still).toBeGreaterThan(5);
    await main.tap(); await expect(main).toHaveText('Play'); await page.waitForFunction(() => made[0].state === 'suspended'); await main.tap(); await expect(main).toHaveText('Stop'); await page.waitForFunction(() => made[0].state === 'running');
    // the page goes to the back: quiet, and the button says so when it is there again
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); expect(await state()).toBe(false); await page.waitForFunction(() => made[0].state === 'closed'); await page.evaluate(() => { delete document.hidden; }); await expect(main).toHaveText('Play');
    await main.tap(); await page.waitForFunction(() => made[1]?.state === 'running'); await page.evaluate(() => suite.go('rstr')); expect(await page.evaluate(() => suite.runs.get('esc').m.sound.playing())).toBe(false); await page.waitForFunction(() => made[1].state === 'closed'); await page.waitForFunction(() => suite.run.settled);
    const n = await page.evaluate(() => +suite.runs.get('esc').stage.dataset.drawn); await h.wait(300); expect(await page.evaluate(() => +suite.runs.get('esc').stage.dataset.drawn), 'nothing of it is drawn behind another app').toBe(n); await end();
  });

  test('the pan: a tap, a slide over the fields, two fingers, keys; with no sound before it', async ({ browser }) => {
    const { page, h, at, stage, end, set, c } = await open(browser, SIZES.phone, {}, notes), heard = () => page.evaluate(() => heard.splice(0)), cdp = await c.newCDPSession(page), touch = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
    for (const n of [-1, 0, 5]) { await page.touchscreen.tap(...await at(n)); await page.waitForFunction(() => heard.length); await h.wait(60); expect((await heard())[0], `field ${n}`).toBe(HZ[n + 1]); }
    // one quick move from the field of A3 over the low D to the one of A4: it passes over none, and plays none two times in a row
    const [a, b] = [await at(0), await at(7)]; await touch('touchStart', a); await touch('touchMove', b); await touch('touchEnd'); await h.wait(120); const l = (await heard()).filter(f => HZ.includes(f)); expect(l).toEqual([220, 147, 440]);
    await touch('touchStart', await at(2)); await touch('touchStart', await at(2), await at(4)); await touch('touchEnd'); await h.wait(120); expect((await heard()).filter(f => HZ.includes(f))).toEqual([262, 330]);
    await stage.focus(); await page.keyboard.press('1'); await page.keyboard.press('4'); await page.keyboard.press('Enter'); await h.wait(150); expect((await heard()).filter(f => HZ.includes(f))).toEqual([147, 262, 147]);
    // the bands: the high notes at the top
    await set('desk', { view: 'play', pad: 'slide' }); const q = await stage.boundingBox(); await page.touchscreen.tap(q.x + 100, q.y + 10); await page.touchscreen.tap(q.x + 100, q.y + q.height - 10); await h.wait(120); expect((await heard()).filter(f => HZ.includes(f))).toEqual([440, 147]); await end();
  });

  test('the ring: Play begins it, a tap ends it and begins it again, and the end comes by itself', async ({ browser }) => {
    const { page, h, main, stage, set, end } = await open(browser, SIZES.phone, {}, ear), now = () => page.evaluate(() => { const n = escHost.now(); return [n.session, n.word, Math.round(n.left)]; }), go = s => page.evaluate(s => void ear.go(s), s);
    await h.choose('view'); await page.locator('.strip-ruler').focus(); await page.keyboard.press('End'); await h.still(); expect(await page.evaluate(() => suite.f.strip.words.map(w => w.name))).toEqual(['View', 'Breath', 'Sounds', 'Volume', 'Timer', 'Colour', 'Scene']);
    await stage.tap(); await expect(main).toHaveText('Stop'); await page.waitForFunction(() => ear.timers.size); await go(2); expect(await now()).toEqual(['runs', 'in', 298]); await go(4); expect((await now())[1]).toBe('out');
    await stage.tap(); expect((await now())[0]).toBe('done'); await expect(main).toHaveText('Stop'); await stage.tap(); await go(3); expect((await now()).slice(0, 2)).toEqual(['runs', 'in']); await go(300); expect((await now())[0]).toBe('done'); await expect(main, 'the music goes on').toHaveText('Stop');
    // the breath with ten minutes fades and stops the sound
    await set('work', { breath: 'sleep' }); await page.waitForFunction(() => escHost.now().session === 'runs'); await go(601); await expect(main).toHaveText('Play'); await end();
  });

  test('"Stop after" fades and stops; "Play starts" opens the ring, and Full', async ({ browser }) => {
    const { page, main, set, end } = await open(browser, SIZES.phone, {}, ear); await set('desk', { stop: 10 }); await main.tap(); await page.waitForFunction(() => ear.timers.size); await page.evaluate(() => void ear.go(590)); await expect(main).toHaveText('Stop'); await page.evaluate(() => void ear.go(12)); await expect(main).toHaveText('Play');
    await set('desk', { stop: 0, starts: 'see' }); await main.tap(); await expect(page.locator('.full.bare')).toBeVisible(); expect(await page.evaluate(() => suite.run.s.desk.view)).toBe('breathe'); await page.touchscreen.tap(30, 60); await expect(page.locator('.full')).toHaveCount(0); expect(await page.evaluate(() => suite.run.s.desk.see)).toBe(0); await end();
  });

  test('Full: the scene alone on the screen; a tap brings all back, and it goes again by itself', async ({ browser }) => {
    const { page, h, main, end } = await open(browser), bare = page.locator('.full.bare'), pan = () => page.evaluate(() => suite.run.s.desk.see); await main.tap(); await page.getByRole('button', { name: 'Full' }).tap(); await expect(bare).toBeVisible(); await page.touchscreen.tap(200, 200); await expect(bare).toHaveCount(0); expect(await pan(), 'one tap ends it').toBe(0);
    // with Auto-hide on it comes again by itself
    await page.evaluate(() => suite.run.put(s => ({ ...s, desk: { ...s.desk, autohide: true } }))); await page.getByRole('button', { name: 'Full' }).tap(); await expect(bare).toBeVisible(); expect(await page.evaluate(() => { const t = document.querySelector('.toast'), r = t.getBoundingClientRect(); t.style.pointerEvents = 'auto'; const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); t.style.pointerEvents = ''; return e === t; }), 'the way back is said, over the picture').toBe(true); const b = await page.locator('.full canvas').boundingBox(); expect([b.width, b.height]).toEqual([390, 844]);
    await page.touchscreen.tap(200, 200); await expect(bare).toHaveCount(0); expect(await pan()).toBe(2); await h.wait(2500); await page.touchscreen.tap(195, 340); await h.wait(2500); await h.swipe(60); await h.wait(3500); await expect(bare, 'a touch on the pan holds it').toHaveCount(0); await expect(bare).toBeVisible({ timeout: 3500 }); await page.keyboard.press('Escape'); await expect(bare).toHaveCount(0); await page.getByRole('button', { name: 'Close' }).tap(); expect(await pan(), 'the button ends it').toBe(0); await end();
  });

  test('the strip answers in the frame of the finger while the scene and the sound run', { tag: '@alone' }, async ({ browser }) => {
    const { page, h, main, set, end } = await open(browser); await set('work', { scene: 'wind' }); await main.tap(); await h.wait(500); await h.choose('volume');
    await page.evaluate(() => { const p = suite.f.strip, draw = p.draw.bind(p); globalThis.late = []; globalThis.sets = []; let t = 0; p.rule.addEventListener('pointermove', () => { t ||= performance.now(); }); p.draw = () => { draw(); if (t) { late.push(performance.now() - t); t = 0; } }; const w = p.word, set = w.set; w.set = v => { const a = performance.now(); set(v); sets.push(performance.now() - a); }; });
    for (const d of [150, -150, 200, -90]) await h.swipe(d); const { late, sets, pic } = await page.evaluate(() => ({ late, sets, pic: [escPicture.ms, escPicture.sceneMs] })), mid = l => [...l].sort((a, b) => a - b)[l.length >> 1]; console.log(`esc: finger to strip ${mid(late).toFixed(1)} ms, one value ${mid(sets).toFixed(2)} ms, a picture ${pic[0].toFixed(1)} ms with ${pic[1].toFixed(1)} ms of scene`);
    expect(late.length).toBeGreaterThan(8); expect(mid(late)).toBeLessThan(20); expect(mid(sets)).toBeLessThan(8); await end();
  });

  test('the recordings: asked for only when their sound is on; the made sound is there when they are not', async ({ browser }) => {
    const { page, main, set, asked, end } = await open(browser), mp3 = () => asked.filter(u => u.endsWith('.mp3')).map(u => u.split('-')[0]).sort(), real = () => page.evaluate(() => escHost.stats.recorded.sort()); expect(mp3()).toEqual([]);
    await main.tap(); await page.waitForFunction(() => escHost.stats.recorded.length === 2, null, { timeout: 15000 }); expect(mp3()).toEqual(['rain', 'waves']); await set('work', { sounds: ['birds', 'brown'] }); await page.waitForFunction(() => escHost.stats.recorded.includes('birds'), null, { timeout: 15000 }); expect(mp3()).toEqual(['birds', 'rain', 'waves']); expect(await real()).not.toContain('brown'); await end();
    const no = await open(browser, SIZES.phone, {}, p => p.route('**/*.mp3', r => r.abort())); await no.main.tap(); await no.page.waitForFunction(() => escHost.stats.made.length === 2, null, { timeout: 5000 }); await no.end();
  });

  test('a minute of it for another app: a sound file with something in it, no cut and no silence', async ({ browser }) => {
    const { page, end } = await open(browser), q = await page.evaluate(async () => { const g = await suite.m.gives.sound(suite.run.s, null, 20), b = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await g.bytes.arrayBuffer()), d = b.getChannelData(0), loud = []; for (let s = 0; s < 20; s++) { let m = 0; for (let i = s * 44100; i < (s + 1) * 44100; i++) m = Math.max(m, Math.abs(d[i])); loud.push(m); } return { kind: g.kind, type: g.bytes.type, sec: b.duration, loud, end: Math.abs(d.at(-1)) }; });
    expect([q.kind, q.type, Math.round(q.sec)]).toEqual(['sound', 'audio/wav', 20]); for (const l of q.loud.slice(0, 17)) { expect(l).toBeGreaterThan(.01); expect(l).toBeLessThanOrEqual(1); } expect(q.end).toBeLessThan(.002); await end();
  });

  for (const [name, size] of Object.entries(SIZES)) test(`${name}: each option of the strip moves by a finger and by keys; every button has 44 px and square corners in all panels`, async ({ browser }) => {
    const { page, h, at, end } = await open(browser, size), bad = [], side = size[0] >= 900, words = () => page.evaluate(() => suite.f.strip.words.map(w => w.k));
    expect(await words()).toEqual(['view', ...(side ? ['fields'] : []), 'mood', 'sounds', 'volume', 'stop', 'colour', 'scene']); for (const k of (await words()).filter(k => !['view', 'fields', 'sounds'].includes(k))) { await h.choose(k); const a = (await h.word()).v; await h.swipe(a > 3 ? -170 : 170); await h.still(); const b = (await h.word()).v; expect(b, k).not.toBe(a); await page.locator('.strip-ruler').focus(); await page.keyboard.press('Home'); await h.still(); expect((await h.word()).v, k).toBe(0); }
    if (side) { await h.choose('fields'); await expect(page.locator('.small canvas')).toBeVisible(); await page.locator('.strip-ruler').tap(); }
    // two fields never lie so near that a thumb takes the wrong one
    const [a, b] = [await at(4), await at(6)]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(48);
    const look = async where => bad.push(...(await page.evaluate(() => [...document.querySelectorAll('#app button, #app input, #app summary')].filter(e => !e.closest('.strip-words') && e.offsetParent && getComputedStyle(e).visibility !== 'hidden').flatMap(e => { const q = e.getBoundingClientRect(), o = e.tagName === 'BUTTON' ? e.scrollWidth - e.clientWidth : 0, c = getComputedStyle(e); return q.width < 43.9 || q.height < 43.9 || q.left < -.5 || q.right > innerWidth + .5 || o > 1 || parseFloat(c.borderTopLeftRadius) || c.boxShadow !== 'none' ? [`${e.textContent || e.type} ${Math.round(q.width)}x${Math.round(q.height)}${o > 1 ? ' cut' : ''}`] : []; }))).map(x => `${where}: ${x}`));
    await look('simple'); await page.getByRole('radio', { name: 'Advanced' }).tap(); for (const [s, tabs] of await page.evaluate(() => suite.m.sections.map(s => [s.name, s.tabs.map(t => t.name)]))) for (const t of tabs) { await page.evaluate(([s, t]) => suite.f.open(s, t), [s, t]); await look(`${s}, ${t}`); const q = await page.locator('.stage canvas').boundingBox(); for (const w of await page.evaluate(() => [...document.querySelectorAll('.sf-panel .surface')].filter(c => c.getBoundingClientRect().right > c.closest('.sf-body').getBoundingClientRect().right + .5).length ? ['the fields are cut'] : [])) bad.push(`${s}, ${t}: ${w}`); if (q.height < 60) bad.push(`${s}, ${t}: the picture is ${Math.round(q.height)} px high`); } expect(bad).toEqual([]); await end();
  });

  test('less motion: the colours and the scene change at once, the pan stands still', async ({ browser }) => {
    const { page, h, drawn, set, end } = await open(browser, SIZES.phone, { reducedMotion: 'reduce' }); await set('work', { mood: 'happy' }); await h.wait(150); const n = await drawn(), a = await page.screenshot(); await h.wait(400); expect(await drawn()).toBe(n); expect(a.equals(await page.screenshot())).toBe(true); expect(await page.evaluate(() => document.getAnimations().length)).toBe(0); await end();
  });

  test('its settings are there after a new start, under a name of the suite and never of the real app', async ({ browser }) => {
    const { page, set, end } = await open(browser); await page.evaluate(() => localStorage.setItem('esc', 'of the real app')); await set('work', { mood: 'mystic', volume: 41 }); await set('desk', { see: 1 }); await page.evaluate(() => dispatchEvent(new Event('pagehide'))); await page.reload(); await page.waitForFunction(() => globalThis.suite); const s = await page.evaluate(() => [suite.m.id, suite.run.s.work.mood, suite.run.s.work.volume, suite.run.s.desk.see, localStorage.getItem('esc'), Object.keys(localStorage).filter(k => k !== 'esc' && !k.startsWith('suite.'))]); expect(s).toEqual(['esc', 'mystic', 41, 0, 'of the real app', []]); await end();
  });

  test('the one file: esc plays there with the made sounds, and asks for nothing', async ({ browser }) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' }), page = await c.newPage(), asks = [], bad = []; page.on('pageerror', e => bad.push(e.message)); await page.goto(`${site.origin}/suite.html`); page.on('request', r => asks.push(r.url())); await page.evaluate(() => suite.go('esc')); await page.locator('.sf-acts .main').tap(); await page.waitForFunction(() => escHost.stats.made.length === 2); await page.waitForTimeout(1500); expect(await page.evaluate(() => escHost.playing())).toBe(true); expect(asks.filter(u => !u.startsWith('blob:'))).toEqual([]); expect(bad).toEqual([]); await c.close();
  });
});

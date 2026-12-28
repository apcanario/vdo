// A hand on the page: real touches, so the strip gets what a thumb gives.
export async function hand(page) {
  const cdp = await page.context().newCDPSession(page), t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const upright = () => page.evaluate(() => vdo.f.strip.V), wait = n => page.waitForTimeout(n);
  const h = {
    t, wait, upright,
    /** Along the strip: a positive number is towards more. `slow`: the finger rests before it lifts, so nothing runs on. Gives where the strip was under the finger. */
    async swipe(d, slow = true, where = '.strip-ruler') { const r = await page.locator(where).first().boundingBox(), v = await upright(), x = r.x + r.width / 2, y = r.y + r.height / 2; await t('touchStart', x, y); for (let i = 1; i <= 8; i++) { await t('touchMove', v ? x : x - d * i / 8, v ? y + d * i / 8 : y); await wait(8); } if (slow) await wait(40); const at = await page.evaluate(() => vdo.f.strip.word.p); if (slow) await wait(110); await t('touchEnd'); return at; },
    choose: async k => { await page.evaluate(k => vdo.f.strip.choose(k), k); await h.still(); },
    /** The strip rests and the picture of now is there. */
    still: () => page.waitForFunction(() => !vdo.f.strip.busy, null, { timeout: 5000 }),
    drawn: () => page.waitForFunction(() => !vdo.f.strip.busy && vdo.run.settled, null, { timeout: 8000 }),
    state: () => page.evaluate(() => JSON.parse(JSON.stringify(vdo.run.s))),
    word: () => page.evaluate(() => { const s = vdo.f.strip, w = s.word; return { k: w.k, name: w.name, v: w.get(), said: s.val(w) }; }),
    /** One colour of the picture is not enough: how many are there. */
    colours: () => page.evaluate(() => { const c = vdo.run.stage, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 97) s.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return s.size; }),
  };
  return h;
}
/** The short run: GitHub's check of a pull request, on two cores with no graphics chip. The gate sets it. `npm run check` is the whole run. */
export const SMALL = process.env.GATE_TIER === 'small';
/** `few` in the short run, else `all`. Each kind of question stays in the short run for each theme, on fewer films. */
export const some = (all, few) => SMALL ? few : all;
/** True where the film may take longer than a frame: in the short run, when no graphics chip draws. There the finger still has to be in time, and the film has to go on; its time is printed. The whole run always asks for 18 ms. */
export const slow = page => page.evaluate(small => { if (!small) return false; const gl = film.glassOf(vdo.run.s).canvas.getContext('webgl2'), x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); }, SMALL);
/** `fields(canvas)`: the mean colour of 8 x 8 fields of a picture, three numbers each, 0 to 255. For two canvases of different size: single points of them differ beside each edge, by up to 30, where the fields differ by 2. */
export const fields = page => page.evaluate(() => { globalThis.fields = c => { const N = 320, F = N / 8, s = document.createElement('canvas'); s.width = s.height = N; const g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, o = new Array(192).fill(0); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = (y * N + x) * 4, k = (Math.floor(y / F) * 8 + Math.floor(x / F)) * 3; for (let i = 0; i < 3; i++) o[k + i] += d[q + i] / (F * F); } return o; }; });
/** The same start each time: the seeds of a first design come from Math.random. */
export const same = page => page.addInitScript(() => { let n = 20261225; Math.random = () => { n = Math.imul(n ^ n >>> 15, n | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; });
/** ms until the film has to have its first picture. Measured on a slow machine: a plain start of Swiss 3.9 to 13.8 s, Phosphor after Play up to 19.2 s. The app itself gives its worker as long (SLOWEST in src/engine/stream.ts). */ export const FIRST = 30000;
/** Play was tapped: the worker makes the shader at its first drawing. With no graphics chip, on a processor made 5 to 10 times slower, that took 5.4 to 19.2 s for Phosphor; the limit is above that, and what it took is printed. */
export const first = async (page, what) => { const t = Date.now(); await page.waitForFunction(() => film.stats.pictures > 0, null, { timeout: FIRST }); console.log(`${what}: the first picture after ${((Date.now() - t) / 1000).toFixed(1)} s`); };

// The icon outside the page: one drawing, and every file that is made from it (`npm run icons`).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { android, parts, round } from '../tools/launcher.mjs';
import { png } from './png.mjs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url)), svg = read('public/icon.svg').toString();
test('the drawing is the one that the owner chose', () => { expect(createHash('sha256').update(svg).digest('hex')).toBe('9713e70bffa2e347377c5192dcefed3d48553e847c0075a2a25b604fcbcb5a3e'); });
test('each picture is there in its size and its form, with the ground up to its edge', () => {
  const { ground, dot } = parts(svg), square = [41.5, 78], cut = [42.8, 64.8]; // the middle of the blue circle, in units of 96
  for (const [file, size, there, not] of [['public/icon-192.png', 192, square, cut], ['public/icon-512.png', 512, square, cut], ['public/icon-maskable-512.png', 512, cut, square], ['docs/play/icon-512.png', 512, square, cut]]) {
    const p = png(file), see = ([x, y]) => p.at(x * size / 96, y * size / 96); expect(p.size, file).toEqual([size, size]); expect([p.at(0, 0), p.at(size - 1, size - 1)], file).toEqual([ground, ground]); expect([see(there), see(not)], file).toEqual([dot.toLowerCase(), ground]);
  }
});
test('the manifest and the page name them: the round form only where a launcher cuts', () => {
  const list = JSON.parse(read('public/manifest.webmanifest')).icons; expect(list.map(i => [i.src, i.sizes, i.purpose ?? 'any'])).toEqual([['icon-192.png', '192x192', 'any'], ['icon-512.png', '512x512', 'any'], ['icon-maskable-512.png', '512x512', 'maskable']]);
  const page = read('index.html').toString(); expect(page).toContain('<link rel="icon" href="/icon.svg"'); expect(page).toContain('<link rel="apple-touch-icon" href="/icon-192.png">');
  expect(round(svg)).toContain('<g transform="translate(48 48) scale(0.8) translate(-48 -57)">');
});
test('the files of Android are the ones that the drawing gives', () => { for (const [file, text] of Object.entries(android(svg))) expect(read(file).toString(), file).toBe(text); });
test('Android 8 and later put the icon together from the three layers', () => {
  for (const f of ['ic_launcher', 'ic_launcher_round']) expect([...read(`android/app/src/main/res/mipmap-anydpi-v26/${f}.xml`).toString().matchAll(/<(\w+) android:drawable="([^"]+)"/g)].map(m => m.slice(1)), f).toEqual([['background', '@color/ic_launcher_background'], ['foreground', '@drawable/ic_launcher_foreground'], ['monochrome', '@drawable/ic_launcher_monochrome']]);
});
test('on Android the drawing stays in the circle that no launcher cuts', () => {
  const t = android(svg)['android/app/src/main/res/drawable/ic_launcher_foreground.xml'], n = k => +new RegExp(`android:${k}="([^"]+)"`).exec(t)[1]; expect(n('scaleX')).toBeCloseTo(.8 * 88 / 96, 4);
  const far = (x, y) => Math.hypot((x - n('pivotX')) * n('scaleX') + n('pivotX') + n('translateX') - 54, (y - n('pivotY')) * n('scaleY') + n('pivotY') + n('translateY') - 54);
  // the corners of the v and of the last letter, and the lowest point of the circle
  for (const [x, y] of [[10, 39.06], [16.91, 58], [72.4, 38.63], [72.4, 58.43], [41.5, 83.5]]) expect(far(x, y), `${x} ${y}`).toBeLessThan(33);
});

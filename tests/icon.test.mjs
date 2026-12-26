// The icon outside the page: one drawing, and every file that is made from it (`npm run icons`).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { android, parts, round } from '../tools/launcher.mjs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url)), svg = read('public/icon.svg').toString();
/** A PNG of ours (RGB, 8 bits): its size, and the colour of a point. */
const png = f => {
  const b = read(f), data = []; expect(b.toString('latin1', 1, 4), f).toBe('PNG'); expect([b[24], b[25], b[28]], f).toEqual([8, 2, 0]);
  for (let i = 8; i < b.length; i += 12 + b.readUInt32BE(i)) if (b.toString('latin1', i + 4, i + 8) === 'IDAT') data.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), raw = inflateSync(Buffer.concat(data)), row = w * 3, out = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) for (let x = 0, how = raw[y * (row + 1)]; x < row; x++) {
    const i = y * row + x, l = x > 2 ? out[i - 3] : 0, u = y ? out[i - row] : 0, c = x > 2 && y ? out[i - row - 3] : 0, p = l + u - c, [dl, du, dc] = [l, u, c].map(v => Math.abs(p - v));
    out[i] = raw[y * (row + 1) + 1 + x] + [0, l, u, (l + u) >> 1, dl <= du && dl <= dc ? l : du <= dc ? u : c][how];
  }
  return { size: [w, h], at: (x, y) => `#${out.toString('hex', (Math.floor(y) * w + Math.floor(x)) * 3, (Math.floor(y) * w + Math.floor(x)) * 3 + 3)}` };
};

test('the drawing is the one that the owner chose', () => { expect(createHash('sha256').update(svg).digest('hex')).toBe('9713e70bffa2e347377c5192dcefed3d48553e847c0075a2a25b604fcbcb5a3e'); });
test('each picture is there in its size and its form, with the ground up to its edge', () => {
  const { ground, dot } = parts(svg), square = [41.5, 78], cut = [42.8, 64.8]; // the middle of the blue circle, in units of 96
  for (const [file, size, there, not] of [['public/icon-192.png', 192, square, cut], ['public/icon-512.png', 512, square, cut], ['public/icon-maskable-512.png', 512, cut, square], ['docs/play/icon-512.png', 512, square, cut]]) {
    const p = png(file), see = ([x, y]) => p.at(x * size / 96, y * size / 96); expect(p.size, file).toEqual([size, size]); expect([p.at(0, 0), p.at(size - 1, size - 1)], file).toEqual([ground, ground]); expect([see(there), see(not)], file).toEqual([dot.toLowerCase(), ground]);
  }
  const f = png('docs/play/feature-graphic-1024x500.png'); expect(f.size).toEqual([1024, 500]); expect(f.at(0, 0)).toBe(ground);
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

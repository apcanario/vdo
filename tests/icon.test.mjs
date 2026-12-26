// The icon outside the page: one drawing, and every file that is made from it (`npm run icons`).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { android, parts, round } from '../tools/launcher.mjs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url)), svg = read('public/icon.svg').toString();
/** The size of a PNG and its first point: that one is stored as it is, with every filter. */
const png = f => {
  const b = read(f), data = []; expect(b.toString('latin1', 1, 4), f).toBe('PNG');
  for (let i = 8; i < b.length; i += 12 + b.readUInt32BE(i)) if (b.toString('latin1', i + 4, i + 8) === 'IDAT') data.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  return { size: [b.readUInt32BE(16), b.readUInt32BE(20)], first: `#${inflateSync(Buffer.concat(data)).subarray(1, 4).toString('hex')}` };
};

test('the drawing is the one that the owner chose', () => { expect(createHash('sha256').update(svg).digest('hex')).toBe('9713e70bffa2e347377c5192dcefed3d48553e847c0075a2a25b604fcbcb5a3e'); });
test('each picture is there in its size, with the ground up to its edge', () => {
  for (const [file, size] of [['public/icon-192.png', 192], ['public/icon-512.png', 512], ['public/icon-maskable-512.png', 512], ['docs/play/icon-512.png', 512]]) expect(png(file), file).toEqual({ size: [size, size], first: parts(svg).ground });
  expect(png('docs/play/feature-graphic-1024x500.png')).toEqual({ size: [1024, 500], first: parts(svg).ground });
});
test('the manifest and the page name them: the round form only where a launcher cuts', () => {
  const list = JSON.parse(read('public/manifest.webmanifest')).icons; expect(list.map(i => [i.src, i.sizes, i.purpose ?? 'any'])).toEqual([['icon-192.png', '192x192', 'any'], ['icon-512.png', '512x512', 'any'], ['icon-maskable-512.png', '512x512', 'maskable']]);
  const page = read('index.html').toString(); expect(page).toContain('<link rel="icon" href="/icon.svg"'); expect(page).toContain('<link rel="apple-touch-icon" href="/icon-192.png">');
  expect(round(svg)).toContain('<g transform="translate(48 48) scale(0.8) translate(-48 -57)">');
});
test('the files of Android are the ones that the drawing gives', () => { for (const [file, text] of Object.entries(android(svg))) expect(read(file).toString(), file).toBe(text); });
test('on Android the drawing stays in the circle that no launcher cuts', () => {
  const t = android(svg)['android/app/src/main/res/drawable/ic_launcher_foreground.xml'], n = k => +new RegExp(`android:${k}="([^"]+)"`).exec(t)[1]; expect(n('scaleX')).toBeCloseTo(.8 * 88 / 96, 4);
  const far = (x, y) => Math.hypot((x - n('pivotX')) * n('scaleX') + n('pivotX') + n('translateX') - 54, (y - n('pivotY')) * n('scaleY') + n('pivotY') + n('translateY') - 54);
  // the corners of the v and of the last letter, and the lowest point of the circle
  for (const [x, y] of [[10, 39.06], [16.91, 58], [72.4, 38.63], [72.4, 58.43], [41.5, 83.5]]) expect(far(x, y), `${x} ${y}`).toBeLessThan(33);
});

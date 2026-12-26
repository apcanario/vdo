// The pictures for Google Play (docs/play): what the store takes, the frame that all apps share, and words that are ours already.
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SIZES, screen } from '../docs/play/frame.mjs';
import { SHOTS } from '../docs/play/states.mjs';
import { png } from './png.mjs';

const at = f => new URL(`../docs/play/${f}`, import.meta.url), GROUND = '#1c1d1f', DOT = '#5aa9e6', kinds = Object.keys(SIZES);

test('the icon: 512 x 512, 32 bits, under 1 MB', () => { const p = png('docs/play/icon-512.png'); expect([p.size, p.alpha]).toEqual([[512, 512], true]); expect(p.bytes).toBeLessThan(1e6); });
test('the banner: 1024 x 500 with no alpha, the letters and one circle on the ground', () => { const p = png('docs/play/feature-graphic-1024x500.png'); expect([p.size, p.alpha]).toEqual([[1024, 500], false]); expect([p.at(0, 0), p.at(1023, 499), p.at(430, 400), p.at(316, 200)]).toEqual([GROUND, GROUND, DOT, '#ffffff']); });
test.each(kinds)('%s: 2 to 8 pictures, each side 320 to 3840, at most 2 to 1, no alpha, in the frame', kind => {
  const made = SHOTS.filter(s => s[1] === kind).map(s => `${s[0]}.png`), [w, h] = SIZES[kind], k = w / 1080, s = screen(kind); expect(readdirSync(at(kind)).sort()).toEqual(made.sort()); expect(made.length).toBeGreaterThanOrEqual(kind === 'phone' ? 4 : 2); expect(made.length).toBeLessThanOrEqual(8);
  for (const side of [w, h]) { expect(side).toBeGreaterThanOrEqual(320); expect(side).toBeLessThanOrEqual(3840); } expect(Math.max(w, h) / Math.min(w, h)).toBeLessThanOrEqual(2);
  expect(Object.values(s.page).every(Number.isInteger), 'the page of the app has whole sizes, so nothing is stretched').toBe(true);
  for (const f of made) { const p = png(`docs/play/${kind}/${f}`); expect([p.size, p.alpha], f).toEqual([[w, h], false]); expect([p.at(0, 0), p.at(454.8 * k, 240 * k), p.at(s.x - 2, h / 2), p.at(s.x + s.width + 1, h / 2), p.at(w / 2, s.y + s.height + 1)], f).toEqual([GROUND, DOT, GROUND, GROUND, GROUND]); }
}, 30000);
test('the words on the pictures are at most four, and stand in the listing', () => {
  const text = readFileSync(at('listing.md'), 'utf8'), said = [...text.matchAll(/```\n([\s\S]+?)\n```/g)].map(m => m[1]).join('\n').toLowerCase();
  for (const [name, kind, words] of SHOTS) { expect(words.split(' ').length, words).toBeLessThanOrEqual(4); expect(said, words).toContain(words.toLowerCase()); expect(text).toMatch(new RegExp(`\`${kind}/${name}\\.png\` \\| ${words} \\|`)); }
});

import { readFileSync } from 'node:fs';

// Which state of the app each store picture shows. `set` names controls by their id (`src/mirrors/vdo/controls.ts`) and scenes by their name.
/** The page Play: a bank of scenes, and one of its pads. */
const play = async (a, bank, pad, long) => { await a.page.locator('#app .play-door').tap(); await a.wait(2); await a.page.locator('.play-theme').tap(); await a.page.locator('.play-banks button', { hasText: bank }).first().tap(); await a.wait(1); await a.page.locator('.pad').nth(pad).tap(); await a.wait(long + 8); /* the keys have gone by now */ await a.page.locator('.play-wake').tap(); await a.wait(1); };

export const SHOTS = [
  ['1-liquid', 'phone', async a => { await a.set({ theme: 'Liquid', scene: 'Tunnel' }); await a.word('theme'); await a.wait(14); }],
  ['2-swiss', 'phone', async a => { await a.set({ theme: 'Swiss', scene: 'Tiles' }); await a.word('scene'); await a.wait(12); }],
  ['3-phosphor', 'phone', async a => { await a.set({ theme: 'Phosphor', scene: 'Knot' }); await a.word('palette'); await a.wait(12); }],
  ['4-brutalist', 'phone', async a => { await a.set({ theme: 'Brutalist', scene: 'Letters' }); await a.word('evolve'); await a.wait(10); }],
  ['5-sound', 'phone', async a => { await a.set({ theme: 'Liquid', scene: 'Waves', source: 'Beat' }); await a.part('Sound', 'Source'); await a.wait(12); }],
  ['6-export', 'phone', async a => { await a.set({ theme: 'Phosphor', scene: 'Galaxy' }); await a.wait(8); await a.page.getByRole('button', { name: 'Export' }).first().tap(); await a.wait(2); }],
  ['7-play', 'phone', async a => { await play(a, 'Phosphor', 5, 5); }],
  ['1-liquid', 'tablet-7', async a => { await a.set({ theme: 'Liquid', scene: 'Waves' }); await a.word('theme'); await a.wait(34); }],
  ['2-swiss', 'tablet-7-side', async a => { await a.set({ theme: 'Swiss', scene: 'Globe' }); await a.word('scene'); await a.wait(24); }],
  ['1-phosphor', 'tablet-10', async a => { await a.set({ theme: 'Phosphor', scene: 'Knot' }); await a.word('scene'); await a.wait(8); }],
  ['2-advanced', 'tablet-10', async a => { await a.set({ theme: 'Liquid', scene: 'Tunnel' }); await a.part('Colour', 'Colour'); await a.wait(32); }],
  ['3-play', 'tablet-10', async a => { await play(a, 'Liquid', 1, 9); }],
];
/** The icon and three of the pictures above, cut to the film. No words: Play shows the name beside it. */
export const FEATURE = async ({ browser, here }) => {
  const read = f => readFileSync(new URL(f, import.meta.url)), png = f => `data:image/png;base64,${read(f).toString('base64')}`, page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  const film = (f, at) => `<i style="background:url(${png(f)}) ${at}/auto 1190px no-repeat"></i>`; // from 1080 x 1920: the film stands from 140 to 1380
  await page.setContent(`<style>*{margin:0}body{display:flex;width:1024px;height:500px;background:#161618}i{width:256px;height:500px;display:block}svg{width:256px;height:500px;background:#e3301f}</style>
    ${String(read('../../public/icon.svg')).replace('viewBox="0 0 512 512"', 'viewBox="86 86 340 340"').replace(/<rect[^>]*>/, '')}${film('phone/1-liquid.png', '-60px -140px')}${film('phone/3-phosphor.png', '-320px -140px')}${film('phone/4-brutalist.png', '-190px -200px')}`);
  await page.waitForTimeout(500); await page.screenshot({ path: `${here}feature-graphic-1024x500.png` }); console.log('feature-graphic-1024x500.png'); await page.close();
};

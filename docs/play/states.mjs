// Which state of the app each store picture shows, and the words over it: they stand word for word in listing.md. `set` names controls by their id (`src/mirrors/vdo/controls.ts`) and scenes by their name.
/** The page Play: a bank of scenes, and one of its pads. */
const play = async (a, bank, pad, long) => { await a.page.locator('#app .play-door').tap(); await a.wait(2); await a.page.locator('.play-theme').tap(); await a.page.locator('.play-banks button', { hasText: bank }).first().tap(); await a.wait(1); await a.page.locator('.pad').nth(pad).tap(); await a.wait(long + 8); /* the keys have gone by now */ await a.page.locator('.play-wake').tap(); await a.wait(1); };

export const SHOTS = [
  ['1-liquid', 'phone', 'Pick a scene', async a => { await a.set({ theme: 'Liquid', scene: 'Tunnel' }); await a.word('scene'); await a.wait(14); }],
  ['2-swiss', 'phone', 'Flat forms', async a => { await a.set({ theme: 'Swiss', scene: 'Tiles' }); await a.word('scene'); await a.wait(12); }],
  ['3-phosphor', 'phone', 'Light on black', async a => { await a.set({ theme: 'Phosphor', scene: 'Knot' }); await a.word('palette'); await a.wait(12); }],
  ['4-brutalist', 'phone', 'It keeps changing', async a => { await a.set({ theme: 'Brutalist', scene: 'Letters' }); await a.word('evolve'); await a.wait(10); }],
  ['5-sound', 'phone', 'Give it a sound', async a => { await a.set({ theme: 'Liquid', scene: 'Waves', source: 'Beat' }); await a.part('Sound', 'Source'); await a.wait(12); }],
  ['6-export', 'phone', 'Take it out', async a => { await a.set({ theme: 'Phosphor', scene: 'Galaxy' }); await a.wait(8); await a.page.getByRole('button', { name: 'Export' }).first().tap(); await a.wait(2); }],
  ['7-play', 'phone', 'Play it', async a => { await play(a, 'Phosphor', 5, 5); }],
  ['1-liquid', 'tablet-7', 'Ink on water', async a => { await a.set({ theme: 'Liquid', scene: 'Waves' }); await a.word('theme'); await a.wait(34); }],
  ['2-swiss', 'tablet-7', 'Flat forms', async a => { await a.set({ theme: 'Swiss', scene: 'Globe' }); await a.word('scene'); await a.wait(24); }],
  ['1-phosphor', 'tablet-10', 'Light on black', async a => { await a.set({ theme: 'Phosphor', scene: 'Knot' }); await a.word('scene'); await a.wait(8); }],
  ['2-advanced', 'tablet-10', 'Every control', async a => { await a.set({ theme: 'Liquid', scene: 'Tunnel' }); await a.part('Colour', 'Colour'); await a.wait(32); }],
  ['3-play', 'tablet-10', 'Play it', async a => { await play(a, 'Liquid', 1, 9); }],
];

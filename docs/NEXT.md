# Next

NEXT: the owner plays the scenes for their five minutes (`dist/vdo.html`, Evolve at 50) and says which stay. Then `backlog/11-after-five-minutes.md`.
Where: branch `restructure/VDO-5`; it has main, VDO-2, VDO-3 and VDO-4 in it. A pull request only when the one before it is in main; any model
Notes: written for a reader who knows nothing of what came before.

New on `restructure/VDO-2`: Tunnel is drawn again (`src/themes/phosphor/tunnel.ts`, `docs/tunnel.jpg`); VDO-5 up to `1737695` is in it. Run on `bcc8fca`: 116 unit tests, 223 page tests, the 4 @alone tests of Phosphor, all passed. Not run: @alone of the other themes, ten minutes of memory (`node tests/long.mjs 10 phosphor`). Parked: it waits for the owner's look. After that VDO-5 takes it in, then `npm run check`.
Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`.
Works: every scene lives for five minutes; `node tools/minutes.mjs <theme> <scene>` shows it as a strip. Swiss, Phosphor, Brutalist, Liquid evolve with no cut, with all effects and grounds; sound; export; Undo after Next.
Not seen: a real phone, Safari, Firefox, AAC, a real microphone.
Open: Tunnel: the owner has not seen it move; in a hard bend the rim has small steps, and for a moment the end can look like a stump or a grey patch; `docs/five-minutes.jpg` still has the old one; `backlog/10-pixel.md`; more palettes for Brutalist and Liquid; the tests of four themes take long on a machine with two cores.
Traps: the textures of `light.ts` and of the effects share one list of units, it stands at the top of `light.ts`. one step of a picture hangs on the place in the tunnel: look at many moments, not at four. a scene keeps its id for ever, only its name may change. an angle that grows with the age must not go to 0 in a door: it spins back (`ringTo` in Swiss). a sound that moves the whole picture must swell slowly, else each beat is a jump (the export test finds it). a state must be the same picture for each scene, also when a scene has more parts than places. every file of `src/` is loaded in a worker too. `docs/words.md` is made by `node tools/words.mjs`.

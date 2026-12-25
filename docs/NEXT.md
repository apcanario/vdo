# Next

NEXT: the owner plays the scenes for their five minutes (`dist/vdo.html`, Evolve at 50) and says which stay. Then `backlog/11-after-five-minutes.md`.
Where: `main` has VDO-1 to VDO-6. Branch `restructure/VDO-2` is on top of it with one thing: the new Tunnel, as its own pull request; any model
Notes: written for a reader who knows nothing of what came before.

New: Tunnel is drawn again (`src/themes/phosphor/tunnel.ts`, `docs/tunnel.jpg`). The owner has seen the picture and likes it: do not change its look.
Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`.
Works: every scene lives for five minutes; `node tools/minutes.mjs <theme> <scene>` shows it as a strip. Swiss, Phosphor, Brutalist, Liquid evolve with no cut, with all effects and grounds; sound; export; Undo after Next.
Not seen: a real phone, Safari, Firefox, AAC, a real microphone.
Before a merge: `npm run check` here, its numbers into the text of the pull request; GitHub runs a short set (`docs/vdo.md`, "Which tests run where").
Open: Tunnel: in a hard bend the rim has small steps, and for a moment the end can look like a stump or a grey patch; `docs/five-minutes.jpg` still has the old one; `backlog/10-pixel.md`; more palettes for Brutalist and Liquid; the tests of four themes take long on a machine with two cores.
Traps: the textures of `light.ts` and of the effects share one list of units, it stands at the top of `light.ts`. one step of a picture hangs on the place in the tunnel: look at many moments, not at four. a scene keeps its id for ever, only its name may change. an angle that grows with the age must not go to 0 in a door: it spins back (`ringTo` in Swiss). a sound that moves the whole picture must swell slowly, else each beat is a jump (the export test finds it). a state must be the same picture for each scene, also when a scene has more parts than places. every file of `src/` is loaded in a worker too. `docs/words.md` is made by `node tools/words.mjs`.

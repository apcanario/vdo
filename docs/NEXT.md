# Next

NEXT: the owner plays the scenes for their five minutes (`dist/vdo.html`, Evolve at 50) and says which stay. Then `backlog/11-after-five-minutes.md`.
Where: branch `restructure/VDO-6`, on top of VDO-5: six more scenes (`docs/similars.md`) and calm doors in Swiss. It goes to main as its own pull request, after that of VDO-5; any model
Notes: written for a reader who knows nothing of what came before.

Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`.
Works: every scene lives for five minutes; `node tools/minutes.mjs <theme> <scene>` shows it as a strip. Swiss, Phosphor, Brutalist, Liquid evolve with no cut, with all effects and grounds; sound; export; Undo after Next.
Not seen: a real phone, Safari, Firefox, AAC, a real microphone.
Before a merge: `npm run check` here, its numbers into the text of the pull request; GitHub runs a short set (`docs/vdo.md`, "Which tests run where").
Open: one film of `SEED=1000` in Brutalist flashes 2.5 times in a second (`docs/vdo.md`, "Known, and left"); `backlog/10-pixel.md`; more palettes for Brutalist and Liquid; the tests of four themes take long on a machine with two cores.
Traps: a scene keeps its id for ever, only its name may change. an angle that grows with the age must not go to 0 in a door: it spins back (`ringTo` in Swiss). a sound that moves the whole picture must swell slowly, else each beat is a jump (the export test finds it). a state must be the same picture for each scene, also when a scene has more parts than places. every file of `src/` is loaded in a worker too. `docs/words.md` is made by `node tools/words.mjs`.

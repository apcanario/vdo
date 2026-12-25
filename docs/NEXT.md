# Next

NEXT: the owner sees Contour, Drops, Comb and Eddies (theme Liquid) and says if this is the way. Then one to three more scenes of that kind (a plume that sinks, wave rings that cross, a tide line).
Where: branch `restructure/VDO-4`; it has main, VDO-2 and VDO-3 in it. A pull request only when the one before it is in main; any model
Notes: written for a reader who knows nothing of what came before.

Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`.
Works: Swiss, Phosphor, Brutalist, Liquid evolve with no cut, with all effects and grounds; sound; export; Undo after Next.
Not seen: a real phone, Safari, Firefox, AAC, a real microphone.
Open: longer scenes (another branch); `backlog/10-pixel.md`; more palettes for Brutalist and Liquid; the tests of four themes take long on a machine with two cores.
Traps: a sound that moves the whole picture must swell slowly, else each beat is a jump (the export test finds it). a state must be the same picture for each scene, also when a scene has more parts than places. every file of `src/` is loaded in a worker too. `docs/words.md` is made by `node tools/words.mjs`.

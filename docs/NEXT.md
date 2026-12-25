# Next

NEXT: the owner plays with Play on a phone (`dist/vdo.html`, the button Play), with a finger on the picture, for each theme, and says what stays. Nothing of it is approved. After that, or beside it: the five minutes of the scenes (Evolve at 50), then `backlog/11-after-five-minutes.md`.
Play: branch `restructure/VDO-PLAY`, made from VDO-5; how it is made: `docs/vdo.md`, "Play"; the big screen: `docs/play-output.md`.
Play, open, from a fresh review: record and repeat a bar of finger moves; colours on the bar; the tempo by one more or less; the new shape stands about two beats after the bar; a theme change is a dissolve; four empty pads in Liquid. Not seen: a real phone, a real microphone, a projector. Parked: it waits for the word of the owner. All 252 page tests and 143 unit tests pass; in Play the page works under 0.5 ms for a picture.
Where: branch `restructure/VDO-5`; it has main, VDO-2, VDO-3 and VDO-4 in it. A pull request only when the one before it is in main; any model
Notes: written for a reader who knows nothing of what came before.

Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`.
Works: every scene lives for five minutes; `node tools/minutes.mjs <theme> <scene>` shows it as a strip. Swiss, Phosphor, Brutalist, Liquid evolve with no cut, with all effects and grounds; sound; export; Undo after Next.
Not seen: a real phone, Safari, Firefox, AAC, a real microphone.
Open: `backlog/10-pixel.md`; more palettes for Brutalist and Liquid; the tests of four themes take long on a machine with two cores.
Traps: a scene keeps its id for ever, only its name may change. an angle that grows with the age must not go to 0 in a door: it spins back (`ringTo` in Swiss). a sound that moves the whole picture must swell slowly, else each beat is a jump (the export test finds it). a state must be the same picture for each scene, also when a scene has more parts than places. every file of `src/` is loaded in a worker too. `docs/words.md` is made by `node tools/words.mjs`.

# Next

NEXT (branch `restructure/VDO-5`): the life of a scene, `docs/plan.md`. Globe, Cable, Hall and Lava have one; the others still only loop. Look at them with `node tools/minutes.mjs <theme> <scene>`. Before it: the owner plays both themes (`dist/vdo.html`) and says which scenes and presets stay. Then `backlog/08-after-the-second-review.md`.
Where: branch `restructure/VDO-2`, which stands on `restructure/VDO-1`; a pull request only after that one is in main; any model
Notes: written for a reader who knows nothing of what came before.

Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`.
Works: Swiss and Phosphor evolve with no cut; the control Theme; sound from beat, file, microphone; export as MP4 of both; Undo after Next.
Not seen: a real phone, Safari, Firefox, AAC, a real microphone. Nobody has listened to the beat.
Open: `backlog/07` and `08`, then the rest of `backlog/`.
Traps: what stands at the home of a scene of Phosphor may not depend on the number of an element (`docs/vdo.md`). every file of `src/` is loaded in a worker too: no `document` at the top of a file. `src/contract.ts` does not change without a yes. `docs/words.md` is made by `node tools/words.mjs`.

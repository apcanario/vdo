# Next

NEXT: the owner plays with Play on a phone (the button Play in the top row), with a finger on the picture, for each theme, and says what stays. Beside it: the five minutes of the scenes (Evolve at 50). Then `backlog/11-after-five-minutes.md`.
Play: `docs/vdo.md`, "Play"; its page, new: the picture is the whole screen, the keys go away, a square key brings them back (`docs/play.md`, `docs/wake-key.png`); the big screen: `docs/play-output.md`. Output: a second window on a computer; on a phone the TV on a cable, and only with one. Its web part is there (`src/play/display.ts`, `screen.ts`), tested with a stand-in; the native part (`window.VdoDisplay`) comes with the Android app, and then both have to hold 60 pictures on a real phone.
Play, open, from a fresh review: record and repeat a bar of finger moves; colours on the bar; the tempo by one more or less; the new shape stands about two beats after the bar; a theme change is a dissolve.
Where: main has VDO-1 to VDO-6, the new Tunnel and Play over the whole screen, also on a TV; the faults of the export (`backlog/08`, `09`) come as their own pull request, with `docs/export-panel.png`; any model
Notes: written for a reader who knows nothing of what came before.

PL-8: the settings have the link `Privacy policy` that Google Play asks for (`docs/privacy-link.png`). Next for the store: the Android project (`docs/play/README.md`), which needs a yes to the package name; C-cloud, any model.
VD-20: the page tests of the gate are in six parts. Next for it: the owner says yes, then `python3 node_modules/toolkit/guard/install.py .` writes the workflow with six machines (`backlog/13-split-the-gate.md`); C-cloud, any model.
New: Tunnel is drawn again (`src/themes/phosphor/tunnel.ts`, `docs/tunnel.jpg`). The owner has seen the picture and likes it: do not change its look.
Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`.
Works: every scene lives for five minutes; `node tools/minutes.mjs <theme> <scene>` shows it as a strip. Swiss, Phosphor, Brutalist, Liquid evolve with no cut, with all effects and grounds; sound; export; Undo after Next.
Not seen: a real phone, Safari, Firefox, AAC, a real microphone.
Before a merge: `npm run check` here, its numbers into the text of the pull request; GitHub runs a short set (`docs/vdo.md`, "Which tests run where").
Open: Tunnel: in a hard bend the rim has small steps, and for a moment the end can look like a stump or a grey patch; `docs/five-minutes.jpg` still has the old one; `backlog/10-pixel.md`; more palettes for Brutalist and Liquid; the tests of four themes take long on a machine with two cores.
Traps: the textures of `light.ts` and of the effects share one list of units, it stands at the top of `light.ts`. one step of a picture hangs on the place in the tunnel: look at many moments, not at four. a scene keeps its id for ever, only its name may change. an angle that grows with the age must not go to 0 in a door: it spins back (`ringTo` in Swiss). a sound that moves the whole picture must swell slowly, else each beat is a jump (the export test finds it). a state must be the same picture for each scene, also when a scene has more parts than places. every file of `src/` is loaded in a worker too. `docs/words.md` is made by `node tools/words.mjs`.

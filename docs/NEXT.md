# Next

NEXT: Contour of Liquid and the new scenes of VDO-2 and VDO-4 get their five minutes (`docs/vdo.md`, "The life of a scene"). After that the owner says which scenes, palettes, grounds and effects stay.
Where: branch `restructure/VDO-5`; a pull request only when the conductor says so; any model
Notes: written for a reader who knows nothing of what came before.

Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`, "Colours and grounds" and "Effects".
Works: 24 and 22 palettes, 19 grounds, seven effects over any theme, one on the strip and several in Advanced; Keep and the export have them.
Red until the merge: the test "two effects at 390" on a machine without a graphics chip.
Not seen: a real phone, Safari, Firefox.
Open: `backlog/09`, then `07` and `08`.
Traps: the first eight palettes of a theme keep their places. In the merge `Glass.sheet` draws at a corner: `Pass.draw` takes that corner as x and y, and `Frame.over` must go with each picture.

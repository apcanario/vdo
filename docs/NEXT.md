# Next

NEXT: merge the head that has the step-down of the resolution (VDO-1, by way of VDO-2) into `restructure/VDO-3`, then `npm run check`. After that the owner says which palettes, grounds and effects stay.
Where: branch `restructure/VDO-3`, which stands on `restructure/VDO-2`; a pull request only after that one is in main; any model
Notes: written for a reader who knows nothing of what came before.

Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`, "Colours and grounds" and "Effects".
Works: 24 and 22 palettes, 19 grounds, seven effects over any theme, one on the strip and several in Advanced; Keep and the export have them.
Red until the merge: the test "two effects at 390" on a machine without a graphics chip.
Not seen: a real phone, Safari, Firefox.
Open: `backlog/09`, then `07` and `08`.
Traps: the first eight palettes of a theme keep their places. In the merge `Glass.sheet` draws at a corner: `Pass.draw` takes that corner as x and y, and `Frame.over` must go with each picture.

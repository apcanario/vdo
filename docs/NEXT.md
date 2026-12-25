# Next

NEXT: VDO-5 merges `restructure/VDO-3` and becomes the last pull request. Then the owner says which palettes, grounds and effects stay.
Where: pull request 2, branch `restructure/VDO-3`; any model
Notes: written for a reader who knows nothing of what came before.

Works: 24 and 22 palettes, 19 grounds, seven effects over any theme; Keep and the export have them. Green on GitHub at 6a70ffb, in 8 min 16 s.
Does not: Swiss with Density and Size both at 100 has more than two flashes a second (`backlog/09`, point 0; VDO-5 repairs it). Not seen: a real phone, Safari, Firefox.
Next command: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Without that variable the Stop hook is red in the cloud.
Decided: GitHub runs a short set, the whole run is done here before each merge and its numbers go into the pull request (`docs/vdo.md`, "Which tests run where"); no split over machines (`docs/plans/split.md`).
Open: `backlog/09` and `10`, then `07` and `08`.
Traps: the first eight palettes of a theme keep their places. A new effect must pass the flash tests with several `SEED`s. The gate stops the page tests at 600 s and they need 430: a test that draws much uses `some` in `tests/page/hand.mjs`. `src/contract.ts` does not change without a yes.

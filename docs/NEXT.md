# Next

NEXT: the owner says which palettes, grounds and effects stay. Then point 0 of `backlog/09-after-the-third-review.md`.
Where: pull request 2, branch `restructure/VDO-3`; repairs in a session on vdo, any model
Notes: written for a reader who knows nothing of what came before.

Start: `npm ci`, `export VERIFY_CHROMIUM=<path of a Chromium>` where one is there, `npm run check`. Read `docs/vdo.md`, "Colours and grounds" and "Effects".
Works: 24 and 22 palettes, 19 grounds, seven effects over any theme, one on the strip and several in Advanced; Keep and the export have them.
Not seen: a real phone, Safari, Firefox.
Before a merge: `npm run check` here, its numbers into the text of the pull request; GitHub runs a short set (`docs/vdo.md`, "Which tests run where").
Open: `backlog/09` and `10`, then `07` and `08`.
Traps: the first eight palettes of a theme keep their places. A new effect must pass the test of the flashes with several `SEED`s. The runner on GitHub draws about ten times slower: a test that draws much needs few pictures there. `src/contract.ts` does not change without a yes. `docs/words.md` is made by `node tools/words.mjs`.

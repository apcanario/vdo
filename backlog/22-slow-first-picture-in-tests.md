---
id: 22-slow-first-picture-in-tests
type: code
size: S
state: ready
blocked_by: []
touches: tests/page/vdo.mjs, tests/page/effects.mjs, tests/page/play.mjs, tests/page/display.mjs
needs_pedro:
place: C-cloud
model:
done_when: each page test that waits for the first picture of a film has a limit for it from the measure, and a whole limit that leaves room for the rest of the test
claim:
---

# Tests that still give a slow first picture 9 s
Found with VD-30 (`backlog/21-late-frame.md`). On two busy cores 10 of 37 plain starts took more than 9 s for the first picture, 13.8 s at most. These still wait 9 s for it: `open` in `tests/page/vdo.mjs`, `tests/page/effects.mjs` and `tests/page/play.mjs` (all but the test of the whole screen), a start in `tests/page/display.mjs`, and two waits after a tap on Play in `tests/page/vdo.mjs`. Under that load they can be red with no fault in the app.
Most of them have 30 s as a whole, so `FIRST` (30 s, `tests/page/hand.mjs`) alone is not enough: the whole limit has to grow with it.
Beside it, for a person: with less motion the page draws a standing film itself, and does not answer until the shader is there: 5 s on one full core with no graphics chip.

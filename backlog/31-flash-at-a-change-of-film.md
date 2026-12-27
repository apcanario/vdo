---
id: 31-flash-at-a-change-of-film
type: code
size: S
state: ready
blocked_by: []
touches: src/engine/stream.ts, src/engine/calm.ts, tests/page/kept.mjs
needs_pedro:
place: C-cloud
model:
done_when: a film that plays at once in the place of another one, with a wild bar, makes at most two flashes in a second, counted with the picture that stood there before; a page test holds it
claim:
---

# The first picture of another film is not counted by the limit of the flashes
Found with DT-7; the version before has it too, in 6 of 6 runs. Swiss, palette black, Density 80, Size 90, the bar WILD of `tests/page/kept.mjs`: put this film in the place of another one and play it in the same moment. In Watch 2.5 flashes in a second are measured, and the limit is 2. The half that is too much is the step from the old picture to the first new one, 6 to 28 ms after the start. When the film stands there with its own picture before it plays, there are 2. By the look of it the worker that holds the limit does not know the picture on the page; that is not checked. Do not make the limit wider.

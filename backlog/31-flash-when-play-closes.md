---
id: 31-flash-when-play-closes
type: code
size: S
state: ready
blocked_by: []
touches: src/mirrors/vdo/host.ts, src/play/page.ts, src/engine/calm.ts, tests/page/kept.mjs
needs_pedro:
place: C-cloud
model:
done_when: from the last second of Play through the first seconds of Watch, with a wild recorded bar, there are at most two flashes in a second and the picture from before Play is never seen; a page test holds both
claim:
---

# Play closes with a recorded bar: more flashes than the limit
Found in the review of DT-7 and measured there; older, it came with VD-9.3. The limit is two flashes in a second. With the bar WILD of `tests/page/kept.mjs`, measured on the picture of Play for 1.2 s and then on the stage of Watch: Brutalist 4, 4, 4; Swiss 2.5, 3, 4; Swiss with other colours chosen in Play 2.5, 3, 4. A quiet bar was not measured.

Two causes, by the code and the pictures:
1. While Play is open the stage keeps the picture from before Play. `Host.begin`, called by `resume`, takes that picture as the one on the screen (`stood`), and it is shown until the worker has a new one. In Swiss with other colours the light goes 104, 181, 70 of 255 in two frames.
2. The turns of the light in the last second of Play are not known to the limit of Watch, which begins anew and counts one.

A way: `resume` gets the last picture of Play as what stood there, and the turns of its last second. Do not make the limit wider.

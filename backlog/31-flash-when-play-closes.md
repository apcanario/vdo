---
id: 31-flash-when-play-closes
type: code
size: S
state: done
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

## Done with VD-33
Both causes were tested one at a time, on the running page. With only the picture of Play put on the stage first: up to 3.5. With only the turns not forgotten: up to 3. With both: 2. There was a third one, seen when the film is kept as Play closes and is opened: the old picture went out over the held one, where the limit does not see it, and that gave 2.5.

- `Host.resume` gets the last picture of Play, and the hold of the light goes on (`Calm.goOn`); Play says to the worker which hold it is in.
- While a bar repeats, a picture that goes out lies under the limit and not over it (`Calm.share`). A new hold looks first at what stands on the screen, so the first picture fades in too. The share is worked out in the worker, for the pictures that are made: on a slow machine requests are left out, and a share that was counted on the page was lost with them.
- For a moment the last picture of Play stands in the shape of the stage, squeezed where the two differ. That is so with no bar too; the worker counts it in the same way.
- The exported file was at 2 before too: it is drawn for itself, with a limit of its own. It has a test now that begins with a bar from Play.

The limit is the same: two flashes, .07, four turns, 1.1 s. Two places beside this one are still over it: `backlog/33`.

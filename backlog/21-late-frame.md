---
id: 21-late-frame
type: code
size: S
state: done
blocked_by: []
touches: tests/page/play.mjs, tests/page/hand.mjs
needs_pedro:
place: C-cloud
model:
done_when: the tests "the whole screen, in Watch and in Play" and "Keep has the effects at their moment" are each 20 times green in a row under a load that made them red before, and the cause of each is shown by a case that is red every time
claim:
---

# VD-30: the test of the whole screen was red at times, for two reasons
**The size.** After a change of mode the page gives the picture the size of its new place in its next frame. The test took the size right after the tap. When that frame came late it took the size of the mode before, 370 x 572 in place of 370 x 448, and then waited for a number that never came back. A person sees nothing of it: that frame is the first one that shows the new mode. Now the test waits until the mode is on and the picture has the size of its place.
**The start.** The test ran out of the 9 s for the first picture of a plain start. The driver makes the shader then (`backlog/19-slow-start.md`). 37 starts on two busy cores, six at a time: all had their picture, after 3.9 to 13.8 s, 10 of them after more than 9 s. This wait has the limit of the other first pictures now, 30 s (`FIRST` in `tests/page/hand.mjs`). All tests of `play.mjs` start there.
The app is unchanged.
To bring each fault every time: let `requestAnimationFrame` of the page come 900 ms late after Play is closed; and hold the first picture of the worker for 12 s.
VD-27, `Keep has the effects at their moment`, was repaired before (`backlog/19-slow-start.md`); it is only proved again here.
How to make a machine slow: put the whole browser on one core, with a busy program on it that has a session of its own (`setsid`), because the kernel shares the time out by session. `--gpu-launcher`, as `backlog/19` has it, did nothing here with Chromium 1243: the process that draws took a free core.

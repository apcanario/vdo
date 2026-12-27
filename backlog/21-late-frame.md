---
id: 21-late-frame
type: code
size: S
state: done
blocked_by: []
touches: tests/page/play.mjs, tests/page/effects.mjs, tests/page/hand.mjs
needs_pedro:
place: C-cloud
model:
done_when: the tests "the whole screen, in Watch and in Play" and "Keep has the effects at their moment" are each 20 times green in a row under a load that made them red before, and the cause of each is shown by a case that is red every time
claim:
---

# VD-27 and VD-30: two tests that were red at times on a slow machine
**The whole screen: the size.** After a change of mode the page gives the picture the size of its new place in its next frame. The test took the size right after the tap. When that frame came late it took the size of the mode before, 370 x 572 in place of 370 x 448, and then waited for a number that never came back. A person sees nothing of it: that frame is the first one that shows the new mode. Now the test waits until the mode is on and the picture has the size of its place.
**The whole screen: the start.** The test ran out of the 9 s for the first picture of a plain start. The driver makes the shader then (`backlog/19-slow-start.md`). 37 starts on two busy cores, six at a time: all had their picture, after 3.9 to 13.8 s, 10 of them after more than 9 s. In this test the wait has 30 s now (`FIRST` in `tests/page/hand.mjs`).
**Keep has the effects at their moment.** The first half, the wait after Play, was repaired before (`backlog/19-slow-start.md`). The second half was not: after the new start the film stands, so the page draws the kept picture itself and makes the shader again. On half a core that took 7.9 to 12.4 s, and the test gave it 9 s. It has 30 s now. Each shader is made once and drawn once there, so nothing in the app is done twice. But the page does not answer in that time: that is a fault of the app, found here and left for `backlog/23-still-film-in-the-page.md`.
The app is unchanged. Other tests still give a first picture 9 s: `backlog/22-slow-first-picture-in-tests.md`.
To bring the faults of the whole screen every time: let `requestAnimationFrame` of the page come 900 ms late after Play is closed; and hold the first picture of the worker for 12 s.
How to make a machine slow: put the whole browser on one core, with a busy program on it that has a session of its own (`setsid`), because the kernel shares the time out by session. `--gpu-launcher`, as `backlog/19` has it, did nothing here with Chromium 1243: the process that draws took a free core, and the old state was green too.
Keep, each browser on half a core: green 0 of 7 before `backlog/19`, 15 of 21 after it, 21 of 21 in a row now.
The whole screen, six at a time on two busy cores: 19 of 26 before, 24 of 24 in a row now. With a late frame or a held picture, with no load: 0 of 4 each before, 4 of 4 each now.

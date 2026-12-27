---
id: 19-slow-start
type: code
size: S
state: done
blocked_by: []
touches: src/engine/stream.ts, src/mirrors/vdo/host.ts, src/play/page.ts, tests/page/effects.mjs, tests/page/vdo.mjs, tests/page/hand.mjs
needs_pedro: what stands there on a start that has no picture before it (the first opening, Play, the TV)
place: C-cloud
model:
done_when: the test "Keep has the effects at their moment" is green, many times in a row, on a machine made so slow that it was red before, and what was wrong in the page is repaired
claim:
---

# VD-27: a slow start of the film: the page stood still and the picture was gone
The test never came as far as the new start: it ran out of its 9 s at the first Play, while it waited for the pictures of the film. The driver makes the shader of a theme at its first drawing. With no graphics chip that takes 1.5 s for Phosphor on a quiet machine, and several times that on GitHub, beside another test. After 4 s with no picture the page took the worker for dead and drew too: the same shader once more, on the thread of the finger. It stood still for 1.8 to 5.5 s. In all that time, on any machine, the picture was empty, because each frame wipes it.
Now the worker says at once that it is there, and gets 30 s for its first picture; one that says nothing is given up after 4 s, as before. Once the page draws, it goes on until a picture comes. The picture that stands stays until the film has its first one (`docs/slow-start.png`). A kept thing did come back after a new start, also on the slow machine.
Measured on a machine made slow: the first picture after 5.4 to 19.2 s; the test green 0 of 9 times before, 9 of 9 after, and 3 of 3 with the last changes. The page then no longer stood still (0.04 s at most, 1.8 s and more before). The first picture itself is not earlier, so the test also got a limit of its own for it, 30 s in place of 9, and 60 s as a whole in place of 30.
How to make a machine slow in this way: start Chromium with `--gpu-launcher="taskset -c 1 nice -n 3"`, and a busy program on the same core. Slowing the page alone (`Emulation.setCPUThrottlingRate`) does not touch the process that draws.
The neighbour tests `Keep has what is on the screen` wait for the same thing, and have the same limits now; on the slowed machine, about half as fast as GitHub, Phosphor was green 2 of 3 times: its wait for the next step of the film ran out of 9 s once.
Open: the first picture of Phosphor itself still takes that long with no graphics chip. A start that plays by itself, Play and the page on the TV have no picture before it: they are empty until it comes, up to 30 s where it was 4 s and the time of the page's own shader. What could stand there is a choice of the owner.
Seen once and not explained: in the whole run, with three tests at a time, one plain start (Swiss) had no picture from the worker in 2 minutes. Not again in 157 starts, nor in 50 runs of that test. When a worker fails the page draws itself, but `film.stats.pictures` stays 0, so a test that waits for it waits for ever.

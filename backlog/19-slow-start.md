---
id: 19-slow-start
type: code
size: S
state: done
blocked_by: []
touches: src/engine/stream.ts, src/mirrors/vdo/host.ts, tests/page/effects.mjs, tests/page/vdo.mjs, tests/page/hand.mjs
needs_pedro:
place: C-cloud
model:
done_when: the test "Keep has the effects at their moment" is green, many times in a row, on a machine made so slow that it was red before, and what was wrong in the page is repaired
claim:
---

# VD-27: a slow start of the film: the page stood still and the picture was gone
The test never came as far as the new start: it ran out of its 9 s at the first Play, while it waited for the pictures of the film. The driver makes the shader of a theme at its first drawing. With no graphics chip that takes 1.5 s for Phosphor on a quiet machine, and several times that on GitHub, beside another test. After 4 s with no picture the page took the worker for dead and drew too: the same shader once more, on the thread of the finger. It stood still for 1.8 to 5.5 s. In all that time, on any machine, the picture was empty, because each frame wipes it.
Now the worker says at once that it is there, and only a worker that says nothing for 4 s is given up. The picture that stands stays until the film has its first one (`docs/slow-start.png`). A kept thing did come back after a new start, also on the slow machine.
Measured on a machine made slow: the first picture after 5.4 to 19.2 s; the test green 0 of 9 times before, 9 of 9 after. The page then no longer stood still (0.04 s at most, 1.8 s and more before). The first picture itself is not earlier, so the test also got a limit of its own for it, 30 s in place of 9, and 60 s as a whole in place of 30.
How to make a machine slow in this way: start Chromium with `--gpu-launcher="taskset -c 1 nice -n 3"`, and a busy program on the same core. Slowing the page alone (`Emulation.setCPUThrottlingRate`) does not touch the process that draws.
Open: the first picture of Phosphor itself still takes that long with no graphics chip. The neighbour test `phosphor: Keep has what is on the screen` waits for the same thing; at the speed at which this one was red it runs out of its 30 s as a whole. On GitHub it took 14 s.

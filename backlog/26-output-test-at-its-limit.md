---
id: 26-output-test-at-its-limit
type: code
size: S
state: ready
blocked_by: []
touches: tests/page/play.mjs, tests/page/loop.mjs
needs_pedro:
place: C-cloud
model:
done_when: the test passes 20 times in a row on a busy machine, with its limit unchanged
claim:
---

# A test of Output is red at times
Found with VD-9.3. "Output while the limit of the flashes holds the picture back" compares the two windows in 8 x 8 points and asks for less than 12 of 255. On a busy machine with no graphics chip it was red in 2 of 10 runs of the version before (13 and 15) and in 4 of 10 of VD-9.3 (12 to 18). A cause to look at first: two pictures of different size are made small in one step, so a point beside an edge can fall on the other side of it, and which film is on when the test stops the clock is not always the same. Do not make the limit wider.

Seen again with DT-7, on GitHub (EPYC 9V74), once in seven runs: 12 where less than 12 is asked. In the same run a second test that measures in the same way was red, "the second window comes and goes" in `tests/page/loop.mjs`: 16 where less than 16 is asked. Each passed 10 of 10 runs on another machine, with DT-7 and without it. Repair both.

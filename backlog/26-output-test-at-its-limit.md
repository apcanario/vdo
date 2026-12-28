---
id: 26-output-test-at-its-limit
type: code
size: S
state: done
blocked_by: []
touches: tests/page/play.mjs, tests/page/loop.mjs
needs_pedro:
place: C-cloud
model:
done_when: the test passes 20 times in a row on a busy machine; the limit is not made wider to get there
claim:
---

# A test of Output is red at times
Found with VD-9.3. "Output while the limit of the flashes holds the picture back" compares the two windows in 8 x 8 points and asks for less than 12 of 255. On a busy machine with no graphics chip it was red in 2 of 10 runs of the version before (13 and 15) and in 4 of 10 of VD-9.3 (12 to 18). A cause to look at first: two pictures of different size are made small in one step, so a point beside an edge can fall on the other side of it, and which film is on when the test stops the clock is not always the same. Do not make the limit wider.

Repaired with DT-7, where GitHub showed it twice, and a second test that measured in the same way ("the second window comes and goes" in `tests/page/loop.mjs`). The cause: two canvases of different size were compared in 64 single points, and beside an edge such points differ. Over 150 moments they differ by up to 21 in the version before and 30 in DT-7; at 12 or more in 20 and 21 of the 150. The means of the same 8 x 8 fields differ by 2 at most in both: the windows show the same picture. Both tests take the means now (`fields` in `tests/page/hand.mjs`), which is another measure, with a limit of 6 where 2 is the most that was seen. 20 runs of 20 are green for each, on four cores with a load of 8; with a fifth of the old picture left in the window on purpose the first test is red.

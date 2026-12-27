---
id: 30-wild-bar-at-its-time
type: code
size: S
state: done
blocked_by: []
touches: tests/page/kept.mjs
needs_pedro:
place: C-cloud
model:
done_when: the test takes less than 100 s on the slower machine of GitHub, and asks the same films, the same pictures and the same limit of two flashes
claim:
---

# The test of the wild bar was red when GitHub gave a slower machine
Found and repaired with DT-7. "swiss, flashes: a wild bar makes at most two in a second" was one test of 150 s for a loop, an open film and Watch. It is new since VD-9.3 and was green in its three runs, on the two faster processors (AMD EPYC 9V45, Intel Xeon 6973P-C). On EPYC 9V74 and 7763 it came to its end with no answer, in four of four runs of DT-7. On one machine, side by side, the version before and DT-7 need the same time to 0.2 s. Now they are three tests of 150 s each, with the same films, the same pictures and the same limit of two flashes. On the EPYC 9V74 the loop and the open film took 1.3 min each.

The test of Watch asks more than before: from the first moment, in the place of another film that stands and of one that plays, and the picture of that film counts. It holds 2 in all themes, three runs each. In Swiss and Liquid the two films differ much in light, so there it is red when the count of the old picture is taken out of `Calm.begin`.

A trap: the part "without the limit" draws on a canvas of its own, and the film takes the last canvas that it drew on for the screen. Watch after it was measured at 2.5 and 3 flashes, which is a fault of the test: in the app the film of the page is drawn on the stage alone. So that part comes last. When Play closes, the film does begin from a picture that is not on the screen: `backlog/31`.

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
Found and repaired with DT-7. "swiss, flashes: a wild bar makes at most two in a second" was one test of 150 s for a loop, an open film and Watch. It is new since VD-9.3 and was green in its three runs, on the two faster processors (AMD EPYC 9V45, Intel Xeon 6973P-C). On EPYC 9V74 and 7763 it came to its end with no answer, in four of four runs of DT-7. On one machine, side by side, the version before and DT-7 need the same time to 0.2 s. Now they are three tests of 150 s each, with the same films, the same pictures and the same limit of two flashes. On the EPYC 9V74 they took 1.3 min, 1.3 min and 9 s. In Watch the film now stands with its own picture for a second before it plays; the change from another film is left out of this test and is `backlog/31`.

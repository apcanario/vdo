---
id: 32-two-tests-on-the-slowest-machine
type: code
size: S
state: ready
blocked_by: []
touches: tests/page/five.mjs, tests/page/play.mjs
needs_pedro:
place: C-cloud
model:
done_when: both tests are green in five runs on the EPYC 7763 of GitHub, the memory test in less than 3 minutes there, and they ask what they ask now
claim:
---

# Two tests are red at times on the slowest machine of GitHub
Found with DT-7. The commit before had the same app and the same two tests, and was green.
1. "the memory of the page: no more for minutes than for one minute" (`five.mjs`) may take 4 minutes. On the EPYC 7763 it took 3.9 and 4.0 and once came to its end; on the 9V74 3.0, on the Xeon 6975P-C 2.2 and 2.3, on the Xeon 8370C 3.7. A way: a test of its own for each length, or a film that is drawn quicker.
2. "Output: a second window has the picture and nothing else" (`play.mjs`) reads the shape of the picture on the desk one time, 16:9 is asked. The page changes to the desk with its next step, so on a slow machine it was read before: 1.44, the shape of the page. A way: ask until it is there (`expect.poll`), with the same number.

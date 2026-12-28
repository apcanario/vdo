---
id: 35-fade-test-of-phosphor
type: code
size: S
state: ready
blocked_by: []
touches: tests/page/kept.mjs
needs_pedro:
place: C-cloud
model:
done_when: the test asks the same of a first picture that comes late as of one that comes in time, and is green ten times in a row; its limit is not made wider without a reason
claim:
---

# A test of the fade is red at times in Phosphor
Found with VD-34, older: side by side, five runs of each of the three, 6 of 15 were red on the version before it and 6 of 15 on the new one. "phosphor: a film with a calm bar that is opened over ..." allows .3 of the whole change in one picture, .45 on a slow machine. The first picture of another moment took 190 to 320 ms on a machine with no graphics chip, and by then the old one has gone out by that much: 3.7 to 10.5 of 16 to 25. It runs in `npm run check` and not in the short run of GitHub. A question beside it: should the old picture begin to go out only when the first new one is there?

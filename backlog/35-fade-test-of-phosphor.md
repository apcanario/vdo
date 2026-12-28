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
Found with VD-34, older: on the version before it 1 of 3 runs was red, on the new one 2 of 4. "phosphor: a film with a calm bar that is opened over another one with a bar comes over it with no cut" allows .3 of the whole change in one picture. The first picture of another moment took 190 to 320 ms on a machine with no graphics chip, and by then the old one has gone out by that much: 6.3 to 10 of 24. It runs in `npm run check` and not in the short run of GitHub. A question beside it: should the old picture begin to go out only when the first new one is there?

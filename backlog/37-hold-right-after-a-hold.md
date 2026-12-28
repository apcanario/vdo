---
id: 37-hold-right-after-a-hold
type: code
size: S
state: ready
blocked_by: []
touches: src/engine/calm.ts, src/engine/calm.test.ts
needs_pedro:
place: C-cloud
model:
done_when: it is measured if a bar that ends and comes back just as the light is let go gives more than two flashes in a second; over two, the limit keeps the turns of the hold before
claim:
---

# A bar that comes back in the moment when the light is let go
Found by reading, in the review of VD-35; older, and not measured. A hold of the light ends when the film has come whole for 1.1 s. When a new one begins before the worker has made one picture without a hold, `Calm.begin` forgets the turns of the one before and counts one. The window is one or two pictures wide. A way: keep the turns when the last look was less than 1.1 s ago. The test "another hold begins again" says today that they are forgotten.

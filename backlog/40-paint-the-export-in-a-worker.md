---
id: 40-paint-the-export-in-a-worker
type: code
size: M
state: ready
blocked_by: []
touches: src/mirrors/vdo/out.ts, src/engine/glass.ts
needs_pedro:
place: C-cloud
model:
done_when: while a film of Escape is saved, the page works less than 8 ms at a time, also at the join of a loop
claim:
---

While a film of Escape is saved, the page draws the lines of each picture itself. Measured with no graphics chip at 1080 x 1920: 9 to 19 ms for a picture, up to 44 ms, and 141 ms at the join of a loop, where two are drawn. So Cancel can answer that much later. The film on the page and Play draw in the worker: there the page works 0.2 ms. Found by the review of HK-50.

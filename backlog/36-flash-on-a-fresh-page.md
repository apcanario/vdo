---
id: 36-flash-on-a-fresh-page
type: code
size: S
state: done
blocked_by: []
touches: src/engine/calm.ts, src/engine/stream.ts, src/mirrors/vdo/host.ts, tests/page/kept.mjs
needs_pedro:
place: C-cloud
model:
done_when: 0 of 60 fresh pages over two flashes in a second with a wild bar, live, at 390 and 1440 px, on a slowed machine too; a test that looks from the first picture on; every other moment where a film starts, stops or changes is measured one time, with the numbers in docs/; the limit is the same
claim:
---

# A fresh page with a wild bar: 2.5 flashes in a second when the first pictures come
Found in the suite, with VD-34 in it and also before it: on a page that was just opened the light of the stage turned five times in about half a second. The limit is two flashes in a second. With VD-35 up to 3 was measured here, in 10 of 28 pages.

## Done with VD-35
Four causes, and each has a test that is red with the fault put back:

1. **What the film turned before the bar was not known.** A film with no bar has no limit, so nobody looked at it. When a bar came into it the limit began at zero and took one turn for all that was before. On a fresh page the first picture of the film without the bar is often still on its way then, and that makes two. This is the fault that the suite saw.
2. **An old picture came over a still** that the page had drawn while the film was stopped, and the limit counted the two in the other order. Seen with the sheet of the export in the first second.
3. **A picture that nobody saw was counted**, so a turn was dated too early.
4. **The first turn of a hold was measured from the first picture only**, and not from the top to the bottom.

2 to 4 were found by measuring the other moments. They are older, and each was seen in a few pages of a hundred.

The guess that the worker counts a turn when it makes a picture and the page shows it later was tested, and is not the cause. The numbers of all moments: `docs/flashes.md`. The limit is the same: two flashes, .07, four turns, 1.1 s. Not measured: a real phone; the black of the page on the TV, `backlog/34`.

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
Two causes. Each was shown in a log of the worker beside what a person sees, and each has a test that is red with the fault put back.

1. **What the film turned before the bar was not known.** A film with no bar has no limit, so nobody looked at it. When a bar came into it the limit began at zero and took one turn for all that was before. On a fresh page the first picture of the film without the bar is often still on its way then, and that makes two. Now the worker keeps the last 1.1 s small and reads them when a hold begins.
2. **An old picture came over a still.** When a film is stopped the page can draw a still by itself. A picture that was asked for before that came back later and was shown over it when the film went on, and the limit counted the two in the other order. It was seen with the sheet of the export in the first second, before this change too (1 of 8). Now that picture is not shown.

The guess that the worker counts a turn too early was tested and is not the cause. The numbers of all moments: `docs/flashes.md`. The limit is the same: two flashes, .07, four turns, 1.1 s. Not measured: a real phone; the black of the page on the TV, `backlog/34`.

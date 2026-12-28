---
id: 34-black-on-the-tv
type: code
size: S
state: ready
blocked_by: []
touches: src/play/screen.ts, tests/page/display.mjs
needs_pedro:
place: C-cloud
model:
done_when: it is measured how many flashes in a second the page on the TV makes from its black through its first second, over a wild bar; over two, the limit there is told of the black
claim:
---

# The page on the TV begins black, and its limit does not know
Found by reading, with VD-34; not measured. The page on the TV (`src/play/screen.ts`) is black until its film begins, and black again when Play is closed. The limit of the flashes there does not know of that black, so it could be one step of the light too many: the fault that Play itself had (`backlog/33`). A way: `screen.ts` tells it as `Host.give` does.

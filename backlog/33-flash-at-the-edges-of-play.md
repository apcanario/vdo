---
id: 33-flash-at-the-edges-of-play
type: code
size: S
state: ready
blocked_by: []
touches: src/play/page.ts, src/mirrors/vdo/host.ts, tests/page/kept.mjs
needs_pedro:
place: C-cloud
model:
done_when: at most two flashes in a second when Play opens over a wild recorded bar, and when it closes after wild fingers with no bar that repeats; a page test for each, with the limit as it is
claim:
---

# Two more places at Play with more flashes than the limit
Found and measured with VD-33; both are older. The limit is two flashes in a second. VD-33 holds it where Play closes with a recorded bar, and these two are beside that. Measured with the bar WILD of `tests/page/kept.mjs`, on the version before VD-33 and after it:

1. **Play opens over a wild bar.** From the stage to the picture of Play: Brutalist 2 to 3, Swiss 2 to 3. By the code: `Play.open` makes its picture black until the first one comes, and the limit in the worker does not know of the black. It thinks that the last picture of Watch is still there. A way: Play begins with the picture of the stage. What stands there on a start is a question for the owner too (VD-27 in `docs/NEXT.md`).
2. **Play closes after wild light, and no bar repeats** (Loop was stopped just before). Brutalist 2 to 3, Swiss 2 to 3. By the code: with no bar nothing holds the light in Watch, so the turns of the last second of Play and those of the film come together. A way: Watch goes on holding the light for the 1.1 s that the limit looks back, then lets go.

Not measured: a film with a wild bar on the stage from which one goes to a film with none (a kept one, Undo, another theme). By the code it is the same as the second one. An export that begins while a wild bar plays: the picture that then stands on the stage is drawn without the limit.

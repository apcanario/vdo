---
id: 33-flash-at-the-edges-of-play
type: code
size: S
state: done
blocked_by: []
touches: src/play/page.ts, src/play/film.ts, src/mirrors/vdo/host.ts, src/engine/calm.ts, src/engine/stream.ts, tests/page/kept.mjs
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

## Done with VD-34
Measured again on the version before, six times each and at other places in the bar, the most flashes in a second:

| | Swiss | Brutalist | now, all four themes |
|---|---|---|---|
| Play opens over a wild bar | 3 | 3 | 2 |
| Play opens and closes at once | not measured | 3 | 2 |
| Play closes, Loop was stopped just before | 3.5 | 3 | 2 |
| from a film with a wild bar to one with none | 3.5 | 3.5 | 2 |
| Undo, from a film with a wild bar to one with none | 3 | 3 | 2 |
| an export begins and ends while a wild bar plays | 3 | 3 | 2 |
| Play opens, on a browser where the page itself draws | not measured | 4.5 | 2 (Brutalist) |

In Phosphor the bar makes no flashes. In Liquid the version before was not measured.

One fault in four places: something came on the screen that the limit did not know of, or it forgot the last second too early.
- **The black of Play.** Tested alone: with the picture of the stage in the place of the black, and nothing else changed, 16 openings were at 2. Now the limit is told of the black (`Calm.black`), as a step of the light like each other one. Play begins black as before. Only where the black itself would be a flash too many, the picture of the stage stands until the first one of Play comes (`Calm.room`). What stands there on a start is still a question for the owner (VD-27).
- **No bar any more.** The light is held on until the film has come whole for 1.1 s, as long as the limit looks back; then nothing stands between the film and the page again (`Host.came`).
- **An export.** The picture that a person sees is the one that stands, and not a new one with no limit.

A calm bar and calm fingers: black at once, no picture held back, the first picture of Watch is the last one of Play. The limit is the same: two flashes, .07, four turns, 1.1 s. A place in Watch itself is still over it, and older: `backlog/34`.

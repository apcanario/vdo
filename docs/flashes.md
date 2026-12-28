# The first second of a film: how many flashes a person sees
The limit is two flashes in a second (`src/engine/calm.ts`). It is the same as before; this page says where it was measured, and what was found. VD-35, 28 December 2026.

## What was wrong
One sentence for all of it: the limit was right about what it saw, and it did not always see what a person sees. Four causes, each shown by a log of the worker beside a log of the stage.

1. **What the film did before the bar.** A film with no recorded bar has nothing between itself and the screen, so nothing looked at its light. When a wild bar came into it while it ran, the limit began at zero and took one turn of the light for all that it had not seen. On a page that was just opened there are often two: the worker needs about a second for its first picture, the bar comes in that second, and the first picture of the film *without* it is still on its way and is shown. The light turned five times in 0.7 s, and the limit knew of four. This is the fault of the row. Long after the start it is the same, only seldom (1 of 20 pages on the version before).
2. **An old picture over a still.** When a film is stopped the page can draw a still by itself. A picture that was asked for before that came back later and was shown over it when the film went on. The limit counted the two in the other order.
3. **A picture that nobody saw.** One that is dropped, or that comes just before a stop, was counted all the same. So a turn was dated too early and was forgotten too early.
4. **The first turn of a hold.** Before the light has turned once nobody knows which way it goes. The limit measured from the first picture only: a little up and then a little more down is one large way from the top to the bottom, and it was not counted.

The guess in the task was that the worker counts a turn when it makes a picture, and the page shows it later. It was tested and is not the cause: the turns that it knew stood at the right time.

## What it does now
1. The worker keeps the last 1.1 s of a film that nothing holds, as small pictures, and reads none of them. When a hold begins it reads them once and counts what was there (`Calm.saw`, `Calm.begin`).
2. Once the page has put something on the screen by itself, a picture that was asked for before is not shown (`Host.tell`, `Stream.leave`).
3. The worker takes a picture back that was not shown (`Calm.back`). One that came just before a stop is shown before the still, and a film that goes on goes on from it (`Host.stands`, `Host.begin`).
4. Until the first turn the limit measures from the darkest and from the lightest (`way` in `Calm`).

A calm bar looks as before.

## How it was measured
A new browser for each page, four side by side on a machine with four cores and no graphics chip, and the bar WILD of `tests/page/kept.mjs`. Every picture that stands on the stage (or in Play, while that is open) is looked at, from the first one on, by two meters: the one of the tests, which takes 60 x 60 points, and one that takes 360 x 360. They said the same each time. The time before the change goes from 60 to 1660 ms, so it falls before, into and after the first picture of the worker, and the bar begins at another place each time. The test `fresh` in `tests/page/kept.mjs` does the same.

### The fault, Brutalist
"Over" is the number of pages with more than two flashes in a second.

| | before: over | the most | now: over | the most |
|---|---|---|---|---|
| a wild bar comes into the film, 390 px | 10 of 28 | 3 | 0 of 60 | 2 |
| the same, 1440 px | 3 of 28 | 2.5 | 0 of 60 | 2 |
| the same, 390 px, two cores for four browsers | not measured | | 0 of 20 | 2 |
| the same, 1440 px, two cores for four browsers | not measured | | 0 of 20 | 2 |
| a film with a wild bar plays at once, 390 px | 0 of 8 | 2 | 0 of 60 | 2 |
| the same, 1440 px | not measured | | 0 of 60 | 2 |

@@MOMENTS@@

# The first second of a film: how many flashes a person sees
The limit is two flashes in a second (`src/engine/calm.ts`). It is the same as before; this page says where it was measured, and what was found. VD-35, 28 December 2026.

## What was wrong
A film with no recorded bar has nothing between itself and the screen, so nothing looked at its light. When a wild bar came into it while it ran, the limit began at zero. It took one turn of the light for all that it had not seen. Often there had been more:

- **On a page that was just opened** the worker needs about a second for its first picture. If the bar comes in that second, the first picture of the film *without* it is still on its way. It is shown, and then the wild ones come: from the empty place to that picture is one turn, and from it to the next one is another. The limit knew of one. The light turned five times in 0.7 s.
- **Later** it is the same, only more seldom: what the film itself turned in its last second was not known (1 of 20 on the version before, 2 s after the start).

The guess in the task was that the worker counts a turn when it makes a picture and the page shows it later. It was tested and is not the cause: the worker counted its four turns at the right time, and the fifth one was never told to it.

## What it does now
The worker keeps the last 1.1 s of a film that nothing holds, as small pictures, and reads none of them. When a hold begins it reads them once and counts what was there (`Calm.saw`, `Calm.begin`). While the worker has not yet answered, the page goes on telling it what stands on the screen, also after Stop and Play. A calm bar looks as before.

## How it was measured
A new browser for each page, four side by side on a machine with four cores and no graphics chip, and the bar WILD of `tests/page/kept.mjs`. Every picture that stands on the stage (or in Play, while that is open) is looked at, from the first one on. The time before the change goes from 60 to 1660 ms, so it falls before, into and after the first picture of the worker, and the bar begins at another place each time. The test `fresh` in `tests/page/kept.mjs` does the same.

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

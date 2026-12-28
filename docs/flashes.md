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

A calm bar looks as before. A wild one begins as before, and in its first second more of its pictures come only in part, because the limit needs it:

![A page just opened, a wild bar, before and now](fresh-bar.png)

## How it was measured
A new browser for each page, four side by side on a machine with four cores and no graphics chip, and the bar WILD of `tests/page/kept.mjs`. Every picture that stands on the stage (or in Play, while that is open) is looked at, from the first one on, by two meters: the one of the tests, which takes 60 x 60 points, and one that takes 360 x 360. They agreed on every page that was over. The pages of "before" were looked at with the first one, most of them. The time before the change goes from 60 to 1660 ms, so it falls before, into and after the first picture of the worker, and the bar begins at another place each time. The test `fresh` in `tests/page/kept.mjs` does the same.

### The fault
"Over" is the number of pages with more than two flashes in a second. "Now" is the version of this change. A wild bar comes into a film that runs, or a film with a wild bar plays at once.

| | before: over | the most | now: over | the most |
|---|---|---|---|---|
| Brutalist, 390 px, the bar comes into the film | 10 of 28 | 3 | 0 of 60 | 2 |
| Brutalist, 1440 px, the same | 3 of 28 | 2.5 | 0 of 60 | 2 |
| Brutalist, 390 px, the same, two cores for the four browsers | not measured | | 0 of 60 | 2 |
| Brutalist, 1440 px, the same, two cores for the four browsers | not measured | | 0 of 60 | 2 |
| Brutalist, 390 px, the film plays at once | 0 of 8 | 2 | 0 of 60 | 2 |
| Brutalist, 1440 px, the same | not measured | | 0 of 60 | 2 |
| Swiss, 390 px, the bar comes into the film | 13 of 20 | 3 | 0 of 20 | 2 |
| Liquid, 390 px, the same | 0 of 20 | 2 | 0 of 20 | 2 |
| Phosphor, 390 px, the same | 0 of 20 | 0.5 | 0 of 20 | 0.5 |

A wild bar that only plays on was watched for 55 s in each of eight pages with the version before, and in eight with a version on the way to this one: never over 2.

### Every other moment where a film starts, stops or changes
390 px. Each field: how many pages were over 2, and the most flashes in a second. Where there is a second pair, the moment was measured again with 60 pages, because it was over 2 in a few of a hundred on the way to this version. Unless the row says something else the film has a wild bar, and the moment comes 60 to 1660 ms after its start.

| The moment | Brutalist, before | Brutalist, now | Swiss, now |
|---|---|---|---|
| a film with a wild bar plays at once | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| Stop, and Play at once | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| another film with a wild bar comes in its place | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| a film with no bar comes over it while it plays | 0 of 8, 1 | 0 of 8, 1 | 0 of 8, 1.5 |
| the bar goes away, the film stays | 0 of 8, 1 | 0 of 8, 1 | 0 of 8, 1 |
| the bar goes away, and is back after 0.4 s | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| the page Play opens | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| the page Play opens, and closes after 0.3 s | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| Stop, and the page Play opens | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| the page Play opens over a film with no bar | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 1.5 |
| no bar: Next, and 0.3 s later the wild bar | 6 of 8, 3 | 0 of 8, 2 | 0 of 8, 2 |
| no bar: Stop, the wild bar, Play, at once | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| no bar: Stop, a film with a wild bar, Play, 0.1 s between them | 0 of 8, 2 | 0 of 8, 2; 0 of 60, 2 | 0 of 8, 2 |
| a film with a wild bar stands, then Play | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| another format: the stage has another shape | 0 of 8, 2 | 0 of 8, 2; 0 of 60, 2 | 0 of 8, 2 |
| another theme | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| no bar: another theme, and 0.2 s later the wild bar | 3 of 8, 3 | 0 of 8, 2 | 0 of 8, 2 |
| the page is hidden, and is back after 0.3 s | 1 of 8, 2.5 | 0 of 8, 2; 0 of 60, 2 | 0 of 8, 2 |
| Keep, and the kept film is opened | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| no bar: Undo | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 1.5 |
| the sheet of the export opens, and closes after 0.3 s | 1 of 8, 2.5 | 0 of 8, 2; 0 of 60, 2 | 0 of 8, 2 |
| an export begins, and ends after 0.2 s | 0 of 8, 2 | 0 of 8, 2 | 0 of 8, 2 |
| 2 s later: the page Play opens over a film with no bar | 0 of 8, 1.5 | 0 of 8, 1.5 | not measured |
| 2 s later, no bar: Stop, the wild bar, Play | 0 of 8, 2 | 0 of 8, 2; 0 of 60, 2 | not measured |
| 2 s later: the bar goes away and comes back | 0 of 8, 2 | 0 of 8, 2 | not measured |
| 2 s later, no bar: the wild bar comes | 1 of 20, 2.5 | 0 of 8, 2 | not measured |
| no worker, the page draws: the wild bar comes into the film | 0 of 8, 2 | 0 of 8, 2 | not measured |
| no worker, the page draws: a film with a wild bar plays | 0 of 8, 2 | 0 of 8, 2 | not measured |

Eight pages show a fault that comes in one of three, and not one that comes in one of fifty. The four causes above were found because a single page was over and was followed up.

Not measured: a real phone, Safari, Firefox, and the page on the TV (`backlog/34`). Found by reading and not measured: `backlog/37`.

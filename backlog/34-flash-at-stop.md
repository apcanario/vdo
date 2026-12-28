---
id: 34-flash-at-stop
type: code
size: S
state: ready
blocked_by: []
touches: src/mirrors/vdo/host.ts, tests/page/kept.mjs
needs_pedro:
place: C-cloud
model:
done_when: at most two flashes in a second when a film with a wild recorded bar is stopped in Watch, and when it is stopped and played again at once; a page test for each, with the limit as it is
claim:
---

# Stop in Watch with a wild bar: more flashes than the limit
Found and measured with VD-34; older. The limit is two flashes in a second. With the bar WILD of `tests/page/kept.mjs`, six times each, 1.2 s before and 2.2 s after:

1. **Stop.** Swiss up to 2.5, Brutalist 2.5. By the code: the film that stands is drawn with no limit, so where the light was held back the whole picture comes at once.
2. **Stop, and Play again after 60 ms.** Swiss up to 4, Brutalist 3. By the code: `Host.begin` starts a new hold, which forgets the turns of the last second.

Ways: the held picture stands after Stop, until a value changes, as with an export; and `begin` goes on with the hold when the last one is younger than 1.1 s.

By the code, and not measured: the page on the TV (`src/play/screen.ts`) is black until its film begins, and the limit there does not know of that black. `Calm.black` is there for it.

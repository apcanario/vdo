---
id: 12-privacy-link
type: code
size: S
state: done
blocked_by: []
touches: src/shell/shell.ts, src/words.ts, src/app.css
needs_pedro:
place: C-cloud
model:
done_when: the settings have one link to the published privacy page, by keyboard too, with a test, and it is nowhere on the picture
claim:
---

# PL-8: a link to the privacy page in the app
Google Play asks every app for it. Done: the last line of the settings, `Privacy policy`. It opens the published page in a window of its own. The test in `tests/page.spec.mjs` looks for a link on the picture, on the whole screen, in Play and on the second screen, and finds none. An exported film is drawn from the film alone, so no part of the page is in it.

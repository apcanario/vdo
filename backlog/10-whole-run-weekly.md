---
id: 10-whole-run-weekly
type: code
size: S
state: ready
blocked_by: []
touches: .github/workflows/
needs_pedro:
place: C-cloud
model:
done_when: GitHub runs all page tests once a week, and says when one is red
claim:
---

# The whole run once a week on GitHub
A pull request runs the short set there; the whole run is only as sure as the person who starts it (`docs/vdo.md`, "Which tests run where"). Once a week it could run by itself: about 55 machine minutes each time. It needs a new workflow, which is a guarded file: the owner has to say yes first. The repo is public now. The yes is still open. This item also takes the place of the nightly run (`backlog/02-nightly.md`). The lines and the numbers: `docs/plans/split.md`. The speed tests stay out of it.

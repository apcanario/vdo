---
id: 23-still-film-in-the-page
type: code
size: S
state: ready
blocked_by: []
touches: src/mirrors/vdo/host.ts, src/engine/stream.ts
needs_pedro:
place: C-cloud
model:
done_when: a start with a film that stands does not keep the page from answering while the shader is made, and the picture is the same as before
claim:
---

# A film that stands is drawn by the page, which does not answer until the shader is there
Found with VD-27 (`backlog/21-late-frame.md`). A film that plays is drawn in a worker. One that stands, as at a start with less motion, is drawn by the page itself, on the thread of the finger. With no graphics chip the shader of Phosphor with three effects took 5 s on one full core, and 7.9 to 12.4 s on half a core; in that time the page does not answer. Not measured on a real phone.
A way: let the worker draw the first picture of a standing film too. That is a change of the app and not only of a test, so it is not in VD-27.

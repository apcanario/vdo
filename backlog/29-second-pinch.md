---
id: 29-second-pinch
type: code
size: S
state: doing
blocked_by: []
touches: src/play/hand.ts, src/play/play.test.ts
needs_pedro:
place: C-cloud
model:
done_when: with Hold on, two fingers that come down again on a picture that is nearer change nothing until they move; a test holds it
claim: grok/29-second-pinch 2027-01-01T20:35:37Z
---

# With Hold on, a second pinch begins with a small step back
Found by reading, in the review of DT-7; older than it, and not seen on a screen. `Fingers.move` in `src/play/hand.ts` puts the zoom that was kept through `soft` a second time, so about 1.87 becomes about 1.73 as soon as two fingers move again. The wheel of a mouse has it too.

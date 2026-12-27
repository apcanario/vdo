---
id: 20-kept-moment
type: code
size: S
state: done
blocked_by: []
touches: src/mirrors/vdo/host.ts, src/mirrors/vdo/types.ts, src/engine/past.ts, tests/page/vdo.mjs
needs_pedro: a look at docs/kept-opened.png before the merge (a kept film that is opened while another one plays)
place: C-cloud
model:
done_when: a kept film that is opened while a film plays stands at its moment at once; what Keep stores of a film of Phosphor in its first seconds has each piece once; both had a test that was red before; every picture and film is the same as before
claim:
---

# VD-29: a kept film opens at its moment, also while another one plays
**The moment.** A state with a new `from` was a wish to the walk: the film that played went through a door, to the start of the scene of the kept one. Now it is a new beginning, as with another theme: the film stands at the kept moment at once, and the last picture of the old one goes out over it in 0.7 s (`docs/kept-opened.png`). `host.again()` begins again at the moment of the state, or with its scene when it has none; a film that stands goes on standing.
What is new is asked by value. After a new start each step of Undo is read by itself, so the same moment is then two objects: that is no new beginning. A state with no moment (`from: null`) walks to its scene as before, so Undo of a kept film that was opened goes back through a door.
**What Keep stores.** `before` makes a new piece for each mark before the beginning, and `behind` joined only the same object. Now neighbours that are equal are one piece. Letters of `behind` in Phosphor, before and after: 14650 and 1695 at 0 s, 9933 and 1718 at 1 s, 5169 and 1694 at 2 s; from 5 s on the same, 1563. What was kept in the long form is joined when it is read, so Keep still knows it as kept already; its marks and its picture are the same.
Compared with the base in Chromium, for the four themes: each scene at two moments and each door, nine moments of three seeds up to 123 s, films that the base has kept at 0.5, 1.7 and 40.3 s (on the page and as the small picture), and a film of 8 s from 1.7 s with 2 pictures a second, open and closed. Every picture is the same to the last bit. The bytes of an MP4 differ between two runs of the base too, so the pictures that go into it were compared.

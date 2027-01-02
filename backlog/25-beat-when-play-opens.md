---
id: 25-beat-when-play-opens
type: code
size: S
state: done
blocked_by: []
touches: src/mirrors/vdo/sound.ts, src/play/page.ts
needs_pedro:
place: C-cloud
model:
done_when: with the sound Beat on, the next beat sounds within one beat after Play opens and after Watch comes back
claim:
closed: 2027-01-02
---

# The beat is silent for a while when Play opens
Found with VD-9.3, and in the version before it too. `Sounds.next` is the number of the next beat that sounds. Watch counts its beats from the start of the film, Play begins at 0. So when Play opens over a film that has run for 15 beats, the next beat that sounds is the 15th of Play: measured, `next` 15 at beat 2.3. The way back to Watch has the same fault the other way round. `tick` puts `next` right only when it lies behind. A way: also when it lies more than two beats ahead.

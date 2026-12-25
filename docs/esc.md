# esc in the suite

A place to listen to: a handpan that plays by itself or under a finger, six sounds round it, a ring that goes with the breath, and six scenes in colour.
The engine is `apps/esc/`, pinned in `apps/lock.json`. `doors/esc.ts` names what is used of it. All words are drafts.

## What comes from the real app, and what does not

| Taken as it is | Written here, for the wrapper |
|---|---|
| the melody (`gen.js`), the moods, the scales, the voice of the pan, its room (`pan.js`) | when a step of the breath is due: `src/mirrors/esc/score.ts`, after the page of the real app |
| the six sounds (`ambient.js`), the clock of the breath, the time a session has | start, stop, sleep, timer, sessions: `src/mirrors/esc/sound.ts` |
| the six scenes, the soft lights under them, the palettes | the ground, the pan, the bands and the ring: `src/mirrors/esc/picture.ts` |
| the recordings, the vibrations | when a recording is loaded, and the way over into it: `src/mirrors/esc/layers.ts` |

Not taken: the page of the real app and its drawing on the screen, its service worker, its storage. `load` and `save` of its `store.js` are not called: they write under the name of the real app.

**The same notes.** `tests/real/esc-record.mjs` opens the real app's own page at the pinned commit, presses its buttons and writes sums of what it plays into `tests/real/esc-notes.json`: when each voice begins, its pitch and its loudness, for eleven settings of 75 seconds. The test in `tests/page/esc.mjs` hears the suite with the same ear and wants the same sums. After a new take of esc: a new clone, and `node tests/real/esc-record.mjs <clone>`.

## The recordings

Rain, leaves, birds, river and waves are recordings of 0.7 to 2 MB each, 8 MB together. Brown noise is always made.
- In the real build they are files beside the page. One is loaded when its sound is on and Play was pressed, never before, and it is not in the list of the offline shell (`tools/later.mjs`).
- Until a recording is there, and with no network, the engine makes the sound itself. When the recording comes, one glides into the other in 4 seconds.
- **`dist/suite.html`, the one file, has none of the five recordings.** There rain, leaves, birds, river and waves are the made sounds of the engine. They are simpler: the birds are a few whistles, the river and the rain are shaped noise. All else is the same: melody, pan, ring, scenes, every control.
- An open recording takes 25 to 45 MB of memory. When a person leaves esc, the audio is closed and all of it is free.

## How it behaves

- Sound starts only with a touch or a key. It stops with a short fade when another app comes to the front or the page goes to the back, and it does not start again by itself.
- Mood, volume, sounds, tone and room glide. A new mood is heard in the next note; its own melody begins with the next breath, at most 10 seconds later. A new breath begins when the strip rests.
- The scene moves while something sounds, at most 30 times a second, with half the px of the screen. Silent, it stands still, in full colour. The four lights of the ground wander, swell with the breath and flare at the notes; in the real app they stand still. With less motion they do not wander.
- Full: the scene alone on the whole screen, in Breathe with the ring. A tap ends it. With Auto-hide on (it starts off; the real app starts with it on) the pan and the strip go again 5 seconds after the last touch, but not in Advanced; the button says Close while that is so, and ends it. In Pad, Full is the pan itself, large and played.
- In Breathe a tap on the ring ends the session, and the music goes on; another tap begins it again. The breath Night has ten minutes: in the last one the sound fades, then it stops.
- Volume is the level of the sounds round the pan, as Background in the real app, with the curve of its engine: the low third is very soft.
- With a timer the picture says when it stops. In the view Pad the melody is silent, and the pan asks for a tap until the first one.
- Keys: 1 is the low note, 2 to 9 are the fields from low to high.
- The palette Night is nearly black in the real app. Here it keeps its hues and gets more light, so that the scene is seen as a colour.

## The words that are new

| Word | For | Why |
|---|---|---|
| Small, Double, Even, Night | the four breaths | the real app names them by a need of the person; the suite says how the breath is |
| Stop, or again | the act of the ring in Advanced | for keys and a screen reader |
| Tap, Stops in 9 min | on the picture | the first touch in Pad; the timer |
| Open the ring | the same act, in another view | it goes to Breathe |
| Start, Again | in the ring | before a session, and after it |
| Pad | the view in which a finger plays | the real app says Play, which is the button here; rdr has a Pad too |
| Full | the scene alone | the real app says See; the suite has one word for a picture on the whole screen |
| As the mood | Colour and Scene | the first step of both; "Mood" on the strip |

## For another app

`gives.sound` makes a WAV file: one minute of the present settings, the same notes and voices, with the made sounds, worked out faster than it plays. No app takes it yet, so no button shows it. In that file the made birds are missing: the engine sends them by a timer.

## Not seen
No real phone, no Safari, no Firefox, and nobody has heard it: the tests count notes and look for cuts. What a phone does when a call comes is written after the real app and not tried.
`node tests/real/esc-soak.mjs` plays ten minutes with a hand on it and prints the memory.

# rdr in the suite

Rings that play, a pad and Bloom, on the engine of the real app (`apps/rdr/`, commit in `apps/lock.json`). No file of the engine is changed, and `main.js`, `screen.js` and `plate.js` of the real app never run here.

## Where what stands
| File | What |
|---|---|
| `doors/rdr.ts`, `.d.ts` | what the suite uses of the engine, and `open`, which puts one node (`out`) between the engine and the speaker |
| `src/mirrors/rdr.ts` | the mirror: strip, sections, Shuffle, what a finger does on the picture |
| `src/mirrors/rdr/state.ts` | the settings, by the names and in the measure of the engine; own progressions |
| `src/mirrors/rdr/controls.ts` | all controls, and how a number of the engine becomes one that a person reads |
| `src/mirrors/rdr/sound.ts` | settings into the engine, on and off, fade, sleep, the fingers |
| `src/mirrors/rdr/draw.ts` | the three pictures, flat; the held voices at the foot |

## The sound
- It starts with Play, or with the first finger on the pad. The context is opened there and nowhere before. A phone that opens sound only when the finger lifts plays the first note at that moment.
- Another app, or a page that goes to the back: it fades in about a tenth of a second and stops. After Stop the notes ring out as in the real app, then the context sleeps.
- A change of key, scale, chords or view glides, by the rule of the real app (`change` in its `clock.js`).

## Another app can listen
`sound.listen((ctx, out) => { ... })`. It calls back at once when the sound is there, else when it comes. `out` is an `AudioNode` with all sound of rdr: connect a recorder, an analyser or a `MediaStreamAudioDestinationNode` to it, and take away only your own connection. The function gives back what ends the wait. `beat()` says the tempo: a lap is the bar.

## Other than in the real app, on purpose
- Speed is laps a minute (1.5 to 30); the real app has seconds. A loop that is a whole number of seconds there can be between two steps here.
- Grid has each number from 0 to 16; the real app has 0, 4, 8, 12, 16. Probability starts at 0, there at 10.
- Dice is Shuffle here, the word of the suite for it. On the pad it throws the scale and the chords, and in Bloom the progression: the rings are silent there, so new dots alone are not heard.
- Bloom starts with stages of 2 laps and a glide of 0.75, there 4 and 2: it opens in about 10 seconds and not in 25.
- In Bloom a line sounds while a finger holds it, and a finger that slides goes over the lines. A second tap on the same place picks nothing.
- Undo, Keep and Kept are there, as in each app of the suite. An own progression can be deleted.
- The faint clouds, the lattice and the sweep are gone: the look is flat.

## Tests
- `src/mirrors/rdr.test.ts`: each setting has a control, storage, own progressions.
- `tests/page/rdr.mjs`: beside the real page with the same settings, the same notes at the same times; the sound recorded while a hand moves the strip; touch, keys, less motion, four sizes.
- `node tests/long.mjs 10`: ten minutes with changes, and the memory. By hand; it is in no check.

## Known, and left
- In Bloom, Space and the upper half of Tone change little: the engine filters the held voices at 900 Hz before them. They stand there by the table of SPEC.md.
- The pad on the strip of a tablet takes one finger: a surface of the contract has no number for a finger. The picture takes four.
- A stage that is picked in Simple is only marked; Advanced changes it.

## Not seen
A real phone or tablet, Safari, Firefox, a real thumb, a loudspeaker. All was measured in Chromium on a desktop.

## New words, all drafts
`docs/words.md` has the words of the controls. The words that are drawn on the picture stand in `SAY` in `draw.ts`: "Play here", "Up is higher, right is brighter". New for the reader of a screen: `words` in `controls.ts`.

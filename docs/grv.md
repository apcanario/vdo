# grv in the suite

The groovebox, on its real engine: `apps/grv/`, commit `43d4649` of `apcanario/groovebox`, 448 files, taken with `node tools/apps.mjs take grv`.

## What is taken, and what is not
- Taken: `src/engine` (sound, sequencer, Drop, Morph), `src/music`, `src/data`, `src/styles`, `src/engines`. Not its page, not its storage, not its tests.
- **No MP3.** The real app makes MP3 files with `@breezystack/lamejs`, which is under the LGPL. The suite does not carry it. A take is a WAV file: 10 MB for a minute at 44.1 kHz.
- The engine names that encoder in a worker, and the build asks for the name. `doors/no-mp3/` gives it a stand-in that does nothing, and `src/mirrors/grv/take.ts` stands in the place of the worker. The build writes a small file `mp3.worker-….js` that nothing ever loads; it is not in `dist/suite.html`.
- `tone` 15.1.22 (MIT), the version of the real app. The licences: `public/licences/grv-sound.txt`.

## How it works
| File | What |
|---|---|
| `doors/grv.ts` | what the suite uses of the engine |
| `src/mirrors/grv.ts` | the mirror: strip, sections, buttons |
| `src/mirrors/grv/groove.ts` | the engine behind the state |
| `src/mirrors/grv/controls.ts` | every control: its word, its rows of SPEC.md, its one call |
| `src/mirrors/grv/draw.ts` | the three views and the finger on them |
| `src/mirrors/grv/take.ts` | the WAV file |

- **The state is the song document of grv**, as its own validator accepts it.
- **A control has no rule of its own.** `groove.edit` makes the call of the engine on a silent copy and takes the song that comes out. The same call then goes to the engine that sounds. So a lane, a section, a progression, a colour and a vibe wait for the next bar, and a value moves at once with the ramp of the engine, as in the real app.
- **Undo and Kept** have no call of their own. `groove.lead` goes there value by value, so the music goes on; what cannot be reached so lands as a whole on the next bar.
- **Morph** moves values by itself. The controls and the view show what sounds; the state, undo and Keep hold what the person made. After Stop the engine is where the state is. The real app keeps what Morph did.
- **Vibe on the strip:** each vibe is drawn from one number that the jam has, so a finger that comes back finds the jam that it left. That number, 1 to 99, stands on the strip as Jam: each is another jam in the same vibe. Shuffle (Dice in the real app) and New jam draw a new number.

## The sound
- It starts only from a touch or a key. Stop lets the tail ring, as the real app does.
- Another app, or a page that is hidden: 40 ms to silence, then the engine stops, then the audio sleeps. Nothing starts again by itself.
- Record stands in Export: at once while it plays, else from Play on. While it runs, the Export button has the point and says Stop. Stop of the music ends it too, with its tail.
- The screen stays on while it plays, as in the real app. Else the phone would go dark, and the sound would stop with the page.
- The numbers of the strip rise when things get more or faster. LFO rate and FM ratio have places: 1 is the slowest. Drift time is a time, so more is longer.

## For another mirror (the video app)
```ts
import { groove } from './grv/groove.ts';
groove.context();            // its audio context, or null before the first Play
const stop = groove.listen(node);   // all that is heard goes into `node` too, a node of that context; stop() ends it
groove.now();                // { playing, bpm, section, bar, at, notes, on }: the bar as notes for each part, `at` in sixteenths
```
`gives.sound` gives the last take as a WAV file. For an app of the suite there is `sound.listen` and `sound.beat` of the contract: the sound crosses as a stream into a context of the browser, because the library of the engine wraps its own.

## Not as in the table of SPEC.md, or not in it
- Eight sections, as the table says. The test allowed seven; now it allows eight, and at 360 px each has 44 px.
- The table has no row for these controls of the real app, and they are here: the sound of a layer (17 of them), and attack, release, bright, motion and swoop of a pad. `Change section` belongs to Edit without playing.
- Punch pads: a square to hold, and buttons for one beat, so they can be played with keys.
- Songs of the real app are Kept here. To take over the chords of another vibe (a small button in Chords of the real app) is not in the table and not here.
- Audio: a change makes the engine new and stops the sound. The real app loads its page again.

## Proof
- `src/mirrors/grv/grv.test.ts`: 26 settings through the mirror and through the calls that the real page makes, for two vibes: the same document, and the same notes and values over eight bars. All 25 vibes: the same notes.
- `tests/page/grv.mjs`: played with touches, with an ear at the loudspeaker (`tests/page/ear.mjs`).
- By hand, 25 December: the real app, built from its commit, beside the suite, four songs, nine seconds each. All values of the sound were the same, the loudness within 0.05 dB. The course of the level agreed 0.99 and more for three; for the fourth (Pump at its end) 0.82, with the same loudness.

- Ten minutes of play with a hand on it now and then: the memory of the page stayed between 13 and 15 MB. The memory of the audio part of the browser was not measured.

## What a fresh reviewer found by touch
Partly fun: "Play sounds at once, lane taps land on the next bar, and the Vibe swipe is a real toy", but the best moments were hardly shown.
Repaired: a second finger on a lane froze the strip until a new start; the lanes did not show what the Drop silences, nor the drop itself; the Drop button did not say Cancel or End; a section or vibe that waits was not named; Harmony did not say who follows or why it is silent; Tone did not say what its upper end does; reasons for buttons that are off.
These repairs were tested and looked at, not reviewed a second time.

Open:
1. Simple has no Morph and no way to a part's level; the real app has them there. The table of SPEC.md says so. Dice is there as Jam, a number on the strip.
2. Advanced at 360 x 640 shows three or four rows of a panel; the groups stand in one row.
3. The vibes are not equally loud: Drone is about 9 dB over Deep house. It is the engine's; four songs measured beside the real app were as loud there.
4. A new wave or sound of a layer takes 30 to 110 ms on a desktop while it plays: the engine builds its voices in the page. It is the same call as in the real app; it is not on the strip.
5. In Full the Close button covers a part of the chords. Kept jams and vibes have no overview in Simple.
6. A small copy of the picture on a tablet adds little beside the large one.
Not judged: how it sounds, a real phone, Safari, a real thumb.

## New words
All are drafts, in `docs/words.md` under grv.

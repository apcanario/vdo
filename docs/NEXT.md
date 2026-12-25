# Next

NEXT: the owner plays the suite on a phone and a tablet, and says what stays (the pull request of this branch). Then backlog/07, what the reviewer left open.
Where: the page of the pull request, or `dist/suite.html` on the phone; the repairs in a session on suite
Notes: written for a reader who knows nothing of what came before.

## What this is
A test beside six real apps, never in their place: one wrapper with one look, and inside it mirrors of the apps on their real engines. Nothing goes from here into the repos of the apps.

## Start here
```
npm ci
export VERIFY_CHROMIUM=<path of a Chromium>     # only where one is there already; else: npx playwright install chromium
npm run check                                   # types, unit tests, build, the page in a browser: about 5 minutes
npm run build                                   # dist/, and dist/suite.html: all of it in one file, to hand to a person
```
Read `docs/start/strip/SPEC.md` (sections 1 to 7 the strip and the look, 9 the mirrors, 10 every control), then `docs/CONTRACT.md`. The example of a mirror is `src/mirrors/rstr.ts`.

## What works
- Five apps in one wrapper: rstr, fnt, esc, rdr, grv, each on its real engine with all its controls (`docs/<app>.md`; rstr is the example in `docs/CONTRACT.md`).
- Video, the first version (`docs/video.md`): a poster of rstr as parts, eight ways to move, the live sound of rdr, grv or esc, an MP4 with its sound.
- The wrapper has no word about any app: Simple with one strip, Advanced with sections and panels, the change of app, Undo, Keep, Full, Export, dark and light, the tablet on its side with the strip at the right or the left.
- One app, not five: an app stands where it was left; one sounds at a time; the same words for the same thing; more stands to the right. `tests/page/suite.mjs` asks this of every app that is in the list, a new one too.
- The strip moves in the frame of the finger while the engines work: on the bench (a worker) for rstr and fnt, in the page for the three that sound. Tests measure it.
- The same as the real apps at their commits: posters and font files byte for byte, the notes of rdr, esc and grv.
- A font made in fnt goes into rstr, stays there through Shuffle, and follows when the letters change in fnt.
- `dist/suite.html`: all of it in one file that asks no host. It has no recordings of esc and no second font pack of rstr.

## What does not work, or was not seen
- Video: finishes of a poster are not in the film; a hit of the sound adds to a move and does not start one; no phone, no Safari, no AAC was seen; see "Known" and "Open" in `docs/video.md`. Next for it: a real phone with an export, then the finishes as one layer over the film.
- No real phone, no Safari, no Firefox, no real thumb, and nobody has listened: the tests count notes and look for clicks and gaps. All was seen in Chromium on a desktop, with real touch events.
- The vibes of grv are not equally loud: 11 dB between Drone and Acid house over nine seconds each. It is the engine's, so it is for the repo of grv.
- The Japanese fonts of rstr (21 MB) are not in the suite: the phone draws those letters, and a line says so.
- In a closed frame a page may not save a file. The one-file build then shows the picture to hold.
- The recordings of esc are not in the offline shell: with no network the engine makes those sounds.
- Memory: ten minutes round all five apps (94 rounds, `node tests/round.mjs`): the heap stays at 20 to 23 MB; the whole process climbs from 750 to 1000 MB in five minutes and stays between 1000 and 1070 after that. That is a desktop with pictures at twice the size. A phone with little memory was not tried.
- `backlog/02-nightly.md` is open.

## What the reviewers found by touch, and is open
A fresh reviewer used all five by touch. Repaired after it: quick taps that were lost, Close over the picture, Full in esc that went away again, a tiny copy of the picture on a phone on its side, the same reason written seven times, a sound that stopped without a word, a pad in rdr without colour. These repairs have tests; nobody reviewed them a second time.
Where it still feels like five apps, and what else is open: `backlog/07-one-app.md`.

## Tried and dropped
- A coloured strip: coloured things on it did not stand out.
- Pictures of the posters on the strip, a needle, a large value beside the name: too much noise. The strip has figures and words, and the poster itself moves.
- Rounded corners, shadows, a light start on a light device.
- The engines as git dependencies: they stand in `apps/` with a lock and a check, so a change by hand is found, and the build needs no network but for its tools.
- `.gitleaksignore` holds two false alarms: sums of public files in the first shape of the lock.

## Traps
- In a worker never name a font before it is loaded, not even to measure: it draws with the stand-in from then on. `form` in `src/mirrors/rstr/bench.ts` shows the way, and a test draws after each of fourteen shuffles beside the real app.
- An engine that needs a thing of the browser at its start gets it at the door: Tone, under grv, opened an audio context when the page was loaded (`doors/still.ts`).
- A picture from the bench is an ImageBitmap: `spend` it in `src/shell/run.ts` when nobody needs it, else the process grows by hundreds of MB.
- An app that sounds lives in the page and outlives its picture: `leave` must stop and close all. The frames of a picture stop by themselves when it is not on the page.
- A file of `apps/` that the page loads by its address: name it in `doors/<app>.ts` inside a function, as esc does with its recordings. At the top of a file such an address breaks the one-file build.
- Every file of `src/` is loaded in the worker too. A `document` or `window` at the top of a file kills the worker, and the page does all the work itself without a word. Two tests look at it (`bench.at`).
- One bundle: the worker runs the same file as the page. A dynamic import of an engine breaks the build; name that module in `doors/<app>.ts`.
- A change of an engine that writes to a database goes through a door (`src/mirrors/rstr/doors.ts`), else it would write into the real app on the same address. rdr's `main.js` must never run here.
- `docs/words.md` is made by a tool: after a merge of two mirrors run `node tools/words.mjs`, do not join it by hand.
- `src/contract.ts` does not change without a yes of the person who conducts the run.
- All words are drafts (`docs/words.md`), and so is the name.

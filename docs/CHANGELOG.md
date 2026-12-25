# Changelog

The format is [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Video, the first version: a poster of rstr moves in eight ways with the live sound of rdr, grv or esc, and a loop of it goes out as an MP4 with its sound.
- The contract: an app can be listened to while another one is in front (`listen`, `beat`, `hears`, `meet`), and a poster can go to another app as its parts.
- An export says how many seconds it still takes.
- The repo from the project template, and the start: the strip as code, its specification and the source of the trial page.
- The engines of rstr, rdr and fnt in `apps/`, each pinned to a commit, with one command that takes a newer one and a check that nobody edited the copy.
- The contract of a mirror (`src/contract.ts`, `docs/CONTRACT.md`) and a test that reads the table of SPEC.md and names each control that is missing.
- The wrapper: the strip and its words, Simple and Advanced, the change of app on the strip, undo, Keep, export, dark and light, the tablet on its side.
- The bench: engines draw in a worker, so the strip moves in the frame of the finger while they work.
- rstr as the first mirror, with all its controls. Doors for the other apps.
- `dist/suite.html`: the whole suite in one file that asks no host for anything.
- The way of a font from fnt into rstr: rstr takes the file of the engine of fnt, goes to Type and draws with it.
- rdr as the second mirror: Rings, Pad and Bloom with sound, all controls of the table, and a way for another app to read its sound.
- The wrapper stops the sound when the page is left; the keys play a picture; Full is live for an app that draws in the page; a second finger can press a button.
- A toy app in the tests: the wrapper is tried for sound, views, a picture that is played, and the second picture under the thumb.
- fnt as a mirror: a letter, a word or a page, all sliders and decorative letters, Shuffle, eight colours of the sheet, and the same font file as the real app.
- A font that went from fnt into rstr follows: when the letters change in fnt, the poster has the new ones when the person comes back.
- esc as a mirror: the handpan, six moods, six sounds, the ring and six scenes on its real engine, with all its controls (`docs/esc.md`). It plays the notes of the real app of the same commit.
- The recordings of esc are files beside the build, loaded when their sound is on. The one-file build has the made sounds in their place.
- In the contract, both optional: `Work.full`, a picture alone on the screen, and the hand for `Sound.play`.
- Full shows a picture that lives, and it is played there.
- grv as a mirror, with its real engine and its sound: eight options on the strip, the groove in motion in three views that are played with a finger, every control in Advanced, takes as WAV files. No MP3: its encoder has another licence.
- In the contract: `busy` on the export, for a recording that the Export button shows and stops, and `when`, a tab that is there only in one mode.
- For every app that sounds: the Play button follows a stop by itself, a kept thing has a picture, and Full goes on moving.
- All five apps in one: each stands where it was left, one sounds at a time, and one storage has names of the suite alone. `tests/page/suite.mjs` asks it of every app, `node tests/round.mjs` goes round all of them for ten minutes.
- Jam in grv: Shuffle as a number on the strip, 1 to 99 for each vibe.
- Undo and Keep in esc.

### Changed
- "Open in rstr" is "Use in rstr".
- One word for one thing: Shuffle in rdr and grv (was Dice), Full in esc (was See), the view Pad in esc (was Play).
- Advanced on a phone gives the work more room: the groups and Close share one row, and the panel has at most 48 % of the height.
- Advanced on a tablet has no empty column: a panel is always open, and the groups of a section stand under each other.
- In every list and slider more stands to the right.
- The look, after a person played with the trial: a flat scale with large white figures or short words and one small coloured point over the chosen one, in the place of the needle, the pictures and the separate value. Every corner is square. It starts in dark grey on every device.
- On a phone the frame gives 54 px more height to the work.
- In the contract, `ahead` is in the place of `pic`: the strip has no pictures, the work beside the chosen value is made ahead.

### Fixed
- Quick taps on the strip were lost: five taps are five steps now.
- In Full, Close covered a part of a picture that is played. In esc one tap ends Full; Auto-hide is a choice.
- An app that stops because another one opens says so.
- Shuffle dropped a font that had just come from fnt. A font of the person stays until the person takes another type.
- A kept one that was changed did not open again by a tap on its own number.
- The sound of grv opened an audio context when the page was loaded, before any touch and also in the other apps.
- The pictures of the bench are given back at once, and the recordings of esc when the person leaves it.
- After a flick on the strip the next tap on any button was lost.
- Light mode: the signs of the apps and the strips in the menu take the new colours at once.
- The row of views follows when a control changes the view, and the line for own words closes with its view.
- After Shuffle a poster could be drawn and saved in the wrong typeface.
- Type keeps its place on the strip through a Shuffle. Undo brings back a deleted kept poster, and is there after a new start. Kept shows the poster at the point.
- Simple says how many files it saves, and has Bleed for Print.
- The strip goes to the left side at once. A phone on its side has the strip beside the work. The poster is sharper while the finger moves.

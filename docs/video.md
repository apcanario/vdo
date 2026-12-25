# Video in the suite: the first version

A poster of rstr moves, and the sound of rdr, grv or esc drives it. A loop of it goes out as a film. "Video" is only a working word: the app has no name.
It has no engine of its own: the poster is drawn by the engine of rstr, the sound comes from the app that plays. No file in `apps/` is changed.

## Where what stands
| File | What |
|---|---|
| `src/mirrors/rstr/parts.ts` | takes a poster apart, on the bench of rstr |
| `src/mirrors/video.ts` | the mirror: strip, sections, Shuffle, what a tap does |
| `src/mirrors/video/types.ts` | the state, the first film, how a stored one is read |
| `src/mirrors/video/ways.ts` | the eight ways to move: pure functions of the time in the loop |
| `src/mirrors/video/film.ts` | one frame |
| `src/mirrors/video/ear.ts` | what is heard: four bands, a beat, and the length in whole bars |
| `src/mirrors/video/host.ts` | which poster, which sound, where in the loop |
| `src/mirrors/video/out.ts`, `mp4.ts` | the export, and the writer of the file |

## The poster
- The engine draws the poster on a pen that writes down what it is told. So a circle is a circle, and each letter of the title is a part. A letter becomes a small picture, so the page needs no font.
- Its parts: planes, shapes, title, small text. A plate goes with the text on it, and a hairline with the small text that it parts.
- A shape that the design cuts (a photo-like window) moves behind its cut, and the cut stays.
- The poster that stands in rstr comes in each time the person opens Video. Undo brings the one before it back. "Follow rstr" off: the film keeps its poster. The design is in the state of the film, so Kept and a new start have it.

## The ways, from calm to wild
![One row for each way, on the first poster](video-ways.png)

| Way | What it does |
|---|---|
| Drift | layers slide past each other along one line of the poster |
| Swell | forms grow and shrink out from the heart; what stands at an edge grows in from it |
| Wave | one wave runs through letters and shapes |
| Stretch | the grid is soft: one column and one letter get wide, the others make room |
| Build | the poster is taken down and set again on the beat |
| Step | parts change places on a grid of twelve |
| Turn | forms turn by equal steps; one letter of a line goes round; a circle goes round a point beside it |
| Slice | the poster is cut into bands along its title, each line of it once through its middle; they slide and close |

Rules for a new one: at time 0 with no sound each part stands where the poster has it; the end is the beginning; small text stays readable; no form comes over a text and no title leaves the margin (`fit`, `free`); what is cut out of the poster goes with its cut (`unit`); a far way follows the slow ear (`slow`) and not each beat. `src/mirrors/video.test.ts` asks for the first two.

## In time with the music
- rdr says its lap, grv its tempo: the loop is whole bars and the moves begin on the beat. esc has no tempo: a beat is where the sound jumps up.
- Never more than two moves in a second, whatever Pace and tempo. Colours never change with the sound.
- While Video listens, the other app plays on. It stops when the person goes to a third app, takes another sound, or hides the page.

## The export
- The sound is recorded while it plays, for one loop and 0.4 s more; the rest fades under the beginning, so the loop closes. Then each picture is drawn for its own moment. So an export needs the length of the loop, and then the time to draw it.
- With WebCodecs: MP4, H.264 or else VP9, AAC or else Opus, 1080 wide in the format of the poster. Without it the browser films its own canvas while the loop plays once (`MediaRecorder`). Without both, the export says that this browser cannot.
- It can be stopped with the button that started it as Export.

## Measured (Chromium on a desktop, 25 December)
- Parts put together again beside the poster of rstr, 44 designs with no finish: the 24 of Swiss, Brutalist and Bauhaus differ in at most 0.4 % of the pixels, but one Swiss one (2.4 %). The photocopy style differs by a third: its copier layer is not in the film.
- Sound in the file: a kick stands within 0.4 ms of its place from the first to the last of 7.5 s. Pictures: 225, each in its place within a microsecond. Picture and sound are equally long.
- Flashes: 8 ways, 16 posters, once at the start settings and once with Amount, Pace and React at their ends. At most 2 in a second, for a quarter of the picture or of one quarter of it.
- The loop: the step from the last picture to the first is no larger than those inside the film, or by up to a third in quiet films, where the first beat falls.
- A frame while the sound plays and a finger moves the strip: 16.7 ms at 390 and at 1180; the drawing takes under 1 ms of the page.
- Ten minutes with new posters, ways and sounds: the memory of the page 14.8 to 16.1 MB, of its processes 660 to 720 MB.
- An export of 8 s takes 10 to 16 s: the loop is recorded in its own time first.

## Known, and left
- The finish of a poster (grain, grunge, VHS, glitch) and the copier layer of the photocopy style are not in the film: they are one layer over all parts.
- Where shapes of one graphic also cut each other (two inks that overlap), they are one part.
- The sound of grv crosses into a second audio context, about 20 ms late.
- The live sound of rdr and grv is never the same twice, so two exports differ as the music does. The same sound, seed and settings give the same film.
- With MediaRecorder the loop is as exact as that browser is.
- The one-file build in a closed frame shows the film to hold, as it does with a picture.

- The film is marked as full range of colour, as this Chromium encodes a canvas. Some players show that with another contrast.
- The big moves come from the tempo; a hit adds to them and does not start one.

## What a fresh reviewer found
The first look, at stills and by touch: nothing dead; Stretch and Build good, the others covered or cut the title. Repaired since: titles that left the page or their card, bars over text, cut shapes that lost a side, Build that left an empty page, letters that turned into their neighbours, slivers in Slice, lines that ran into each other in Wave, labels that parted from their values, the order from calm to wild, two buttons named Stop, and the first sound, which was the least lively one.
Open: Length says 8 s and the film can have 7.3 (whole bars; Advanced says it); at 360 x 640 a panel in Advanced shows one or two rows; Export over an open section shows two headers; on a tablet the list of ways runs from bottom to top, as every upright strip does.

## Not seen
A real phone or tablet, Safari, Firefox, AAC (the Chromium here has no encoder for it: the file had Opus), the way with MediaRecorder on a phone, Share with a film.

## New words, all drafts
Motion, Amount, Pace, React, Who reacts, Sound, Length; the eight ways; Order, Apart, Snap, Afterglow; Moves, Hears, How much; Take the one in rstr, Follow rstr; Frames, With sound. The whole list: `docs/words.md`, under video.

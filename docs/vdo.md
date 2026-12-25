# vdo: how it is made

Moving pictures that are generated. A film is a walk through scenes; each becomes the next one with no cut. The plan and the reasons: `docs/plan.md`.

## Where what stands
| File | What |
|---|---|
| `src/engine/types.ts` | what a theme gives, and what a picture is |
| `src/engine/walk.ts` | the walk: which scene, through which state, in which colours |
| `src/engine/film.ts` | the picture of a moment, and a film with an end or one that closes |
| `src/engine/glass.ts` | the pipe to the shader: one hidden WebGL 2 canvas for all pictures |
| `src/engine/chance.ts` | chance that is the same for the same seed |
| `src/themes/swiss/` | the theme: `scenes.ts`, `layer.ts` (how each cell stands at a moment), `shader.ts`, `colours.ts`, `presets.ts` |
| `src/mirrors/vdo.ts` | vdo in the wrapper: strip, sections, what a tap does |
| `src/mirrors/vdo/types.ts`, `controls.ts` | the state, and the controls |
| `src/mirrors/vdo/host.ts` | the film while it runs |
| `src/mirrors/vdo/sound.ts`, `beat.ts`, `ear.ts` | the sources, the small beat, what is heard |
| `src/mirrors/vdo/out.ts`, `mp4.ts` | the export, and the writer of the file |

## A scene
- It has a **loop** of 8 beats that begins and ends at its home picture, and **doors** from there to states that others share: `cover` and `clear` (a full screen in the colour of the form, or of the ground), `one`, `dots`, `lines`. A door played backwards is the way in.
- Every scene has `cover` and `clear`, so there is a way from each to each. The states stand once, at the top of `scenes.ts`.
- In a full screen the colours that are not seen change. A form stands at least 2.4 to 1 from its ground.
- A layer goes from one set of values, `a`, to another, `b`; each cell in its own time (`order`, `spread`). A form changes by its distance: a circle becomes a triangle.
- `v` has four numbers that make each visit another one: direction, form, which cells have the accent.

## A new scene, a new theme
A scene: write it in `scenes.ts`, put it into `SCENES`, name it in the presets that may use it. The page test then looks at each of its doors in pixels.
A theme: a folder in `src/themes/` that gives a `Theme`, and its line in `src/themes/index.ts`. It has its own shader and says how many numbers a layer has. Two things are open for a theme with depth or trails: `backlog/04-second-theme.md`.

## Sound
Bass makes the forms larger, high notes make them unlike each other. Sound only multiplies, so a shared state is the same picture for both scenes at any sound. A level begins to rise at most twice in a second.
Sources: none, a small beat in the tempo of the film, the microphone (nothing of it is kept, and nothing of it comes out of the loudspeaker), a file.

## The export
A loop that closes, or a film that goes on and ends. It begins with the scene on the screen, at its home. The walk of a loop goes back to its first scene, so its length is near the one that was asked for, not equal. Beat and file are computed; the microphone is recorded for the length of the film first.
MP4 with H.264 or else VP9, AAC or else Opus. Without WebCodecs the browser films its own canvas (`MediaRecorder`).

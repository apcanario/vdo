# vdo: how it is made

Moving pictures that are generated. A film is a walk through scenes; each becomes the next one with no cut. The plan and the reasons: `docs/plan.md`.

## Where what stands
| File | What |
|---|---|
| `src/engine/types.ts` | what a theme gives, and what a picture is |
| `src/engine/walk.ts` | the walk: which scene, through which state, in which colours |
| `src/engine/film.ts` | the picture of a moment, and a film with an end or one that closes |
| `src/engine/glass.ts` | the pipe to the shader: one hidden WebGL 2 canvas for all pictures |
| `src/engine/light.ts`, `past.ts` | the pipe for a theme of light with an echo, and what stands behind a picture |
| `src/engine/stream.ts` | the film from a worker, so the page never waits for a picture |
| `src/engine/chance.ts` | chance that is the same for the same seed |
| `src/themes/swiss/` | the theme: `scenes.ts`, `layer.ts` (how each cell stands at a moment), `shader.ts`, `colours.ts`, `presets.ts` |
| `src/themes/phosphor/` | the theme of light: `shader.ts` (where each element stands), `scenes.ts`, `signs.ts`, `colours.ts`, `presets.ts` |
| `src/mirrors/vdo.ts` | vdo in the wrapper: strip, sections, what a tap does |
| `src/mirrors/vdo/types.ts`, `controls.ts` | the state, and the controls |
| `src/mirrors/vdo/host.ts` | the film while it runs |
| `src/mirrors/vdo/sound.ts`, `beat.ts`, `ear.ts` | the sources, the small beat, what is heard |
| `src/mirrors/vdo/out.ts`, `mp4.ts` | the export, and the writer of the file |

## A scene
- It has a **loop** of 8 beats that begins and ends at its home picture, and **doors** from there to states that others share: `cover` and `clear` (a full screen in the colour of the form, or of the ground), `one`, `dots`, `lines`. A door played backwards is the way in.
- Every scene has `cover` and `clear`, so there is a way from each to each. The walk takes them for at most one change in three: a form that becomes another one is better than an empty screen.
- Next lets the loop run home the shorter way, also back. A door on the way out then leads to the new scene, one on the way in turns round.
- One form has one colour. To change it, the form goes to nothing and comes again. The states stand once, at the top of `scenes.ts`.
- In a full screen the colours that are not seen change. A form stands at least 2.4 to 1 from its ground.
- A layer goes from one set of values, `a`, to another, `b`; each cell in its own time (`order`, `spread`). A form changes by its distance: a circle becomes a triangle.
- `v` has four numbers that make each visit another one: direction, form, which cells have the accent.

- A `space` bends the plane that a layer stands in: a ball lifts it, it goes round a ball, it has waves; rings become a cone or a corridor.

![Each scene, and three changes](swiss.jpg)

`node tools/contact.mjs` makes this picture again.

## Phosphor, the theme of light
- A picture is 4608 elements: short strokes, points or signs. The vertex shader says where each one stands in space (`order` in `shader.ts`). A scene is one order of all of them, so a scene becomes a state when each element goes to its new place. No table, no geometry from outside.
- Thirteen scenes: Shaft, Dunes, Ribbon, Meter, Drift, Script, Orb, Whirl, Cable, and four of space in `space.ts`: Passage (a tunnel of smoke), Haze (smoke that glows from inside, with sparks), Chart (figures of stars), Swarm (two flocks of light that pass through each other). Shared states: `one` (a ring), `dots`, `lines`, and `clear` (black). `cover` is not there: a full bright screen has no place on black.
- What moves in a loop goes on through the door (`Ctx.flow`), so a change is no stop.
- At home each scene is the same picture again, but often with other elements in the same places. What depends on the number of an element must be nothing there, or be the same for the element that comes to its place. The seam test finds it.
- **Smoke** is no element. It is reckoned for each point of the echo (`air`) from a table of soft chance (`cloud.ts`): it is soft anyway, so 200 px are enough. Each step adds as much of it as the echo loses, so its light does not depend on Echo; with Echo 0 a very short echo is left for it alone. Each layer moves a whole number of tables in a loop, else the loop has a seam.
- **What takes minutes** follows `Ctx.life`, the age of the scene in seconds (`src/engine/life.ts`): how full it is (`energy`), three slow drives (`slow` in `scenes.ts`), and in Passage, Haze and Swarm the colours, which walk round through violet and blue to green and back (`walked`). None of it is in a state. The clock comes in as `Look.t`; the walk does not count it yet, so on this branch a film stands at the age 0.
- Density takes rows away, every other one first. Size is the thickness of the light and the size of the bodies.
- The 64 signs are our own: a stem or a bar, and strokes that touch it, by chance (`signs.ts`).
- The sound: bass makes bodies and hills large; the middle bends and ripples; high notes make single strokes flash up; a blow runs through the scene as a wave. Without sound a soft wave comes every four beats.

![Each scene without and with sound, and two changes](visualizer.jpg)

`node tools/visualizer.mjs` makes this picture again.

### The echo, and why a film is still the same film
The last picture comes back a little larger, turned, weaker and in the other colour, and the new one is drawn over it. So a picture depends on those before it. That is solved like this:
1. The echo goes in steps of 1/30 second of film time, never by the pictures that a screen happens to show. Between two steps the picture goes over from the last but one to the last echo, each moved to its moment. If only the last one faded, the light would beat 30 times in a second.
2. It fades, so after 84 steps at most (2.8 s) nothing of a step can be seen. A picture is therefore a function of its last 84 steps and of nothing older.
3. `Past` holds these steps, and each picture carries their numbers with it. Who draws it can begin with black and gets the same picture. A glass that has the step before draws only the new one.
4. At a beginning that nobody knows, the scene has gone round before (`before` in `past.ts`).
5. Keep stores where the last 84 steps stood. A film that closes goes round once unseen, so its own end stands behind its first picture; its step fits its length a whole number of times.
Measured: drawn from black a point differs by at most 1 of 255. The same film again: 0.
The echo is drawn with 200 px on its shorter side in every film, also in one of 1080. It is soft anyway, and a machine without a graphics chip keeps up.
What Keep does not know: a slider that moved in the last 2.8 seconds, and the sound. The kept picture has the values of now and is silent, as in Swiss.

## A new scene, a new theme
A scene: write it in `scenes.ts`, put it into `SCENES`, name it in the presets that may use it. The page test then looks at each of its doors in pixels.
A theme: a folder in `src/themes/` that gives a `Theme`, and its line in `src/themes/index.ts`. It has its own shader and says how many numbers a layer has; with `light` it draws with light over an echo. The tests of seams, flashes, Keep, export and speed take each theme by its name: add it to `THEMES` in `tests/page/vdo.mjs`.
The control Theme puts on the first preset of the other theme; the last picture goes out over the new one in 0.7 s. That is the only place where two pictures lie over each other.

## Sound
Bass makes the forms larger, high notes make them unlike each other. Sound only multiplies, so a shared state is the same picture for both scenes at any sound. A level begins to rise at most twice in a second.
Sources: none, a small beat in the tempo of the film, the microphone (nothing of it is kept, and nothing of it comes out of the loudspeaker), a file.

## The export
A loop that closes, or a film that goes on and ends. It begins with the scene on the screen, at its home. The walk of a loop goes back to its first scene, so its length is near the one that was asked for, not equal. Beat and file are computed; the microphone is recorded for the length of the film first.
MP4 with H.264 or else VP9, AAC or else Opus. Without WebCodecs the browser films its own canvas (`MediaRecorder`).

## Measured (Chromium on a server without a graphics chip, 25 December)
- Seams: 3090 places where one piece ends and the next begins, at both ends of Density and Size and with loud sound: at most 0.01 % of the pixels differ.
- Flashes, at Speed, Evolve, React, Bass and High 100, with a beat at 160 a minute and with Next again and again: at most 2 in a second, for the whole picture and for each quarter of it. 99 films of 20 seconds, with other seeds (`SEED=1000` before the test takes others). It is a sample, no proof for every film.
- A frame while a finger moves the strip: 16.7 ms at 390 and at 1180. The page works 0.3 ms for it. A new picture of the film comes every 17 ms at 390, every 31 ms at 1180: there the shader runs without a graphics chip.
- A full screen of one colour lasts at most 0.4 s, and is seen for half a percent of the time, at the tempo of the start.
- Ten minutes with changes by hand, a beat and Keep (`tests/long.mjs`): the memory of the page 3.7 to 4.0 MB, of its processes 364 to 373 MB, 133 scenes.

Phosphor, on the same machine:
- Seams: 2112 places, at most 0.1 % of the pixels differ. On the way from a scene to a state the light never falls under 74 % of the darker of the two.
- Flashes, with the hardest settings, the beat, Next again and again, and colours that change: at most 2 in a second.
- A new picture every 17 ms at 390 and every 29 ms at 1180, with the echo at 200 px. The page works 0.3 ms for it. The first change to the theme takes 1.8 s there: its shader is made then.
- Ten minutes with changes by hand: the memory of the page 3.7 to 4.0 MB, 133 scenes.
- Swiss: 9360 pictures from before and after Phosphor came, no pixel differs. `tests/swiss.test.mjs` holds its numbers.

- Held for five minutes, with the clock given: any two of 15 moments of Passage, Haze, Chart and Swarm differ by more than 8 of 255 in the mean; at home the seam is under 0.25.
- At 60 pictures a second the light of no scene beats with the steps of the echo by more than 0.3 %.

## Known, and left
- Next in Phosphor lets a flight run home fast, or back: it looks like a rush.
- High notes are not seen for a moment around the home of a loop, for the reason above.
- When a film of Phosphor stands and a slider moves, all steps of the echo are drawn again. On a machine without a graphics chip that takes about 0.3 s.
- The microphone, AAC, Safari, Firefox and a real phone were not seen.
- An export of the microphone takes the length of the film first, then the time to draw it.
- When a kept film is opened while another one plays, it comes on the next beats at the start of its scene. After a new start it stands exactly as it was kept.
- On a phone the picture is redrawn at up to three times the size of the page; how fast that is on an old one is open (`backlog/06-real-phone.md`).

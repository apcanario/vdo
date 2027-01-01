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
| `src/engine/stream.ts` | the film from a worker, so the page never waits for a picture. The first one can take seconds: the page keeps what stands there, and draws itself only when the worker says nothing for 4 s, or has no picture after 30 s |
| `src/engine/paint.ts` | how far colours stand apart, a palette on another ground, light that becomes ink |
| `src/effects/` | the effects over a finished picture: `index.ts` (how each stands at a moment), `shader.ts` (what it looks like), `pass.ts` (how it gets onto the picture) |
| `src/themes/grounds.ts` | the grounds, and a theme as a film wears it |
| `src/engine/life.ts`, `tint.ts` | the slow drives of a scene, and the colours that move |
| `src/engine/chance.ts` | chance that is the same for the same seed |
| `src/themes/swiss/` | the theme: `scenes.ts`, `layer.ts` (how each cell stands at a moment), `shader.ts`, `colours.ts`, `entries.ts` |
| `src/themes/phosphor/` | the theme of light: `shader.ts` (where each element stands), `scenes.ts`, `signs.ts`, `colours.ts`, `entries.ts` |
| `src/look.ts`, `src/front/theme.ts`, `src/shell/rows.ts` | another theme for the whole app, and the named places: `docs/themes.md` |
| `src/mirrors/vdo.ts` | vdo in the wrapper: strip, sections, what a tap does |
| `src/mirrors/vdo/types.ts`, `controls.ts` | the state, and the controls |
| `src/mirrors/vdo/host.ts` | the film while it runs |
| `src/mirrors/vdo/sound.ts`, `beat.ts`, `ear.ts` | the sources, the small beat, what is heard |
| `src/mirrors/vdo/out.ts`, `mp4.ts` | the export, and the writer of the file |

## Play
A draft, not approved. The same film, played by hand: `src/play/`. Watch is the app as it was; the button Play in its top row goes over, Watch comes back, and the film goes on in both directions.
- `film.ts`: the film while it is played. `page.ts`, `play.css`: the page; how it is laid out and what another wrapper has to give it: `docs/play.md`. `beat.ts`: the bar, taps, the tempo by ear. `hand.ts`: the fingers as numbers. `loop.ts`: a bar of them that is recorded and repeats. `mix.ts`: held effects. `output.ts`: the second window. `display.ts`, `screen.ts`: the TV on a cable, from the Android app (`docs/play-output.md`). `banks.ts`: eight scenes in a bank.
- **The answer of a theme** is `touch.ts` in its folder (`Answer` in `engine/types.ts`): `look`, the place of the finger as amounts, and `hand`, the picture with the hand in it. Swiss swells and is pulled like cloth, Phosphor flies to the finger and turns round it, Brutalist is shoved away, Liquid is drawn along and gets rings of ink. With no hand each picture is the one of before.
- A hand that lets go swings back and stands still on a beat. With Hold on it stays, and so do the effects, until Hold goes off. Where a finger went a mark is left for about a bar: discs in Swiss, light in Phosphor, blocks in Brutalist, drops in Liquid. The pad that is on, hit again, is a blow. A new scene stands on the bar: `tell` in `film.ts` starts three beats before it, and `Walk.by` makes the loop, the door out and the door in share what is left, whatever the tempo does meanwhile. Colours wait as a `Tint`, those of a scene too.
- **Loop** records one bar of the hand and repeats it. What a person sees and what each other key does meanwhile: `docs/play.md`. It keeps the hand as it stood at each step, by its beat in the bar and in halves of the pad, so tempo, scene, theme and the shape of the screen change nothing in it. `Fingers.play` lays it into the same hand that a live finger has, so a theme knows nothing of it. It has its own place in the bar and runs after the bar when that moves (`moved`). It is in `save()` of the film, so the TV has it too; when it repeats it is in the state of the film as well (below). With no recorded bar the film is the same as before: `node tools/same.mjs` in two versions gives the same number.
- **A recorded bar in the state** (`src/play/repeat.ts`) is `work.bar`, and only a film that has one has the word: `{ at, moves }`. `at`: the place in the bar, in beats, at the moment `from`. `moves`: rows of numbers, `[beat]` for no finger, `[beat, x, y, held, how]`, and four more where two fingers turn the picture. Points on a straight way are left out, so a bar is 1 to 3 KB; two fingers that are never still make up to 15 KB, 240 rows at most.
  - The new `read` takes the old form (no `bar`: the state is the same to the letter) and the new one. A `bar` with a wrong number is left out and the film opens. A version from before drops `bar` and opens the film without it. `src/contract.ts` is the same: to the wrapper `work` is plain data. The suite has to take this version of vdo to show the bar.
  - `Repeat` gives the hand at any beat as a pure function: it goes round two bars before the first moment, in 64 steps a beat. So a kept picture has the hand in it, and each bar is the same as the last. `Past` says with each step how many seconds it lies from now, so the echo of Phosphor has the hand of that step.
  - Only with a bar do `Host.draw` and `reel` send each picture through `Calm`. A film that closes tells it its length (`anew`): its end leaves room for the turns of its beginning. With no bar nothing stands in between, and the pictures are the ones of before.
- **The light** is held by `engine/calm.ts` in the worker: it looks at each picture and lets it come only so far that no large area flashes more than twice in a second. Whatever a person sees while the light is held has to go through it: a picture that is laid over it later is a flash that nobody counts. Each hold has a number (`Host.holds`); a new number forgets the turns, all but those of the last 1.1 s of a film that ran without a hold until then. From Play back to Watch it is the same one (`goOn`). An old picture that goes out is part of what is held (`share`). What the page itself puts there at once, as the black of Play or the picture of a film that is stopped, has to be told (`put`), and `room` and `spare` say first if it may. A picture that was asked for before the page put something there is not shown after it (`Host.tell`): a person would see another order than the limit. A film that nothing holds is not looked at, but the worker keeps its last 1.1 s as small pictures and reads them only when a hold begins (`saw`, `begin`), so a bar that comes into a film that runs knows what flashed just before. What the worker has counted is what a person has seen: a picture that is dropped is taken back (`back`), and one that came just before a stop is shown before the still of the page. Where that was measured: `docs/flashes.md`. A turn counts from when its picture was shown, and not from when it was made (`shown`). A hold does not end with the bar: it ends when the film has come whole for as long as the limit looks back (`Host.came`).

## A scene
- It has a **loop** of 8 to 16 beats that begins and ends at its home picture, and **doors** from there to states that others share: `cover` and `clear` (a full screen in the colour of the form, or of the ground), `one`, `dots`, `lines`. A door played backwards is the way in.
- Every scene has `cover` and `clear`, so there is a way from each to each. The walk takes them for at most one change in three: a form that becomes another one is better than an empty screen.
- A scene stays for minutes (below). Next lets the loop run home the shorter way, also back. A door on the way out then leads to the new scene, one on the way in turns round.
- One form has one colour. To change it, the form goes to nothing and comes again. The states stand once, at the top of `scenes.ts`.
- In a door a sound moves the forms of Swiss less (`calm` in `scenes.ts`): a beat on top of the change would be a flash more. While a camera goes from so many across to so many, `going` takes the grid over; `grid` alone slips by half a cell when its fit changes (`slip.test.ts`).
- In a full screen the colours that are not seen change. A form stands at least 2.4 to 1 from its ground.
- A layer goes from one set of values, `a`, to another, `b`; each cell in its own time (`order`, `spread`). A form changes by its distance: a circle becomes a triangle.
- `v` has four numbers that make each visit another one: direction, form, which cells have the accent.

- A `space` bends the plane that a layer stands in: a ball lifts it, it goes round a ball, it has waves; rings become a cone or a corridor.

![Each scene, and three changes](swiss.jpg)

`node tools/contact.mjs` makes this picture again.

## Phosphor, the theme of light
- A picture is 4608 elements: short strokes, points or signs. The vertex shader says where each one stands in space (`order` in `shader.ts`). A scene is one order of all of them, so a scene becomes a state when each element goes to its new place. No table, no geometry from outside.
- Thirteen scenes: Hoops, Hills, Ribbon, Sound bars, Star flight, Sign rain, Sphere, Galaxy, Knot, and four of space in `space.ts`: Tunnel (of storm clouds), Smoke (it glows from inside, with sparks), Constellations (figures of stars), Swarm (two flocks of light that pass through each other). Shared states: `one` (a ring), `dots`, `lines`, and `clear` (black). `cover` is not there: a full bright screen has no place on black.
- **The tunnel** (`tunnel.ts`) is not made of points of light. It stands in space as two *skins*: nets of 26 rings whose wall is cloud, an outer one that closes the tube and torn shreds inside it near the eye. `Light.skin` in `types.ts` says what a theme gives for that; `light.ts` draws it, in a picture of its own with .53 of the size, under the echo. The cloud of the wall is a table that is drawn one time. Five traits that it must keep: the way carries the eye forward and bends ahead; the wall fills the picture to its edges as storm cloud; speed comes from long torn bands and streaks that race past; cold blue and violet stand against hot orange, with small lightning; a far bright end pulls, wanders, and opens to stars. On a light ground its light is .35 of that on black: turned round, the same change weighs more (flashes). Look at it: `node tools/moments.mjs phosphor passage docs/tunnel.jpg 20,88,125,205,240,150`.
- What moves in a loop goes on through the door (`Ctx.flow`), so a change is no stop.
- At home each scene is the same picture again, but often with other elements in the same places. What depends on the number of an element must be nothing there, or be the same for the element that comes to its place. The seam test finds it.
- **Smoke** is no element. It is reckoned for each point of the echo (`air`) from a table of soft chance (`cloud.ts`): it is soft anyway, so 200 px are enough. Each step adds as much of it as the echo loses, so its light does not depend on Echo; with Echo 0 a very short echo is left for it alone. Each layer moves a whole number of tables in a loop, else the loop has a seam.
- **What takes minutes** follows `Ctx.life`, the age of the scene in seconds (`src/engine/life.ts`): how full it is (`energy`), and slow drives, in the shader or in `slow` (`scenes.ts`). None of it is in a state. The colours move with Colour drift, as in every theme.
- Density takes rows away, every other one first. Size is the thickness of the light and the size of the bodies.
- The 64 signs are our own: a stem or a bar, and strokes that touch it, by chance (`signs.ts`).
- The sound: bass makes bodies and hills large; the middle bends and ripples; high notes make single strokes flash up; a blow runs through the scene as a wave. Without sound a soft wave comes every four beats.
- **Flashes, with any seed.** A blow and the light of the scene's own way together can be more than two a second. So the sound moves the light less where it would: what is louder than the controls give at the start, and in a film faster than Speed 70 (`calmer` in `film.ts`); on strokes larger than Size 60 (`tame` in `scenes.ts`); a streak of Star flight that the bass draws out spreads its light and does not add to it; above strength 50 a disc of Bokeh follows the light under it less; Glow gives way in a blow and beside Glitch above strength 50, and gives half as much when Bokeh is at 100 beside it. Of what the scenes start with, only Star flight (Speed 80) is touched, and only with a sound. The test `in each scene, over many seeds` in `tests/page/effects.mjs` holds it; `SEED=<n>` gives it other films.

![Each scene without and with sound, and two changes](visualizer.jpg)

`node tools/visualizer.mjs` makes this picture again.

### The echo, and why a film is still the same film
The last picture comes back a little larger, turned, weaker and in the other colour, and the new one is drawn over it. So a picture depends on those before it. That is solved like this:
1. The echo goes in steps of 1/30 second of film time, never by the pictures that a screen happens to show. Between two steps the last echo only moves on. It does not fade there: it would get its new light at the step alone, and the picture would beat 30 times in a second.
2. It fades, so after 84 steps at most (2.8 s) nothing of a step can be seen. A picture is therefore a function of its last 84 steps and of nothing older.
3. `Past` holds these steps, and each picture carries their numbers with it. Who draws it can begin with black and gets the same picture. A glass that has the step before draws only the new one.
4. At a beginning that nobody knows, the scene has gone round before (`before` in `past.ts`).
5. Keep stores where the last 84 steps stood. Steps in the same piece name it once (`join`). A film that closes goes round once unseen, so its own end stands behind its first picture; its step fits its length a whole number of times.
Measured: drawn from black a point differs by at most 1 of 255. The same film again: 0.
The echo is drawn with 200 px on its shorter side in every film, also in one of 1080. It is soft anyway, and a machine without a graphics chip keeps up.
What Keep does not know: a slider that moved in the last 2.8 seconds, and the sound. The kept picture has the values of now and is silent, as in Swiss.

## Brutalist, the theme of slabs
- A picture is 48 flat slabs (`slab.ts`), drawn one over the other: the engine has a path for bodies (`Theme.bodies`). A slab stands in space, so slabs also build a hall or a tower. All colours are flat; hatching opens and closes to change a colour.
- Ten scenes: Slabs, Blocks, Letters, Rubble, Hall, Towers, Dominoes, Cut disc, and in `more.ts` Sound bars and Waves. A scene becomes a state when each slab goes to the nearest free place there; missing slabs are cut out of a neighbour. The states are uneven on purpose: a block that is too large, bars of unequal weight, a wall.
- Weight: a thing that is let go gets faster, hits and recoils once (`slam`). In Dominoes and Rubble a slab moves only when it is touched. The letters of that scene are our own, made of the slabs.
- There is no `cover`: a full dark screen read as a cut.

![Each scene without and with sound, and two changes](brutalist.jpg)

## Liquid, the theme of ink on water
- Seen from above, in flat colours: no light side, no gloss. A picture is a list of acts (`water.ts`): a drop fell, a comb was drawn, an eddy turned. Each has an exact way back, so a point asks from the last act to the first where it came from (`shader.ts`). No simulation; the area of an ink never changes.
- Eight scenes, one for each pad: Tunnel, Waves, Smoke and Cells (drops so close that each has the sides of its neighbours, with rings that run inwards; `node tools/minutes.mjs liquid ink-cells` shows its five minutes) in `more.ts`, Contour lines (lines of height round slow hills), Ink drops (ink and clear water in turn push the rings before them aside), Combed ink (lines that combs draw into waves), Stream (a stream round a stone, with eddies that let go on one side and then on the other).
- A change is one more act: a drop so large that it pushes the old picture out of the frame. So every scene has every state, and a state is the same for all.
- `free`: a door can begin at any moment of a loop, so Next never rewinds the water.
- Slow drives over minutes hang on `Ctx.life`. Twelve moments of five minutes, one row for each scene: `liquid-life.jpg`.
- Each act costs time for every point: Ink drops has 21 of them. A frame at 390 is the limit (`live` in `scenes.ts`).

![Each scene without and with sound, and two changes](liquid.jpg)

`node tools/theme.mjs <theme>` makes these pictures again; `node tools/theme.mjs <theme> all <file>` shows nine moments of each loop.

## Escape, the theme of living pictures
Eleven pictures in lines: Tide, Rings, Light, Wind, Ink, Drift, Wave, Aurora, Sun, River, Whirl. `docs/escape-390.jpg`, `docs/escape-1440.jpg`, `docs/escape-film.webm`.
- The drawings are a copy of `kit/scenes/` of hikite, with its commit in `src/themes/escape/lock.json`; a test finds a change by hand. To take a newer one: copy the files, write the commit and the sums.
- They draw on a 2d canvas (`Theme.paint`). The glass takes that canvas as a texture, and the shader of the theme lays over it what a film needs: doors, sound, the hand. So the effects, Play and the export work as in every theme.
- The frame of a drawing is always 390 px on its shorter side, whatever the film measures: the small picture and the saved one are the same.
- **Doors:** bars of the line, of the ground, or of both, and a disc. Bars of both and the disc are states between two scenes.
- **A loop:** time goes only forward (`Walk.run`). In the last 2.5 s (30 % of a short film) the moments before the beginning come through, so the picture after the last one is the first one, exactly.
- **Sound:** bass brings the picture nearer and makes the breath larger, the middle lets the lines sway, high notes let them shiver, a blow goes out from the middle as a ring. With no sound there is no beat of its own.
- **Size and Density:** in the first six Size brings the picture nearer and Density shows more of it; in the other five Size is how thick a line is and Density how many there are.
- **The time to save** ten seconds of 1080 x 1920, with no graphics chip: 15 to 21 s, a file of about 13 MB. The page draws each picture itself then, 9 to 19 ms for one and up to 141 ms at the join: `backlog/40-paint-the-export-in-a-worker.md`.
- **The pads:** a phone has room for four columns of banks, so Escape 1 and Escape 2 stand under Liquid; on a desk there are five in a row. `docs/escape-pads.jpg`.
- Seven have a sun, a river or a wave that stands: over minutes two moments can be alike from far away. The test "five minutes" asks less of these, by name.

## Similars
Six scenes that have a relative in another theme, in `more.ts` of Swiss, Brutalist and Liquid. What each is, what happens in it in five minutes, and what was tried and left: `docs/similars.md`. `src/themes/similars.ts` has one switch that takes them out.

## Pixel, not in the list yet
`src/themes/pixel/` has six scenes on a coarse grid: Weave, Maze, Map, Life, Sort, Terrain. Each lives five minutes (`pixel-life.jpg`), and a change is strips of the grid that travel up and down in whole cells (`pixel.jpg`). It passes the tests of seams, flashes, sound, Keep, export, five minutes and speed when its line is in `src/themes/index.ts` and its name in `THEMES` in `tests/page/`. It waits for a reviewer (`backlog/10-pixel.md`).
## The life of a scene
A scene stays for minutes, so it has to change by itself and stay itself. How to give one its life:

1. **What a scene gets** (`Ctx` in `src/engine/types.ts`; these names do not change):
   - `life`: its age in seconds, at the pace of the start. It runs through the loop and through the doors without a stop. All that is slow hangs on it.
   - `then`: the same age when this round of the loop began, or, in a door, when it stands at home. What must not change in the middle of a round hangs on it: which move comes, and which body goes to which place.
   - `round`: which round of the loop it is. A round can do something else than the last one, if it begins and ends at the same home.
   - The beat comes by itself: `ears.bass` has a soft blow on each beat, harder on the first of a bar. Do not add another one.
2. **The drives** (`src/engine/life.ts`), all pure functions of `life`:

   | Call | What it gives |
   |---|---|
   | `energy(life)` | the arc, 0 to 1: quiet, a first build and a breath, the long build, the peak at 3:25, the release at 4:35. Then an arc with other heights |
   | `wave(life, period, at)` | from -1 to 1 and back in so many seconds |
   | `tide(life, period, at)` | the same, 0 to 1 |
   | `among(life, list, every, move, at, zoom)` | rests at each number of the list and goes on to the next; `zoom`: as a camera |
   | `station(life, every, move, at)` | which station, and how far on the way to the next |
   | `roam(life, every, move, at)` | something that goes to nothing and comes back at another place |
   | `lot(c, n)` | a number of this visit |

   Phosphor has the same in its shader: `LIFE`, `FULL` (the energy), `W(period, at)`, `among(vec3, vec3, every, move, at)`, `station(every, move, at)`.
3. **The rules**
   - A state (`one`, `dots`, `lines`, `cover`, `clear`) never hangs on `life`, `then` or `round`: there two scenes meet.
   - The loop begins and ends at the same picture for the same `life`.
   - Three drives or more, each with its own period between 13 and 230 seconds, none a multiple of another. A camera, a count, an order, a thickness; not one wobble for all.
   - Never `life * something(life)`: when `something` moves after an hour, the scene spins. A turn is `life / period`, and what sways is `wave`.
   - Look at it: `node tools/minutes.mjs <theme> <scene>` after a build. Is minute four still worth it?
4. The test "five minutes" in `tests/page/life.mjs` looks at each scene.

### What happens in five minutes
`docs/five-minutes.jpg` has each scene in one row, 0:00 to 5:00 (`node tools/minutes.mjs` makes it again).

| Swiss | |
|---|---|
| Dots | The grid goes from five across to ten and back, stands on its corner, dots stretch into bars, waves of size run through; at the peak they grow over all and open in the other colour |
| Triangles | They turn in another order each round, by thirds and by halves; three across, then one and a half, then six; rows swell, the accent goes to others |
| Tiles | The tiles turn into other patterns each round, part from each other, close, stand on their corner, get huge and small |
| Dot waves | The wave turns, gets steep, becomes rings from a wandering middle; the screen gets coarse and fine |
| Ball | The light goes round it, it comes near until it fills the picture, a small ball goes round it |
| Stripes | They lean over by eighths, get few and many, even and wild; one in the accent moves |
| Hidden disc | A second disc comes out of the first; they go round each other over lines that turn, get close and wide |
| Rings | Whole rings break into short arcs that turn against each other, thin and heavy, round a middle that wanders |
| Fine lines | The two patterns turn as one and against each other; bands of shadow run, a disc in the negative goes over them |
| Half circles | The halves open, slide along the cut, one gets small; the circle gets larger than the picture; the point swells and goes round |
| Bulge | The ball under the grid wanders, gets large, sinks; the grid leans, dots become lines |
| Globe | Land drifts over a planet of dots, dots grow into stripes, it comes near as a horizon, a moon goes round it |
| Funnel | The eye goes round the pit and over it; many thin rings, few heavy ones; at the peak it is larger than the picture |
| Corridor | It gets narrow and wide, its end wanders and is a door in the accent, the steps get close and far |
| Cubes | The walls sink and rise in other orders each round, open to gaps, turn by sixths, one cube fills the picture |
| Waves | The waves get high and long, the lines many and few, the cloth leans over |

| Phosphor | |
|---|---|
| Hoops | Its walls go from six sides to three, four, eight and round; it bends, winds, and ribs swell in it |
| Hills | A flat sea, then hills, then a pass between mountains; the eye rises and leans |
| Ribbon | The cloth waves, twists more and more, parts into three, stands upright |
| Sound bars | The wall of columns closes into a ring and opens again; the levels rise over the minutes |
| Star flight | Points fly past, gather in arms, then in a tube, then in a plain that tips |
| Sign rain | A few columns, then many; they lie down as a floor, bend into a drum, come near |
| Sphere | Smooth, then hills, then horns; the rings open like a gyroscope; the eye comes to its skin |
| Galaxy | The disc tips from flat to upright, winds up, opens to a ring, waves stand in it |
| Knot | It is tied into another knot every 47 seconds, swells, opens into three strands, and the eye goes in between them |
| Tunnel | The way bends more and less, the eye banks into it; fields of fire and cold cloud pass, storms with small lightning come and go; about every 73 s the far end opens to stars and closes |
| Smoke | The smoke glows in one place and then in another, its veils get dense and thin, sparks come and go |
| Constellations | Figures of stars find each other, stand, and come apart; others follow, never the same one twice |
| Swarm | Two flocks go round each other, pass through each other, open to rings, wind up, come near |

| Brutalist | |
|---|---|
| Slabs | The weight goes from slab to slab, the row lies down and stands up, lines open in the paint; the blows get harder |
| Blocks | Another block is the heavy one each time; the wall tips over by quarters, gaps get wide, the eye comes close |
| Letters | The letters get thin and fat, square and round, lie on their side, stand on their head |
| Rubble | The hammer comes another way each round and gets heavier; the grid gets thin, leans, rolls as a sea |
| Hall | It gets narrow and wide, winds, tips over by quarters, beams come down in it; at the peak the eye goes twice as fast |
| Towers | Low roofs, then high towers; the view gets steep and flat, the roofs small and wide |
| Dominoes | They fall to the other side each round; heights and weights change; the ground is above, then below |
| Cut disc | The cuts lie down, go across, slide apart as saw, wave or chance; the circle swells |

| Liquid | |
|---|---|
| Cells | They get many and few, long and round; the net between them is a hair or a wide gap; full ones open into rings and close again |
| Contour lines | Hills grow out of the plain, wander, meet in a ring and part; lines get many and few, hair-thin and heavy |

### How it is measured
`tests/page/life.mjs`, on made-up time, without sound, in fixed colours, at the same place of the loop.
- **Each picture is new**: 21 pictures, 15 seconds apart. Each is cut into fields of 6 x 6 px; the mean difference between two pictures, divided by how strong they are, is at least 0.2 for every pair, not only for neighbours.
- **Still that scene**: of each picture 21 numbers are taken that do not know where a thing is: how strong the edges are at five sizes, in how many ways they run, how straight they go on, how much is covered. The picture of the theme that is nearest in these numbers, without the neighbours in time, has to be one of the same scene: in more than half of the cases, or two and a half times what chance would give where a theme has many scenes.
- **Nothing jumps**: pairs of pictures 1/30 second apart, at the join of all rounds and between.

## A new scene, a new theme
A scene: write it in `scenes.ts`, put it into `SCENES`, and give it its line in `entries.ts`: the colours, the pace, the form and the next scenes that it comes with when a person picks it. The page test then looks at each of its doors in pixels.
A theme: a folder in `src/themes/` that gives a `Theme`, and its line in `src/themes/index.ts`. It has its own shader and says how many numbers a layer has; with `light` it draws with light over an echo. The tests of seams, flashes, Keep, export and speed take each theme by its name: add it to `THEMES` in `tests/page/vdo.mjs`.
The control Theme puts on the first entry of the other theme; the last picture goes out over the new one in 0.7 s. That is the only place where two pictures lie over each other.

## Theme and scene
A person has two choices: a theme (how all is drawn), and in it a scene (what one sees). There is no third list.
- To pick a scene sets its entry whole (`pick` in `src/mirrors/vdo/types.ts`): colours, inks, New colours, Speed, Density, Size, Echo, the number of the film, and the scenes that it goes on to. Ground, effects, sound, format, Colour drift, Evolve and Hold stay; Evolve is at 50 until a person moves it, so every scene has its minutes. It is one step of undo.
- Next, and the walk by itself, go to one of those next scenes and change none of the values.
- The id of a scene never changes, only its name: kept films know it by its id. `was` in an entry has the names of the list that there was before, so a state with one of them opens as this scene.

## Colours and grounds
- A palette has three colours: ground, form, accent. Some are one colour in two strengths. The control Ground puts another ground under any of them.
- A form stands at least 3 to 1 from a ground that was picked, an accent 2 to 1, and the two look unlike. A colour that does not read there gives its place to another one of the palette; only then its lightness changes, never its hue; a yellow or orange that would turn to mud becomes white or black (`on` in `paint.ts`). `colours.test.ts` looks at every pair.
- Where two palettes would then look alike, one can say its form and accent for that ground by hand (`on` in a palette). The others still see it as it was worked out (`plain`), so their drift does not change.
- With "Own" a form may take the place of the ground, as before. A ground that was picked stays the ground (`firm` in the walk).
- A theme of light on a light ground turns round: each element takes light away, as an ink does. It goes by the ground alone (`inked`), so while a ground goes over to another one the picture goes with it.
- **The first eight palettes of a theme keep their places.** A kept film names its colours by their places. One from before the others came has `first`: it goes on among those eight, until a person picks a colour or a ground.

## Effects
One last pass over the picture that a theme has drawn, on the canvas of its glass. A new theme gets them for nothing.
- Order: small pieces first (discs of bokeh; dust and scratches), then one shader with only the parts that are on: tape, glitch, print, glow, old film, grain. The film comes after the glow, so its gate stays black.
- Nothing on: no pass at all, so 0 is the picture itself.
- How each stands is a pure function of seed, seconds of the film and sound (`over`). Keep stores the seconds. In a film that closes all rows of chance close too.
- Lengths are in shorter sides of the picture, so fewer pixels or a film of 1080 look the same.
- A beat sets off glitch, a jump of the old film, a lost track of the tape and a slip of the inks; high notes split colours and light up bokeh. Trigger says how much.
- The lamp of the old film moves by less than a tenth, slowly: the light of the whole picture never flickers. A glitch comes at most once in .75 s, or with a beat; its bands go left and right by turns, so the light stays spread as it was.
- Tried and dropped: a vignette of its own. On flat paper it looked like dirt; the old film has one.
A new effect: its line in `EFFECTS`, its numbers in `over`, its part in `PARTS`, its row in SPEC.md.

![The palettes, the grounds, the effects](colours-fx.jpg)

`node tools/effects.mjs` makes this picture again.

## Sound
Bass makes the forms larger, high notes make them unlike each other. Sound only multiplies, so a shared state is the same picture for both scenes at any sound. A level begins to rise at most twice in a second.
Sources: none, a small beat in the tempo of the film, the microphone (nothing of it is kept, and nothing of it comes out of the loudspeaker), a file.

## The export
A loop that closes, or a film that goes on and ends. It begins with the picture that is on the screen. In a loop the scene lives on, turns round without a stop and comes back to the age that it had, while its rounds go on; so its end is its beginning, and it has a whole number of rounds. An open film has whole bars. Both are exactly as long as it was asked for: the beat of the film gets a little faster or slower until they fit (`plan` in `out.ts`), never faster than the fastest film nor slower than the slowest, and the panel says by how much. At the Speed of the start that is 4 % for most loops and at most 39 %; the slowest film in 8 s beats up to three times as fast. When the film evolves fast, a long one goes to other scenes and comes home. In the middle of a change a loop begins as soon as the scene stands. Beat and file are computed; the microphone is recorded for the length of the film first.
"Screen" has the shape of the screen, in Simple and in Advanced; the picture on the page has less room and other edges, the whole screen (`src/play/whole.ts`) shows it as the film has it. `With sound` is a switch only where the film has a sound: a file that is not chosen is none.
The film on the page stands as soon as the export is open, so what is seen is what the film begins with, and it goes on when the panel is closed and the file is made. While the file is made the export has the whole machine.
MP4 with H.264 or else VP9, AAC or else Opus. Without WebCodecs the browser films its own canvas (`MediaRecorder`).

### A long film
Above 60 s there is one length, 5 min: a scene lives for four and a half minutes, so this is the length that shows all of it, and two minutes would cut it. `docs/long-film-length.png`, `docs/long-film-making.png`.
- **The file is written in parts** into the private folder of the page (OPFS, `src/mirrors/vdo/disk.ts`). `mp4.ts` puts out half a second of picture and sound as soon as both are there and keeps only the numbers for the index. The index still stands before the data, in a room that is kept free for it, so a player begins at once. A film of up to 60 s is made in the memory, and its file is laid out as before.
- **The sound is read in parts too** (`tape.ts`), 20 s each: the beat is computed, a file is cut, a recording waits on the disk. All of it at once would be 115 MB for five minutes, several times over.
- **Where it cannot be made, 5 min is not on the control**, and a film that was stored with it has 60 s: a browser without WebCodecs (it would film its canvas and hold all of it), without an encoder for sound, without that folder (a private window, the page opened as a file), or with too little room: 480 MB, at 60 pictures a second 700 MB, with the microphone 115 MB more. The page tries to write there at its start; it does not guess. In the Android app the same is asked of the web view, with room for three copies: this one, the one of the app and the one in Downloads.
- **What stays on the disk**: the film, until the next long one begins or the page opens again, because Save and Share may still read it. A person who leaves the page and comes back finds it there. Stopped, no room, or an error: it is taken away at once and the page says so. A page that closed in the middle leaves its part to the next start. The folder belongs to all pages of one address, so each page holds a lock for its own files.
- The screen stays on while a film is made, where the browser allows it. In the background the browser slows the page down.
- A browser may refuse to share a large file. Then the film is saved, not thrown away.

In the Android app the file goes to the app in pieces (`src/shell/native.ts`), because a web view has no download and no share sheet. In a browser nothing of it is used.

## Sharp or fluid
Where a picture of the film takes longer than a frame, it is drawn with fewer pixels until it does not, and with more again when there is time (`Pace` in `src/engine/stream.ts`). A picture that stands, a kept one and the export always have all pixels.

## Measured (Chromium on a server without a graphics chip, 25 December)
- Seams: 3090 places where one piece ends and the next begins, at both ends of Density and Size and with loud sound: at most 0.01 % of the pixels differ.
- Flashes, at Speed, Evolve, React, Bass and High 100, with a beat at 160 a minute and with Next again and again: at most 2 in a second, for the whole picture and for each quarter of it. 99 films of 20 seconds, with other seeds (`SEED=1000` before the test takes others). It is a sample, no proof for every film. At nine values of `SEED` (0 to 11000) 612 films of Swiss and Brutalist with a hard beat, with and without Next, have none over two.
- A frame while a finger moves the strip: 16.7 ms at 390 and at 1180. The page works 0.3 ms for it. A new picture of the film comes every 17 ms at both. Without a graphics chip the film at 1180 has about a third of the sharpness for that; at 390 it has all.
- Flashes with each effect at 100 alone, and with all of them: at most 2 in a second, in 88 films of 20 seconds (`SEED` 0, 5000, 8000, 9000). A swell weighs more on a light ground, and when many elements are large: there the sound moves Phosphor less (`calmer` in `film.ts`).
- With two effects at 390 a new picture comes every 17 ms. Without a graphics chip the film has a quarter to two thirds of the sharpness for that. Not measured on a real phone.
- A full screen of one colour lasts at most 0.4 s, and is seen for half a percent of the time, at the tempo of the start.
- Ten minutes with changes by hand, a beat and Keep (`tests/long.mjs`): the memory of the page 3.7 to 4.0 MB, of its processes 364 to 373 MB, 133 scenes.

Phosphor, on the same machine:
- Seams: 2112 places, at most 0.1 % of the pixels differ. On the way from a scene to a state the light never falls under 70 % of the darker of the two.
- Flashes, with the hardest settings, the beat, Next again and again, and colours that change: at most 2 in a second.
- A new picture every 17 ms at 390 and every 29 ms at 1180, with the echo at 200 px. The page works 0.3 ms for it. The first change to the theme takes 1.8 s there: its shader is made then.
- Ten minutes with changes by hand: the memory of the page 3.7 to 4.0 MB, 133 scenes.
- Swiss: 9360 pictures from before and after Phosphor came, no pixel differs. `tests/swiss.test.mjs` holds its numbers.

- The memory while a film is made (Swiss, grain, the beat, one picture a second): 75 MB for 60 s, 36 to 52 MB for five minutes; before, 76 MB and 357 MB. One film of five minutes at its full size (1080 x 1920, 15 pictures a second, a file of 416 MB): the page held 23 MB at most, all processes of the browser stayed at 1.12 GB from 1 % to 99 %. It took 11 minutes with no graphics chip.
- Held for five minutes, with the clock given: any two of 15 moments of Tunnel, Smoke, Constellations and Swarm differ by more than 8 of 255 in the mean; at home the seam is under 0.25.
- At 60 pictures a second the light of no scene beats with the steps of the echo by more than 1.2 %.

## Which tests run where
| | Where | What |
|---|---|---|
| the short run | GitHub, on each pull request (`npm run short` here) | for each theme one film or more for flashes, seams, what is kept and the finger in time; the strip, the wrapper and the rule pack |
| the whole run | the machine of who works on it, **before each pull request and each merge**: `npm run check` | every palette, door, scene and shape, and the film at 18 ms a picture |

The numbers of the whole run go into the text of the pull request: how many tests, the most flashes in a second, the seams, the time of a picture. Without them nobody knows that it has run.
GitHub's machine has two cores and no graphics chip: a drawing of Phosphor takes 20 to 35 ms there, however small it is, and 2 here. So the film cannot be in time there, and the short run asks for the finger alone. A new test that draws much gets few pictures in the short run (`some` in `tests/page/hand.mjs`); no limit is another one there. The whole run alone has: the export of Swiss, Brutalist and Liquid, a long film of five minutes and an open one (the short run has one loop of two minutes), Next through the scenes, five minutes of all themes but Brutalist, and most of Phosphor: drawn from nothing, the light on its way and at 60 pictures a second, jumps, the ends of the controls. The gate runs the page tests in six parts, `page-1` to `page-4` and, for the tests `@alone`, `page-alone-1` and `page-alone-2` (one worker each); together they are `npm run page`, and `tests/split.test.mjs` says when a part is missing (a change of `.agent/gate.toml` alone starts no test on GitHub: run `npm test` here for it). It stops each part at 600 s.
How the whole run could be shared out over eight machines, and what that costs: `docs/plans/split.md`.

## A kept film is opened
It stands at the moment that was kept, also while another film plays, and so does Undo to a state that began at such a moment: a new `from` in the state is a new beginning, as another theme is, and the last picture of the old film goes out over it. `host.again()` begins once more at the moment of the state. A scene that a person picks has no such moment: the film goes there through a door. `kept-opened.png` shows it.

## Known, and left
- Next in Phosphor lets a flight run home fast, or back: it looks like a rush.
- High notes are not seen for a moment around the home of a loop, for the reason above.
- When a film of Phosphor stands and a slider moves, all steps of the echo are drawn again. On a machine without a graphics chip that takes about 0.3 s.
- The microphone, AAC, Safari, Firefox and a real phone were not seen.
- An export of the microphone takes the length of the film first, then the time to draw it.
- The kept film that is open already does not begin again when it is tapped once more. After Next it comes through a door, at the start of its scene (`backlog/20-kept-moment.md`).
- On a phone the picture is redrawn at up to three times the size of the page; how fast that is on an old one is open (`backlog/06-real-phone.md`).

## Traps, and looks that stand
Until 1 January 2027 these lines stood in `docs/NEXT.md`, which each hand-off replaces. All the old lines: `git show 058651e:docs/NEXT.md`.
- **Tunnel keeps its look** (`src/themes/phosphor/tunnel.ts`, `docs/tunnel.jpg`): the owner has seen it and likes it. Left there: in a hard bend the rim has small steps, and for a moment the end can look like a stump or a grey patch. `docs/five-minutes.jpg` still has the old one.
- The textures of `light.ts` and of the effects share one list of units. It stands at the top of `light.ts`.
- One step of a picture hangs on the place in the tunnel: look at many moments, not at four.
- A scene keeps its id for ever. Only its name may change.
- An angle that grows with the age must not go to 0 in a door: it spins back (`ringTo` in Swiss).
- A sound that moves the whole picture must swell slowly, else each beat is a jump. The export test finds it.
- A state must be the same picture for each scene, also when a scene has more parts than places.
- Every file of `src/` is loaded in a worker too.
- The test `@alone liquid 390` is red at times on a machine with no graphics chip (3 of 8 runs): the film goes back to 100 % of the sharpness and then needs 20 to 28 ms for a picture. Look at `Pace` in `src/engine/stream.ts`, not at the limit.

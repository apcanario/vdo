# The plan of vdo

Moving pictures that are generated, with or without sound. Two themes: Swiss, and Phosphor, light on black with depth and an echo (how it is made: `docs/vdo.md`). The rest of this page is the plan of Swiss and of the engine.

## Engine
- One picture is a **frame**: a ground colour and at most three layers. A layer is a lattice of cells, a set of bands, or a set of rings, drawn by one shader (WebGL2) from signed distances. So every edge is exact at every size, and a form changes by its distance: a circle becomes a triangle, it is no cross-fade.
- A layer stands between two sets of values, A and B. Each cell goes from A to B in its own time: along a line, out from a point, or by chance. That is the only way in which things move, so the whole theme has one hand.
- All of it is a pure function of seed, time and sound. `src/engine/` has the walk, the time and the pipe to the shader. `src/themes/swiss/` has the shader, the scenes, the colours and the entries (how each scene begins). The engine has no word about a theme.
- Sound only multiplies: bass the size, high notes the detail from cell to cell. Nothing stays nothing and full stays full, so a state that two scenes share is the same picture with any sound.

## Shared states
| State | The picture |
|---|---|
| full | one colour. A scene comes to it when its forms cover all, or when they shrink to nothing |
| one | one large circle in the middle |
| dots | a grid of circles |
| lines | upright lines, as wide as their gaps |

A scene is a loop of 4 or 8 beats that begins and ends at its home picture, and has doors from there to at least two states. A door is also the way in, played backwards. A change is: loop, door out, state, door in, loop. In "full" the other colours cannot be seen, so there the walk changes them.

## Scenes
Flat: Dots (grow until all is one colour, open again in the other), Triangles (turn, form and ground change places), Quarters (quarter circles that make circles, scales, waves), Halftone, Stripes (from thin to thick), Disc (a circle over lines, each the negative of the other), Rings (arcs that turn against each other), Moire (two line patterns that cross), One (a circle cut in two, and a point).
Flat forms that show a body or a space, asked for after the first look: Ball, Globe (dots or stripes go round), Lift (a ball under the grid), Cone, Corridor, Cubes, Sheet. No shade, no light, no gradient: only place and size.
Tried and dropped: two sets of rings that cross; it said the same as Cone and Moire, and louder.

## Time
Beats, from Speed. Evolve says how long a scene stays (below). Next lets the loop run home fast, to a beat, and then takes a door: never a cut. At most two flashes a second at any setting.

## The life of a scene
A scene was a loop of eight beats and left after one or two of them. Now it stays for about four and a half minutes, and has to be worth it.
1. **Two clocks.** The beat runs the loop, as before. A second clock, the age of the scene in seconds (`Ctx.life`), runs through loop and doors without a stop, and all that is slow hangs on it. A state never does, so two scenes still meet in the same picture.
2. **An arc** (`energy` in `src/engine/life.ts`): quiet, a first build and a breath, the long build, the peak at about 3:25, the release. Then another arc with other heights.
3. **Slow drives**, written for each scene by hand and not one wobble for all: the camera, the count, the order, the axis, the thickness, how bodies meet. Each has its own period of 13 to 211 seconds, and none divides another. Some rest at a station and go on to the next, as a player does; some swing.
4. **The beat on top**: a soft bass of the scene's own, harder on the first beat of a bar, more of it the fuller the scene is. A real sound takes its place.
5. **Colour** (`tint.ts`): over the minutes a palette goes over into a related one, or its own turned round the wheel. Light stays light, so a form still stands out. It hangs on the clock of the film, so two scenes that meet have the same colours. The control Colour drift says how far; 0 keeps the palette.
6. **Evolve** is how long a scene stays: 0 for good, 50 about four and a half minutes, 100 about 25 seconds; there a scene begins anywhere in its life. A change takes four bars, three at the fast end, two after Next.
7. **The export** begins with the picture that is on. In one that closes, the clock of the life goes on, slows down, turns round and comes back; the loops go round a whole number of times.
8. **Tests on made-up time**: 21 pictures of each scene, 15 seconds apart, without colour drift: each unlike all before it, and each nearer to its own scene than to others.
Order: engine and Globe, Cable, Hall, Lava; then the rest, theme by theme. A scene that cannot hold five minutes leaves the walk (`aside`) and stays under Scenes.

## Order
1. Shader, walk, four scenes, Evolve; push. 2. All scenes, colours, entries, controls. 3. Sound: beat, file, microphone. 4. Export: a film, or a loop that closes. 5. Tests, a fresh reviewer, repairs.

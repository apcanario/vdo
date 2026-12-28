# Play: the page, and what a wrapper has to give it

The picture has the whole place, edge to edge. The keys lie on its lower edge and go away after 5 seconds without a touch on them. A square key at the lower right, 48 px with a sign of sliders, brings them back; that touch does nothing else. **Full**, behind the tempo, sends them away at once and takes the bars of the browser away too, where it may. A touch on the picture always plays it.

![Before and after](play-view.png)

It has two layouts and changes between them by itself:
- **One screen:** all that stands above and in the next two tables.
- **Two screens** (a TV on the cable, or the window Output on a computer): the TV has only the picture, and this screen is the desk. All 31 keys stand there at once, 64 px or more, and they stay. The small picture has the shape of the other screen and is the pad: what the finger does there happens at the same place on the TV. Upright, Loop is the sixth key beside the effects and Colour stands beside the tempo. On a screen under 389 px the effects have no room for Loop: there it takes a half of Colour, higher up and farther from the thumb. Cable out: the first layout is back in the same moment, and the film goes on.

![Two screens](play-two.png)

## With a mouse, and by keys
| A finger | The mouse | The keys |
|---|---|---|
| on the picture: hold, drag | the left button: hold, drag | Tab to the picture, the arrows move a mark (Shift: long steps), Enter is the finger for as long as it is held |
| two fingers, apart and together | the wheel; it lets go a moment after the last step, and with Hold it stays | not by keys |
| two fingers that turn | the wheel sideways, or with Shift | not by keys |
| an effect, for as long as it is held; to the next one without lifting | the same | Q W E R |
| a swipe over the scenes | the same | Tab to the name of the theme, Enter |

From 900 px on no text is under 14 px. `tests/page/desktop.mjs` holds it.

![The desktop, before and now](desktop.png)

## On the bar: a scene, colours, the tempo
![A change beat by beat, before and now](bar.png)

**A scene stands on the bar.** Its pad waits and beats. Three beats before the bar the way there begins: one beat each for the loop that runs home, the door out and the door in; in Liquid two doors of a beat and a half. On the bar the new shape stands, and it has its own colours in the same moment. A pad that is hit with less than two beats left means the bar after, because a faster way would be a cut. So it takes two to six beats, and the first movement is seen after three at most. Another theme comes over the last picture on the next bar, as before.

**Colours.** The key Colour, beside Loop, shows the colours that are on: ground, form, accent. A touch opens all palettes of the theme, up to 24. A touch on one: it waits for the bar, the key beats and a line fills, and on the bar the whole picture has it. The same touch again takes it back. They stay open for the next one, 12 seconds without a touch; a touch on the picture closes them. On the desk they lie over the themes and the scenes, and go after one is chosen.

| Meanwhile | What happens |
|---|---|
| a scene waits too | both come on the same bar, whichever was touched first, and the scene has the colours that were chosen. Else a scene brings its own; to keep the ones of now, touch them while it is on its way |
| the scene after that | it brings its own colours again |
| another theme | what waits is gone: it has other palettes |
| Freeze | the scene stands and does not change; colours alone come on their bar all the same. A scene that waits or is on its way stands on a bar after Freeze, and its colours with it |
| Watch, Keep | the film goes on in the colours that are on. A scene that has left the old one goes along, with its colours; what still waits is over |

**The tempo by one.** Behind the tempo, on both sides of Tap: - and +. Each touch is one beat in a minute, between 40 and 160, and the bar stays where it is. As a tap it is stronger than the ear. Watch has 101 steps of Speed for these 121 tempos, so on the way back some are one off (117 becomes 116).

![The keys, before and now](bar-keys.png)

`node tools/bar.mjs` makes both pictures. On a keyboard: C the colours, + and - the tempo.

## Loop: a bar of the finger, again and again
One key, 60 x 48 px, on the rows at the left edge. One touch, and the rest goes by itself:

| It shows | What happens | A touch on it |
|---|---|---|
| a ring, `Loop` | nothing | it waits for the next bar |
| the ring, `Wait`; it beats, and a line fills until the bar | up to four beats | cancels |
| a red disc, `Rec`; a red line runs through the bar | four beats of the fingers are recorded | cancels |
| a square on white, `Stop`; a dark line runs through each bar | the same moves come in every bar | stops, and what was recorded is gone |

Red stands here only while it records. A bar with no finger in it ends by itself, and a line says so. While the rows are away the key stands in the corner across from the square key, but only when it has something to stop; a touch there does not bring the rows. On a keyboard it is L.

![Before, waiting, recording, repeating](loop.png)

A film of it: `loop.gif` (`node tools/loop.mjs` makes both).

What is recorded: one finger or two, where they are, when they come down and go up. The effects and the pads are not in it.

| Meanwhile | What happens |
|---|---|
| a finger on the picture | it is stronger. When it lifts, the bar goes on where it is by then |
| Hold | it keeps what a live finger left, and the repeat waits behind it until Hold goes off. Hold alone changes nothing in the repeat. A finger that Hold kept while the bar was recorded stays in the recording too |
| Glitch, Zoom, Invert | they lie over the repeat; Zoom goes to its finger |
| Freeze | the scene stands, and the finger of the repeat goes on in it, as a live one does |
| another scene or theme | the repeat goes on, and the new one answers in its own way |
| the tempo, by Tap, Mic or File | the repeat has the new tempo. When the bar moves, it runs a little faster or slower until it is there, and never jumps. A bar that is recorded meanwhile still gets its four beats |
| Beat | the repeat goes on, on the beat that is heard |
| the second window, the TV on the cable | they show the same. The cable may come or go meanwhile |
| the page is hidden for a moment | the repeat stands, and goes on. A recording does too, and its finger has let go there |
| Watch | the repeat goes on there, from the same place in the bar. When Play opens again it is still there, and its key says `Stop`. A bar that only waits or is being recorded is over |
| Keep, Export | **a recorded bar is kept with the film and is in the exported file**. A film that was kept before opens as it was |

### In Watch, in what is kept, in the file
![A film that was kept with a recorded bar, before and now](kept-bar.png)

The ring is the finger that was recorded; it is not in the film. `node tools/kept-bar.mjs <a dist of the version before>` makes the picture.

- **To take it away:** Play, Loop (it says `Stop`), Watch. Undo takes the way through Play back as one step. Watch has no key for it.
- Another scene, another theme and Next keep it, as in Play.
- An export begins where the film is, with the bar at its place. In a film that closes the bar goes round a whole number of times, so the end is the beginning; a film that goes to other scenes on its way can be no whole number of bars long, and then the bar goes a little faster or slower.
- With the sound Beat the drum stands under the finger as it did in Play.
- The limit of the flashes holds here too, in Watch and in the file, and over the join of a loop.
- When Play closes, Watch begins with the last picture of Play, and the limit goes on counting: what flashed in the last second of Play is not forgotten (`docs/play-closes.png`).
- When Play opens it begins black, and the limit counts that black too. Where it would be a flash too many, the last picture of Watch stands until the first one of Play is there (`docs/play-opens.png`). When no bar repeats any more, the light is held until the film has come whole for 1.1 s.

Over the bar line a finger that was held glides from its last place to its first one, in about a third of a second, with no blow.

## How much the keys cover, with one screen
| Place | At rest | With the keys |
|---|---|---|
| Upright, 412 x 780 | the square key | 17 % of the height: three rows of 44 px |
| Upright and low, 360 x 640 | the square key | 17 %: two rows, the pads show figures only, the name of the scene stands over them |
| On its side, 850 x 390 | the square key | 17 % of the area: the scenes along the edge, the effects over them at the right |
| Tablet, 1180 x 820 | the square key | 10 % of the area |

The keys Loop and Colour stand on the rows and are not in these numbers: each 0.9 % of the picture at 390 x 844, 1.3 % at 360 x 640, 0.3 % on a tablet. At their place, 121 px wide, the keys reach 48 px higher.

## Touches for each function, with the keys there (one more while they are away)
| Function | Touches |
|---|---|
| The 8 scenes, Glitch, Zoom, Invert, Freeze, Hold, Loop | 1 |
| Stop a bar that repeats, also while the keys are away | 1 |
| The next eight scenes, also of the next theme | 1 swipe on the pads |
| Any of the banks: the key with the name of the theme | 2 |
| Any colours of the theme: the key Colour | 2, then 1 for each other one while they are open |
| Tempo, one more, one less, Beat, Mic, File, Output, Watch: the key with the tempo | 2 |

They stay while a finger is on one of them, while a scene or colours wait for the bar, and while the keyboard has its focus there. An open panel stays 12 seconds.

## Play in another wrapper
`new Play(house)` in `src/play/page.ts`. Play knows nothing of the wrapper; `House` is all that it asks:

| Part | What |
|---|---|
| `box` | the element that Play fills. It has a size and `position: relative` (or `body`). Every size in `play.css` hangs on this box and not on the screen |
| `state()` | the film that Play takes over: the state of vdo (`St`) |
| `open()` | the page round it gives way |
| `close(work)` | it is closed: the film as it stands. The wrapper stores it, sets `host.on = true` and draws again |

- `play.open()` and `play.close()` go in and out. `doors()` at the end of the file is how vdo does it.
- Needed beside it: `src/play/play.css`, the colours of `.strip-frame` in `src/strip/strip.css`, and the font of the page.
- **One film at a time:** Play draws through the worker of `host`, and uses its sound. A second `Play` on the page is not possible.
- While it is open it listens to the keyboard of the whole window: 1 to 8, Q W E R, H, L, C, + and -, the space bar, Escape. A wrapper with keys of its own has to keep still.
- The limit of the flashes is in the worker (`src/engine/calm.ts`), so it goes along by itself.

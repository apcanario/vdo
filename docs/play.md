# Play: the page, and what a wrapper has to give it

The picture has the whole place, edge to edge. The keys lie on its lower edge and go away after 5 seconds without a touch on them. A square key at the lower right, 48 px with a sign of sliders, brings them back; that touch does nothing else. **Full**, behind the tempo, sends them away at once and takes the bars of the browser away too, where it may. A touch on the picture always plays it.

![Before and after](play-view.png)

It has two layouts and changes between them by itself:
- **One screen:** all that stands above and in the next two tables.
- **Two screens** (a TV on the cable, or the window Output on a computer): the TV has only the picture, and this screen is the desk. All 27 keys stand there at once, 64 px or more, and they stay. The small picture has the shape of the other screen and is the pad: what the finger does there happens at the same place on the TV. Cable out: the first layout is back in the same moment, and the film goes on.

![Two screens](play-two.png)

## How much the keys cover, with one screen
| Place | At rest | With the keys |
|---|---|---|
| Upright, 412 x 780 | the square key | 17 % of the height: three rows of 44 px |
| Upright and low, 360 x 640 | the square key | 17 %: two rows, the pads show figures only, the name of the scene stands over them |
| On its side, 850 x 390 | the square key | 17 % of the area: the scenes along the edge, the effects over them at the right |
| Tablet, 1180 x 820 | the square key | 10 % of the area |

## Touches for each function, with the keys there (one more while they are away)
| Function | Touches |
|---|---|
| The 8 scenes, Glitch, Zoom, Invert, Freeze, Hold | 1 |
| The next eight scenes, also of the next theme | 1 swipe on the pads |
| Any of the banks: the key with the name of the theme | 2 |
| Tempo, Beat, Mic, File, Output, Watch: the key with the tempo | 2 |

They stay while a finger is on one of them, while a scene waits for its bar, and while the keyboard has its focus there. An open panel stays 12 seconds.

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
- While it is open it listens to the keyboard of the whole window: 1 to 8, Q W E R, H, the space bar, Escape. A wrapper with keys of its own has to keep still.
- The limit of the flashes is in the worker (`src/engine/calm.ts`), so it goes along by itself.

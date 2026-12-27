# Only the picture on the big screen

Decided on 26 December 2026: the Android app with a second display, on a cable (USB-C to HDMI). The keys and the touch stay on the phone, the TV has only the picture.

## The TV on a cable
Two pages, both on the phone: the one that is played, and `index.html#output` on the TV. **The picture is never sent.** The TV page has a film of its own and takes each step that the phone takes, with the same numbers. So it is the same film, and it draws it itself, sharp and in its own shape.

The app gives both pages `window.VdoDisplay`:

| | |
|---|---|
| `state()` | JSON `{"state":"none"\|"ready"\|"on","w":..,"h":..,"hz":..}` |
| `open()`, `close()` | the TV page comes and goes |
| `send(text)` | to the other page. In order, none lost, up to 200 KB |
| `window.onVdoDisplay(json)` | the app calls it at each change of the cable |
| `window.onVdoDisplayMessage(text)` | the app calls it for each text of the other page |

What the pages say (`src/play/display.ts`), JSON with the kind in `k`:

| From | Text | When |
|---|---|---|
| TV | `ready` | it is loaded, or it has missed a step |
| phone | `start` | after `ready`, and when Play opens while the display is on: all that the film knows. Both sides begin anew from it |
| phone | `go` | each step, up to 60 in a second: its number, the clock, the seconds, what is heard, and what the hands did. About 100 characters |
| TV | `pace` | once a second: its pictures, how sharp, how late |
| phone | `bye` | Play is closed: the TV is black, and the display closes |

- **On the phone** Play changes to the desk: all keys, large, and a small picture that is the pad (`docs/play.md`, `play-two.png`).
- **The TV comes first.** While it is on, the phone draws every second picture with 60 % of its px. When the TV has less than 92 % of its pictures or is not sharp, the phone draws less still, in two more steps.
- The limit of the flashes looks at the pictures of the TV too, in its own worker.
- The key Output is on the phone only while there is a cable. When the cable is pulled, the phone goes on alone.
- **In Watch there is no such key.** Watch has another film (`host.ts`) that cannot be taken step by step; it would need the same work again. The way there: Play, then Output.

## On a computer
Output opens a second window that gets each picture from the first one, and the first one becomes the desk. It begins with the picture that the first one has, and keeps it at another size, so it is not black while the limit of the flashes holds pictures back. Full screen: a tap on it. The first window must stay visible, because a browser stops a page that is covered. A page inside another page may not be allowed to open one; Play says so.

## Tried, measured, only read
- **Tried** in Chromium with two real pages and a stand-in for the app: after touches with two fingers, effects, Hold, taps, scenes and the beat, all that the film knows is the same on both, to the last number, in all four themes. A page that is loaded again and a lost step begin anew.
- **Measured** on the machine of the tests, which has no graphics chip: the TV page shows 57 to 60 pictures in a second at 960 x 540 with 63 % of the sharpness, about 30 ms after the step on the phone; the phone page then draws 15. A test holds it under 200 ms.
- **For the native part:** the page on the phone sets the pace of both. It must not be slowed down when the display opens: Chromium does that to a page that is not in front.
- **The native part** (`DisplayPlugin.java`, `TvPage.java`): the first display that Android offers for a presentation; the page on it is the same `index.html#output` from the files of the app, under an address of its own. Android keeps the focus and the keys on the phone, and the phone stays awake while the TV is on. When the app goes to the back, the TV page closes, because its film would stand; Output opens it again.
- **Only read:** both web views of one app share one process for their pages. The pictures are drawn in workers, so that should do; if a phone does not hold 60, a profile of its own for the TV page (`ProfileStore`) is the first thing to try.
- **Known limit:** when Android ends that process, for memory or by a fault, the whole app closes, as each app with one web view does.
- **Not tried:** a real phone, a real TV, and if a phone holds 60 pictures in a second at 1920 x 1080 beside its own.
- Before a purchase: not every phone gives a picture through USB-C.
- The other ways, for later. A peer connection with the canvas as a stream: 35 ms in one machine, and the picture is compressed. Chromecast: read only; a Google page (no date) says that its receiver has no WebGL. Plain mirroring: the keys go away after five seconds, so it serves for one evening.

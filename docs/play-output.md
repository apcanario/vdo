# Only the picture on the big screen

A draft. Nothing here is decided.

**Recommendation: build it into the Android app, as a second display.** The phone keeps the keys. The TV or projector, on a cable or as a wireless display, gets a page of its own that has only the picture and draws it itself. It needs no server and no second device, and with a cable nothing is compressed. Until then: Play on a laptop, with **Output** in a window on the projector. That works now.

| Way | From a web page | Delay to expect | Tried or read |
|---|---|---|---|
| **A second window on a laptop** ("Output", built) | yes. A person moves the window to the other screen and taps it: full screen | none that can be seen: both windows get the same picture in the same moment | tried in Chromium with two windows. Not tried with a real projector, nor in Safari or Firefox |
| **The Android app with a second display** (`Presentation` of Android) | no, only the app: a small plugin of our own | cable: a picture or two. Wireless: more, like mirroring | read: the display can be HDMI or Wi-Fi. No ready plugin found. The phone must be able to send a picture through USB-C, and not each one can |
| **Chromecast by the Presentation API** of Chrome on Android | doubtful: the sources disagree on whether any page can be opened, or only a receiver that is registered with Google | touch to TV: a short way through the network | read only. A Google page (no date) says that the receiver has no WebGL; vdo draws with WebGL 2, so the TV could then not draw it itself |
| **A peer connection, the canvas as a stream** | yes, to a second device with a browser; the two must find each other first (a code, a small server) | 35 ms in the middle and 59 ms for the slow ones, in one machine with no network. Wi-Fi adds to it | measured here, 960 x 540. The picture is compressed: grain and fine lines suffer most |
| **Plain mirroring** (Cast screen, Smart View, cable) with the keys hidden | yes, but the phone then has no keys: only the touch on the picture is left | often a tenth of a second and more (general knowledge) | not tried. A way out for one evening |

**Send the controls, not the picture.** One picture of vdo is 1 to 81 KB as numbers (measured), a touch about 40 bytes. A film is a pure function of seed, time and sound, so a second page that gets the start and then only the touches draws the same one, sharp and in its own shape.

## What "Output" does today
- One tap opens the window, a second one closes it. The film then has the shape of that window, and the first window shows all of it.
- The key Output is there only on a computer: on a phone or a tablet the new window would lie over the first one.
- The first window must stay visible: a browser stops a page that is covered or in the back.
- In a page inside another page (a private page on claude.ai) the browser may not allow a second window. Play says so then.

## The next step, if this way is taken
1. Look whether the phone gives a picture through USB-C, with any adapter: ten minutes, no code.
2. If yes: the plugin with a second page. If no: the same page in a browser at the projector, with the touches through a peer connection.

Read, as extracts of a search; the pages themselves were not reachable from here: `developer.android.com` (Presentation, DisplayManager), `developers.google.com/cast` (receiver, UX guidelines), the `blink-dev` threads on 1-UA mode, `developer.chrome.com/blog/presentation-api`.

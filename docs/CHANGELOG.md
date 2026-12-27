# Changelog

The format is [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- The privacy page has the heading Copyright: all rights reserved, no training of AI on this work and no mining of it for text and data. The page and the app carry the mark `tdm-reservation` in their head, which says the same to a machine. `public/privacy.html`, `index.html`. <!-- PV-14 · 2026-12-27 · 19:58 to 19:59 UTC · 2 min -->
- The privacy page has the promise of the owner: no data is ever gathered, and neither the app nor what is made with it trains AI or large language models. The app is unchanged. `public/privacy.html`. <!-- PV-2 · 2026-12-27 · 19:26 to 19:29 UTC · 4 min -->
- A recorded bar of Loop is kept with the film: it repeats in Watch, in what is kept and in the exported file, on the beat and within the limit of the flashes. Before, it ended when Play closed. A film that was kept before opens unchanged, and a film with no bar is the same as before, to the pixel, also as a file. Also: the limit of the flashes counts a slow change of light that began more than a second ago. `docs/play.md`, `docs/vdo.md`, `docs/kept-bar.png`. VD-9.3 · 2026-12-27 · 17:04 to 18:16 UTC · 72 min.
- Play: a new scene stands on the bar, with its own colours, where it stood up to four beats after it before; a pad that is hit less than two beats before a bar means the one after. The key Colour: any palette of the theme waits for the bar and comes on it. The tempo by one more or less, beside Tap. Cells, a new scene of Liquid, on the pad that was still empty; it is in Watch too. All other scenes are the same pictures as before. The other four parts of VD-9. `docs/play.md`, `docs/bar.png`, `docs/bar-keys.png`. VD-9.2 · 2026-12-27 · 15:36 to 16:39 UTC · 63 min.
- Play: the key Loop. One touch: it waits for the bar, records four beats of the fingers on the picture, and repeats them in every bar, on the beat, until one more touch stops it. A live finger plays over it. It goes on over another scene, theme and tempo, and to the second window and the TV. It is not kept with a film; a film with no recorded bar is the same as before, to the pixel. The first of the five parts of VD-9. `docs/play.md`, `docs/loop.png`, `docs/loop.gif`. VD-9 · 2026-12-27 · 14:08 to 15:03 UTC · 55 min.
- Export: a film of five minutes, the length 5 min beside 8, 15, 30 and 60 s. The file is written in parts on the disk, so the page holds no more for it than for one minute. A browser that cannot do that does not offer the length. The screen stays on while a film is made, and a film that is too large to share is saved. Films of up to 60 s are the same as before. `docs/long-film-length.png`, `docs/long-film-making.png`. VD-13 · 2026-12-27 · 10:25 to 11:43 UTC · 77 min.
- The Android project for Google Play, in `android/`: Save puts the film into Downloads, Share opens the share sheet, the TV on a cable has its page, and the whole screen and Back work as in a browser. A workflow makes a test APK of each push to `main`. The page in a browser is unchanged. Not seen on a real phone yet. `docs/play/README.md`. PL-20 · 2026-12-26 · 20:04 to 21:10 UTC · 66 min.
- A link to the privacy page in the settings, under the name of the app, as Google Play asks for it. It is nowhere on the picture. `docs/privacy-link.png`. PL-8 · 2026-12-26 · 17:36 to 17:39 UTC · 3 min.
- The whole screen, in Watch too: a square key on the picture, in Simple and in Advanced, gives the film all of the screen, without the bars of the browser where it may; the same key, Back and Escape bring the rest back. In Play it is the key Full. `docs/wake-key.png`.
- The picture of Play on a TV, for the Android app with a cable: the key Output, and the page `index.html#output`, which takes the same steps as the phone and draws the same film itself. See `docs/play-output.md`.
- The kit for Google Play in `docs/play/`: icon, feature graphic, twelve pictures, the listing as a draft, the answers for the forms, and what the Android project needs. A privacy page, `privacy.html`. The app is unchanged.
- Play, a first draft beside the app as it is: the picture is an instrument for one and two fingers, scenes on pads that come in on the bar, effects while a finger holds them, a tempo by taps or by ear, and a second window with only the picture (`docs/play-output.md`).
- Six scenes that have a relative in another theme (Tunnel, Waves and Smoke in Liquid; Sound bars and Waves in Brutalist; Swarm in Swiss). See `docs/similars.md`.
- The engine: a walk through scenes that become each other with no cut, a pure function of seed, time and sound, drawn by one shader from exact distances.
- The theme Swiss: sixteen scenes, eight sets of colours. Seven of the scenes show a body or a space with flat forms alone.
- The theme Phosphor: nine scenes of light on black with depth and an echo, eight sets of colours. The control Theme goes from one theme to the other. Echo and Middle are controls that only this theme has.
- 16 more palettes for Swiss (24) and 14 for Phosphor (22), and Ground: 19 grounds, light, strong and dark, under any palette. On a light ground the light of Phosphor becomes ink.
- Effects over any theme: grain, glitch, bokeh, old film, tape, print, glow. One on the strip with its strength, several over each other in Advanced; beats and high notes set them off.
- The theme Brutalist: eight scenes of heavy slabs that push, hit and crowd each other; four sets of colours.
- The theme Liquid: ink on water, seen from above. Four scenes; four sets of colours.
- The theme Phosphor: thirteen scenes of light on black with depth, smoke and an echo, eight sets of colours. The control Theme goes from one theme to the other. Echo and Middle are controls that only this theme has.
- Keep stores what is on the screen (`now` in the contract).
- Evolve, Next, Hold, Scene, Speed, Density, Size, Colour, Inks; the walk can go on to new colours.
- Sound from a small beat of its own, a file or the microphone. Bass is the size, high notes the detail; at most two swells in a second.
- The export: a loop that closes, or a film, as MP4 with its sound.
- `dist/vdo.html`: all of it in one file that asks no host for anything.

### Changed
- A kept film that is opened while another one plays stands at the moment that was kept, at once, and the old picture goes out over it. Before, the film went through a door to the start of that scene. `docs/kept-opened.png`. What Keep stores of a film of Phosphor in its first seconds is up to nine times smaller. What was kept before opens as it did, and all pictures and films are the same. The picture of the old film or theme no longer stays over the new one when the film is stopped while it goes out. VD-29 · 2026-12-27 · 11:54 to 12:34 UTC · 40 min.
- Density works in the scene Half circles: one half circle at 0, the circle in two halves at 50 as before, the same circle three across at 100. `docs/density-one.png`. On a strong ground eight palettes of Swiss that were black and cream alike show a colour of their own (`docs/strong-grounds.png`). Undo takes back a Keep. A film that was kept with Density away from 50, or with one of these palettes on a strong ground, looks different; one at 50 is the same. VD-14 · 2026-12-27 · 09:26 to 09:59 UTC · 32 min.
- The pictures for Google Play are new: twelve of the app as it is, in one frame with the colours of the icon, each with a few words of the listing, and a banner. `npm run store` makes all of them, and a test holds them to the limits of the store. `docs/play/`. STORE, time line at ICON.
- The app has a new icon, the one that the owner chose: the letters vdo in white and a blue circle on dark grey. It is in the browser tab, on the home screen, on Android (also as a themed icon in one colour) and in the store. Launchers that cut a shape get a form of their own, so nothing is cut off. The page, the name on it and the address are unchanged. `docs/icon.png`. ICON, STORE · 2026-12-26 · 22:40 to 23:24 UTC · 44 min.
- After installing, the name under the icon is `ks vdo`, in small letters (ks is Kuro Suite), on the web and on Android, and the title in the store begins with it. The name on the page, the package and the address are unchanged, and a browser sees the same app, so nothing that was kept is lost. KS-NAME · 2026-12-26 · 22:03 to 22:15 UTC · 12 min.
- The check `gate` runs the page tests in six parts, each with its own limit of 600 s, in place of one that nearly filled it. The same 116 tests, each once. They run on six machines at the same time: the check took 219 s in its first run, where it took 460 to 743 s before (`backlog/13-split-the-gate.md`). VD-20 · 2026-12-26 · 18:49 to 19:58 UTC · 69 min.
- The shared library is the newest one (toolkit `1b80b05`). When you come back to the page with Back, each control shows its real value. A note that slides in under a finger no longer takes the tap.
- In Play the picture is the whole screen. The keys lie on its lower edge in slim rows, cover 17 % of it, and go away after five seconds; a square key with a sign of sliders brings them back. A swipe on the pads goes to the next eight scenes. `docs/play.md`.
- Tunnel is drawn again: a flight through a bending tube of storm clouds, with a bright end that opens to stars. It comes with the colours Forge.
- Theme, then Scene, side by side on the strip: one list in place of two. A scene comes with its own colours, pace, form and next scenes; the ground, the effects, Evolve and Hold stay. Each has a plain name for what one sees. What was stored before still opens.
- A scene lives for minutes: it changes its camera, its count, its order and its weight along an arc of five minutes, with the beat on top, and stays that scene. Evolve says how long it stays: 0 for good, the middle about four and a half minutes, 100 about 25 seconds. The change to the next one takes several bars.
- The colours go over into related ones over the minutes. The control Colour drift says how far; 0 keeps them.
- The export begins with the picture that is on the screen, and a loop closes there.
- The repo began as a copy of a wrapper with other apps in it. It is one app now: the name opens the settings, and the strip has no change of app.

### Fixed
- The desktop is right at 1024, 1440 and 1920 px, by mouse and by keys (`docs/desktop.png`, `tests/page/desktop.mjs`). Advanced no longer pushes the whole page up when it opens; no text is under 14 px; a word that comes does not cover the views; the word on the desk of Play is whole; the key for the whole screen stands clear of the edge of a picture that fills its place, and is away in Kept. In Play the wheel is two fingers, and the picture can be played by keys. The right button of the mouse changes nothing, and Escape in Advanced keeps the focus. Below 900 px every page looks as before (`docs/desktop-phone.png`). The test of the flashes of a wild bar is three tests now, because it did not come to its end on the slower machines of GitHub, and in Watch it counts from the first moment in the place of another film. The two tests that compare the second window with the first take the mean of fields and not single points, with a stricter limit. <!-- DT-7 · 2026-12-27 · 20:32 to 23:30 UTC · 178 min -->
- Two page tests are no longer red at times on a slow machine. The one of the whole screen took the size of the picture before the page had laid it out. It and `Keep has the effects at their moment` gave a first picture 9 s, where up to 13.8 s were measured; they give it 30 s now. The app is unchanged. `backlog/21-late-frame.md`. VD-27, VD-30 · 2026-12-27 · 12:47 to 13:55 UTC · 68 min.
- A slow device: the page no longer stands still while the first picture of the film is made. After a tap on Play the picture that was there stays until then, where it was empty before. A start that plays by itself has no picture yet, and still begins empty. `docs/slow-start.png`. The test `Keep has the effects at their moment`, red on GitHub again and again, waits for that first picture with a limit that was measured. VD-27 · 2026-12-27 · 06:36 to 07:22 UTC · 46 min.
- Play, Output: the second window has the picture as soon as it opens. After quick presses of an effect it was black for up to 0.75 s while the first window had its picture, and black or too dark after another size of the window. The limit of the flashes is unchanged. VD-22 · 2026-12-27 · 06:04 to 06:26 UTC · 22 min.
- The limit of the flashes in Play let a picture pass each time the film got more or less sharp: with quick hands on an effect up to 5 flashes in a second came through on a slow machine. It now looks at every picture, and counts in the time of the person.
- The button Play was gone after a visit to Advanced, until the page was loaded again.
- The export: a film is exactly as long as it was asked for (8 s could become 6 to 24 s); "Screen" has the shape of the screen in Advanced too, where it was nearly square; the film stands while the export is open; no switch for a sound that is not there. `docs/export-panel.png` shows the panel before and now.
- Phosphor stayed not always under two flashes a second: Star flight, Sound bars, Knot and Smoke went to 2.5 with some seeds, at the ends of Speed, Size and the sound. There the sound moves the light less now; of what a scene starts with, only Star flight has another light in a beat. Bokeh and Glow above strength 50, and Glow beside Bokeh or Glitch, give way too. A test looks at each scene over many seeds.
- Blocks and Dots follow a hard beat a little less, so they do not flash more than twice a second.
- Swiss: no change between two scenes flashes more than twice a second with a hard beat and Next again and again; the grid no longer slips by half a cell while the camera moves.
- After an effect was on once, Tunnel, Smoke, Constellations and Swarm were drawn wrong until the page was opened again. A test turns each effect on and off and looks at each point.
- At most two flashes a second in Swiss also with Density and Size at 100. The test looks at each scene of each theme at the ends of Density, Size and Speed.
- Next is seen at once: the door that it opens leaves fast.
- "Screen" as the format saves the picture with the edges that the page shows.
- Undo after Next brings the scene before it back.

### Removed
- The other apps, their engines, fonts, recordings, tests and records.

### Fixed
- With a wide font the word Advanced was cut on a tablet.
- An export is not slowed down any more by the film on the page, which stands while it runs.
- On a slow device the film stays fluid: it is drawn with fewer pixels, and sharp again when it stands.
- Project template updated to v0.27.0-799-g29442dac.

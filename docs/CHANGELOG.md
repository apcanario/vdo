# Changelog

The format is [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- The engine: a walk through scenes that become each other with no cut, a pure function of seed, time and sound, drawn by one shader from exact distances.
- The theme Swiss: sixteen scenes, eight sets of colours, nine presets. Seven of the scenes show a body or a space with flat forms alone.
- Keep stores what is on the screen (`now` in the contract).
- Evolve, Next, Hold, Scene, Speed, Density, Size, Colour, Inks; the walk can go on to new colours.
- Sound from a small beat of its own, a file or the microphone. Bass is the size, high notes the detail; at most two swells in a second.
- The export: a loop that closes, or a film, as MP4 with its sound.
- `dist/vdo.html`: all of it in one file that asks no host for anything.

### Changed
- The repo began as a copy of a wrapper with other apps in it. It is one app now: the name opens the settings, and the strip has no change of app.

### Removed
- The other apps, their engines, fonts, recordings, tests and records.

### Fixed
- With a wide font the word Advanced was cut on a tablet.
- An export is not slowed down any more by the film on the page, which stands while it runs.
- On a slow device the film stays fluid: it is drawn with fewer pixels, and sharp again when it stands.

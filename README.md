# vdo

Moving pictures that are generated, with or without sound. Circles grow until the screen is one colour, triangles open in it and turn, and so on, without a cut and without an end. A working name.

- **Simple:** one huge strip under the thumb. Words slide above it and choose what it sets; the film changes in the same frame.
- **Advanced:** every control, in sections, one tap away.
- **Evolve:** 0 holds the scene, 100 goes on after each loop. **Next** goes on now. A tap on the picture holds the scene.
- **Sound:** a small beat of its own, a file, or the microphone. Without one the film has its own tempo.
- **Export:** a loop that closes, or a film, as MP4 with its sound.
- It works with no network and no account.

Two themes. **Swiss:** flat forms on a grid: dots, halftones, stripes, rings, quarter circles, triangles. **Phosphor:** light on black with depth and an echo: a tunnel, dunes, a ribbon, sound bars, stars, falling signs, a planet, a spiral, a cable, a time tunnel, glowing smoke, constellations, two galaxies.

## Work on it

```
npm ci
npm run dev                         # the page while you work
npm run check                       # types, tests, build, the page in Chromium
npm run build                       # dist/, and dist/vdo.html: all of it in one file
```
How it is made: `docs/vdo.md`. The strip and every control: `docs/start/strip/SPEC.md`. The words, all drafts: `docs/words.md`.

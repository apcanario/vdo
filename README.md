# vdo

Moving pictures that are generated, with or without sound. Circles grow until the screen is one colour, triangles open in it and turn, and so on, without a cut and without an end. Open it: https://apcanario.github.io/vdo/, or in hikite: https://hikite.org/video/

![Every scene over five minutes, one row for each](docs/five-minutes.jpg)

- **Play:** the picture under your fingers, scenes on pads that come in on the next bar, effects while you hold them, a tempo by taps. A first draft.
- **Simple:** one huge strip under the thumb. Words slide above it and choose what it sets; the film changes in the same frame.
- **Advanced:** every control, in sections, one tap away.
- **Theme and Scene:** five themes, 59 scenes. The fifth, Escape, has the eleven living pictures of the app escape. Each scene lives for minutes and changes all the time.
- **Evolve:** how long a scene stays: 0 for good, 50 about four and a half minutes, 100 about 25 seconds. **Next** goes on now. A tap on the picture holds the scene.
- **Sound:** a small beat of its own, a file, or the microphone. Nothing of it is sent or kept.
- **Export:** a loop that closes, or a film, as MP4 with its sound.
- It works with no network and no account. All that you keep stays in your browser.

| Theme | What it is |
|---|---|
| Swiss | flat forms on a grid: dots, triangles, tiles, stripes, cubes, a corridor, a swarm |
| Phosphor | light on black with depth and an echo: a tunnel, a ribbon, a galaxy, smoke, constellations |
| Brutalist | heavy slabs that push and hit: blocks, letters, towers, dominoes, walls that move as waves |
| Liquid | ink on water, seen from above: contour lines, drops, combed ink, smoke, a stream |
| Escape | the eleven living pictures of the app escape: tide, rings, light, wind, ink, drift, wave, aurora, sun, river, whirl |

## Work on it

```
npm ci
npm run dev                         # the page while you work
npm run check                       # types, tests, build, the page in Chromium
npm run build                       # dist/, and dist/vdo.html: all of it in one file
```
How it is made: `docs/vdo.md`. The strip and every control: `docs/start/strip/SPEC.md`. The words, all drafts: `docs/words.md`.

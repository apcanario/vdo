# One app, more than one theme

vdo is one app. Another home of it, such as hikite, gives only a theme: a folder. The film, the sound, the controls, undo, Keep and the export stand here, one time. The theme of vdo is empty (`src/front/theme.ts`), so its own page is as it was. This is not the Theme of a film (`src/themes/`): those are the same in every home.

## The build
`node tools/themed.mjs --theme <folder> --out <folder> --name <the name on the page>`

It works from any folder, also when vdo lies in `node_modules/` of another repo that has Vite. `dist/` is not touched. The words are those of `tools/build.mjs` in esc; that file is of the template here, so the build has its own.

| File of the theme | Takes the place of |
|---|---|
| `tokens.css` | `src/tokens.css` |
| `style.css` | `src/app.css` and `src/play/play.css` |
| `front/theme.js` | `src/front/theme.ts`: what a sheet cannot say |
| `front/parts.css` | nothing; it is optional and comes last |

`src/shell/rows.css` and `src/play/rows.css` (the pads) lie under `style.css`: it says where the places are. `tests/look/` is the smallest theme that works.

## What a theme can say
All of it stands in `src/look.ts`, with the answer of vdo for each.

| Word | What |
|---|---|
| `name` | the name on the page; `--name` sets it |
| `key` | the name of its settings and films in the storage |
| `from` | where the first ones are read; that place is never written |
| `layout` | `strip` is the frame of vdo, `rows` the named places |
| `slots` | html for the empty places `bar-start` and `bar-end` |
| `places` | which keys stand in `bar`, `own` and `second` |
| `groups` | the groups and their controls, by the ids of `src/mirrors/vdo/controls.ts` |
| `words` | other words for those of `src/words.ts` |
| `face` | the html in a key, such as a sign beside its word |
| `mode` | `own`: dark until one says light; `system`: as the device |
| `bar` | the colour of the bar of the browser |
| `still` | the film waits for Play |
| `offline` | the app keeps itself for a start with no network; off in a themed build, which has no `sw.js` |
| `start` | called one time, when the page stands |
| `drawn` | called when other rows stand in the places |

## The places
Each has `data-slot`. On a phone they stand from the top to the foot in this order.

| Place | What stands there | In Play, the page of the pads |
|---|---|---|
| `bar` | name, Undo, Keep, Play (the pads), Settings | the same; Undo and Keep are off |
| `picture` | the film | the picture that a finger plays |
| `own` | Next, Hold, Export | the five effects |
| `line` | the finer choice, or the slider | what the open group holds |
| `tiles` | what the group holds | the eight pads |
| `groups` | the groups | Themes, Colours, Tempo, Sound, Output |
| `foot`: `second`, `main` | the whole picture; Play and Stop, or Save while the export is open | Loop; Play and Stop |

- From 900 px (and 481 px high) the root has `data-wide`: groups at the left, all controls of the open one at the right, `line` is empty. Play keeps its rows.
- On a phone on its side (up to 480 px high) the picture stands at the left and the rows beside it.
- A row that can be wider than its place has `data-lane`, or is `.chips`: a theme that shows an arrow there puts it in `drawn`.
- Settings, Kept and Export are `.sheet`, with `data-is`. While a file is made the root has `data-making` and `--made`, 0 to 1. The main key has `data-on` while the film goes.

## What was hard, for the other three apps
1. **The same file runs in the worker.** The theme is in it, and a worker has no `matchMedia` and no `document`. So a theme may be a function, called in the page alone.
2. **A page that is drawn on a canvas takes no theme.** The strip draws its words itself. The panels of Advanced have real buttons and sliders, so the places use these. Look for the part of the app that has real elements, and put that into the places.
3. **The build of the template cannot be changed.** A file of our own calls Vite with one small plugin. It changes the address of two sheets and of one module. The app is not copied.
4. **Vite empties the folder of `--out`.** The build refuses one that holds the app or the theme, or lies in them.
5. **Keys that are made again lose the finger and the focus.** The frame of vdo makes them new at each change. In the places a key stays, and only its word changes.
6. **The proof comes first.** `node tools/screens.mjs <folder>` makes 300 pictures of the page round the film; run it before the first change and after each step. The film is held apart, by `tools/same.mjs`.

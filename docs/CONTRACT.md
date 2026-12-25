# The contract of a mirror

A mirror is one app of the suite: the engine of the real app, in the wrapper of the suite. The real app stays as it is and is not touched.
The types are the contract: `src/contract.ts`. This page says how to use them. It changes only with a yes from the conductor.

## What stands where

| Place | What | Who writes it |
|---|---|---|
| `src/contract.ts` | the contract | nobody, after step 1 |
| `src/mirrors/<app>.ts` | the mirror: one small file that names everything | the builder of that app |
| `src/mirrors/<app>/` | its parts, when one file gets long: `controls.ts`, `bench.ts` | the builder of that app |
| `src/mirrors/index.ts` | the list of mirrors and doors | one line for each app |
| `src/mirrors/differ.ts` | rows of SPEC.md with another place, each with its reason | one entry for each app |
| `doors/<app>.ts`, `doors/<app>.d.ts` | what the suite uses of the engine, and its types; the rest imports `#<app>` | the builder of that app |
| `apps/<app>/`, `apps/lock.json` | the engine as it came, pinned to a commit | only `node tools/apps.mjs take <app>` |
| `tests/page/<app>.mjs` | its tests in a browser | the builder of that app |
| `src/shell/`, `src/bench/`, `src/strip/` | the wrapper. It has no word about any app | the builder of the wrapper |

## The two rules

1. **The state is plain data, in two parts.** `work` is what a person makes: undo, Keep and the storage are about it. `desk` is how the hand works on it: the view, a lock, which part is tuned. A change of `desk` is kept, and it is no step of undo. The wrapper sees by itself which part changed, so a control only gives the new state.
2. **A control never draws.** `get` and `set` are pure and quick (8 ms at most, the strip calls `set` in the frame of the finger). What takes longer is a job, a drawing or a file, and runs on the bench.

## What a mirror says

| Part | Meaning |
|---|---|
| `id`, `name`, `does`, `engine` | who it is, and its folder in `apps/` |
| `start`, `read` | a new state; a stored one made whole. `read` never throws |
| `controls` | every control: `range`, `steps`, `mix` (any mix), `switch`, `text`, `colour`, `act`, `surface` (played with a finger), `group` (controls that depend on the thing of now) |
| `strip`, `first` | Simple: the ids on the strip, in their order. It can depend on the state, for example on the view |
| `sections`, `menu`, `views` | Advanced: sections with tabs, the menu of the app name, the row of views. A tab with `when` is there only then: the Lead tab of a layer in grv |
| `main` or `sound` | the big button: Shuffle as a function or a job, or Play and Stop |
| `second`, `keep`, `undo`, `locks` | the other buttons |
| `work` | how it draws. `at: 'bench'`: in the worker, the picture comes later. `at: 'page'`: in the page, in each frame while it sounds. Also what a tap on the picture does, and `small`: for which controls the picture stands a second time under the thumb |
| `work.full` | while it says true, the picture has the whole screen: for a picture that a person looks at with nothing round it. It opens when it turns from false to true. A tap on the picture, Enter and Escape call `tap` and always bring the wrapper back, and a change of app ends it. The app's own way into it is its `second` button, and that has the word of the wrapper for it, Full. In Advanced the word Full in the row of views does the same, as in every app. When `second` changes nothing, the wrapper shows the picture as it is on the whole screen, with Close |
| `jobs` | what takes time and gives a new state |
| `out` | the files, and the controls of their options. `busy`: a recording runs; the Export button then shows it and stops it |
| `gives`, `takes` | what goes to another app: a font, a picture, a sound |

A control names in `rows` the rows of section 10 of `docs/start/strip/SPEC.md` that it stands for. `npm test` reads that table and names each row that has no control, or stands in another place. Two controls can stand for one row: in rstr, Layout is seven near ones on the strip and a list by name in Advanced. The switch between Simple and Advanced goes from one to the other by the row.

`n`, the second value that a control gets, is what the last drawing said of itself (`Work.draw` gives it). It is `null` before the first drawing, so a control must be able to live with that.

The strip has only figures and short words. `short` is the word of a step on the strip when its name is long. `ahead: true` is for a control that changes the whole work in an app whose drawing takes longer than a frame: the wrapper then makes the work with the values beside the chosen one on the bench, one by one while no finger moves, and it follows the strip in the same frame. An app that draws in the page does not need it.

`there` is false when the thing of now has no such control. With a `why` it then stands closed at the end of its panel, so nothing is lost.

## The way of a font from fnt into rstr

fnt has `gives.font`: from its state it makes a gift `{ kind: 'font', from: 'fnt', name, files: [{ name: 'Name.ttf', bytes }] }` with `fontFile` of its engine. rstr has `takes.font`. The wrapper puts "Use in rstr" into the export of fnt by itself, takes the gift there, and goes to Type. Later changes follow: when a person goes back to rstr and the work in fnt is another one, the wrapper asks for the gift again and gives it to `takes.font` under the same name; of that answer it uses no state, so it is no step of undo.

## Add an app

1. `doors/<app>.ts` and `doors/<app>.d.ts`, and one line in `imports` of `package.json`. The engine is already in `apps/`.
2. `src/mirrors/<app>.ts`: `export default mirror<Work, Desk, Seen>({ ... })`. rstr is the example.
3. Its line in `src/mirrors/index.ts`. It then takes the place of its door.
4. `npx tsc && npm test`. The test says in words what is missing.
5. `tests/toy/mirrors.ts` shows an app that sounds, has views and is played with a finger; `tests/page/toy.mjs` shows what the wrapper does with it. `tests/real/font.ts` makes a font as fnt does.
6. `tests/page/<app>.mjs`, and its import in `tests/page.spec.mjs`. One test puts the mirror beside the real engine: the same settings, the same bytes. The two engines without a page of their own to ask (`rdr`, `fnt`) can be loaded from `apps/` in a page of the test.
7. `node tools/words.mjs`, then `npm run check`.

An engine that needs something of the world gets it at a door, never by a change in `apps/`. `src/mirrors/rstr/doors.ts` shows it: the fonts come out of a pack, no host is asked, and the databases have names of the suite, so those of the real app are safe when both stand at one address.

The build has one bundle: the worker runs the same file as the page. A dynamic import of an engine would make a second one, and `npm run build` then says so. Name that module in `doors/<app>.ts` too (`export { outlines } from '../apps/fnt/src/font/join.ts'` for fnt), and it comes in with the rest. `paper`, which fnt needs for it, is already in `package.json`.

The look: every corner square, no shadow, one point in the accent on what is on, dark grey as the start. `SPEC.md`, sections 2, 3 and 5. A mirror draws no component of its own.

An app with sound: `sound.play` is called only from a touch. It gets the hand too, for an app whose Play also changes the state. A sound may end by itself, by a timer or because the page is away: `playing` says so, and the button follows. `sound.leave` stops everything when another app comes to the front. A worker cannot sound, so its `work.at` is `'page'`. `src/mirrors/grv/groove.ts` shows an engine that has its own state: a control makes its change on a silent copy, and the same call goes to the engine that sounds.

## An app that uses another one

An app never reaches into another mirror. It says what it needs, and the wrapper lends it.

- `meet(others, hand)`: called each time the app comes to the front. Each of `others` has `used` (the person has made something in it), `mark()` (another word for each other work), `give(kind, work?)` (its work of now, or one that came with an earlier gift) and `sound`, when it can be heard.
- `hears(s)`: the app whose sound this one uses. The wrapper lets that one play on in the back. It gets its `leave` when the one in front goes away or hears another one, and when the page is hidden.
- `Sound.listen(ear)`: the context and the node through which all the sound passes. An app that makes its context anew calls for each new one only the ears that wait: who listens asks again at each Play. `Sound.beat()`: the tempo, or null.
- The gift `parts`: a picture as shapes, planes and letters with their places. rstr gives it, Video uses it (`docs/video.md`).

# The contract between an app and the wrapper

The wrapper came from a repo with several apps, and it can still hold several. vdo is the only one here. The types are the contract: `src/contract.ts`. This page says how to use them. It changes only with a yes of the owner.

| Place | What |
|---|---|
| `src/contract.ts` | the contract |
| `src/mirrors/vdo.ts`, `src/mirrors/vdo/` | vdo, and its parts |
| `src/mirrors/index.ts` | the list of apps |
| `tests/toy/mirrors.ts`, `tests/page/toy.mjs` | a toy with the parts of the contract that vdo does not use |
| `src/shell/`, `src/bench/`, `src/strip/` | the wrapper. It has no word about any app |

## The two rules

1. **The state is plain data, in two parts.** `work` is what a person makes: undo, Keep and the storage are about it. `desk` is how the hand works on it: the view, a lock, which part is tuned. A change of `desk` is kept, and it is no step of undo. The wrapper sees by itself which part changed, so a control only gives the new state.
2. **A control never draws.** `get` and `set` are pure and quick (8 ms at most, the strip calls `set` in the frame of the finger). What takes longer is a job, a drawing or a file, and runs on the bench.

## What a mirror says

| Part | Meaning |
|---|---|
| `id`, `name`, `does`, `engine` | who it is, and where its engine stands |
| `start`, `read` | a new state; a stored one made whole. `read` never throws |
| `now` | optional, for an app that goes on by itself: the state as it is seen now. Keep stores this one, so a kept thing is what was on the screen |
| `controls` | every control: `range`, `steps`, `mix` (any mix), `switch`, `text`, `colour`, `act`, `surface` (played with a finger), `group` (controls that depend on the thing of now) |
| `strip`, `first` | Simple: the ids on the strip, in their order. It can depend on the state, for example on the view |
| `sections`, `menu`, `views` | Advanced: sections with tabs, the menu of the app name, the row of views.  A tab with `when` is there only then |
| `main` or `sound` | the big button: Shuffle as a function or a job, or Play and Stop |
| `second`, `keep`, `undo`, `locks` | the other buttons |
| `work` | how it draws. `at: 'bench'`: in the worker, the picture comes later. `at: 'page'`: in the page, in each frame while it sounds. Also what a tap on the picture does, and `small`: for which controls the picture stands a second time under the thumb |
| `work.full` | while it says true, the picture has the whole screen: for a picture that a person looks at with nothing round it. It opens when it turns from false to true. A tap on the picture, Enter and Escape call `tap` and always bring the wrapper back, and a change of app ends it. The app's own way into it is its `second` button, and that has the word of the wrapper for it, Full. In Advanced the word Full in the row of views does the same, as in every app. When `second` changes nothing, the wrapper shows the picture as it is on the whole screen, with Close |
| `jobs` | what takes time and gives a new state |
| `out` | the files, and the controls of their options. `busy`: a recording runs; the Export button then shows it and stops it |
| `gives`, `takes` | what goes to another app: a font, a picture, a sound |

A control names in `rows` the rows of section 10 of `docs/start/strip/SPEC.md` that it stands for. `npm test` reads that table and names each row that has no control, or stands in another place. Two controls can stand for one row. The switch between Simple and Advanced goes from one to the other by the row.

`n`, the second value that a control gets, is what the last drawing said of itself (`Work.draw` gives it). It is `null` before the first drawing, so a control must be able to live with that.

The strip has only figures and short words. `short` is the word of a step on the strip when its name is long. `ahead: true` is for a control that changes the whole work in an app whose drawing takes longer than a frame: the wrapper then makes the work with the values beside the chosen one on the bench, one by one while no finger moves, and it follows the strip in the same frame. An app that draws in the page does not need it.

`there` is false when the thing of now has no such control. With a `why` it then stands closed at the end of its panel, so nothing is lost.

The look: every corner square, no shadow, one point in the accent on what is on, dark grey as the start. `SPEC.md`, sections 2, 3 and 5. An app draws no component of its own.

An app with sound: `sound.play` is called only from a touch. A sound may end by itself, by a timer or because the page is away: `playing` says so, and the button follows. `sound.leave` stops everything.

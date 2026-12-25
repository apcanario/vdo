## How work runs here (router, from the vault system/pipeline/router.md)
1. Read `.agent/profile.toml`, then `docs/NEXT.md`. Pedro's `Notes:` line and carried items come first.
2. Before you start, say in one line where the task should run (`system/pipeline/places.md` in the vault). If it can run cheaper with the same quality, say so and give the line to paste there.
3. Class the request: type `code`, `text` or `data` (default: the profile's `type`); size `trivial`, `row`, `bundle` or `product`.
4. Say in one line which stages will run. The list is in the vault's `system/pipeline/manifest.toml`: the type's stages, less the ones its size drops.
5. Open a stage file (`system/pipeline/stages/<stage>.md` in the vault) only when that stage starts. Do not read them all.
6. Ask one question only when the type is unclear. Otherwise decide and write one `Ruling:` line.
7. No "done" without fresh output of the profile's commands. Agents never run `commands.full`.
8. End each session: write `docs/NEXT.md` in the hand-off shape of `stages/record.md`. Every hand-off names the next step, its place and its model.

The process is defined in the vault, `system/pipeline/`. This repo holds only what is special to it.

# Suite — rules of this repo

One wrapper and one look for a set of creative apps, with the engines of the real apps inside.

The text above this heading belongs to the shared process (toolkit `template/`). The vault is the private repo with that process: a session that needs a stage file has it attached. Write this product's own rules below; an update keeps them.

## Stack
TypeScript, Vite, no framework: native elements in `index.html`, code and CSS in `src/`. Types only (`erasableSyntaxOnly`): no `enum`, no `namespace`.
- `lib/` (what a control does), `engines/`: copies from `apcanario/toolkit` with a lock. Never edit them: `npm test` finds it. How to take one more or a newer one: `template/README.md` there, "A new app".
- A file that the page loads by its address goes in `public/`. All else is imported. What is in neither way is not in the build.
- Logic goes in files with no page in them, with a test beside it: `src/<name>.test.ts`.

## Commands
- `npm run dev`: the page while you work, with no build.
- `npm run types`: the type check.
- `npm test`: the unit tests, and the locks of the copies.
- `npm run build`: writes `dist/`.
- `npm run check`: types, tests, build, and the rule pack on the built page (both themes, five widths), then a reload with no network.
- `sh scripts/guard/verify.sh`: what the check `gate` runs on a pull request.

## Product rules
- The files that the template owns are named in `toolkit/template/README.md`. Do not edit them here.
- The engines of the real apps are in `apps/`, as they came (`apps/lock.json`). Never edit one, never write one again. A newer one: `node tools/apps.mjs take <app>`. Nothing goes from here into the repo of an app.
- `src/contract.ts` is the contract of a mirror (`docs/CONTRACT.md`). It does not change without a yes of the person who conducts the run.
- The wrapper (`src/shell/`, `src/bench/`, `src/strip/`) has no word about any app.
- The finger never waits: what takes longer than 8 ms runs on the bench. A test measures it.
- Every row of `docs/start/strip/SPEC.md`, section 10, has a control. `npm test` names those that are missing.
- All words are drafts until Pedro says otherwise. `docs/words.md` is made by `node tools/words.mjs`. The name of the suite stands in `src/words.ts`.
- `dist/suite.html` is one file under 8 MB that asks no host for anything.
- The repo can become public: nothing private, no address of a session, no name of a model in any file.
- `public/packs/` holds the fonts of rstr; `tools/fonts.py` makes them again after a new take of rstr.

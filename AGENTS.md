## How work runs here (router, from the vault system/pipeline/router.md)
1. Read `.agent/profile.toml`, then `docs/NEXT.md`. Pedro's `Notes:` line and carried items come first.
2. Before you start, say in one line where the task should run (`system/pipeline/places.md` in the vault). If it can run cheaper with the same quality, say so and give the line to paste there.
3. Class the request: type `code`, `text` or `data` (default: the profile's `type`); size `trivial`, `row`, `bundle` or `product`.
4. Say in one line which stages will run. The list is in the vault's `system/pipeline/manifest.toml`: the type's stages, less the ones its size drops.
5. Open a stage file (`system/pipeline/stages/<stage>.md` in the vault) only when that stage starts. Do not read them all.
6. Ask one question only when the type is unclear. Otherwise decide and write one `Ruling:` line.
7. No "done" without fresh output of the profile's commands. Agents never run `commands.full`.
8. End each session: write `docs/NEXT.md` in the hand-off shape of `stages/record.md`. Every hand-off names the next step, its place and its model.
9. All text for Pedro follows the Minto Pyramid Principle: the main point first, then at most three points that do not overlap, then the proof under each.

The process is defined in the vault, `system/pipeline/`. This repo holds only what is special to it.

# vdo — rules of this repo

Moving pictures that are generated, with or without sound: one app, in a wrapper with one strip.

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
- `src/contract.ts` is the contract between vdo and the wrapper (`docs/CONTRACT.md`). It does not change without a yes of the owner.
- The wrapper (`src/shell/`, `src/bench/`, `src/strip/`) has no word about vdo. The engine (`src/engine/`) has no word about a theme. A theme is a folder in `src/themes/`.
- A film never cuts: two pictures that follow each other are never two scenes. Each door of a scene ends in a state that others share, and a test looks at it in pixels.
- A film is a pure function of seed, time and sound. No `Math.random`, no clock in `src/engine/` and `src/themes/`.
- At most two flashes a second of a large area, at every setting. A test measures it; its limit is never widened.
- The finger never waits: the page works less than 8 ms for a frame. A test measures it.
- Every row of `docs/start/strip/SPEC.md`, section 10, has a control. `npm test` names those that are missing.
- All words are drafts until the owner says otherwise. `docs/words.md` is made by `node tools/words.mjs`. The name stands in `src/words.ts`.
- Names of scenes and presets are our own: none of another product or a film.
- `dist/vdo.html` is one file under 8 MB that asks no host for anything.
- The repo can become public: nothing private, no address of a session, no name of a model in any file.

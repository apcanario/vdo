# doors

One pair of files for each app: `<app>.ts` names what the suite uses of `apps/<app>/`, `<app>.d.ts` gives its types. All else imports `#<app>` (`imports` in `package.json`).
`no-mp3/` stands in the place of the MP3 encoder that grv names: that one is under the LGPL and is not in the suite (`docs/grv.md`).
The types stand here by hand because the app has its own TypeScript rules; the code of the app is never checked, changed or copied by them.

---
id: 16-icon
type: code
size: S
state: done
blocked_by: []
touches: public/, tools/launcher.mjs, package.json, android/app/src/main/res/, docs/play/, tests/icon.test.mjs, src/shell/android.test.ts
needs_pedro:
place: C-cloud
model:
done_when: the icon that the owner chose stands wherever the icon of the app is outside the page, made by one command from one file, with a test for each file and its size
claim:
---

# ICON: the new icon
`public/icon.svg` is the drawing of the owner; a test holds it to the byte. `npm run icons` makes the rest: `tools/icons.mjs` (from the template) the square form, `tools/launcher.mjs` the round form (the drawing at 80 %), the Android files and the store icon. Only the middle circle of 66 of 108 dp is safe in every launcher of Android, so there the round form takes 88 dp. `docs/icon.png` shows it before and after in a round and in a squircle mask. Not seen on a real phone.

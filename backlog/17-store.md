---
id: 17-store
type: code
size: S
state: done
blocked_by: []
touches: docs/play/, tools/launcher.mjs, package.json, tests/store.test.mjs, tests/png.mjs
needs_pedro:
place: C-cloud
model:
done_when: one command makes the icon, the banner and the pictures of the store in the shared frame, and a test holds them to the limits of Google Play
claim:
---

# STORE: new pictures for the store
`npm run store`. `docs/play/frame.mjs` has the frame that all apps of the family share, `states.mjs` what each picture shows and its words, which stand word for word in `listing.md`. All pictures are upright: on its side the frame leaves the app a strip of 443 of 1296 points. A machine with no graphics chip draws the film with fewer pixels; the script keeps all of them, so the pictures are as sharp as on a phone.

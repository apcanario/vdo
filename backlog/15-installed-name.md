---
id: 15-installed-name
type: code
size: S
state: done
blocked_by: []
touches: src/words.ts, tools/words.mjs, public/manifest.webmanifest, capacitor.config.json, android/app/src/main/res/values/strings.xml, docs/play/listing.md
needs_pedro:
place: C-cloud
model:
done_when: the name under the icon after installing is KS VDO on the web and on Android, with a test, and a browser sees the same app as before
claim:
---

# KS-NAME: the installed name is KS VDO
KS is Kuro Suite. `INSTALLED` in `src/words.ts`; `src/shell/installed.test.ts` holds the manifest, the label of the APK, `appName` and the title of the store listing to it. Unchanged: the name on the page and in the tab, the package name, the address, the keys of the storage, and `start_url` and `scope`, by which a browser knows the app (the manifest has no `id`). The title of the tab is not the source of the installed name: the page links the manifest, and there is no `apple-mobile-web-app-title`. Only `dist/vdo.html`, a file with no manifest, has nothing but its title. Not seen on a real phone. Since 26 December 2026, 22:58 UTC, it is `ks vdo` in small letters, by the owner (with ICON).

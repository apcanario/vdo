# vdo on Google Play

Everything that the store page needs, and what is missing. State of 26 December 2026.

| What | Where | State |
|---|---|---|
| Name, short and full description, alt texts | `listing.md` | draft |
| Icon | `icon-512.png` | there: the icon of the app |
| Feature graphic | `feature-graphic-1024x500.png` | there |
| Pictures | `phone/`, `tablet-7/`, `tablet-10/` | there: 7 for phones (1080 x 1920), 2 for 7 inch, 3 for 10 inch, all upright |
| Answers for the forms | `forms.md` | there |
| Privacy page | `public/privacy.html` | https://apcanario.github.io/vdo/privacy.html, live. The link in the app: Settings, `Privacy policy` (`PRIVACY` in `src/words.ts`) |
| Package name | `capacitor.config.json` and `android/app/` | `com.apcanario.vdo`, a proposal. It can never change after the first upload, so say yes to it before that. All places: `git grep -l com.apcanario.vdo`, and the folder `java/com/apcanario/vdo`; `src/shell/android.test.ts` says when one was forgotten |
| Android project | `android/`, `capacitor.config.json` | there, see below; not seen on a real phone |
| Signed bundle | `release.yml` | **missing**: it needs the four secrets, step 1 below |

All of it again: `npm run store` (icons, build, pictures, banner), about five minutes; after a build, `node docs/play/shots.mjs phone/3` makes one. Look at each picture. `tests/store.test.mjs` holds them to the limits of Play. They are 9:16: Play refuses a side that is more than twice the other, so 1080 x 2400 would not go in.

## Missing
- The name on the page, `vdo`, is a working name (`src/words.ts`). Under the icon and in the title of the store the app is `ks vdo` (`INSTALLED` in the same file), by the owner.
- **Play is a first draft** (`docs/vdo.md`). If it changes, phone picture 7 and tablet picture 3 and one paragraph of the text change too.
- The look has been seen in a browser of this size, and not on a phone (`backlog/06-real-phone.md`).

## The Android project
The page of `dist/` in a web view (Capacitor 8.6.3), as in `apcanario/rdr`. `npm run build:android` builds the page and copies it into `android/`; `cd android && ./gradlew testDebugUnitTest assembleDebug` makes the APK (Java 21, Android SDK 36).

| Point | Where |
|---|---|
| 1, 2. Packages, `appId`, name, background | `package.json`, `capacitor.config.json` |
| 3. Target 36, Android 7 at least; the version from `package.json`, the code from `VERSION_CODE` (`release.yml` makes it from the version: 0.1.0 is 1000) | `android/variables.gradle`, `android/app/build.gradle` |
| 4. Icons: `npm run icons` draws them as forms from `public/icon.svg` (`tools/launcher.mjs`), so there is one file for all sizes; one colour for themed icons | `android/app/src/main/res/` |
| 5. The release path knows the project | `[release]` in `.agent/profile.toml` |
| 6. The test APK | `.github/workflows/apk.yml`, below |
| 7. The four secrets | **open, the owner's**: step 1 below |
| 8. No backup | `AndroidManifest.xml`, `allowBackup="false"` |
| 9. Save and Share | `OutPlugin.java`, and `src/shell/native.ts` on the page |
| 10. Microphone, not required | `AndroidManifest.xml`. Capacitor asks the person when the page asks for the microphone |
| 11. No `INTERNET` permission | **open**: it is still there, as Capacitor writes it. Take it out when one install has shown that the app starts without it |

- **Save** puts the film into Downloads. Before Android 10 that takes a permission for all files, which the app does not ask for: there Save opens the share sheet.
- **The TV on a cable** is `DisplayPlugin.java` and `TvPage.java` (`docs/play-output.md`).
- **The whole screen** is `WholeScreen.java`: the web view of Capacitor ends it in the same moment, and the page would go back to its keys at once.
- **Back** is a step of the page while it has one, as in a browser, and leaves the app after that (`MainActivity.java`).

### The test APK
Each push to `main` that changes the app makes one: https://github.com/apcanario/vdo/actions/workflows/apk.yml, the last run, at the bottom `vdo-debug-apk`, a zip with the APK, kept for 30 days. It needs a login at GitHub. Each run signs with a debug key of its own, because no key file stands in this repo: **remove the app from the phone before you install the next one**, and with it goes what you have kept in it.

## Pedro's steps, when the bundle is there
1. **Secrets.** https://github.com/apcanario/vdo/settings/secrets/actions, the four names above.
2. **Create the app.** https://play.google.com/console, *Create app*: the name, English (United Kingdom), **App**, **Free**, accept the declarations.
3. **Listing.** *Grow users > Store presence > Store listings*: paste `listing.md`, add the pictures. *Store settings*: category, tags, contact e-mail.
4. **Forms.** *Monitor and improve > Policy and programs > App content*: copy `forms.md`.
5. **Bundle.** https://github.com/apcanario/vdo/actions, the last run of `release`, at the bottom `release-aab`. *Test and release > Testing > Closed testing > Create new release > Upload*, and accept Play App Signing.
6. **Testers.** At least 12, in for 14 days without a break (https://support.google.com/googleplay/android-developer/answer/14151465). One list can serve all apps, at the same time.
7. **Production.** *Dashboard > Apply for production*.

**Not checked:** the screens of the Console (a button can have another name), the questions of the rating form, the app on a real phone.

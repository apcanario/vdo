# vdo on Google Play

Everything that the store page needs, and what is missing. State of 26 December 2026.

| What | Where | State |
|---|---|---|
| Name, short and full description, alt texts | `listing.md` | draft |
| Icon | `icon-512.png` | there: the icon of the app |
| Feature graphic | `feature-graphic-1024x500.png` | there |
| Pictures | `phone/`, `tablet-7/`, `tablet-10/` | there: 7 for phones (1080 x 1920), 5 for tablets |
| Answers for the forms | `forms.md` | there |
| Privacy page | `public/privacy.html` | https://apcanario.github.io/vdo/privacy.html, live after the merge |
| Package name | | `com.apcanario.vdo`, a proposal. It can never change after the first upload, so say yes to it before that |
| Android project, signed bundle | | **missing**, see below |

The pictures again: `npm run build && node docs/play/shots.mjs`. Phone pictures are 9:16: Play refuses a side that is more than twice the other, so 1080 x 2400 would not go in.

## Missing
- The name `vdo` is a working name (`src/words.ts`). Say yes to it before the first upload.
- **Play is a first draft** (`docs/vdo.md`). If it changes, picture 7 and one paragraph of the text change too.
- The look has been seen in a browser of this size, and not on a phone (`backlog/06-real-phone.md`).
- **A way to the privacy page inside the app.** Google asks for it from every app. A line in the settings that opens the page is enough. It is not built: this kit changes nothing in the app.

## The Android project: what has to be made
As in `apcanario/rdr`. The files under `.github/` are guarded, so they need a pull request with the label `guard-change`.

1. `@capacitor/android`, `@capacitor/cli` and `@capacitor/core` 8.6.3 in `package.json`, and `"build:android": "npm run build && cap sync android"`.
2. `capacitor.config.json`: `appId` `com.apcanario.vdo`, `appName`, `webDir` `dist`, the background colour of the page. The base of the build is relative already.
3. `npx cap add android`. In `android/variables.gradle`: `compileSdkVersion` and `targetSdkVersion` 36, which Play asks of a new app. In `android/app/build.gradle`: `versionName` from `package.json`, and `versionCode` from `VERSION_CODE`, or Play refuses the second bundle.
4. Launcher icons from the icon: foreground, background, one colour for themed icons.
5. `[release]` in `.agent/profile.toml`: `android = "android"`, `build = "npm run build:android"`.
6. A workflow like `apk.yml` of rdr, for a test APK of each push to `main`. `release.yml` is in this repo already: it builds the signed bundle `release-aab` when it finds the Android folder and the four secrets.
7. Four secrets in the repo: `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`: the upload key that the other apps have.
8. `android:allowBackup="false"` in the manifest, as grv has it. With `true`, Android can copy the storage of the app into the Google account of the person, and then the privacy page has to say so.
9. **Save and Share.** The page saves with a download link and `navigator.share`. The web view of Android has neither. So the Android project needs a small plugin that writes the MP4 to Downloads or opens the share sheet; `TakePlugin.java` in groovebox does it for an MP3.
10. **Microphone.** `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` in the manifest, and `android.hardware.microphone` with `required="false"`, or Play hides the app from devices without one.
11. **No `INTERNET` permission**, if one install shows that the app starts without it: nothing in the app needs it.

## Pedro's steps, when the bundle is there
1. **Secrets.** https://github.com/apcanario/vdo/settings/secrets/actions, the four names above.
2. **Create the app.** https://play.google.com/console, *Create app*: the name, English (United Kingdom), **App**, **Free**, accept the declarations.
3. **Listing.** *Grow users > Store presence > Store listings*: paste `listing.md`, add the pictures. *Store settings*: category, tags, contact e-mail.
4. **Forms.** *Monitor and improve > Policy and programs > App content*: copy `forms.md`.
5. **Bundle.** https://github.com/apcanario/vdo/actions, the last run of `release`, at the bottom `release-aab`. *Test and release > Testing > Closed testing > Create new release > Upload*, and accept Play App Signing.
6. **Testers.** At least 12, in for 14 days without a break (https://support.google.com/googleplay/android-developer/answer/14151465). One list can serve all apps, at the same time.
7. **Production.** *Dashboard > Apply for production*.

**Not checked:** the screens of the Console (a button can have another name), the questions of the rating form, the app on a real phone.

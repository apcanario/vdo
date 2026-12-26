# vdo: the answers for the forms of Google Play

Play Console: **Monitor and improve > Policy and programs > App content**. The words of a form can differ from these; the facts stay the same.

| Form | Answer |
|---|---|
| Privacy policy | `https://apcanario.github.io/vdo/privacy.html` |
| Ads | **No**, the app has no ads |
| App access | **All functionality is available** without special access (no login) |
| Target audience and content | **18 and over** only (proposal, as for rlx) |
| Data safety: does the app collect or share any of the required user data types? | **No** |
| Data safety, if it asks more | Nothing is sent, so nothing is encrypted on its way; nothing is kept by me, so there is nothing to delete |
| Advertising ID | **No** |
| Government app | **No** |
| Financial features | **None** of these |
| Health | **None** of these |
| News app, if asked | **No** |
| Microphone | `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS`. Both are in the manifest; the app asks the person only after a tap on Mic |
| Does the app contain flashing images? (if a form or a reviewer asks) | At most two flashes in a second of a large area, at every setting; tests in the repo measure it. The full description says that the pictures move fast |
| Type, price | App, **Free**, no purchases in the app |
| Category | **Art & Design** (the other choice: Video Players & Editors) |
| Tags | those that Play offers and that fit (art, video, music visualiser) |
| Contact e-mail (public) | `pedro.canario.92@gmail.com`, the address on the other privacy pages |

**Target age.** Each age group under 18 brings more rules, and a group under 13 brings the Families policy. The age group is not the content rating: the rating stays "for everyone". Leave **Restrict Minor Access** without a tick. The other choice is 13 and over.

## Content rating (IARC)
**Content rating > Start**: your e-mail address, category **All other app types**.

| Question | Answer |
|---|---|
| Violence, fear | No |
| Sexuality, nudity | No |
| Bad language | No |
| Drugs, alcohol, tobacco | No |
| Gambling, or a game like it | No |
| Users can talk, or see content of others in the app | No. A file goes out only when the person saves or shares it |
| Shares the place of the user | No |
| Sells digital goods | No |
| Is a web browser or a search engine | No |

Abstract pictures: dots, slabs, letters, light, ink. The app is made to flash at most twice in a second, and tests measure it. Expected: the lowest rating in each region (PEGI 3, ESRB Everyone).

## The proof, from the code (26 December 2026)

| Claim | How it was checked |
|---|---|
| No request in the code | A search of `src/`, `lib/`, `engines/` and `index.html` for each way to make one (`fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, an address with http): none. `sw.js` fetches files of the same site only |
| No request in use | `shots.mjs` says so when the page asks another host for anything. Twelve pictures, with a beat, Advanced, Export and Play open: nothing |
| What is stored | `localStorage`, keys `vdo.v1` and `vdo.v1.vdo` (`src/shell/store.ts`). No database, no cookie |
| The microphone | `src/mirrors/vdo/sound.ts`: the stream goes into the analyser of the page and nowhere else, and it stops with Stop. `out.ts` records it for a film only when the person exports with Mic |

Look at this again each time a library or a permission is added. It was read from the code and seen in a browser. The Android app adds the permission `INTERNET`, which nothing in it uses, and no library that sends anything: Capacitor and AndroidX alone (`android/app/build.gradle`).

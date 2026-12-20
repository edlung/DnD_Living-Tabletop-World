# Work Order — Offline Stage 1280: the native apps as offline shells

Authority: the owner's «Приступай к этапу 1280» of 2026-11-29 (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`,
`removal`); program `docs/OFFLINE_TABLE_PLAN.md` §10 (1280); ADR 0070, amended. Branch
`claude/offline-1280-native`, stacked on Stage 1270 (`claude/offline-1270-remove-online`).

## Deliver

1. **The client in the apps**: `apps/table/dist` copied into LTW DM, LTW Player (iOS, iPadOS) and LTW
   Player (Android) at build time and served from the app (`ltw://table` on iOS,
   `https://appassets.androidplatform.net` on Android); a build without the client fails with a
   clear message.
2. **No server**: the server sheet, stored origins, sign-in links, the microphone and notifications
   leave the shells; the Android app asks for no network permission.
3. **Heroes' codes**: a scanned or opened address carrying `#hero-<code>` opens the hero's card;
   LTW Player registers `ltwplayer://`, and the DM's book inside the app writes it in its QR codes.
   LTW Player's shelf offers "Scan a hero's code" and only players' screens.
4. **The TV** in LTW DM shows the bundled client's TV screen of the opened book.
5. **Saving the table's state** works inside the iOS apps (Save to Files).
6. **Checks**: the shared cases (`apps/native-shim/cases.json`) rewritten and read by the Swift and
   Kotlin tests; a browser journey for LTW Player's shelf; both apps built and walked in the iPad
   simulator, LTW Player in the Android emulator.

## Boundaries

No signing, TestFlight or Play upload (the owner's accounts). The table client's behaviour in a
browser does not change, except that its QR code inside an app carries `ltwplayer://`.

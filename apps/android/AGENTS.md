# LTW Player for Android (`apps/android`)

The players' app for Android phones and tablets (Stage 700b, `docs/adr/0070-native-apps.md`; offline
Stage 1280): a shell around the table client bundled in the app (`../table/dist`, built by
`pnpm run table:build`, copied into the `table/` assets by the `copyTable` task). Read the ADR's
Stage 1280 amendment first; the bridge's cases are `../native-shim/cases.json`.

| Concern                                       | Read first                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------ |
| The activity: start screen, links, Back       | `app/src/main/java/tech/vardahei/ltw/player/MainActivity.kt`             |
| The WebView, its navigation rules, the bridge | `Game.kt` (origin-restricted listener and document-start shim)           |
| The bundled client                            | `TableAssets.kt` (answers `https://appassets.androidplatform.net/…`)     |
| Heroes' codes, navigation decisions           | `Origins.kt`; tests `app/src/test/…/ContractTest.kt`                     |
| The page's messages                           | `PageMessage.kt` (strict; the shared cases)                              |
| Vibration                                     | `Alerts.kt`                                                              |
| The QR scanner                                | `ScanActivity.kt` (CameraX, ZXing)                                       |
| Look                                          | `res/values/colors.xml` (the client's tokens), `themes.xml`, `drawable/` |

- No network: the manifest asks for no `INTERNET`; `TableAssets` answers every request of the
  client's origin from the assets, and other web addresses open outside (Custom Tabs). The app
  stores nothing of its own; the table's state is the WebView's storage. No SDK, analytics or push.
- Links (`Origins.hero`; the scanner, the `ltwplayer` intent filter and `--es link` alike): any
  `https`, `http`, `ltw` or `ltwplayer` address whose fragment is `hero-<code>` (or `hero-<code>.<level>`) opens that hero's
  card in the bundled client; anything else is "not a hero's code". Never log a link: the hero's
  sheet rides in it.
- The page gets no microphone, camera, MIDI, protected media or location; the camera is the
  scanner's.
- The bridge exists only for the bundled client's main frame (`WebViewCompat.addWebMessageListener`
  and `addDocumentStartJavaScript` with that origin's rule); a WebView without them gets the "update
  the WebView" screen, never an unrestricted `addJavascriptInterface`.
- Pictures are GPT art (the UI kit's key art and emblem, the app icon); code draws only shapes.
- Build: `pnpm run table:build` in the repository first, then JDK 21 and the Android SDK
  (`ANDROID_HOME`): `./gradlew test assembleDebug lint`. A release key is the owner's:
  `keystore.properties` (ignored) names it.
- Swift's twin is `../ios`; keep the two shells' behaviour alike.

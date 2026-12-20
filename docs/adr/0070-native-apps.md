# 0070. Native apps: a shell around the server's client

- Status: Accepted (owner product decisions 2026-11-02 — approach, no push, tools, distribution —
  and owner-delegated decisions of `docs/NATIVE_APPS_PLAN.md`; record
  `reviews/OWNER_NATIVE_APPS_2026-11-02.json`). Supersedes `docs/FULL_GAME_PLAN.md` decision 19 for
  these apps; keeps decision 10 (no background push) and ADR 0036 §7 (credentials). Numbered 0070 so
  the rules program's ADRs (0045 onward, Milestone B) keep their sequence.
- Context: players want an app on their phone and the DM one on the iPad. The game is a web client
  that the server ships with its own version of the contracts, verified on Chromium and WebKit. A
  second implementation of its screens would trail every rule the server gains; a shell around the
  same client keeps one product and adds what only a native app can do.

## Decision

1. **The shell loads the chosen server's client.** LTW Player (iOS, iPadOS, Android) and LTW DM (iOS,
   iPadOS) host one web view each that opens the chosen server's origin — `https://ltw.vardahei.tech`
   unless the person chose another; development builds also open `http://localhost` and
   `http://127.0.0.1` on any port. A navigation stays in the view only within that origin; another
   `http(s)` address opens in the system browser (Safari's view, Custom Tabs); every other scheme is
   refused. New windows follow the same rule. The view keeps no history across launches (Android
   never saves its state; rotation and resizing keep the view) and is inspectable in debug builds
   only. A failed first load shows the shell's own start screen with Retry, the server and the
   scanner. Nothing of the game is computed, cached or stored by the shell.
2. **The bridge** is protocol version 1. At document start the shell installs `window.ltwNative`
   in the server's main frame only — `{ version, platform, app, features, post(message) }`, `app`
   being `player`, `dm` or `tv` — and delivers its own messages as `ltw-native` events on `window`.
   The page sends JSON objects with a `type`: `ready` (its listener is up; the shell answers with
   what it holds), `haptic` (`kind`: `alert`, `dice`), `awake` (`on`), `waiting` (`count`, 0–99),
   `scan`, `server`, `back-result` (`handled`), and from LTW DM's TV window `tv-code` (`code`, eight
   letters and digits as the server makes them), `tv-paired` and `tv-unpaired`; at most 1024
   characters. The shell sends `back` (Android's system Back) and, to the DM's page, `tv` (`state`:
   `absent`, `connected`, `pairing` with `code`, `paired`). The shell accepts a
   message only from the main frame of the chosen origin (iOS: the message's frame and its security
   origin; Android: an origin-restricted web message listener and document-start script, refused
   — "Update Android System WebView" — where the WebView lacks them), parses it strictly, ignores
   what it does not know, and never passes page text into native code paths that act on it. The page
   treats every feature as an enhancement and keeps its browser behaviour when no shell is present.
3. **Credentials and storage.** The session stays the HttpOnly cookie the server sets (ADR 0036 §7),
   held by the web view's cookie store as a browser holds it; the shell never reads it. API answers
   stay `no-store`. The shell stores only the chosen server's origin and the few last ones; no
   token, world data or URL with a fragment reaches its storage, logs or notifications. A scanned
   link is handed to the web view whole, where the client takes the token out of the address as in a
   browser (ADR 0036 §7, ADR 0042 §5).
4. **The scanner** is native (AVFoundation; CameraX with ZXing), because the page's
   `Permissions-Policy` denies it the camera and keeps doing so. It accepts an `http(s)` URL whose
   path is `/table`, `/join` or `/reset` with a fragment, or a bare origin; anything else is "not a
   table's code". A link of the chosen origin opens in the game; another origin asks first ("Connect
   to <host>?") and, confirmed, becomes the chosen server.
5. **Alerts without push.** `haptic` gives a vibration on every device the shell runs on (an iPhone
   too, which the page alone cannot); `awake` keeps the screen on (`isIdleTimerDisabled`,
   `FLAG_KEEP_SCREEN_ON`) while the page asks and the app is in front; `waiting` sets the app's badge
   and, while the app is out of view, a rise raises a local notification. Leaving the app with
   something waiting schedules one reminder a minute later, cancelled on return. A notification says
   "The table is waiting for you" in the device's language and nothing else; tapping it opens the
   app. Permission is asked when a play session first keeps the screen awake. No push service, no
   third-party SDK.
6. **The DM's TV.** In LTW DM an external screen (AirPlay or a cable) gets a non-interactive window
   of its own whose web view opens `/display` of the chosen origin in a website data store of its own
   (`WKWebsiteDataStore(forIdentifier:)`, persistent, separate from the DM's), so it holds only the
   display device's cookie and reads the PARTY perspective as any paired TV (ADR 0042); the external
   screen shows that window instead of mirroring the iPad. The display page reports its code to the
   shell, the shell tells the DM's page, and the Table screen sheet offers "Pair this TV" with the
   code shown — the DM still presses it. Unpairing and casting are the sheet's as before. iOS stops
   an app that leaves the screen, and the TV with it: the sheet says so. LTW DM declares multiple
   scenes (the game window and the TV's). Debug builds launched with `-ltwTvPreview YES` show the TV's
   window in a corner of the device's own screen, so the simulator's journeys exercise the TV where no
   external screen can be attached.
7. **Platform details.** iOS: WKWebView with sound that needs no gesture, inline media, no link
   previews or back-and-forward swipes, the outer scroll without bounce, the page's `alert`,
   `confirm` and `prompt` as native alerts, a reload when the web content process ends, the view
   inside the safe area over the client's ink colour. Android: one activity that handles its own
   configuration changes, edge-to-edge with the view inside the system bars and the keyboard, file
   choice for the page's file inputs, every other permission request denied, Back sent to the page
   first (it closes the topmost sheet as Escape does) and otherwise sending the app to the background,
   no cloud backup or device transfer of its data. iOS keeps WebKit's data out of backups too.
8. **Builds.** `apps/ios` holds `project.yml` (XcodeGen) and the generated project, a Swift package
   `LTWShell` shared by both apps, and the two apps' targets; `apps/android` a Gradle project (wrapper
   committed) with the player's app; `apps/native-shim/ltw-native.js` is the one shim both shells
   inject. No signing identity, team or key is in the repository (a local, ignored xcconfig and
   Gradle properties hold them). Release builds open only `https` origins.
9. **Verification.** The bridge's parsing and the URL rules have one table of cases
   (`apps/native-shim/cases.json`) run by the web, Swift and Kotlin tests; the web's hooks have unit
   tests and browser journeys with a stand-in shell (`tests/e2e/native-shell.spec.ts`); each app is
   built and run on the iOS simulator (iPhone, iPad with the TV preview) and the Android emulator
   against a local server. The shell logs states and hosts only (`tech.vardahei.ltw`), never a URL
   with its fragment.

## Amendments

- 2026-11-15 (owner request and answers of that day, `work-orders/NATIVE_TV_POLISH_2026-11-15.md`;
  report `reports/NATIVE_TV_POLISH_2026-11-15.md`). Protocol version 1 gains, additively:
  - **The TV's sound (§2, §6).** Nobody can press "Sound on" on a TV that only shows a window, so
    the TV's page (`features` now has `sound`) starts its sound without a press and shows no corner.
    The DM sets it on the Table screen sheet's TV panel: LTW DM's page (`features` has `tv-sound`)
    sends `tv-sound` (`on`, `volume` 0–100), the shell passes it to the TV's page as `sound` and
    says it again when that page is `ready`; the shell holds the last word in memory only and
    forgets it when the server changes. The DM's choice lives in the DM's browser storage, the TV's
    in its own dice settings.
  - **The microphone (§4, §7).** The table's voice (ADR 0060) works in the apps: the page of the
    chosen origin's main frame may capture audio, and only audio. iOS declares
    `NSMicrophoneUsageDescription` and grants the capture decision for the microphone alone (the
    system asks the person once); Android declares `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS`,
    asks the runtime permission and grants `RESOURCE_AUDIO_CAPTURE` alone. The camera stays the
    scanner's; the TV's window is refused everything. This replaces "every other permission request
    denied" of §7 for the microphone only.
  - **The workshop (§4).** A scanned or launching link may be `/workshop/join` with its token, as
    `/join` and `/reset` are. LTW DM's sign-in and campaign pages offer "Campaign workshop" (the
    app has no address bar), and in the apps the workshop offers "To the game".
  - **Notifications (§5).** Permission is asked when the table first waits for the person
    (`waiting` above 0) with the app in view, after the shell's own question ("Tell you when the
    table waits for you?"); "No, thanks" is remembered — one flag, the only thing the shell stores
    besides origins (§3) — and a permission already decided is never asked again.
  - iOS declares `NSLocalNetworkUsageDescription` for a table played from the DM's laptop
    (ADR 0061). In the apps the join page says "Only this app" for a seat without a login, and
    every page that names "this browser" to the person says "this app" (`native/shell.ts`
    `inApp`); a refused microphone points to the device's settings for the app.
  - Verified on the simulators and the emulator: the TV's sound word reaching the TV's own data
    store, the microphone in LTW DM on iPadOS and in LTW Player on Android (camera still refused),
    Android's two notification questions. Not verified: sound heard from a real TV, the iOS
    notification question, anything on hardware. Android's target SDK stays 36: no Android 17
    system image is published to test on.
- 2026-11-29 (offline Stage 1230, `docs/OFFLINE_TABLE_PLAN.md` §3, ADR 0076 proposed): LTW DM shows the
  local table client's TV. Bridge additions, parsed strictly on both shells and the web client
  (`native-shim/cases.json`): the page's `table-tv` (`book`, a pack id) and `table-state` (`data`, an
  opaque string up to 64 KiB, the only message allowed past 1 KiB), the shell's `table` (`data`). On
  `table-tv` the TV window loads `<origin>/#tv-<book>` in the default website data store (the table
  client holds no session; the DM's added books live there) instead of `/display` in its own; the
  shell passes `table-state` from either window to the other as `table`, unread. Features: LTW DM's
  game window `table-tv`, the TV window in this mode `table-tv`. The online `/display` path is
  unchanged. Verified on the iPad simulator (the TV window following the book); Android parses the
  new messages like iOS but has no LTW DM, and its tests were not run (no JDK on the machine).

### Offline Stage 1280 (2026-11-29): the apps carry the table client

The owner's «Приступай к этапу 1280» (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`, `removal`),
after the online product was removed (Stage 1270, ADR 0076). The apps no longer open a server:

1. **The client is in the app.** `apps/table/dist` (built by `pnpm run table:build`) is copied into
   each app at build time: on iOS into the `table` folder, served at `ltw://table` by a
   `WKURLSchemeHandler` (`TableScheme`); on Android into the `table/` assets, served at
   `https://appassets.androidplatform.net` by `shouldInterceptRequest` (`TableAssets`). Paths without a
   file (`/`, `/display`) get `index.html`; a path leaving the folder is a 404. The service worker is
   left out; the app itself is the offline copy. The Android manifest asks for no `INTERNET`.
2. **No server choice, no sign-in links.** §1's server sheet, §3's stored origins, §4's
   invitation, reset and table links, the microphone (§7, ADR 0060) and notifications (§5) go. What
   a scanned code or an opened link may do now is one thing: open a hero's card (offline Stage 1260),
   from any `https`, `http`, `ltw` or `ltwplayer` address whose fragment is `hero-<code>`
   (`Origins.hero`, the shared cases' `heroes`).
3. **`ltwplayer://`.** LTW Player registers the scheme (iOS `CFBundleURLTypes`, Android an intent
   filter); the DM's book inside LTW DM writes `ltwplayer://table/#hero-…` in its QR codes, since
   `ltw://table` exists only inside an app, so a phone's camera hands the code to LTW Player. In a
   browser the book writes its own address, which a phone opens in its browser.
4. **The TV (§6)** shows the bundled client: `ltw://table/display` (a quiet screen) until the DM
   opens a book, then `ltw://table/#tv-<book>` in the default data store; the online table display,
   its pairing and its own data store go.
5. **Features offered to the page**: LTW DM `haptics`, `awake`, `tv`, `table-tv`; LTW Player
   `haptics`, `awake`, `scan` (and `back` on Android). The shelf inside LTW Player shows "Scan a
   hero's code" and only players' screens.
6. **Saving the table's state** (a `blob:` download) goes to the system's "Save to Files" on iOS
   (`WKDownloadDelegate`).

### Offline Stage 1310 (2026-11-30): a hero's code may carry the table's level

A hero's fragment is `hero-<code>` or `hero-<code>.<level>` (one or two digits): the code holds the
campaign's sheet, the suffix the level the table has reached; the client recomputes the sheet by
the SRD tables (`apps/table/src/levels.ts`). `Origins.hero` on both platforms and the shared cases
accept the suffix and nothing else after it.

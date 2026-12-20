# LTW Player and LTW DM for iPhone and iPad (`apps/ios`)

The players' app and the DM's app (Stage 700c–d, `docs/adr/0070-native-apps.md`; offline Stage 1280):
shells around the table client bundled in the app (`../table/dist`, built by `pnpm run table:build`,
copied into the app's `table` folder by the "Bundle the table client" build phase). Read the ADR's
Stage 1280 amendment first; the bridge's cases are `../native-shim/cases.json`.

| Concern                                           | Read first                                                           |
| ------------------------------------------------- | -------------------------------------------------------------------- |
| The project (both apps, the package)              | `project.yml` → `xcodegen generate` → `LTW.xcodeproj` (committed)    |
| Heroes' codes, navigation, page messages          | `LTWShell/Sources/LTWCore/` (Foundation only); `swift test` on a Mac |
| The game window: web view, bridge, links, dialogs | `LTWShell/Sources/LTWShell/GameViewController.swift`, `Bridge.swift` |
| The bundled client (`ltw://table`)                | `TableScheme.swift` (WKURLSchemeHandler over the `table` folder)     |
| Start screen, look                                | `StartView.swift`, `Theme.swift` (the client's tokens, GPT art)      |
| Vibration, screen awake                           | `Alerts.swift`                                                       |
| The QR scanner                                    | `Scanner.swift` (AVFoundation)                                       |
| LTW DM's TV on an external screen                 | `TV.swift` (the book's `#tv-<book>`, `/display` until one is opened) |
| App lifecycle, scenes, backups                    | `AppDelegates.swift`; each app's `Info.plist` is generated           |
| The apps themselves                               | `Player/`, `DM/` (entry point, assets, localized names)              |

- No network: the client is served at `ltw://table` from the app's own files; web addresses open in
  Safari's view, anything else is refused. The apps store nothing of their own besides the TV
  window's data store identifier; the table's state is WebKit's storage, kept off backups. No SDK,
  analytics or push.
- The `ltw` message handler hears only the main frame of `ltw://table`. The TV's web view shares the
  default data store (the books the DM added are there).
- Links (`Origins.hero`; the scanner, `ltwplayer://` opened by the camera, `-ltwLink`): any `https`,
  `http`, `ltw` or `ltwplayer` address whose fragment is `hero-<code>` (or `hero-<code>.<level>`) opens that hero's card; the
  DM's book writes `ltwplayer://table/#hero-…` in its QR codes inside the app (LTW Player registers
  the scheme). Never log a link: the hero's sheet rides in it.
- The page gets no microphone or camera; the camera is LTW Player's scanner's alone
  (`NSCameraUsageDescription` in LTW Player only).
- The TV (offline Stage 1230): the DM's book posts `table-tv` with the book's id; `TVHub.showTable`
  loads `ltw://table/#tv-<book>` in the TV window; `table-state` / `table` pass the book's and the TV's
  messages across unread. A fresh TV window shows `/display` (a quiet screen) until a book is opened.
- Saving the table's state (a `blob:` download) goes to the share sheet's "Save to Files"
  (`GameViewController`'s `WKDownloadDelegate`).
- Pictures are GPT art (the UI kit's key art and emblem, the app icons); code draws only shapes.
- Debug builds (`LTWAllowsLoopback` YES) open the Web Inspector and take launch arguments for the
  simulator's journeys: `-ltwLink <url>`, and in LTW DM `-ltwTvPreview YES` (the TV's window in a
  corner of the screen).
- Build `pnpm run table:build` in the repository first, then with Xcode 27 and XcodeGen; the schemes are `LTWPlayer` and `LTWDM`, for example
  `xcodebuild -scheme LTWDM -destination 'generic/platform=iOS Simulator' build`. Signing is the
  owner's: `Config/Signing.local.xcconfig` (ignored) sets `DEVELOPMENT_TEAM`. Regenerate the project
  after editing `project.yml` and commit both.
- Kotlin's twin is `../android`; keep the two shells' behaviour alike.

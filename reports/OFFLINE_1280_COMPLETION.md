# Offline Stage 1280 — the native apps as offline shells: completion report

Work order `work-orders/OFFLINE_1280.md`; ADR 0070 (amendment "Offline Stage 1280"). Branch
`claude/offline-1280-native`, stacked on Stage 1270.

## Кратко по-русски

LTW Мастер и LTW Игрок больше не ходят на сервер: стол лежит внутри приложения. Мастер на iPad
открывает книгу, телевизор (второй экран) показывает её экран ТВ. QR-код героя в книге теперь несёт
ссылку `ltwplayer://`: камера телефона предлагает открыть её в LTW Игрок, и открывается карточка
героя с кубиками. В LTW Игрок на полке есть кнопка «Сканировать код героя». На Android приложение
вообще не просит доступ к сети. Сохранение состояния стола на iPad уходит в «Файлы».

## What changed

- **iOS** (`apps/ios`): `TableScheme` serves the `table` folder at `ltw://table`; a build phase copies
  `apps/table/dist` in (and fails without it). `GameViewController` opens the shelf, a hero's link,
  shows the start screen only while opening or after a failure, keeps the start screen away when
  only the fragment changes, saves downloads through "Save to Files". `TV.swift` shows
  `#tv-<book>` or `/display`. The server store, server sheet, microphone and the strings for them
  are gone; the camera's usage text is LTW Player's alone; LTW Player registers `ltwplayer`.
- **Android** (`apps/android`): `TableAssets` answers the client's origin from the `table/` assets
  (copied by the `copyTable` task); `Game` binds the bridge to that origin once; `Origins` is the
  Swift reading line for line (`hero`, `navigation`); no `INTERNET`, `RECORD_AUDIO` or
  notifications; the `ltwplayer` intent filter.
- **Shared cases** (`apps/native-shim/cases.json`): `heroes` (21 cases) and `navigations` (14) in
  place of servers and sign-in links.
- **Table client**: `src/native.ts` (which app, scanning, the hero's address); the QR code writes
  `ltwplayer://table/#hero-…` inside an app; LTW Player's shelf; the service worker only on
  `http(s)`.

## Checks

| Check                                                               | Result                                                                                                           |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `swift test` (LTWCore, the shared cases)                            | Pass: 5 tests                                                                                                    |
| `./gradlew test assembleDebug lint` (Android)                       | Pass                                                                                                             |
| `xcodebuild` LTWDM and LTWPlayer for the simulator                  | Pass                                                                                                             |
| Format, lint, typecheck, context budget, 161 unit tests             | Pass                                                                                                             |
| Table journeys (with the new LTW Player shelf journey)              | Pass                                                                                                             |
| LTW DM in the iPad simulator                                        | The shelf and the book open from the app with pictures; the TV window shows its quiet screen, then the book's TV |
| The hero's QR code read by macOS Vision from the simulator's screen | `ltwplayer://table/#hero-…`, 950 characters                                                                      |
| That link handed to LTW Player (iPad simulator), cold and warm      | iOS offers "Open in LTW Player"; the hero's card opens both times                                                |
| LTW Player in the Android emulator (no network permission)          | The shelf with the scan button; the link opens the hero's card                                                   |

**Adversarial pass.** A scheme handler path with `..` cannot leave the folder (the standardized path
must stay under it; Android refuses `.`/`..` segments); other hosts of `ltw:` are refused. The bridge
hears only the bundled origin's main frame. A text with a query, user info, spaces, markup or a
second `#` is not a hero's code. The page gets no microphone or camera on either platform.

**Not verified.** A real iPad with a TV over HDMI or AirPlay (the simulator's TV preview window was
used); a real phone's camera scanning the iPad's screen; Android's file save of the state (it goes
through WebView's download, unchanged since Stage 700); signed release builds. In the Android
emulator the shelf showed a band of stale paint near its top; it did not appear on iOS and is
checked in the responsive pass.

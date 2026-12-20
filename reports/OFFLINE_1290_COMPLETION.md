# Offline Stage 1290 — closing the offline table: completion report

Work order `work-orders/OFFLINE_1290.md`; the owner's «выполняй весь этап 1290»
(`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`, `closing`). Branch `claude/offline-1290-closing`
from main `7ab7cf6c`. The program's report: `reports/OFFLINE_TABLE_PROGRAM.md`.

## Кратко по-русски

У всех 53 книг теперь свои нарисованные кубики и значки способностей и навыков, каждая в стиле своей
кампании (сервис картинок останавливался на лимите и дорисовал остальное, когда лимит сняли). Все 53 книги пройдены в браузере целиком — без единой ошибки.
Приложения собираются в Release, Android-версия проверена в эмуляторе, найдена и исправлена ошибка
запуска по коду героя. Для вас готовы памятка на вечер за столом и шаги выпуска в магазины.

## What was done

- **Painted controls for the other 51 books** (1,581 pictures; Codex CLI, the OpenAI image model):
  each book's d20 first, in a material of its own world, then the other six dice with that d20
  attached and the 24 ability and skill icons, all in the campaign's house style and reference
  pictures. Imported at 128/120 px WebP into `campaigns/interface/table-ui/<id>/`; a book gets a whole
  set or none. All 53 books have them. The run stopped once at the image service's usage limit
  (after 892 pictures) and finished when the limit was lifted; originals, prompts and `import.mjs` in
  `~/Documents/living-tabletop-world-art/offline-table-books-2026-11-29/`.
- **Release builds**: LTW DM and LTW Player build in Release for iOS devices (unsigned); LTW Player
  for Android builds `app-release.aab` and a minified APK. The APK, signed with the debug key for the
  test only, runs in the emulator: the shelf, a hero's card from a link.
- **Fixed**: a hero's link that started the Android app showed the shelf (the card's load lost the
  race with the shelf's in the minified build); the link is now the first page.
- **`docs/OFFLINE_RELEASE.md`**: installing on the owner's devices, TestFlight, Google Play, the web
  version on any static host, the VPS.
- **`docs/OFFLINE_EVENING_RU.md`**: the guide for the evening at a real table and a table for the
  corrections.

## Checks

| Check                                                                                 | Result                                                                                    |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Contact sheets of six books' sets looked at                                           | Each set in its campaign's palette and materials; blank faces; one object per icon        |
| Painted sets in the built app (53 books)                                              | All 53: 7 dice in the tray and 31 pictures on the card, 0 broken                          |
| Every spread of every book (Chromium)                                                 | 53 books, 3,018 spreads: 0 empty pages, 0 broken pictures, 0 errors; the TV opens for all |
| Every fight                                                                           | 175 fights started, turned and ended; the TV shows the same board, no hit-point numbers   |
| Every hero                                                                            | 454 card openings (227 heroes by name and by code): 0 problems                            |
| Format, lint, typecheck, context budget, 161 unit tests, 35 table journeys            | Pass                                                                                      |
| `xcodebuild` Release (both apps), `gradlew bundleRelease lintRelease assembleRelease` | Pass                                                                                      |

**Not done, by its nature.** The owner's evening at a real table (`docs/OFFLINE_EVENING_RU.md`);
signing and uploads (the owner's accounts); hosting the web version; the built-in Ravenford and
Hollowmere stay closed until the owner reads their books.

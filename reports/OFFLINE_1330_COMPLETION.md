# Offline Stage 1330 — the library on the device: completion report

Work order `work-orders/OFFLINE_1330.md`. Branch `claude/offline-1330-library`, stacked on Stage 1320.

## Кратко по-русски

Все 53 книги теперь сразу на полке. В LTW Мастер они внутри приложения, без сети и без файлов. На
полке есть поиск по названию, пять групп жанров («Детективы и нуар», «Тёмное и готика»,
«Фантастика», «Лёгкие и семейные», «Фэнтези и приключения») и выбор числа игроков: остаются книги,
написанные для такого стола. В веб-версии первая книга работает без сети сразу, а любую другую мастер
сохраняет для игры без сети одной кнопкой, пока сеть есть. LTW Игрок носит только стартовую книгу:
игрокам хватает QR-кода героя.

## What changed

- `scripts/table-packs/build.ts --library` (`pnpm run table:library`): every book under
  `packs/<id>/` with `files.json`; `precache.json` with the starter; the starter first in the index.
  Packs carry `genre` and party `sizes` in their shelf entries.
- `offline-worker.ts`: a library build precaches only the starter books; `ltw-table-books` survives
  new builds.
- `apps/table/src/packs/keep-books.ts`, `packs/families.ts` (+ tests), `library-find.ts`; the shelf's
  grid moved into `.shelf-grid`; `styles/library.css`; a search icon.
- iOS build phase and Android `copyTable`: LTW Player keeps only the books `precache.json` names.
- `docs/OFFLINE_RELEASE.md`, `docs/OFFLINE_EVENING_RU.md`, `apps/table/AGENTS.md`.

## Checks

| Check                                                   | Result                                                                                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm run table:library`                                | 53 books, `dist` 523 MB; the service worker's first-open list: the app and the starter book (166 files)                                            |
| LTW DM / LTW Player (iOS simulator build)               | 484 MB with 53 books / 20 MB with the starter; Android LTW Player 22 MB, the starter only                                                          |
| LTW DM in the iPad simulator                            | The shelf with 53 books, the search and chips; «Фантастика» → «Книг: 4 из 53»                                                                      |
| Family grouping of the 53 genres                        | noir 15, fantasy 13, dark 11, light 10, sci-fi 4 (`families.test.ts`)                                                                              |
| Journey `tests/table/library.spec.ts`                   | The filter by family, size and name; a book kept offline (cache holds its files, the mark stays after a reload) — Chromium; WebKit runs the filter |
| Format, lint, typecheck, unit tests, all table journeys | Pass                                                                                                                                               |

**Not verified.** Keeping a book in Safari on a real iPhone; the web version on a real host.

# Offline Stage 1210 — the local client's frame: completion report

Work order `work-orders/OFFLINE_1210.md`; program `docs/OFFLINE_TABLE_PLAN.md` (§8, §10, §11 answered);
the owner's word and answers `reviews/OWNER_OFFLINE_TABLE_2026-11-29.json` (`integration`). Branch
`claude/offline-1210-frame`, stacked on `claude/offline-table-astra-dice-all` (Stage 1200 and the
demo's corrections).

## Кратко по-русски

Новое приложение стола `apps/table` встало рядом с онлайн-продуктом. Оно открывается полкой книг. С
приложением идёт стартовая книга «Маяк Между Ветрами», другие добавляются из файла `.ltwbook` и
хранятся на устройстве. Книгу можно убрать, а состояние стола — сохранить в файл и загрузить обратно.
После первого открытия приложение и книги открываются без сети. Книга мастера, телевизор и экран
игрока — те, что вы видели в демо. Кубики и звук вынесены в общие пакеты, онлайн-клиент работает
как раньше.

## What was built

- **`packages/dice`** (`@ltw/dice`: solids, landing on a value, mesh, physics) and **`packages/sound`**
  (`@ltw/sound`: the synthesized knocks, the chime, the audio context) moved out of `apps/web`
  unchanged with their tests. `apps/web` imports them; its first bundle is the same size as before
  (1,853.70 kB) and the physics stays in the lazy `engine` chunk. ADR 0004 amended; the
  boundaries (`workspace-boundaries.json`) list both packages and the new app.
- **`apps/table`** (`@ltw/table`): the demo's code (TypeScript modules, Vite, no React — plan §8 as
  amended) with the shelf as its first screen, its own `tsconfig` in `pnpm run typecheck`, its
  `AGENTS.md`, lint coverage, a manifest and icons for installing it.
- **Book packs**: `apps/table/src/packs/format.ts` reads and writes `.ltwbook` (a small header and the
  files one after another; every path, type, size and the id checked before a byte is trusted);
  `scripts/table-packs/build.ts` (Node and sharp, cached) makes them from the repository — the two
  books of the demo in this stage (Lighthouse 12.4 MB, 153 files; Crown 11.3 MB, 164 files). A
  book that names a picture its pack lacks fails the build.
- **The library**: the starter book shipped as files (`public/packs/`), added books kept as their
  file's bytes in IndexedDB (Safari refuses some `File` objects in IndexedDB; bytes it keeps), their
  pictures served as object URLs; a book added with a starter's id replaces it on that device.
- **State on the device**: the demo's keys under `ltw-table:`, saved to and read from a JSON file;
  reading takes only keys with that prefix whose values are JSON.
- **Offline**: the build writes `sw.js` with every built file (app, fonts, icons, the starter book)
  in a cache named by the file list, so a new build replaces it.
- **The painted controls** (dice and ability and skill icons) moved from the demo into
  `campaigns/interface/table-ui/<book>/` and travel in each pack's `ui/`.
- **CI**: a new job "Table client (build and journeys)" (packs, build, journeys in Chromium and
  WebKit on an iPad); `CI passed` waits for it; `scripts/ci-local.sh` runs the same steps.

## Checks

| Check                                                                       | Result                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm run format:check`, `pnpm run typecheck` (repository and `apps/table`) | Pass                                                                                                                                                                                                                              |
| `pnpm run lint` (whole repository)                                          | Pass                                                                                                                                                                                                                              |
| `pnpm run context-budget`                                                   | Pass: 3,086 files, none over the target                                                                                                                                                                                           |
| `pnpm run test` (unit)                                                      | Pass: 624 files, 5,140 tests, the new pack, path and state-file tests among them                                                                                                                                                  |
| Architecture tests                                                          | Pass; one rule now lets a bundler's config import a build tool (`vite.config.ts`), application code still may not                                                                                                                 |
| `apps/web` production build                                                 | Pass; first bundle unchanged in size, physics in the lazy chunk                                                                                                                                                                   |
| `pnpm run test:table` (Chromium, iPad WebKit)                               | 5 pass, 1 skipped by design (the offline open, Chromium only: Playwright's WebKit runs no service worker)                                                                                                                         |
| By hand in Chromium                                                         | The shelf; a book added from its file opens with every picture (0 broken), its painted dice (7) and skill icons (18); the state file downloads; after one open, the shelf, both books and the DM's book open with the network off |

**Adversarial pass.** A pack is untrusted input: paths `..`, absolute, duplicated, of another type,
out of the data, an SVG, a missing `book.json`, a wrong id or format — all refused with a reason
(unit tests); the one place a book's word reached markup unescaped (the QR code's label) now goes
through `esc`. A state file cannot write keys outside the table's prefix or non-JSON values. A
second book with a starter's id replaces it only on that device. Not covered yet: a pack too large
for the device's storage is refused by the browser and reported in words, but no quota is checked
ahead.

**Not verified.** A real iPad in Safari (the journeys run Playwright's WebKit); installing to the
home screen; the TV on a real second screen (Stage 1230).

## Next

Stage 1220 opens the builder to all 55 books and checks every spread in two styles.

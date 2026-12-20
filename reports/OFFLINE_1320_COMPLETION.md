# Offline Stage 1320 — keeping the table's data: completion report

Work order `work-orders/OFFLINE_1320.md`. Branch `claude/offline-1320-keep`, stacked on Stage 1310.

## Кратко по-русски

В браузере стол теперь просит не стирать свои данные. На полке видно, насколько они в сохранности.
В приложении всё хранится в нём самом. Если браузер согласился — он не сотрёт. Если это Safari на
iPhone или iPad без иконки на экране «Домой» — полка просит добавить её туда, потому что Safari стирает
данные через 7 дней без входа. Как только за столом что-то изменилось (страница, бой, хиты,
уровень), полка просит «Сохранить сейчас» состояние в файл; после сохранения просьба исчезает.

## What changed

- `apps/table/src/keep.ts`: `askToKeep` (once a load, from `main.ts`), `keeping()` → `app`, `kept`,
  `home-screen`, `may-clear`, their words; `unsaved()` and `markSaved()`.
- `html.ts`: every kept value marks `meta:changed`; the state file carries it.
- The shelf: «Сохранность стола» with the reminder («Сохранить сейчас») and the line on keeping;
  styles in `start.css`.

## Checks

| Check                                                       | Result                                                                                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Journey `tests/table/keep.spec.ts` (Chromium, iPad WebKit)  | No reminder on a fresh table; after turning a page the reminder shows; the save downloads `стол-<date>.json` and the reminder stays gone after a reload |
| The shelf at 390 px                                         | The reminder and the line under it, nothing cut                                                                                                         |
| Format, lint, typecheck, 165 unit tests, all table journeys | Pass (one name per control: the reminder's button is «Сохранить сейчас»)                                                                                |

**Not verified.** What Safari answers to `persist()` on a real iPhone from the Home Screen; the
7-day clearing itself.

# Offline Stage 1230 — the TV: completion report

Work order `work-orders/OFFLINE_1230.md`. Branch `claude/offline-1230-tv`, stacked on
`claude/offline-1220-books`.

## Кратко по-русски

На iPad в LTW DM внешний экран (телевизор по кабелю или AirPlay) теперь показывает телевизор той
книги, которую открыл мастер: картинки, карту, бой, броски «на стол». Приложение само пересылает
сообщения между книгой и телевизором. На телевизоре нет ни кнопок, ни подсказок, а пока книга не
выбрана, там спокойная заставка «Стол без сети». В браузере на ноутбуке всё как в демо: второе
окно на втором экране, телевизор во вкладке, миниатюра в углу книги.

## Checks

| Check                                                                                    | Result                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LTW DM (Debug) on the iPad simulator, table client served locally, TV window in a corner | The shelf, the book; the TV shows the book's cover, then «Фонарная Гавань» sent from the World page; after a relaunch the TV comes back to the last picture; no buttons or hint on it |
| `swift test` (LTWCore, the shared bridge cases)                                          | Pass                                                                                                                                                                                  |
| Web client's bridge cases (`apps/web/src/native/shell.test.ts`)                          | Pass: 40                                                                                                                                                                              |
| `pnpm run test:table` (Chromium, iPad WebKit)                                            | 11 pass, 1 skipped by design; new: the book's posts to the shell, the TV taking the shell's message, the quiet screen                                                                 |
| Format, typecheck, lint of the changed parts, unit tests                                 | Pass                                                                                                                                                                                  |

**Adversarial pass.** The shell never reads a table message: it passes a string of at most 64 KiB
between the two web views of one app; every other message keeps the 1 KiB limit, and a 3 KB
`tv-sound` is still refused (cases). The book id the TV loads is checked against the pack id
pattern before it becomes a URL. The TV window in table mode shares the default data store with the
DM's window: the table client keeps no session or token there; the online `/display` keeps its own
store as before.

**Not verified.** A real external screen (the simulator's corner window stands for it); a public
roll seen on the TV through the shell (the same path as the pictures, which was seen); Android's
Kotlin parser (no JDK on this machine, no Android job in CI; LTW DM has no Android app).

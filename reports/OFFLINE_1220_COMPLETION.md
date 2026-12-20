# Offline Stage 1220 — every book on the table: completion report

Work order `work-orders/OFFLINE_1220.md`. Branch `claude/offline-1220-books`, stacked on
`claude/offline-1210-frame`.

## Кратко по-русски

Все 53 книги библиотеки собираются в пакеты (от 3,9 до 14,7 МБ, 4–8 игроков: берётся издание на
четырёх или ближайшее) и открываются в приложении стола. Я пролистал каждую книгу целиком — 2 985
разворотов: ни ошибок, ни пустых страниц, ни битых картинок; телевизор и выбор героя открываются у
каждой. У 36 книг коллекций 2026 года нет больших картинок мест: для них на телевизор идёт картинка
вечера, карта боя места или его малая вырезка. Две встроенные книги (Равенфорд и Холлоумир) по вашему
правилу закрыты, пока вы их не прочтёте; их переходник — когда откроете.

## Checks

| Check                                                    | Result                                                                                                |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Full build of all 53 packs (`pnpm run table:packs`)      | 53 packs, 3.9–14.7 MB, 87–164 files each, 2 min 20 s on a workstation with the picture cache          |
| Walk of every spread of every book (built app, Chromium) | 2,985 spreads: 0 errors, 0 empty pages, 0 broken pictures; the TV and the hero picker open for all 53 |
| Sample spreads looked at (six families, 1440 and 766)    | Pictures, read-aloud boxes, people, checks, the tray in the binding; nothing cut or overlapping       |
| `scripts/table-packs/books.test.ts` (in `pnpm run test`) | 54 tests: all 53 books assemble, every named picture has a source                                     |
| Format, lint, typecheck, unit tests, context budget      | Pass (run before the commit)                                                                          |
| `pnpm run test:table`                                    | Pass                                                                                                  |

**Adversarial pass.** A place with no picture of its own takes a battle map, an overhead
painting: on the TV it reads as a map rather than a view. The 2026 collections have no larger
scene art; the alternative is a 360-pixel cut-out blurred on a TV. The choice is noted for the
owner. The painted dice and skill icons exist for two books; the other 51 show drawn dice and plain
skill rows (`campaigns/interface/table-ui/README.md`).

**Not done.** The two built-in books (closed by the owner's rule; their data need an adapter).
Packs other than the starter are not yet offered for download anywhere: the CI makes two for its
journeys; making all 53 is one command.

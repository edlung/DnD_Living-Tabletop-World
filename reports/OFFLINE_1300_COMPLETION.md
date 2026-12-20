# Offline Stage 1300 — every party size in the pack: completion report

Work order `work-orders/OFFLINE_1300.md`. Branch `claude/offline-1300-party`, stacked on Stage 1290.

## Кратко по-русски

Теперь в каждой книге все версии кампании под разное число игроков, от 3 до 8, — как их написали
авторы. На первой странице книги мастера, в строке «Игроков», мастер нажимает, сколько человек за
столом: страницы героев, их QR-коды и бои меняются под этот стол. Выбор запоминается. В 51 книге из 53
бои действительно разные для разного числа игроков.

## What changed

- `scripts/table-packs/sources.ts`: each book's editions by party size; `book.ts` builds the union of
  heroes and each size's fights (`parties: [{ size, party, encounters }]`, `defaultSize`).
- `apps/table/src/party.ts`: the chosen size (`ltw-table:party:<book>`), `atTable` gives the book as
  that table plays it; the DM's book opens through it; fights are kept per size.
- The front page's «Игроков» is a group of buttons (`styles/party.css`, the campaign's accent).

## Checks

| Check                                                       | Result                                                                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Dry build of all 53 books (unit)                            | Every size has as many heroes as its number, each with a sheet, and every fight has foes                  |
| Sizes carried                                               | 3–8: 20 books; 3–7: 20; 5–8: 5; 6–8: 5; 3–4: 3                                                            |
| Fights that change with the size                            | 51 of 53 books (e.g. the Ember Crown's first fights: 5, 6, 6, 7 foes at six players; 6, 8, 8, 8 at eight) |
| Full build of 53 packs                                      | 463 MB (was 429 MB: the larger parties' portraits)                                                        |
| Journey `tests/table/party.spec.ts` (Chromium, iPad WebKit) | The size switches the heroes; the choice survives a reload                                                |
| Format, lint, typecheck, 161 unit tests                     | Pass                                                                                                      |

**Not covered.** A hero's QR code is the same for every size; the player's picker lists all the
book's heroes, not only the chosen party's.
